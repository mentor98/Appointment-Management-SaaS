import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Filter,
  Plus,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Appointment, Staff, Service } from "../types";

interface CalendarViewProps {
  appointments: Appointment[];
  staffList: Staff[];
  services: Service[];
  onSelectAppointment: (apt: Appointment) => void;
  onOpenNewAppointment: (prefilledDate?: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  appointments,
  staffList,
  services,
  onSelectAppointment,
  onOpenNewAppointment,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<"day" | "week" | "month">("week");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  const hours = Array.from({ length: 11 }, (_, i) => i + 8); // 8:00 AM to 6:00 PM

  // Calculate start of current week (Monday)
  const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const monday = getMonday(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });

  const nextPeriod = () => {
    const next = new Date(currentDate);
    if (viewMode === "day") next.setDate(next.getDate() + 1);
    else if (viewMode === "week") next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1);
    setCurrentDate(next);
  };

  const prevPeriod = () => {
    const prev = new Date(currentDate);
    if (viewMode === "day") prev.setDate(prev.getDate() - 1);
    else if (viewMode === "week") prev.setDate(prev.getDate() - 7);
    else prev.setMonth(prev.getMonth() - 1);
    setCurrentDate(prev);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full text-[10px] font-bold uppercase">CONFIRMED</span>;
      case "pending":
        return <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-full text-[10px] font-bold uppercase">PENDING</span>;
      case "completed":
        return <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full text-[10px] font-bold uppercase">COMPLETED</span>;
      case "cancelled":
        return <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-full text-[10px] font-bold uppercase">CANCELLED</span>;
      default:
        return <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-[10px] font-bold uppercase">{status}</span>;
    }
  };

  // Filter appointments
  const filteredAppointments = appointments.filter((apt) => {
    if (selectedStaffId !== "all" && apt.staff_id !== selectedStaffId) return false;
    if (selectedStatus !== "all" && apt.status !== selectedStatus) return false;
    return true;
  });

  const formatDateHeader = () => {
    if (viewMode === "day") {
      return currentDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    }
    if (viewMode === "week") {
      const endWeek = new Date(monday);
      endWeek.setDate(monday.getDate() + 6);
      return `${monday.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${endWeek.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    }
    return currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const getAppointmentsForDayAndHour = (dayDate: Date, hour: number) => {
    const dayStr = dayDate.toISOString().split("T")[0];
    return filteredAppointments.filter((apt) => {
      if (!apt.start_time.startsWith(dayStr)) return false;
      const aptDate = new Date(apt.start_time);
      return aptDate.getHours() === hour;
    });
  };

  return (
    <div id="calendar-view-container" className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        {/* Navigation & Title */}
        <div className="flex items-center gap-3">
          <button
            id="btn-calendar-today"
            onClick={goToToday}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 transition-colors"
          >
            Today
          </button>
          <div className="flex items-center">
            <button
              id="btn-calendar-prev"
              onClick={prevPeriod}
              aria-label="Previous period"
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              id="btn-calendar-next"
              onClick={nextPeriod}
              aria-label="Next period"
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            {formatDateHeader()}
          </h2>
        </div>

        {/* Filters & View Mode */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Staff Filter */}
          <select
            id="select-calendar-staff"
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">All Specialists</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.role_title})
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            id="select-calendar-status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              id="btn-view-day"
              onClick={() => setViewMode("day")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                viewMode === "day"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Day
            </button>
            <button
              id="btn-view-week"
              onClick={() => setViewMode("week")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                viewMode === "week"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Week
            </button>
          </div>

          <button
            id="btn-calendar-add-booking"
            onClick={() => onOpenNewAppointment()}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Week Grid View */}
      {viewMode === "week" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Header Row: Days */}
            <div className="grid grid-cols-8 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-center text-xs">
              <div className="p-3 font-semibold text-slate-400 border-r border-slate-200 dark:border-slate-800">
                Time (UTC)
              </div>
              {weekDays.map((day, idx) => {
                const isToday = day.toDateString() === new Date().toDateString();
                return (
                  <div
                    key={idx}
                    className={`p-3 font-semibold border-r border-slate-200 dark:border-slate-800 last:border-r-0 ${
                      isToday ? "bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      {day.toLocaleDateString("en-US", { weekday: "short" })}
                    </div>
                    <div className={`text-base font-bold mt-0.5 ${isToday ? "text-indigo-600 dark:text-indigo-400" : ""}`}>
                      {day.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Time Slot Rows */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {hours.map((hour) => {
                const displayHour = hour > 12 ? `${hour - 12}:00 PM` : hour === 12 ? `12:00 PM` : `${hour}:00 AM`;

                return (
                  <div key={hour} className="grid grid-cols-8 min-h-[72px]">
                    {/* Time label */}
                    <div className="p-2.5 text-[11px] font-mono text-slate-400 dark:text-slate-500 border-r border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/30 text-right pr-3 flex items-start justify-end">
                      {displayHour}
                    </div>

                    {/* 7 Days Columns */}
                    {weekDays.map((day, dIdx) => {
                      const dayAppointments = getAppointmentsForDayAndHour(day, hour);
                      const dayStr = day.toISOString().split("T")[0];

                      return (
                        <div
                          key={dIdx}
                          onClick={() => {
                            if (dayAppointments.length === 0) {
                              const slotIso = `${dayStr}T${String(hour).padStart(2, "0")}:00:00Z`;
                              onOpenNewAppointment(slotIso);
                            }
                          }}
                          className="p-1.5 border-r border-slate-100 dark:border-slate-800/80 last:border-r-0 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors relative cursor-pointer group"
                        >
                          {dayAppointments.map((apt) => (
                            <div
                              key={apt.id}
                              id={`cal-apt-${apt.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectAppointment(apt);
                              }}
                              className={`p-1.5 mb-1 rounded-lg text-xs font-medium border shadow-xs cursor-pointer transition-all hover:scale-[1.02] ${
                                apt.status === "confirmed"
                                  ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200"
                                  : apt.status === "pending"
                                  ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200"
                                  : apt.status === "completed"
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                                  : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                              }`}
                            >
                              <div className="font-semibold truncate leading-tight flex items-center justify-between">
                                <span>{apt.customer_name}</span>
                                <span className="text-[9px] font-mono opacity-75">${apt.total_price}</span>
                              </div>
                              <div className="text-[10px] opacity-85 truncate mt-0.5">
                                {apt.service_name}
                              </div>
                              <div className="text-[9px] opacity-75 flex items-center gap-1 mt-0.5">
                                <User className="w-2.5 h-2.5" />
                                <span className="truncate">{apt.staff_name}</span>
                              </div>
                            </div>
                          ))}

                          {dayAppointments.length === 0 && (
                            <div className="hidden group-hover:flex items-center justify-center h-full text-slate-300 dark:text-slate-600 text-xs">
                              + Book
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Day View */}
      {viewMode === "day" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
              Schedule for {currentDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </h3>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {hours.map((hour) => {
                const dayAppointments = getAppointmentsForDayAndHour(currentDate, hour);
                const displayHour = hour > 12 ? `${hour - 12}:00 PM` : hour === 12 ? `12:00 PM` : `${hour}:00 AM`;

                return (
                  <div key={hour} className="py-3 flex items-start gap-4">
                    <div className="w-24 text-xs font-mono text-slate-400 font-semibold pt-1">
                      {displayHour}
                    </div>
                    <div className="flex-1">
                      {dayAppointments.length === 0 ? (
                        <div
                          onClick={() => {
                            const dayStr = currentDate.toISOString().split("T")[0];
                            const slotIso = `${dayStr}T${String(hour).padStart(2, "0")}:00:00Z`;
                            onOpenNewAppointment(slotIso);
                          }}
                          className="h-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg flex items-center px-4 text-xs text-slate-400 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer transition-colors"
                        >
                          + Available Slot • Click to schedule
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {dayAppointments.map((apt) => (
                            <div
                              key={apt.id}
                              onClick={() => onSelectAppointment(apt)}
                              className="p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between hover:border-indigo-400 cursor-pointer transition-all"
                            >
                              <div className="space-y-1">
                                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                  <span>{apt.customer_name}</span>
                                  <span className="text-xs text-slate-400 font-normal">({apt.customer_email})</span>
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-300">
                                  {apt.service_name} • Specialist: <strong>{apt.staff_name}</strong>
                                </div>
                                {apt.customer_notes && (
                                  <div className="text-[11px] text-slate-500 italic">
                                    Notes: "{apt.customer_notes}"
                                  </div>
                                )}
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                                  ${apt.total_price}
                                </div>
                                <div className="mt-1">{getStatusBadge(apt.status)}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
