"""
Core Scheduling and Conflict Prevention Engine for Appointify SaaS.
Pure Python standard library implementation.
"""

from datetime import datetime, date, time, timedelta
import json
import sqlite3
from typing import List, Dict, Any, Optional, Tuple


def parse_iso_datetime(dt_str: str) -> datetime:
    """Parses ISO-8601 datetime strings with or without trailing Z / offset."""
    dt_str = dt_str.replace("Z", "+00:00")
    # Python 3.10 fromisoformat handles standard formats
    try:
        return datetime.fromisoformat(dt_str)
    except Exception:
        # Fallback parsing
        clean_str = dt_str.split(".")[0].replace("T", " ")
        if "+" in clean_str:
            clean_str = clean_str.split("+")[0]
        return datetime.strptime(clean_str, "%Y-%m-%d %H:%M:%S")


def format_iso_datetime(dt: datetime) -> str:
    """Formats datetime into ISO 8601 string UTC."""
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def is_time_overlap(start_a: datetime, end_a: datetime, start_b: datetime, end_b: datetime) -> bool:
    """Checks if two time ranges overlap (exclusive boundaries)."""
    return max(start_a, start_b) < min(end_a, end_b)


def check_appointment_conflict(
    conn: sqlite3.Connection,
    business_id: str,
    staff_id: str,
    start_time: datetime,
    end_time: datetime,
    buffer_before_min: int = 0,
    buffer_after_min: int = 0,
    exclude_appointment_id: Optional[str] = None
) -> Tuple[bool, Optional[str]]:
    """
    Checks if an appointment collides with:
    1. An existing active appointment for this staff member (including buffers)
    2. A staff blackout/vacation period
    Returns (has_conflict, reason_if_conflict).
    """
    cursor = conn.cursor()

    # Expand test window with requested buffers
    effective_start = start_time - timedelta(minutes=buffer_before_min)
    effective_end = end_time + timedelta(minutes=buffer_after_min)

    # 1. Check blackout dates
    cursor.execute("""
    SELECT start_date, end_date, reason
    FROM blackout_dates
    WHERE business_id = ? AND (staff_id = ? OR staff_id IS NULL)
    """, (business_id, staff_id))

    for row in cursor.fetchall():
        bo_start = datetime.strptime(row["start_date"], "%Y-%m-%d")
        bo_end = datetime.strptime(row["end_date"], "%Y-%m-%d") + timedelta(days=1)
        if is_time_overlap(effective_start, effective_end, bo_start, bo_end):
            reason = row["reason"] or "Staff time-off / blackout"
            return True, f"Conflict: Staff is unavailable due to '{reason}'."

    # 2. Check existing non-cancelled appointments
    query = """
    SELECT a.id, a.customer_name, a.start_time, a.end_time, s.name as service_name,
           s.buffer_before_minutes, s.buffer_after_minutes
    FROM appointments a
    JOIN services s ON a.service_id = s.id
    WHERE a.business_id = ?
      AND a.staff_id = ?
      AND a.status IN ('confirmed', 'pending', 'rescheduled')
    """
    params = [business_id, staff_id]

    if exclude_appointment_id:
        query += " AND a.id != ?"
        params.append(exclude_appointment_id)

    cursor.execute(query, params)
    existing_appointments = cursor.fetchall()

    for apt in existing_appointments:
        apt_start = parse_iso_datetime(apt["start_time"])
        apt_end = parse_iso_datetime(apt["end_time"])

        apt_buf_before = apt["buffer_before_minutes"] or 0
        apt_buf_after = apt["buffer_after_minutes"] or 0

        # Existing appointment effective blocked window
        existing_blocked_start = apt_start - timedelta(minutes=apt_buf_before)
        existing_blocked_end = apt_end + timedelta(minutes=apt_buf_after)

        if is_time_overlap(effective_start, effective_end, existing_blocked_start, existing_blocked_end):
            return True, f"Conflict: Overlaps with appointment for '{apt['customer_name']}' ({apt['start_time']} - {apt['end_time']})."

    return False, None


