import {
  Business,
  Service,
  Staff,
  Appointment,
  TimeSlot,
  BlackoutDate,
  NotificationLog,
  AnalyticsData,
  CustomerSummary,
  TestResultReport,
} from "./types";

const BASE_URL = "/api";

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  // System & Health
  getHealth: () => request<{ status: string; backend: string; database: string; latency_ms: number; business_name: string }>("/health"),
  runTests: () => request<TestResultReport>("/tests/run", { method: "POST" }),

  // Business
  getBusiness: (businessId?: string) => request<Business>(`/business${businessId ? `?business_id=${businessId}` : ""}`),
  updateBusiness: (data: Partial<Business>) => request<Business>("/business", { method: "PUT", body: JSON.stringify(data) }),

  // Analytics
  getAnalytics: (businessId?: string) => request<AnalyticsData>(`/analytics${businessId ? `?business_id=${businessId}` : ""}`),

  // Services
  getServices: (activeOnly = false, businessId?: string) =>
    request<Service[]>(`/services?active_only=${activeOnly}${businessId ? `&business_id=${businessId}` : ""}`),
  createService: (data: Partial<Service>) => request<{ id: string; status: string }>("/services", { method: "POST", body: JSON.stringify(data) }),
  updateService: (id: string, data: Partial<Service>) => request<{ id: string; status: string }>(`/services/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteService: (id: string) => request<{ id: string; status: string }>(`/services/${id}`, { method: "DELETE" }),

  // Staff
  getStaff: (businessId?: string) => request<Staff[]>(`/staff${businessId ? `?business_id=${businessId}` : ""}`),
  createStaff: (data: Partial<Staff>) => request<{ id: string; status: string }>("/staff", { method: "POST", body: JSON.stringify(data) }),
  updateStaff: (id: string, data: Partial<Staff>) => request<{ id: string; status: string }>(`/staff/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  // Availability Slots
  getAvailableSlots: (serviceId: string, date: string, staffId?: string, businessId?: string) => {
    let url = `/availability/slots?service_id=${serviceId}&date=${date}`;
    if (staffId) url += `&staff_id=${staffId}`;
    if (businessId) url += `&business_id=${businessId}`;
    return request<TimeSlot[]>(url);
  },

  // Appointments
  getAppointments: (filters: { status?: string; staffId?: string; date?: string; businessId?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.append("status", filters.status);
    if (filters.staffId) params.append("staff_id", filters.staffId);
    if (filters.date) params.append("date", filters.date);
    if (filters.businessId) params.append("business_id", filters.businessId);
    return request<Appointment[]>(`/appointments?${params.toString()}`);
  },
  getAppointment: (id: string) => request<Appointment>(`/appointments/${id}`),
  bookAppointment: (data: {
    service_id: string;
    staff_id: string;
    start_time: string;
    customer_name: string;
    customer_email: string;
    customer_phone?: string;
    customer_notes?: string;
    timezone?: string;
    business_id?: string;
  }) => request<Appointment>("/appointments", { method: "POST", body: JSON.stringify(data) }),
  rescheduleAppointment: (id: string, newStartTime: string, reason?: string) =>
    request<{ id: string; status: string; start_time: string; end_time: string }>(`/appointments/${id}/reschedule`, {
      method: "POST",
      body: JSON.stringify({ new_start_time: newStartTime, reason }),
    }),
  cancelAppointment: (id: string, reason?: string) =>
    request<{ id: string; status: string; cancellation_reason: string }>(`/appointments/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  updateAppointmentStatus: (id: string, status: string, internalNotes?: string) =>
    request<{ id: string; status: string }>(`/appointments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, internal_notes: internalNotes }),
    }),
  updateAppointment: (id: string, data: { status?: string; internal_notes?: string }) =>
    request<{ id: string; status: string }>(`/appointments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  // Blackout Dates
  getBlackouts: (businessId?: string) => request<BlackoutDate[]>(`/blackouts${businessId ? `?business_id=${businessId}` : ""}`),
  createBlackout: (data: { staff_id?: string; start_date: string; end_date: string; reason?: string; business_id?: string }) =>
    request<{ id: string; status: string }>("/blackouts", { method: "POST", body: JSON.stringify(data) }),
  deleteBlackout: (id: string) => request<{ id: string; status: string }>(`/blackouts/${id}`, { method: "DELETE" }),

  // Notifications
  getNotifications: (businessId?: string) => request<NotificationLog[]>(`/notifications${businessId ? `?business_id=${businessId}` : ""}`),

  // Customers
  getCustomers: (businessId?: string) => request<CustomerSummary[]>(`/customers${businessId ? `?business_id=${businessId}` : ""}`),
};
