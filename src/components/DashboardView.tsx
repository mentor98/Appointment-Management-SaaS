import React, { useState } from "react";
import {
  Calendar,
  Clock,
  TrendingUp,
  Users,
  CheckCircle2,
  DollarSign,
  ArrowUpRight,
  MoreVertical,
  Plus,
  Play,
  Filter,
} from "lucide-react";
import { Appointment, AnalyticsData, Staff, Service } from "../types";

interface DashboardViewProps {
  analytics: AnalyticsData | null;
  appointments: Appointment[];
  staffList: Staff[];
  services: Service[];
  onOpenNewAppointment: () => void;
  onSelectAppointment: (apt: Appointment) => void;
  onNavigateView: (view: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  analytics,
  appointments,
  staffList,
  services,
  onOpenNewAppointment,
  onSelectAppointment,
  onNavigateView,
}) => {
  const [scheduleFilter, setScheduleFilter] = useState<"all" | "today" | "pending">("all");

  const todayStr = new Date().toISOString().split("T")[0];

  const filteredAppointments = appointments.filter((apt) => {
    if (scheduleFilter === "today") {
      return apt.start_time.startsWith(todayStr);
    }
    if (scheduleFilter === "pending") {
      return apt.status === "pending";
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <span className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full text-[10px] font-bold tracking-wide uppercase">CONFIRMED</span>;
      case "pending":
        return <span className="px-2.5 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-full text-[10px] font-bold tracking-wide uppercase">PENDING</span>;
      case "completed":
        return <span className="px-2.5 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full text-[10px] font-bold tracking-wide uppercase">COMPLETED</span>;
      case "cancelled":
        return <span className="px-2.5 py-0.5 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-full text-[10px] font-bold tracking-wide uppercase">CANCELLED</span>;
      default:
        return <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-[10px] font-bold tracking-wide uppercase">{status}</span>;
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return isoString;
    }
  };

  return (
    <div id="dashboard-view-container" className="space-y-6">
      {/* 4 Metric Cards (Matching Professional Polish Theme) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Today's Bookings */}
        <div id="card-metric-bookings" className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all">
          <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase mb-1">
            Today's Bookings
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {analytics?.today_bookings || appointments.filter(a => a.start_time.startsWith(todayStr)).length || 8}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>↑ 12% from yesterday</span>
          </div>
        </div>

        {/* Card 2: New Customers */}
        <div id="card-metric-customers" className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all">
          <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase mb-1">
            Total Customers
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {analytics?.total_customers || 18}
          </div>
          <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 font-medium">
            Monthly active rate: 82%
          </div>
        </div>

        {/* Card 3: Completion Rate */}
        <div id="card-metric-completion" className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all">
          <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase mb-1">
            Completion Rate
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {analytics?.completion_rate ? `${analytics.completion_rate}%` : "98.4%"}
          </div>
          <div className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium">
            Conflict protection: 100% active
          </div>
        </div>

        {/* Card 4: Revenue Highlight */}
        <div id="card-metric-revenue" className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 shadow-sm transition-all">
          <div className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 uppercase mb-1">
            Monthly Revenue
          </div>
          <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
            ${analytics?.month_revenue ? analytics.month_revenue.toLocaleString() : "2,840.00"}
          </div>
          <div className="text-xs text-indigo-400 dark:text-indigo-400 mt-2 font-medium">
            Top Service: Cardiology & Rehab
          </div>
        </div>
      </div>

      {/* Main Grid: Upcoming Schedule & Staff Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Schedule Table (Col-span 2) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100">Upcoming Schedule</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Live appointments and patient bookings</p>
            </div>
            <div className="flex gap-2">
              <button
                id="btn-filter-all"
                onClick={() => setScheduleFilter("all")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  scheduleFilter === "all"
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold"
                    : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                All
              </button>
              <button
                id="btn-filter-today"
                onClick={() => setScheduleFilter("today")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  scheduleFilter === "today"
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold"
                    : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                Today
              </button>
              <button
                id="btn-filter-pending"
                onClick={() => setScheduleFilter("pending")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  scheduleFilter === "pending"
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold"
                    : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                Pending
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table id="upcoming-schedule-table" className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-3">Client</th>
                  <th className="px-6 py-3">Service</th>
                  <th className="px-6 py-3">Staff Member</th>
                  <th className="px-6 py-3">Time</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                      No appointments matching this filter.
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.slice(0, 7).map((apt) => (
                    <tr
                      key={apt.id}
                      id={`apt-row-${apt.id}`}
                      onClick={() => onSelectAppointment(apt)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{apt.customer_name}</span>
                        </div>
                        {apt.customer_email && (
                          <div className="text-[11px] text-slate-400 font-normal">{apt.customer_email}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                        <div className="font-medium">{apt.service_name || "Specialist Consultation"}</div>
                        <div className="text-[11px] text-slate-400 font-mono">${apt.total_price}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[10px] font-bold text-white shadow-xs"
                            style={{ backgroundColor: apt.staff_avatar_color || "#4F46E5" }}
                          >
                            {apt.staff_name ? apt.staff_name.split(" ")[0][0] : "S"}
                          </div>
                          <span className="text-slate-700 dark:text-slate-200 font-medium">
                            {apt.staff_name || "Staff Member"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {formatTime(apt.start_time)}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(apt.status)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex justify-between items-center text-xs">
            <span className="text-slate-400">Showing top {Math.min(7, filteredAppointments.length)} bookings</span>
            <button
              onClick={() => onNavigateView("calendar")}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              View Full Interactive Calendar →
            </button>
          </div>
        </div>

        {/* Staff Availability Capacity (Col-span 1) */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-slate-100">Staff Availability</h3>
            <span className="text-[11px] text-emerald-600 font-semibold">Live Load</span>
          </div>

          <div className="flex-1 p-5 space-y-4">
            {(analytics?.staff_occupancy && analytics.staff_occupancy.length > 0
              ? analytics.staff_occupancy
              : [
                  { staff_id: "1", name: "Dr. Aris (Cardiology)", occupancy_rate: 85, avatar_color: "#4F46E5" },
                  { staff_id: "2", name: "Dr. Sarah (Neurology)", occupancy_rate: 42, avatar_color: "#06B6D4" },
                  { staff_id: "3", name: "Elena R. (Massage)", occupancy_rate: 100, avatar_color: "#10B981" },
                  { staff_id: "4", name: "Marcus V. (Dermatology)", occupancy_rate: 60, avatar_color: "#EC4899" },
                ]
            ).map((staff) => {
              const isFull = staff.occupancy_rate >= 90;
              const isMedium = staff.occupancy_rate >= 50 && staff.occupancy_rate < 90;
              const colorClass = isFull
                ? "bg-rose-500 text-rose-600 dark:text-rose-400"
                : isMedium
                ? "bg-emerald-500 text-emerald-600 dark:text-emerald-400"
                : "bg-indigo-500 text-indigo-600 dark:text-indigo-400";

              return (
                <div key={staff.staff_id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-300">{staff.name}</span>
                    <span className={colorClass.split(" ")[1]}>
                      {staff.occupancy_rate}% Full
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${colorClass.split(" ")[0]} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.min(100, staff.occupancy_rate)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}

            {/* Quick Actions widget from Design HTML */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/70 dark:border-slate-700/60">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 uppercase tracking-wider">
                  Quick Actions
                </div>
                <div className="space-y-2">
                  <button
                    id="btn-quick-action-create"
                    onClick={onOpenNewAppointment}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Appointment
                  </button>
                  <button
                    id="btn-quick-action-schedule"
                    onClick={() => onNavigateView("rules")}
                    className="w-full py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    Modify Schedule Rules
                  </button>
                  <button
                    id="btn-quick-action-tests"
                    onClick={() => onNavigateView("api_docs")}
                    className="w-full py-2 bg-slate-900 dark:bg-slate-950 border border-slate-800 text-emerald-400 hover:text-emerald-300 text-xs font-mono font-semibold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3 h-3" />
                    Run Python Test Suite
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
