# Appointify — Multi-User Appointment Booking SaaS Platform

**Appointify** is a multi-tenant, high-performance appointment booking and scheduling SaaS platform. It combines a Python business logic core (providing deterministic conflict prevention, recurring availability math, and automated unit testing) with a modern, responsive React/TypeScript frontend styled with Tailwind CSS in accordance with the **Professional Polish** design specification.

---

## 🌟 Key Features

### 1. Business Profile & Multi-Tenant Rules
- Configure clinic / business metadata: title, contact information, primary timezone.
- Granular appointment rules:
  - **Minimum Advance Notice** (e.g., 2 hours).
  - **Maximum Advance Booking Window** (e.g., 60 days).
  - **Cancellation Cutoff Window** (e.g., 24 hours).
  - **Custom Slot Interval Grid** (15, 30, 45, or 60 minutes).

### 2. Service & Treatment Catalog
- Define services with categorization, duration in minutes, and price.
- **Pre- and Post-Appointment Buffers**: Automatically ensures buffer gaps between appointments to prevent practitioner burnout and overlap.
- Staff-to-service mapping and custom color identifiers.

### 3. Staff & Practitioner Management
- Multi-staff directory with profile avatars, contact info, and role titles.
- **Recurring Weekly Shifts**: Configure distinct working intervals (e.g., Mon–Fri 09:00–17:00, Sat 10:00–14:00).
- **Time-Off & Blackout Dates**: Block vacations and leaves that automatically prevent slot generation during those periods.

### 4. Real-Time Slot Calculation & Conflict Prevention Engine
- Dynamic Python algorithm (`backend/scheduling.py`) calculates available booking slots on the fly.
- Handles timezones, business working hours, staff shifts, existing bookings, buffer periods, and blackout leaves.
- Zero double-booking guarantee backed by SQLite atomic transactions.

### 5. Multi-Step Customer Self-Service Booking Portal
- **Step 1**: Choose service from categorized catalog.
- **Step 2**: Select specialist or "Any Available Specialist".
- **Step 3**: Pick calendar date & select live time slot.
- **Step 4**: Enter patient details, email, phone, and notes.
- **Step 5**: Instant confirmation with booking reference ID and `.ics` iCalendar download for Google/Apple Calendar.

### 6. Interactive Calendar & Appointment Lifecycle
- Day and Week views with status filters (Confirmed, Pending, Completed, Cancelled).
- Reschedule, cancel with cancellation reasons, or change appointment status directly.

### 7. Automated Notification & Dispatch Logs
- Audit trail for transactional emails and SMS reminders (Confirmation, Rescheduled, Cancelled).

### 8. Analytics Dashboard & Role-Based Permissions
- Real-time KPIs: Today's Bookings, Total Customers, Completion Rate, Monthly Revenue.
- Staff capacity meters (% load).
- Perspective Switcher: **Admin**, **Business Owner**, **Staff Member**, **Customer**, and **Public Guest**.

### 9. Dark Mode & Professional Polish Theme
- High-contrast slate neutrals (`#0F172A`, `#1E293B`, `#F8FAFC`).
- Indigo accents (`#4F46E5`), emerald status indicators, and clean typography.

### 10. Automated Python Test Suite
- Built-in `unittest` suite (`backend/test_suite.py`) testing schema persistence, buffer enforcement, conflict locking, and analytics.
- Runnable directly from the UI or via CLI: `python3 backend/cli.py run_tests`.

---

## 🏗️ Architecture & Technology Stack