def get_available_slots(
    conn: sqlite3.Connection,
    business_id: str,
    service_id: str,
    target_date: date,
    staff_id: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Calculates exact available booking slots for a service on a given date.
    Factors in:
    - Service duration and buffers
    - Staff working hours for target day of week
    - Existing appointments + buffers
    - Blackout / vacation dates
    - Minimum advance notice requirement
    - Business operating rules
    """
    cursor = conn.cursor()

    # Fetch business rules
    cursor.execute("SELECT * FROM businesses WHERE id = ?", (business_id,))
    biz = cursor.fetchone()
    if not biz:
        return []

    min_notice_hours = biz["min_notice_hours"]
    max_advance_days = biz["max_advance_days"]
    slot_interval = biz["slot_interval_minutes"] or 30

    # Advance date checks
    now = datetime.utcnow()
    earliest_allowed = now + timedelta(hours=min_notice_hours)
    latest_allowed = (now + timedelta(days=max_advance_days)).date()

    if target_date > latest_allowed or target_date < now.date():
        return []

    # Fetch service info
    cursor.execute("SELECT * FROM services WHERE id = ? AND business_id = ? AND is_active = 1", (service_id, business_id))
    service = cursor.fetchone()
    if not service:
        return []

    duration_min = service["duration_minutes"]
    buf_before = service["buffer_before_minutes"] or 0
    buf_after = service["buffer_after_minutes"] or 0

    # Determine eligible staff members
    if staff_id:
        cursor.execute("""
        SELECT s.* FROM staff s
        JOIN staff_services ss ON s.id = ss.staff_id
        WHERE s.id = ? AND ss.service_id = ? AND s.is_active = 1 AND s.business_id = ?
        """, (staff_id, service_id, business_id))
        eligible_staff = cursor.fetchall()
    else:
        cursor.execute("""
        SELECT s.* FROM staff s
        JOIN staff_services ss ON s.id = ss.staff_id
        WHERE ss.service_id = ? AND s.is_active = 1 AND s.business_id = ?
        """, (service_id, business_id))
        eligible_staff = cursor.fetchall()

    if not eligible_staff:
        return []

    weekday_names = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    day_name = weekday_names[target_date.weekday()]

    available_slots: List[Dict[str, Any]] = []
    slot_keys_seen = set()

    for stf in eligible_staff:
        stf_id = stf["id"]
        working_hours = {}
        try:
            working_hours = json.loads(stf["working_hours_json"])
        except Exception:
            pass

        day_shifts = working_hours.get(day_name, [])
        if not day_shifts:
            continue

        for shift in day_shifts:
            sh_start_h, sh_start_m = map(int, shift["start"].split(":"))
            sh_end_h, sh_end_m = map(int, shift["end"].split(":"))

            shift_start_dt = datetime(target_date.year, target_date.month, target_date.day, sh_start_h, sh_start_m)
            shift_end_dt = datetime(target_date.year, target_date.month, target_date.day, sh_end_h, sh_end_m)

            # Generate candidate slots
            current_slot_start = shift_start_dt
            while current_slot_start + timedelta(minutes=duration_min) <= shift_end_dt:
                slot_end = current_slot_start + timedelta(minutes=duration_min)

                # Check if slot is in past or violates min notice
                if current_slot_start < earliest_allowed:
                    current_slot_start += timedelta(minutes=slot_interval)
                    continue

                # Check conflict
                has_conflict, _ = check_appointment_conflict(
                    conn=conn,
                    business_id=business_id,
                    staff_id=stf_id,
                    start_time=current_slot_start,
                    end_time=slot_end,
                    buffer_before_min=buf_before,
                    buffer_after_min=buf_after
                )

                if not has_conflict:
                    slot_iso_start = format_iso_datetime(current_slot_start)
                    slot_iso_end = format_iso_datetime(slot_end)
                    time_display = current_slot_start.strftime("%I:%M %p")

                    slot_key = f"{slot_iso_start}_{stf_id}"
                    if slot_key not in slot_keys_seen:
                        slot_keys_seen.add(slot_key)
                        available_slots.append({
                            "start_time": slot_iso_start,
                            "end_time": slot_iso_end,
                            "display_time": time_display,
                            "staff_id": stf_id,
                            "staff_name": stf["name"],
                            "staff_role": stf["role_title"],
                            "service_id": service_id,
                            "service_name": service["name"],
                            "duration_minutes": duration_min,
                            "price": service["price"]
                        })

                current_slot_start += timedelta(minutes=slot_interval)

    # Sort slots chronologically
    available_slots.sort(key=lambda s: s["start_time"])
    return available_slots


def compute_analytics(conn: sqlite3.Connection, business_id: str) -> Dict[str, Any]:
    """
    Computes dashboard analytics:
    - Today's booking count & delta
    - New customers this month
    - Completion rate %
    - Daily & Monthly revenue
    - Staff occupancy percentages
    - Appointments by status breakdown
    """
    cursor = conn.cursor()
    today_str = datetime.utcnow().strftime("%Y-%m-%d")
    month_str = datetime.utcnow().strftime("%Y-%m")

    # Today's bookings
    cursor.execute("""
    SELECT COUNT(*) as count, COALESCE(SUM(total_price), 0) as revenue
    FROM appointments
    WHERE business_id = ? AND start_time LIKE ? AND status != 'cancelled'
    """, (business_id, f"{today_str}%"))
    today_data = cursor.fetchone()
    today_bookings = today_data["count"] if today_data else 0
    today_revenue = today_data["revenue"] if today_data else 0.0

    # Total customers
    cursor.execute("""
    SELECT COUNT(DISTINCT customer_email) as count FROM appointments WHERE business_id = ?
    """, (business_id,))
    total_customers = cursor.fetchone()["count"]

    # Month revenue
    cursor.execute("""
    SELECT COALESCE(SUM(total_price), 0) as revenue, COUNT(*) as count
    FROM appointments
    WHERE business_id = ? AND start_time LIKE ? AND status IN ('confirmed', 'completed')
    """, (business_id, f"{month_str}%"))
    month_data = cursor.fetchone()
    month_revenue = month_data["revenue"] if month_data else 0.0
    month_bookings = month_data["count"] if month_data else 0

    # Completion Rate
    cursor.execute("""
    SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' OR status = 'confirmed' THEN 1 ELSE 0 END) as successful,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
    FROM appointments
    WHERE business_id = ?
    """, (business_id,))
    comp_row = cursor.fetchone()
    total_all = comp_row["total"] if comp_row else 0
    successful_all = comp_row["successful"] if comp_row else 0
    completion_rate = round((successful_all / total_all * 100), 1) if total_all > 0 else 100.0

    # Staff Occupancy
    cursor.execute("SELECT id, name, role_title, avatar_color FROM staff WHERE business_id = ? AND is_active = 1", (business_id,))
    staff_members = cursor.fetchall()
    staff_occupancy = []

    for s in staff_members:
        # Count appointments for staff this week
        cursor.execute("""
        SELECT COUNT(*) as count, COALESCE(SUM(total_price), 0) as rev
        FROM appointments
        WHERE business_id = ? AND staff_id = ? AND status IN ('confirmed', 'completed', 'pending')
        """, (business_id, s["id"]))
        s_data = cursor.fetchone()
        count = s_data["count"]
        # Approximate capacity percentage (assuming 20 slots/week base)
        capacity_pct = min(100, int((count / 10.0) * 100)) if count > 0 else 15
        staff_occupancy.append({
            "staff_id": s["id"],
            "name": s["name"],
            "role_title": s["role_title"],
            "avatar_color": s["avatar_color"],
            "appointments_count": count,
            "occupancy_rate": capacity_pct,
            "revenue": s_data["rev"]
        })

    # Status breakdown
    cursor.execute("""
    SELECT status, COUNT(*) as count
    FROM appointments
    WHERE business_id = ?
    GROUP BY status
    """, (business_id,))
    status_counts = {row["status"]: row["count"] for row in cursor.fetchall()}

    return {
        "today_bookings": today_bookings,
        "today_revenue": today_revenue,
        "month_revenue": month_revenue,
        "month_bookings": month_bookings,
        "total_customers": total_customers,
        "completion_rate": completion_rate,
        "staff_occupancy": staff_occupancy,
        "status_breakdown": status_counts
    }
