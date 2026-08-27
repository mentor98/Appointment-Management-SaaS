import React, { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  DollarSign,
  Download,
  AlertCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { Service, Staff, TimeSlot, Business } from "../types";
import { api } from "../api";

interface PublicBookingViewProps {
  business: Business | null;
  services: Service[];
  staffList: Staff[];
  onBookingComplete?: () => void;
}

export const PublicBookingView: React.FC<PublicBookingViewProps> = ({
  business,
  services,
  staffList,
  onBookingComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("any");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Customer Form
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [userTimezone, setUserTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York"
  );

  // Booking Result
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<any>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Fetch slots whenever service, staff, or date changes in step 3
  useEffect(() => {
    if (selectedService && selectedDate) {
      loadSlots();
    }
  }, [selectedService, selectedStaffId, selectedDate]);

  const loadSlots = async () => {
    if (!selectedService) return;
    setIsLoadingSlots(true);
    try {
      const staffParam = selectedStaffId === "any" ? undefined : selectedStaffId;
      const slots = await api.getAvailableSlots(
        selectedService.id,
        selectedDate,
        staffParam,
        business?.id
      );
      setAvailableSlots(slots);
      setSelectedSlot(null);
    } catch (err: any) {
      console.error("Error loading slots:", err);
      setAvailableSlots([]);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleBook = async () => {
    if (!selectedService || !selectedSlot) return;
    setIsSubmitting(true);
    setBookingError(null);

    try {
      const payload = {
        service_id: selectedService.id,
        staff_id: selectedSlot.staff_id,
        start_time: selectedSlot.start_time,
        customer_name: customerName || "Valued Client",
        customer_email: customerEmail,
        customer_phone: customerPhone,
        customer_notes: customerNotes,
        timezone: userTimezone,
        business_id: business?.id || "biz-default-001",
      };

      const res = await api.bookAppointment(payload);
      setBookingResult(res);
      setStep(5);
      if (onBookingComplete) onBookingComplete();
    } catch (err: any) {
      setBookingError(err.message || "Failed to book appointment due to conflict.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadIcs = () => {
    if (!bookingResult || !selectedService || !selectedSlot) return;
    const startIso = selectedSlot.start_time.replace(/[-:]/g, "").split(".")[0];
    const endIso = selectedSlot.end_time.replace(/[-:]/g, "").split(".")[0];

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Appointify SaaS//EN
BEGIN:VEVENT
UID:${bookingResult.id}@appointify.saas
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTSTART:${startIso}
DTEND:${endIso}
SUMMARY:${selectedService.name} - ${business?.name || "Appointment"}
DESCRIPTION:Appointment with ${selectedSlot.staff_name}. Notes: ${customerNotes || "None"}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `appointment-${bookingResult.id}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Group services by category
  const categories = Array.from(new Set(services.map((s) => s.category || "General")));

  return (
    <div id="public-booking-portal" className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-bold uppercase">
                Customer Booking Portal
              </span>
              <span className="text-xs text-slate-400 font-medium">Self-Service</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-2">
              {business?.name || "Aura Health & Wellness Clinic"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {business?.description || "Select a service and specialist to book your next session seamlessly."}
            </p>
          </div>

          {/* Stepper Wizard Indicator */}
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 p-2 rounded-xl border border-slate-200 dark:border-slate-700 self-start">
            {[1, 2, 3, 4].map((sNum) => (
              <div key={sNum} className="flex items-center gap-1.5">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-colors ${
                    step === sNum
                      ? "bg-indigo-600 text-white shadow-xs"
                      : step > sNum
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {step > sNum ? "✓" : sNum}
                </div>
                {sNum < 4 && <div className="w-3 h-0.5 bg-slate-200 dark:bg-slate-700"></div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* STEP 1: Select Service */}
      {step === 1 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              1. Choose a Service
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select the service you would like to schedule today
            </p>
          </div>

          <div className="space-y-6">
            {categories.map((cat) => {
              const catServices = services.filter((s) => (s.category || "General") === cat && s.is_active !== 0);
              if (catServices.length === 0) return null;

              return (
                <div key={cat} className="space-y-3">
                  <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    {cat}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {catServices.map((service) => {
                      const isSelected = selectedService?.id === service.id;
                      return (
                        <div
                          key={service.id}
                          id={`service-card-${service.id}`}
                          onClick={() => setSelectedService(service)}
                          className={`p-5 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? "bg-indigo-50/50 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20"
                              : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                              {service.name}
                            </h3>
                            <span className="text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              ${service.price}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                            {service.description}
                          </p>
                          <div className="mt-4 flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {service.duration_minutes} mins
                            </span>
                            {isSelected && (
                              <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
                                Selected ✓
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              id="btn-step1-continue"
              disabled={!selectedService}
              onClick={() => setStep(2)}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <span>Continue to Specialist</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Select Specialist / Staff */}
      {step === 2 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                2. Select Specialist
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                For {selectedService?.name} (${selectedService?.price} • {selectedService?.duration_minutes}m)
              </p>
            </div>
            <button
              onClick={() => setStep(1)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back to Services
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option: Any Specialist */}
            <div
              id="staff-option-any"
              onClick={() => setSelectedStaffId("any")}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                selectedStaffId === "any"
                  ? "bg-indigo-50/50 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20"
                  : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-200 font-bold">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                    Any Available Specialist
                  </h4>
                  <p className="text-xs text-slate-500">Maximum slot availability</p>
                </div>
              </div>
            </div>

            {/* Eligible Staff Members */}
            {staffList
              .filter((stf) => {
                if (!selectedService) return true;
                // If staff has service mappings, filter
                if (stf.service_ids && stf.service_ids.length > 0) {
                  return stf.service_ids.includes(selectedService.id);
                }
                return true;
              })
              .map((staff) => {
                const isSelected = selectedStaffId === staff.id;
                return (
                  <div
                    key={staff.id}
                    id={`staff-option-${staff.id}`}
                    onClick={() => setSelectedStaffId(staff.id)}
                    className={`p-5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-indigo-50/50 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20"
                        : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-white font-bold text-sm shadow-xs"
                        style={{ backgroundColor: staff.avatar_color || "#4F46E5" }}
                      >
                        {staff.name.split(" ")[0][0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                          {staff.name}
                        </h4>
                        <p className="text-xs text-slate-500">{staff.role_title}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => setStep(1)}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Back
            </button>
            <button
              id="btn-step2-continue"
              onClick={() => setStep(3)}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-2"
            >
              <span>Choose Date & Time</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Date & Available Slots */}
      {step === 3 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                3. Choose Date & Available Slot
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live availability verified by Python scheduling engine
              </p>
            </div>
            <button
              onClick={() => setStep(2)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Date Picker Column */}
            <div className="space-y-4">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                Select Date
              </label>
              <input
                id="input-booking-date"
                type="date"
                value={selectedDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  Appointment Rules
                </div>
                <div className="text-[11px] text-slate-500 space-y-1">
                  <div>• Min Notice: {business?.min_notice_hours || 2} hours</div>
                  <div>• Max Advance: {business?.max_advance_days || 60} days</div>
                  <div>• Buffer Time: Included automatically</div>
                </div>
              </div>
            </div>

            {/* Slots List Column */}
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                  Available Slots for {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                </label>
                <span className="text-xs text-slate-400">
                  {isLoadingSlots ? "Computing..." : `${availableSlots.length} slots`}
                </span>
              </div>

              {isLoadingSlots ? (
                <div className="p-12 text-center text-slate-400 text-xs">
                  Calculating conflict-free slots with Python backend...
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center text-slate-400 text-xs space-y-2">
                  <p>No available slots found for this date & specialist.</p>
                  <p className="text-[11px] text-slate-500">Please choose another date or select "Any Available Specialist".</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto p-1">
                  {availableSlots.map((slot, idx) => {
                    const isSelected = selectedSlot?.start_time === slot.start_time && selectedSlot?.staff_id === slot.staff_id;
                    return (
                      <button
                        key={`${slot.start_time}-${slot.staff_id}-${idx}`}
                        id={`slot-btn-${idx}`}
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                            : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <div className="font-bold text-sm">{slot.display_time}</div>
                        <div className={`text-[10px] truncate mt-0.5 ${isSelected ? "text-indigo-100" : "text-slate-400"}`}>
                          {slot.staff_name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => setStep(2)}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Back
            </button>
            <button
              id="btn-step3-continue"
              disabled={!selectedSlot}
              onClick={() => setStep(4)}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-2"
            >
              <span>Enter Customer Details</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Customer Details & Confirmation */}
      {step === 4 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                4. Patient / Client Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Please provide your contact details for booking confirmation and reminders
              </p>
            </div>
            <button
              onClick={() => setStep(3)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back to Slots
            </button>
          </div>

          {bookingError && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{bookingError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  id="input-customer-name"
                  type="text"
                  required
                  placeholder="e.g. James Wilson"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address *
                </label>
                <input
                  id="input-customer-email"
                  type="email"
                  required
                  placeholder="e.g. james.wilson@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  id="input-customer-phone"
                  type="tel"
                  placeholder="e.g. +1 (555) 000-1122"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Visit / Special Notes
                </label>
                <textarea
                  id="input-customer-notes"
                  rows={3}
                  placeholder="Any specific symptoms, requests, or questions..."
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {/* Summary Card */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4 h-fit">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm border-b border-slate-200 dark:border-slate-700 pb-3">
                Booking Summary
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedService?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Duration:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedService?.duration_minutes} Minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Specialist:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedSlot?.staff_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date & Time:</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    {selectedDate} at {selectedSlot?.display_time}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-bold">
                  <span>Total Amount:</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-mono">${selectedService?.price}</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg text-emerald-700 dark:text-emerald-300 text-[11px] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Zero Double-Booking Guarantee with SQLite Conflict Engine</span>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => setStep(3)}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Back
            </button>
            <button
              id="btn-confirm-booking-submit"
              disabled={isSubmitting || !customerName || !customerEmail}
              onClick={handleBook}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              {isSubmitting ? (
                <span>Locking in appointment...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Book Appointment</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Success & Confirmation */}
      {step === 5 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm text-center space-y-6 animate-in zoom-in-95">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider">
              Confirmed
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-3">
              Your Appointment is Booked!
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              A confirmation email has been sent to <strong>{customerEmail}</strong>.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md mx-auto text-left text-xs space-y-2.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Reference:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{bookingResult?.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Service:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Specialist:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedSlot?.staff_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Scheduled Time:</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {selectedDate} at {selectedSlot?.display_time}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              id="btn-download-calendar-ics"
              onClick={downloadIcs}
              className="px-5 py-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 text-xs font-semibold rounded-xl shadow-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Add to Google / Apple Calendar (.ics)</span>
            </button>
            <button
              id="btn-book-another"
              onClick={() => {
                setStep(1);
                setSelectedService(null);
                setSelectedSlot(null);
                setBookingResult(null);
              }}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Book Another Appointment
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