```
┌─────────────────────────────────────────────────────────────────┐
│                      Client Layer (React + TS)                  │
│       Tailwind CSS (Professional Polish) • Lucide Icons        │
└────────────────────────────────┬────────────────────────────────┘
                                 │ HTTP REST API
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Server Gateway (Node/Express)                 │
│         Express Middleware • Route Proxy • CLI Dispatcher       │
└────────────────────────────────┬────────────────────────────────┘
                                 │ Subprocess JSON IPC
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Python Core Engine (Python 3)                 │
│   • scheduling.py: Conflict detection & slot generator          │
│   • database.py: SQLite schema, indexes & seeding               │
│   • api.py: Business logic controller                           │
│   • test_suite.py: Automated regression tests                   │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Relational Storage (SQLite3)                   │
│          businesses • staff • services • appointments           │
│           staff_working_hours • staff_blackout_dates            │
│                 customers • notification_logs                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🗄️ Database Schema

SQLite schema definition (`backend/database.py`):

1. `businesses`: `id`, `name`, `email`, `phone`, `timezone`, `slot_interval_minutes`, `min_notice_hours`, `max_advance_days`, `cancellation_cutoff_hours`.
2. `staff`: `id`, `business_id`, `name`, `email`, `phone`, `role_title`, `avatar_color`, `is_active`.
3. `services`: `id`, `business_id`, `name`, `category`, `description`, `duration_minutes`, `buffer_before_minutes`, `buffer_after_minutes`, `price`, `color_hex`, `is_active`.
4. `staff_services`: `staff_id`, `service_id` (Many-to-Many mapping).
5. `staff_working_hours`: `id`, `staff_id`, `day_of_week` (0=Mon, 6=Sun), `start_time`, `end_time`.
6. `staff_blackout_dates`: `id`, `staff_id`, `start_date`, `end_date`, `reason`.
7. `appointments`: `id`, `business_id`, `service_id`, `staff_id`, `customer_name`, `customer_email`, `customer_phone`, `start_time`, `end_time`, `status`, `total_price`, `customer_notes`, `cancellation_reason`.
8. `customers`: `id`, `business_id`, `name`, `email`, `phone`, `timezone`, `notes`.
9. `notification_logs`: `id`, `appointment_id`, `recipient`, `channel`, `event_type`, `subject`, `body`, `status`, `created_at`.

---

## 🚀 Getting Started & Local Development

### Prerequisites
- Node.js 18+
- Python 3.9+

### Installation & Run

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Initialize SQLite Database & Seed Data**:
   ```bash
   python3 backend/cli.py seed
   ```

3. **Run Automated Test Suite**:
   ```bash
   python3 backend/cli.py run_tests
   ```

4. **Start Development Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

5. **Production Build**:
   ```bash
   npm run build
   npm start
   ```

---

## 🔌 REST API Documentation

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/business` | Returns business profile & scheduling rules |
| `PUT` | `/api/business` | Updates clinic metadata & booking constraints |
| `GET` | `/api/services` | Lists all active services and buffer times |
| `POST` | `/api/services` | Creates a new service offering |
| `PUT` | `/api/services/:id` | Updates an existing service |
| `DELETE` | `/api/services/:id` | Removes a service |
| `GET` | `/api/staff` | Returns all staff members and shifts |
| `POST` | `/api/staff` | Creates a new practitioner profile |
| `PUT` | `/api/staff/:id` | Updates staff profile and working hours |
| `GET` | `/api/slots/available` | Computes available time slots for a given date & service |
| `GET` | `/api/appointments` | Lists appointments with status and filters |
| `POST` | `/api/appointments/book` | Books a verified appointment with zero-conflict locking |
| `POST` | `/api/appointments/:id/reschedule` | Reschedules appointment to new date/time |
| `POST` | `/api/appointments/:id/cancel` | Cancels appointment and logs cancellation reason |
| `GET` | `/api/analytics` | Returns occupancy, revenue, and booking KPIs |
| `GET` | `/api/customers` | Returns CRM customer directory |
| `GET` | `/api/notifications` | Returns notification audit trail |
| `POST` | `/api/tests/run` | Executes the Python test runner |

---

## 🧪 Automated Testing

The backend includes a comprehensive test suite executed via Python's standard `unittest`:

```bash
python3 backend/test_suite.py
```

**Test Coverage:**
- `test_01_sqlite_schema_initialized`: Verifies table definitions and foreign keys.
- `test_02_working_hours_slots_generation`: Verifies shift-based slot generation.
- `test_03_booking_creation_and_persistence`: Tests transactional appointment insertion.
- `test_04_conflict_prevention_double_booking`: Validates rejection of double-bookings.
- `test_05_buffer_times_enforcement`: Tests post-appointment buffer intervals.
- `test_06_blackout_vacation_blocking`: Validates vacation leaves blocking slot availability.
- `test_07_cancellation_and_slot_release`: Tests slot reopening upon cancellation.
- `test_08_analytics_calculation`: Tests revenue, occupancy, and completion rate calculations.

---

## 📄 License
MIT License. Built for production-ready SaaS deployment.
