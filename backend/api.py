"""
REST API Controller and Service Layer for Appointify SaaS.
Pure Python standard library implementation.
"""

import json
import uuid
from datetime import datetime, date, timedelta
import sqlite3
from typing import Dict, Any, Tuple, Optional
from database import get_connection, hash_password, init_db
from scheduling import (
    get_available_slots,
    check_appointment_conflict,
    parse_iso_datetime,
    format_iso_datetime,
    compute_analytics
)


def row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return {key: row[key] for key in row.keys()}


class AppointifyAPI:
    def __init__(self):
        init_db()

    def get_conn(self):
        return get_connection()

    # ==========================
    # BUSINESS & SYSTEM
    # ==========================
    def get_business(self, business_id: str = "biz-default-001") -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM businesses WHERE id = ?", (business_id,))
        biz = cursor.fetchone()
        conn.close()
        if not biz:
            return {"error": "Business not found"}
        res = row_to_dict(biz)
        if res.get("settings_json"):
            try:
                res["settings"] = json.loads(res["settings_json"])
            except Exception:
                res["settings"] = {}
        return res

    def update_business(self, business_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        settings_str = json.dumps(data.get("settings", {})) if "settings" in data else None

        fields = []
        values = []
        for key in ["name", "description", "timezone", "email", "phone", "currency", "min_notice_hours", "max_advance_days", "cancellation_cutoff_hours", "slot_interval_minutes"]:
            if key in data:
                fields.append(f"{key} = ?")
                values.append(data[key])

        if settings_str is not None:
            fields.append("settings_json = ?")
            values.append(settings_str)

        if fields:
            values.append(business_id)
            cursor.execute(f"UPDATE businesses SET {', '.join(fields)} WHERE id = ?", values)
            conn.commit()

        conn.close()
        return self.get_business(business_id)

    # ==========================
    # AUTHENTICATION & USERS
    # ==========================
    def authenticate_user(self, email: str, password: str) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
        user = cursor.fetchone()
        conn.close()

        if not user or user["password_hash"] != hash_password(password):
            return {"error": "Invalid email or password"}

        user_dict = row_to_dict(user)
        del user_dict["password_hash"]
        return {"user": user_dict, "token": f"token_{user_dict['id']}_{uuid.uuid4().hex[:8]}"}

    def list_users(self, business_id: str) -> list:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("SELECT id, business_id, email, name, role, phone, timezone, created_at FROM users WHERE business_id = ?", (business_id,))
        users = [row_to_dict(r) for r in cursor.fetchall()]
        conn.close()
        return users

    # ==========================
    # SERVICES
    # ==========================
    def list_services(self, business_id: str = "biz-default-001", active_only: bool = False) -> list:
        conn = self.get_conn()
        cursor = conn.cursor()
        query = "SELECT * FROM services WHERE business_id = ?"
        if active_only:
            query += " AND is_active = 1"
        query += " ORDER BY category, name"
        cursor.execute(query, (business_id,))
        services = [row_to_dict(r) for r in cursor.fetchall()]

        # Attach assigned staff ids
        for s in services:
            cursor.execute("SELECT staff_id FROM staff_services WHERE service_id = ?", (s["id"],))
            s["staff_ids"] = [r["staff_id"] for r in cursor.fetchall()]

        conn.close()
        return services

    def create_service(self, business_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        service_id = f"srv-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.utcnow().isoformat()

        cursor.execute("""
        INSERT INTO services (id, business_id, name, description, category, duration_minutes, buffer_before_minutes, buffer_after_minutes, price, color_hex, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            service_id,
            business_id,
            data.get("name", "New Service"),
            data.get("description", ""),
            data.get("category", "General"),
            int(data.get("duration_minutes", 60)),
            int(data.get("buffer_before_minutes", 0)),
            int(data.get("buffer_after_minutes", 15)),
            float(data.get("price", 100.0)),
            data.get("color_hex", "#6366F1"),
            1 if data.get("is_active", True) else 0,
            now_iso
        ))

        if "staff_ids" in data and isinstance(data["staff_ids"], list):
            for stf_id in data["staff_ids"]:
                cursor.execute("INSERT OR IGNORE INTO staff_services (staff_id, service_id) VALUES (?, ?)", (stf_id, service_id))

        conn.commit()
        conn.close()
        return {"id": service_id, "status": "created"}

    def update_service(self, service_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()

        fields = []
        values = []
        for key in ["name", "description", "category", "duration_minutes", "buffer_before_minutes", "buffer_after_minutes", "price", "color_hex", "is_active"]:
            if key in data:
                fields.append(f"{key} = ?")
                values.append(data[key])

        if fields:
            values.append(service_id)
            cursor.execute(f"UPDATE services SET {', '.join(fields)} WHERE id = ?", values)

        if "staff_ids" in data and isinstance(data["staff_ids"], list):
            cursor.execute("DELETE FROM staff_services WHERE service_id = ?", (service_id,))
            for stf_id in data["staff_ids"]:
                cursor.execute("INSERT INTO staff_services (staff_id, service_id) VALUES (?, ?)", (stf_id, service_id))

        conn.commit()
        conn.close()
        return {"id": service_id, "status": "updated"}

    def delete_service(self, service_id: str) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM services WHERE id = ?", (service_id,))
        conn.commit()
        conn.close()
        return {"id": service_id, "status": "deleted"}

    # ==========================
    # STAFF
    # ==========================
    def list_staff(self, business_id: str = "biz-default-001") -> list:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM staff WHERE business_id = ? ORDER BY name", (business_id,))
        staff_list = [row_to_dict(r) for r in cursor.fetchall()]

        for stf in staff_list:
            try:
                stf["working_hours"] = json.loads(stf["working_hours_json"])
            except Exception:
                stf["working_hours"] = {}
            cursor.execute("SELECT service_id FROM staff_services WHERE staff_id = ?", (stf["id"],))
            stf["service_ids"] = [r["service_id"] for r in cursor.fetchall()]

        conn.close()
        return staff_list

    def create_staff(self, business_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        staff_id = f"stf-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.utcnow().isoformat()

        working_hours = data.get("working_hours", {
            "monday": [{"start": "09:00", "end": "17:00"}],
            "tuesday": [{"start": "09:00", "end": "17:00"}],
            "wednesday": [{"start": "09:00", "end": "17:00"}],
            "thursday": [{"start": "09:00", "end": "17:00"}],
            "friday": [{"start": "09:00", "end": "17:00"}],
            "saturday": [],
            "sunday": []
        })

        cursor.execute("""
        INSERT INTO staff (id, business_id, name, email, phone, role_title, avatar_color, working_hours_json, timezone, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            staff_id,
            business_id,
            data.get("name", "Staff Member"),
            data.get("email", ""),
            data.get("phone", ""),
            data.get("role_title", "Specialist"),
            data.get("avatar_color", "#4F46E5"),
            json.dumps(working_hours),
            data.get("timezone", "America/New_York"),
            1 if data.get("is_active", True) else 0,
            now_iso
        ))

        if "service_ids" in data and isinstance(data["service_ids"], list):
            for s_id in data["service_ids"]:
                cursor.execute("INSERT OR IGNORE INTO staff_services (staff_id, service_id) VALUES (?, ?)", (staff_id, s_id))

        conn.commit()
        conn.close()
        return {"id": staff_id, "status": "created"}

    def update_staff(self, staff_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()

        fields = []
        values = []
        for key in ["name", "email", "phone", "role_title", "avatar_color", "timezone", "is_active"]:
            if key in data:
                fields.append(f"{key} = ?")
                values.append(data[key])

        if "working_hours" in data:
            fields.append("working_hours_json = ?")
            values.append(json.dumps(data["working_hours"]))

        if fields:
            values.append(staff_id)
            cursor.execute(f"UPDATE staff SET {', '.join(fields)} WHERE id = ?", values)

        if "service_ids" in data and isinstance(data["service_ids"], list):
            cursor.execute("DELETE FROM staff_services WHERE staff_id = ?", (staff_id,))
            for s_id in data["service_ids"]:
                cursor.execute("INSERT INTO staff_services (staff_id, service_id) VALUES (?, ?)", (staff_id, s_id))

        conn.commit()
        conn.close()
        return {"id": staff_id, "status": "updated"}

    # ==========================
    # AVAILABILITY SLOTS SEARCH
    # ==========================
    def search_slots(self, business_id: str, service_id: str, date_str: str, staff_id: Optional[str] = None) -> list:
        conn = self.get_conn()
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            conn.close()
            return []

        slots = get_available_slots(conn, business_id, service_id, target_date, staff_id)
        conn.close()
        return slots

    # ==========================
    # APPOINTMENTS
    # ==========================
    def list_appointments(self, business_id: str = "biz-default-001", status: Optional[str] = None, staff_id: Optional[str] = None, date_str: Optional[str] = None) -> list:
        conn = self.get_conn()
        cursor = conn.cursor()

        query = """
        SELECT
            a.*,
            s.name as service_name,
            s.category as service_category,
            s.duration_minutes as service_duration,
            s.color_hex as service_color,
            stf.name as staff_name,
            stf.role_title as staff_role,
            stf.avatar_color as staff_avatar_color
        FROM appointments a
        JOIN services s ON a.service_id = s.id
        JOIN staff stf ON a.staff_id = stf.id
        WHERE a.business_id = ?
        """
        params = [business_id]

        if status:
            query += " AND a.status = ?"
            params.append(status)
        if staff_id:
            query += " AND a.staff_id = ?"
            params.append(staff_id)
        if date_str:
            query += " AND a.start_time LIKE ?"
            params.append(f"{date_str}%")

        query += " ORDER BY a.start_time ASC"
        cursor.execute(query, params)
        apts = [row_to_dict(r) for r in cursor.fetchall()]
        conn.close()
        return apts

    def get_appointment(self, appointment_id: str) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("""
        SELECT
            a.*,
            s.name as service_name,
            s.duration_minutes as service_duration,
            s.color_hex as service_color,
            stf.name as staff_name,
            stf.role_title as staff_role
        FROM appointments a
        JOIN services s ON a.service_id = s.id
        JOIN staff stf ON a.staff_id = stf.id
        WHERE a.id = ?
        """, (appointment_id,))
        apt = cursor.fetchone()
        conn.close()
        if not apt:
            return {"error": "Appointment not found"}
        return row_to_dict(apt)

    def book_appointment(self, business_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Creates an appointment with atomic conflict prevention check and automated notification.
        """
        conn = self.get_conn()
        cursor = conn.cursor()

        service_id = data.get("service_id")
        staff_id = data.get("staff_id")
        start_time_str = data.get("start_time")

        if not service_id or not staff_id or not start_time_str:
            conn.close()
            return {"error": "service_id, staff_id, and start_time are required"}

        # Fetch service for duration and buffer
        cursor.execute("SELECT * FROM services WHERE id = ? AND business_id = ?", (service_id, business_id))
        service = cursor.fetchone()
        if not service:
            conn.close()
            return {"error": "Service not found or inactive"}

        start_dt = parse_iso_datetime(start_time_str)
        duration = service["duration_minutes"]
        end_dt = start_dt + timedelta(minutes=duration)
        end_time_str = format_iso_datetime(end_dt)

        buf_before = service["buffer_before_minutes"] or 0
        buf_after = service["buffer_after_minutes"] or 0

        # Conflict check
        has_conflict, conflict_reason = check_appointment_conflict(
            conn=conn,
            business_id=business_id,
            staff_id=staff_id,
            start_time=start_dt,
            end_time=end_dt,
            buffer_before_min=buf_before,
            buffer_after_min=buf_after
        )

        if has_conflict:
            conn.close()
            return {"error": conflict_reason or "Time slot is no longer available due to a booking conflict."}

        apt_id = f"apt-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.utcnow().isoformat()
        total_price = float(data.get("total_price", service["price"]))
        status = data.get("status", "confirmed")

        cursor.execute("""
        INSERT INTO appointments (
            id, business_id, service_id, staff_id, customer_id, customer_name,
            customer_email, customer_phone, start_time, end_time, status,
            total_price, timezone, customer_notes, internal_notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            apt_id,
            business_id,
            service_id,
            staff_id,
            data.get("customer_id"),
            data.get("customer_name", "Valued Client"),
            data.get("customer_email", ""),
            data.get("customer_phone", ""),
            start_time_str,
            end_time_str,
            status,
            total_price,
            data.get("timezone", "America/New_York"),
            data.get("customer_notes", ""),
            data.get("internal_notes", ""),
            now_iso,
            now_iso
        ))

        # Create confirmation notification
        notif_id = f"notif-{uuid.uuid4().hex[:8]}"
        subject = f"Booking Confirmed: {service['name']}"
        date_readable = start_dt.strftime("%A, %B %d at %I:%M %p")
        message = f"Hello {data.get('customer_name', 'Client')}, your booking for {service['name']} on {date_readable} is confirmed!"

        cursor.execute("""
        INSERT INTO notifications (id, business_id, appointment_id, recipient_email, recipient_name, channel, event_type, subject, message, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'email', 'booking_confirmed', ?, ?, 'sent', ?)
        """, (notif_id, business_id, apt_id, data.get("customer_email", ""), data.get("customer_name", ""), subject, message, now_iso))

        conn.commit()
        conn.close()

        return {
            "id": apt_id,
            "status": status,
            "start_time": start_time_str,
            "end_time": end_time_str,
            "service_name": service["name"],
            "total_price": total_price,
            "notification_sent": True
        }

    def reschedule_appointment(self, appointment_id: str, new_start_time: str, reason: str = "") -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()

        cursor.execute("""
        SELECT a.*, s.duration_minutes, s.buffer_before_minutes, s.buffer_after_minutes, s.name as service_name
        FROM appointments a
        JOIN services s ON a.service_id = s.id
        WHERE a.id = ?
        """, (appointment_id,))
        apt = cursor.fetchone()

        if not apt:
            conn.close()
            return {"error": "Appointment not found"}

        start_dt = parse_iso_datetime(new_start_time)
        end_dt = start_dt + timedelta(minutes=apt["duration_minutes"])
        end_time_str = format_iso_datetime(end_dt)

        # Conflict check excluding current appointment
        has_conflict, conflict_msg = check_appointment_conflict(
            conn=conn,
            business_id=apt["business_id"],
            staff_id=apt["staff_id"],
            start_time=start_dt,
            end_time=end_dt,
            buffer_before_min=apt["buffer_before_minutes"] or 0,
            buffer_after_min=apt["buffer_after_minutes"] or 0,
            exclude_appointment_id=appointment_id
        )

        if has_conflict:
            conn.close()
            return {"error": conflict_msg or "New time slot has a conflict with an existing appointment or blackout date."}

        now_iso = datetime.utcnow().isoformat()
        cursor.execute("""
        UPDATE appointments
        SET start_time = ?, end_time = ?, status = 'confirmed', updated_at = ?
        WHERE id = ?
        """, (new_start_time, end_time_str, now_iso, appointment_id))

        # Notification for reschedule
        notif_id = f"notif-{uuid.uuid4().hex[:8]}"
        date_readable = start_dt.strftime("%A, %B %d at %I:%M %p")
        subject = f"Appointment Rescheduled: {apt['service_name']}"
        message = f"Hello {apt['customer_name']}, your appointment has been rescheduled to {date_readable}."

        cursor.execute("""
        INSERT INTO notifications (id, business_id, appointment_id, recipient_email, recipient_name, channel, event_type, subject, message, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'email', 'booking_rescheduled', ?, ?, 'sent', ?)
        """, (notif_id, apt["business_id"], appointment_id, apt["customer_email"], apt["customer_name"], subject, message, now_iso))

        conn.commit()
        conn.close()

        return {"id": appointment_id, "status": "rescheduled", "start_time": new_start_time, "end_time": end_time_str}

    def cancel_appointment(self, appointment_id: str, reason: str = "") -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()

        cursor.execute("SELECT a.*, s.name as service_name FROM appointments a JOIN services s ON a.service_id = s.id WHERE a.id = ?", (appointment_id,))
        apt = cursor.fetchone()
        if not apt:
            conn.close()
            return {"error": "Appointment not found"}

        now_iso = datetime.utcnow().isoformat()
        cursor.execute("""
        UPDATE appointments
        SET status = 'cancelled', cancellation_reason = ?, updated_at = ?
        WHERE id = ?
        """, (reason or "Customer request", now_iso, appointment_id))

        # Cancellation notification
        notif_id = f"notif-{uuid.uuid4().hex[:8]}"
        subject = f"Appointment Cancelled: {apt['service_name']}"
        message = f"Hello {apt['customer_name']}, your appointment for {apt['service_name']} on {apt['start_time']} has been cancelled."

        cursor.execute("""
        INSERT INTO notifications (id, business_id, appointment_id, recipient_email, recipient_name, channel, event_type, subject, message, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'email', 'booking_cancelled', ?, ?, 'sent', ?)
        """, (notif_id, apt["business_id"], appointment_id, apt["customer_email"], apt["customer_name"], subject, message, now_iso))

        conn.commit()
        conn.close()
        return {"id": appointment_id, "status": "cancelled", "cancellation_reason": reason}

    def update_appointment_status(self, appointment_id: str, status: str, internal_notes: Optional[str] = None) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        now_iso = datetime.utcnow().isoformat()

        if internal_notes is not None:
            cursor.execute("UPDATE appointments SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?", (status, internal_notes, now_iso, appointment_id))
        else:
            cursor.execute("UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?", (status, now_iso, appointment_id))

        conn.commit()
        conn.close()
        return {"id": appointment_id, "status": status}

    # ==========================
    # BLACKOUT / TIME-OFF DATES
    # ==========================
    def list_blackouts(self, business_id: str = "biz-default-001") -> list:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("""
        SELECT b.*, stf.name as staff_name
        FROM blackout_dates b
        LEFT JOIN staff stf ON b.staff_id = stf.id
        WHERE b.business_id = ?
        ORDER BY b.start_date ASC
        """, (business_id,))
        blackouts = [row_to_dict(r) for r in cursor.fetchall()]
        conn.close()
        return blackouts

    def create_blackout(self, business_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        bo_id = f"bo-{uuid.uuid4().hex[:8]}"

        cursor.execute("""
        INSERT INTO blackout_dates (id, business_id, staff_id, start_date, end_date, reason)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (
            bo_id,
            business_id,
            data.get("staff_id"),
            data.get("start_date"),
            data.get("end_date"),
            data.get("reason", "Scheduled Time-Off")
        ))
        conn.commit()
        conn.close()
        return {"id": bo_id, "status": "created"}

    def delete_blackout(self, blackout_id: str) -> Dict[str, Any]:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM blackout_dates WHERE id = ?", (blackout_id,))
        conn.commit()
        conn.close()
        return {"id": blackout_id, "status": "deleted"}

    # ==========================
    # NOTIFICATIONS
    # ==========================
    def list_notifications(self, business_id: str = "biz-default-001") -> list:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM notifications WHERE business_id = ? ORDER BY created_at DESC LIMIT 50", (business_id,))
        notifs = [row_to_dict(r) for r in cursor.fetchall()]
        conn.close()
        return notifs

    # ==========================
    # ANALYTICS
    # ==========================
    def get_analytics(self, business_id: str = "biz-default-001") -> Dict[str, Any]:
        conn = self.get_conn()
        analytics = compute_analytics(conn, business_id)
        conn.close()
        return analytics

    # ==========================
    # CUSTOMERS
    # ==========================
    def list_customers(self, business_id: str = "biz-default-001") -> list:
        conn = self.get_conn()
        cursor = conn.cursor()
        cursor.execute("""
        SELECT
            customer_email as email,
            customer_name as name,
            customer_phone as phone,
            COUNT(id) as total_bookings,
            SUM(CASE WHEN status = 'completed' OR status = 'confirmed' THEN 1 ELSE 0 END) as completed_bookings,
            SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_bookings,
            COALESCE(SUM(CASE WHEN status IN ('confirmed', 'completed') THEN total_price ELSE 0 END), 0) as total_spend,
            MAX(start_time) as last_booking_date
        FROM appointments
        WHERE business_id = ?
        GROUP BY customer_email
        ORDER BY last_booking_date DESC
        """, (business_id,))
        customers = [row_to_dict(r) for r in cursor.fetchall()]
        conn.close()
        return customers
