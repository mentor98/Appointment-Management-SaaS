"""
Database persistence module for Appointify SaaS.
Uses SQLite with pure Python 3 standard library.
"""

import sqlite3
import os
import json
import uuid
import hashlib
from datetime import datetime, timedelta

DB_FILE = os.environ.get("APPOINTIFY_DB_PATH", os.path.join(os.path.dirname(__file__), "appointify.db"))


def get_connection():
    os.makedirs(os.path.dirname(os.path.abspath(DB_FILE)), exist_ok=True)
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.executescript("""
    CREATE TABLE IF NOT EXISTS businesses (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT,
        timezone TEXT NOT NULL DEFAULT 'America/New_York',
        email TEXT NOT NULL,
        phone TEXT,
        currency TEXT NOT NULL DEFAULT 'USD',
        min_notice_hours INTEGER NOT NULL DEFAULT 2,
        max_advance_days INTEGER NOT NULL DEFAULT 60,
        cancellation_cutoff_hours INTEGER NOT NULL DEFAULT 12,
        slot_interval_minutes INTEGER NOT NULL DEFAULT 30,
        settings_json TEXT,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        business_id TEXT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin', 'owner', 'staff', 'customer')),
        phone TEXT,
        timezone TEXT DEFAULT 'America/New_York',
        created_at TEXT NOT NULL,
        FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS services (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL DEFAULT 'General',
        duration_minutes INTEGER NOT NULL DEFAULT 60,
        buffer_before_minutes INTEGER NOT NULL DEFAULT 0,
        buffer_after_minutes INTEGER NOT NULL DEFAULT 15,
        price REAL NOT NULL DEFAULT 0.0,
        color_hex TEXT DEFAULT '#6366F1',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL,
        user_id TEXT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        role_title TEXT NOT NULL,
        avatar_color TEXT DEFAULT '#4F46E5',
        working_hours_json TEXT NOT NULL,
        timezone TEXT NOT NULL DEFAULT 'America/New_York',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS staff_services (
        staff_id TEXT NOT NULL,
        service_id TEXT NOT NULL,
        PRIMARY KEY (staff_id, service_id),
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS blackout_dates (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL,
        staff_id TEXT,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        reason TEXT,
        FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointments (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL,
        service_id TEXT NOT NULL,
        staff_id TEXT NOT NULL,
        customer_id TEXT,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('confirmed', 'pending', 'completed', 'cancelled', 'rescheduled')),
        total_price REAL NOT NULL DEFAULT 0.0,
        timezone TEXT NOT NULL DEFAULT 'America/New_York',
        customer_notes TEXT,
        internal_notes TEXT,
        cancellation_reason TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL,
        appointment_id TEXT,
        recipient_email TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        channel TEXT NOT NULL DEFAULT 'email',
        event_type TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'sent',
        created_at TEXT NOT NULL,
        FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
    );
    """)

    conn.commit()

    # Check if we should seed default data
    cursor.execute("SELECT COUNT(*) as cnt FROM businesses")
    if cursor.fetchone()["cnt"] == 0:
        seed_default_data(conn)

    conn.close()


