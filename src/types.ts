export type UserRole = "admin" | "owner" | "staff" | "customer" | "public";

export interface User {
  id: string;
  business_id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  timezone?: string;
}

export interface BusinessSettings {
  allow_reschedule?: boolean;
  require_phone?: boolean;
  send_reminders?: boolean;
  [key: string]: any;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  description: string;
  timezone: string;
  email: string;
  phone: string;
  currency: string;
  min_notice_hours: number;
  max_advance_days: number;
  cancellation_cutoff_hours: number;
  slot_interval_minutes: number;
  settings?: BusinessSettings;
  created_at?: string;
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  description: string;
  category: string;
  duration_minutes: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  price: number;
  color_hex: string;
  is_active: number | boolean;
  staff_ids?: string[];
  created_at?: string;
}

export interface WorkingShift {
  start: string;
  end: string;
}

export interface WeeklySchedule {
  monday: WorkingShift[];
  tuesday: WorkingShift[];
  wednesday: WorkingShift[];
  thursday: WorkingShift[];
  friday: WorkingShift[];
  saturday: WorkingShift[];
  sunday: WorkingShift[];
}

export interface Staff {
  id: string;
  business_id: string;
  user_id?: string;
  name: string;
  email: string;
  phone: string;
  role_title: string;
  avatar_color: string;
  services?: Service[];
  working_hours?: WeeklySchedule;
  working_hours_json?: string;
  timezone: string;
  is_active: number | boolean;
  service_ids?: string[];
  created_at?: string;
}

export interface AvailableSlot {
  start_time: string;
  end_time: string;
  staff_id: string;
  staff_name: string;
  available: boolean;
}

export interface TimeSlot {
  start_time: string;
  end_time: string;
  display_time: string;
  staff_id: string;
  staff_name: string;
  staff_role: string;
  service_id: string;
  service_name: string;
  duration_minutes: number;
  price: number;
}

export type AppointmentStatus = "confirmed" | "pending" | "completed" | "cancelled" | "rescheduled";

export interface Appointment {
  id: string;
  business_id: string;
  service_id: string;
  staff_id: string;
  customer_id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  total_price: number;
  timezone: string;
  customer_notes?: string;
  internal_notes?: string;
  cancellation_reason?: string;
  created_at?: string;
  updated_at?: string;
  service_name?: string;
  service_category?: string;
  service_duration?: number;
  service_color?: string;
  staff_name?: string;
  staff_role?: string;
  staff_avatar_color?: string;
}

export interface BlackoutDate {
  id: string;
  business_id: string;
  staff_id?: string;
  staff_name?: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface Customer {
  id: string;
  business_id: string;
  name: string;
  email: string;
  phone?: string;
  timezone?: string;
  notes?: string;
  created_at?: string;
}

export interface CustomerSummary {
  email: string;
  name: string;
  phone: string;
  total_bookings: number;
  completed_bookings: number;
  cancelled_bookings: number;
  total_spend: number;
  last_booking_date: string;
}

export interface StaffOccupancy {
  staff_id: string;
  name: string;
  role_title: string;
  avatar_color: string;
  appointments_count: number;
  occupancy_rate: number;
  revenue: number;
}

export interface AnalyticsData {
  today_bookings: number;
  today_revenue: number;
  month_revenue: number;
  month_bookings: number;
  total_customers: number;
  completion_rate: number;
  staff_occupancy: StaffOccupancy[];
  status_breakdown: Record<string, number>;
}

export interface NotificationLog {
  id: string;
  business_id?: string;
  appointment_id?: string;
  recipient?: string;
  recipient_email?: string;
  recipient_name?: string;
  channel: string;
  event_type: string;
  subject: string;
  body?: string;
  message?: string;
  status: string;
  created_at: string;
}

export interface TestSuiteResult {
  success: boolean;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  duration_seconds: number;
  output_log?: string;
  test_details?: Array<{ test: string; status: string; log?: string }>;
}

export interface TestResultReport {
  success: boolean;
  tests_run: number;
  failures: number;
  errors: number;
  logs: string;
  details: Array<{ test: string; issue: string; traceback: string }>;
}
