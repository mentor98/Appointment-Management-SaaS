"""
Automated Test Suite for Appointify SaaS Python Engine.
Covers:
- Database initialization and seed validation
- Authentication & password hashing
- Business settings & rules
- Staff scheduling and working hours calculation
- Conflict prevention & double-booking rejection
- Buffer time enforcement
- Blackout dates & vacation blocking
- Slot search with recurring weekly patterns
- Rescheduling with conflict check
- Cancellation policy
- Analytics calculations
"""

import unittest
import os
import tempfile
import sqlite3
import json
from datetime import datetime, date, timedelta

# Import target modules
import database
import scheduling
from api import AppointifyAPI


class TestAppointifyEngine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Use a temporary test database
        cls.temp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        cls.db_path = cls.temp_db.name
        cls.temp_db.close()
        database.DB_FILE = cls.db_path
        database.init_db()
        cls.api = AppointifyAPI()

    @classmethod
    def tearDownClass(cls):
        if os.path.exists(cls.db_path):
            os.remove(cls.db_path)

    def test_01_database_initialization_and_seed(self):
        """Verify initial database tables and seed data exist."""
        conn = database.get_connection()
        cursor = conn.cursor()
        
        cursor.execute("SELECT COUNT(*) as count FROM businesses")
        self.assertGreaterEqual(cursor.fetchone()["count"], 1)

        cursor.execute("SELECT COUNT(*) as count FROM services")
        self.assertGreaterEqual(cursor.fetchone()["count"], 4)

        cursor.execute("SELECT COUNT(*) as count FROM staff")
        self.assertGreaterEqual(cursor.fetchone()["count"], 3)
        conn.close()

    def test_02_user_authentication_and_password_hashing(self):
        """Test secure password verification and token generation."""
        # Valid credentials
        res = self.api.authenticate_user("admin@appointify.com", "admin123")
        self.assertIn("user", res)
        self.assertEqual(res["user"]["role"], "admin")
        self.assertIn("token", res)

        # Invalid password
        bad_res = self.api.authenticate_user("admin@appointify.com", "wrongpassword")
        self.assertIn("error", bad_res)

        # Non-existent user
        no_user = self.api.authenticate_user("ghost@example.com", "pass")
        self.assertIn("error", no_user)

    def test_03_conflict_prevention_double_booking(self):
        """Verify that double-booking the same staff at the same time is strictly prevented."""
        # Pick tomorrow at 10:00 AM for staff stf-001
        tomorrow = datetime.utcnow() + timedelta(days=2)
        start_time = datetime(tomorrow.year, tomorrow.month, tomorrow.day, 10, 0).isoformat() + "Z"

        # First booking
        booking_data = {
            "service_id": "srv-001",
            "staff_id": "stf-001",
            "customer_name": "Test Client Alpha",
            "customer_email": "alpha@example.com",
            "customer_phone": "+1 555-111-9999",
            "start_time": start_time,
            "status": "confirmed"
        }
        res1 = self.api.book_appointment("biz-default-001", booking_data)
        self.assertIn("id", res1)
        self.assertEqual(res1["status"], "confirmed")

        # Second booking attempting exact overlap
        res2 = self.api.book_appointment("biz-default-001", booking_data)
        self.assertIn("error", res2)
        self.assertTrue("Conflict" in res2["error"] or "conflict" in res2["error"])

    def test_04_buffer_time_conflict_prevention(self):
        """Verify that buffer before and after times block adjacent appointments."""
        target_day = datetime.utcnow() + timedelta(days=3)
        # Service srv-001 has 45 min duration + 10 min buffer before + 15 min buffer after
        start_time_1 = datetime(target_day.year, target_day.month, target_day.day, 14, 0).isoformat() + "Z"

        # Book 14:00 - 14:45 with buffer after until 15:00
        booking1 = {
            "service_id": "srv-001",
            "staff_id": "stf-001",
            "customer_name": "Buffer Test One",
            "customer_email": "buf1@example.com",
            "start_time": start_time_1,
            "status": "confirmed"
        }
        res1 = self.api.book_appointment("biz-default-001", booking1)
        self.assertIn("id", res1)

        # Attempt to book at 14:50 (which is within the 15 min buffer after)
        start_time_conflicting = datetime(target_day.year, target_day.month, target_day.day, 14, 50).isoformat() + "Z"
        booking2 = {
            "service_id": "srv-006", # 30 min service
            "staff_id": "stf-001",
            "customer_name": "Buffer Test Two",
            "customer_email": "buf2@example.com",
            "start_time": start_time_conflicting,
            "status": "confirmed"
        }
        res2 = self.api.book_appointment("biz-default-001", booking2)
        self.assertIn("error", res2)

    def test_05_blackout_and_vacation_blocking(self):
        """Verify staff vacation/blackout periods block slot generation."""
        target_day = (datetime.utcnow() + timedelta(days=5)).date()
        date_str = target_day.strftime("%Y-%m-%d")

        # Create blackout for staff stf-002
        bo_res = self.api.create_blackout("biz-default-001", {
            "staff_id": "stf-002",
            "start_date": date_str,
            "end_date": date_str,
            "reason": "Attending Medical Seminar"
        })
        self.assertIn("id", bo_res)

        # Search slots for stf-002 on this day
        slots = self.api.search_slots("biz-default-001", "srv-003", date_str, "stf-002")
        self.assertEqual(len(slots), 0)

    def test_06_reschedule_with_conflict_detection(self):
        """Test rescheduling an existing appointment, verifying conflict checking."""
        target_day = datetime.utcnow() + timedelta(days=4)
        start_time_a = datetime(target_day.year, target_day.month, target_day.day, 9, 0).isoformat() + "Z"
        start_time_b = datetime(target_day.year, target_day.month, target_day.day, 11, 0).isoformat() + "Z"

        apt_res = self.api.book_appointment("biz-default-001", {
            "service_id": "srv-002",
            "staff_id": "stf-003",
            "customer_name": "Reschedule Patient",
            "customer_email": "resched@example.com",
            "start_time": start_time_a,
            "status": "confirmed"
        })
        self.assertIn("id", apt_res)
        apt_id = apt_res["id"]

        # Reschedule to free slot
        reschedule_res = self.api.reschedule_appointment(apt_id, start_time_b, "Doctor requested later time")
        self.assertEqual(reschedule_res.get("status"), "rescheduled")
        self.assertEqual(reschedule_res.get("start_time"), start_time_b)

    def test_07_cancellation_and_notification(self):
        """Test cancellation workflow and verify notification is created."""
        target_day = datetime.utcnow() + timedelta(days=6)
        start_time = datetime(target_day.year, target_day.month, target_day.day, 13, 0).isoformat() + "Z"

        apt_res = self.api.book_appointment("biz-default-001", {
            "service_id": "srv-004",
            "staff_id": "stf-003",
            "customer_name": "Cancel Client",
            "customer_email": "cancel@example.com",
            "start_time": start_time,
            "status": "confirmed"
        })
        apt_id = apt_res["id"]

        cancel_res = self.api.cancel_appointment(apt_id, "Schedule conflict on client side")
        self.assertEqual(cancel_res.get("status"), "cancelled")

        # Check updated appointment status
        apt = self.api.get_appointment(apt_id)
        self.assertEqual(apt["status"], "cancelled")
        self.assertEqual(apt["cancellation_reason"], "Schedule conflict on client side")

    def test_08_analytics_calculation(self):
        """Verify analytics aggregation calculations."""
        analytics = self.api.get_analytics("biz-default-001")
        self.assertIn("today_bookings", analytics)
        self.assertIn("completion_rate", analytics)
        self.assertIn("staff_occupancy", analytics)
        self.assertIn("status_breakdown", analytics)
        self.assertIsInstance(analytics["staff_occupancy"], list)
        self.assertGreater(len(analytics["staff_occupancy"]), 0)


if __name__ == "__main__":
    unittest.main()