def seed_default_data(conn):
    cursor = conn.cursor()
    now = datetime.utcnow()
    now_iso = now.isoformat()

    biz_id = "biz-default-001"
    cursor.execute("""
    INSERT INTO businesses (id, name, slug, description, timezone, email, phone, currency, min_notice_hours, max_advance_days, cancellation_cutoff_hours, slot_interval_minutes, settings_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        biz_id,
        "Aura Health & Wellness Clinic",
        "aura-wellness",
        "Premier medical, therapeutic, and specialty wellness clinic.",
        "America/New_York",
        "contact@aurawellness.com",
        "+1 (555) 234-5678",
        "USD",
        2,
        60,
        12,
        30,
        json.dumps({"allow_reschedule": True, "require_phone": True, "send_reminders": True}),
        now_iso
    ))

    # Users
    users_data = [
        ("usr-admin-001", biz_id, "admin@appointify.com", hash_password("admin123"), "Sarah Mitchell", "admin", "+1 (555) 000-1111", "America/New_York"),
        ("usr-staff-001", biz_id, "aris@aurawellness.com", hash_password("staff123"), "Dr. Aris Thorne", "staff", "+1 (555) 111-2222", "America/New_York"),
        ("usr-staff-002", biz_id, "sarah@aurawellness.com", hash_password("staff123"), "Dr. Sarah Lin", "staff", "+1 (555) 222-3333", "America/New_York"),
        ("usr-staff-003", biz_id, "elena@aurawellness.com", hash_password("staff123"), "Elena Rostova", "staff", "+1 (555) 333-4444", "America/New_York"),
        ("usr-staff-004", biz_id, "marcus@aurawellness.com", hash_password("staff123"), "Marcus Vance", "staff", "+1 (555) 444-5555", "America/New_York"),
        ("usr-cust-001", biz_id, "james.wilson@example.com", hash_password("cust123"), "James Wilson", "customer", "+1 (555) 777-8888", "America/New_York"),
        ("usr-cust-002", biz_id, "emily.chen@example.com", hash_password("cust123"), "Emily Chen", "customer", "+1 (555) 888-9999", "America/New_York"),
    ]

    for u in users_data:
        cursor.execute("INSERT INTO users (id, business_id, email, password_hash, name, role, phone, timezone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", (*u, now_iso))

    # Services
    services_data = [
        ("srv-001", biz_id, "Cardiology Consultation & EKG", "Comprehensive cardiovascular health check and electrocardiogram diagnostic.", "Cardiology", 45, 10, 15, 220.00, "#3B82F6"),
        ("srv-002", biz_id, "Physiotherapy Session", "Targeted rehabilitative muscular assessment, mobility therapy, and guided exercise.", "Rehab", 60, 5, 10, 140.00, "#10B981"),
        ("srv-003", biz_id, "Neurology Initial Evaluation", "In-depth neurological consultation, sensory and motor function assessment.", "Neurology", 60, 15, 15, 280.00, "#8B5CF6"),
        ("srv-004", biz_id, "Deep Tissue & Therapeutic Massage", "Specialized restorative myofascial release and stress decompression massage.", "Therapy", 60, 10, 15, 120.00, "#F59E0B"),
        ("srv-005", biz_id, "Laser Skin Rejuvenation", "Advanced non-invasive resurfacing treatment for cellular rejuvenation.", "Dermatology", 45, 10, 15, 195.00, "#EC4899"),
        ("srv-006", biz_id, "Comprehensive Wellness Intake", "Holistic lifestyle and preventive medicine review.", "Wellness", 30, 5, 5, 95.00, "#06B6D4"),
    ]

    for s in services_data:
        cursor.execute("INSERT INTO services (id, business_id, name, description, category, duration_minutes, buffer_before_minutes, buffer_after_minutes, price, color_hex, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)", (*s, now_iso))

    # Standard working hours: Mon-Fri 09:00 - 17:00, lunch break 12:00 - 13:00
    default_hours = {
        "monday": [{"start": "09:00", "end": "12:00"}, {"start": "13:00", "end": "17:00"}],
        "tuesday": [{"start": "09:00", "end": "12:00"}, {"start": "13:00", "end": "17:00"}],
        "wednesday": [{"start": "09:00", "end": "12:00"}, {"start": "13:00", "end": "17:00"}],
        "thursday": [{"start": "09:00", "end": "12:00"}, {"start": "13:00", "end": "17:00"}],
        "friday": [{"start": "09:00", "end": "12:00"}, {"start": "13:00", "end": "16:00"}],
        "saturday": [{"start": "10:00", "end": "14:00"}],
        "sunday": []
    }

    staff_data = [
        ("stf-001", biz_id, "usr-staff-001", "Dr. Aris Thorne", "aris@aurawellness.com", "+1 (555) 111-2222", "Senior Cardiologist", "#4F46E5", json.dumps(default_hours), "America/New_York"),
        ("stf-002", biz_id, "usr-staff-002", "Dr. Sarah Lin", "sarah@aurawellness.com", "+1 (555) 222-3333", "Chief Neurologist", "#06B6D4", json.dumps(default_hours), "America/New_York"),
        ("stf-003", biz_id, "usr-staff-003", "Elena Rostova", "elena@aurawellness.com", "+1 (555) 333-4444", "Licensed Physical & Massage Therapist", "#10B981", json.dumps(default_hours), "America/New_York"),
        ("stf-004", biz_id, "usr-staff-004", "Marcus Vance", "marcus@aurawellness.com", "+1 (555) 444-5555", "Dermatology & Laser Specialist", "#EC4899", json.dumps(default_hours), "America/New_York"),
    ]

    for stf in staff_data:
        cursor.execute("INSERT INTO staff (id, business_id, user_id, name, email, phone, role_title, avatar_color, working_hours_json, timezone, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)", (*stf, now_iso))

    # Map staff to services
    staff_service_mappings = [
        ("stf-001", "srv-001"),
        ("stf-001", "srv-006"),
        ("stf-002", "srv-003"),
        ("stf-002", "srv-006"),
        ("stf-003", "srv-002"),
        ("stf-003", "srv-004"),
        ("stf-004", "srv-005"),
        ("stf-004", "srv-006"),
    ]

    for sm in staff_service_mappings:
        cursor.execute("INSERT INTO staff_services (staff_id, service_id) VALUES (?, ?)", sm)

    # Generate sample realistic appointments for current week
    today = datetime.utcnow().date()
    # Find Monday of this week
    monday = today - timedelta(days=today.weekday())

    def make_iso(dt_date, time_str):
        h, m = map(int, time_str.split(":"))
        return datetime(dt_date.year, dt_date.month, dt_date.day, h, m).isoformat() + "Z"

    appointments_seed = [
        ("apt-001", biz_id, "srv-002", "stf-003", "usr-cust-001", "James Wilson", "james.wilson@example.com", "+1 555-777-8888",
         make_iso(today, "09:30"), make_iso(today, "10:30"), "confirmed", 140.00, "America/New_York", "Follow-up after rotator cuff exercise.", "Patient doing great.", None),
        ("apt-002", biz_id, "srv-003", "stf-002", "usr-cust-002", "Emily Chen", "emily.chen@example.com", "+1 555-888-9999",
         make_iso(today, "10:15"), make_iso(today, "11:15"), "pending", 280.00, "America/New_York", "Experiencing recurrent migraine headaches.", "Awaiting insurance pre-approval.", None),
        ("apt-003", biz_id, "srv-001", "stf-001", None, "Marcus Thorne", "marcus.t@example.com", "+1 555-432-1098",
         make_iso(today, "11:00"), make_iso(today, "11:45"), "confirmed", 220.00, "America/New_York", "Annual post-op cardiovascular review.", None, None),
        ("apt-004", biz_id, "srv-004", "stf-003", None, "Sarah Jenkins", "sarah.j@example.com", "+1 555-987-6543",
         make_iso(today, "13:30"), make_iso(today, "14:30"), "confirmed", 120.00, "America/New_York", "Lower back tension relief.", None, None),
        ("apt-005", biz_id, "srv-005", "stf-004", None, "David K.", "david.k@example.com", "+1 555-654-3210",
         make_iso(today, "14:00"), make_iso(today, "14:45"), "confirmed", 195.00, "America/New_York", "Session 2 of 4 skin treatments.", None, None),
        ("apt-006", biz_id, "srv-006", "stf-001", None, "Rachel Green", "rachel.g@example.com", "+1 555-123-9988",
         make_iso(today + timedelta(days=1), "10:00"), make_iso(today + timedelta(days=1), "10:30"), "confirmed", 95.00, "America/New_York", "New patient introductory checkup.", None, None),
        ("apt-007", biz_id, "srv-001", "stf-001", None, "Robert Vance", "robert.v@example.com", "+1 555-222-7766",
         make_iso(today + timedelta(days=1), "14:00"), make_iso(today + timedelta(days=1), "14:45"), "confirmed", 220.00, "America/New_York", "EKG follow-up.", None, None),
        ("apt-008", biz_id, "srv-002", "stf-003", None, "Sophia Taylor", "sophia.t@example.com", "+1 555-333-8899",
         make_iso(today - timedelta(days=1), "09:00"), make_iso(today - timedelta(days=1), "10:00"), "completed", 140.00, "America/New_York", "Spine recovery therapy.", "Completed successfully.", None),
        ("apt-009", biz_id, "srv-004", "stf-003", None, "Michael Scott", "michael.s@example.com", "+1 555-444-1122",
         make_iso(today - timedelta(days=1), "11:00"), make_iso(today - timedelta(days=1), "12:00"), "completed", 120.00, "America/New_York", "Neck decompression massage.", "Completed.", None),
        ("apt-010", biz_id, "srv-005", "stf-004", None, "Laura Croft", "laura.c@example.com", "+1 555-555-2233",
         make_iso(today - timedelta(days=2), "15:00"), make_iso(today - timedelta(days=2), "15:45"), "cancelled", 195.00, "America/New_York", "Skin treatment.", None, "Client had personal emergency."),
    ]

    for apt in appointments_seed:
        cursor.execute("""
        INSERT INTO appointments (id, business_id, service_id, staff_id, customer_id, customer_name, customer_email, customer_phone, start_time, end_time, status, total_price, timezone, customer_notes, internal_notes, cancellation_reason, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (apt[0], apt[1], apt[2], apt[3], apt[4], apt[5], apt[6], apt[7], apt[8], apt[9], apt[10], apt[11], apt[12], apt[13], apt[14], apt[15], now_iso, now_iso))

    # Notifications seed
    notifications_seed = [
        ("notif-001", biz_id, "apt-001", "james.wilson@example.com", "James Wilson", "email", "booking_confirmed", "Booking Confirmed: Physiotherapy Session", "Your booking on " + today.strftime('%b %d, %Y') + " at 09:30 AM with Elena Rostova is confirmed.", "sent", now_iso),
        ("notif-002", biz_id, "apt-002", "emily.chen@example.com", "Emily Chen", "email", "booking_pending", "Booking Received: Neurology Initial Evaluation", "Your booking request on " + today.strftime('%b %d, %Y') + " at 10:15 AM with Dr. Sarah Lin is received and pending confirmation.", "sent", now_iso),
        ("notif-003", biz_id, "apt-003", "marcus.t@example.com", "Marcus Thorne", "email", "booking_confirmed", "Booking Confirmed: Cardiology Consultation", "Your appointment with Dr. Aris Thorne is scheduled for today at 11:00 AM.", "sent", now_iso),
    ]

    for n in notifications_seed:
        cursor.execute("INSERT INTO notifications (id, business_id, appointment_id, recipient_email, recipient_name, channel, event_type, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", n)

    conn.commit()


if __name__ == "__main__":
    init_db()
    print("Database initialized and verified successfully.")
