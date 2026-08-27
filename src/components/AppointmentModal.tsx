import React, { useState, useEffect } from "react";
import {
  X,
  Calendar,
  Clock,
  User,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Edit,
  Mail,
  Phone,
} from "lucide-react";
import { Appointment, Service, Staff } from "../types";
import { api } from "../api";

interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAppointment: Appointment | null;
  prefilledDate?: string;
  services: Service[];
  staffList: Staff[];
  onRefresh: () => void;
}

export const AppointmentModal: React.FC<AppointmentModalProps> = ({
  isOpen,
  onClose,
  selectedAppointment,
  prefilledDate,
  services,
  staffList,
  onRefresh,
}) => {
  const [mode, setMode] = useState<"view" | "create" | "reschedule">("view");
  const [serviceId, setServiceId] = useState("");
  const [staffId, setStaffId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelInput, setShowCancelInput] = useState(false);

  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("10:00");
  const [rescheduleStaffId, setRescheduleStaffId] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (selectedAppointment) {
      setMode("view");
      setShowCancelInput(false);
      setErrorMsg(null);
    } else {
      setMode("create");
      setServiceId(services[0]?.id || "");
      setStaffId(staffList[0]?.id || "");
      const now = prefilledDate || new Date(Date.now() + 86400000).toISOString().slice(0, 16);
      setStartTime(now);
      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
      setCustomerNotes("");
      setErrorMsg(null);
    }
  }, [selectedAppointment, prefilledDate, services, staffList]);

  if (!isOpen) return null;

  const handleCreate = async () => {
    if (!serviceId || !staffId || !startTime || !customerName) {
      setErrorMsg("Please fill all required fields.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      // Ensure ISO string with Z if missing
      const formattedStart = startTime.includes("Z")
        ? startTime
        : new Date(startTime).toISOString();

      await api.bookAppointment({
        service_id: serviceId,
        staff_id: staffId,
        start_time: formattedStart,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        customer_notes: customerNotes,
      });

      onRefresh();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create appointment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReschedule = async () => {
    if (!selectedAppointment || !rescheduleDate) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const newIso = new Date(`${rescheduleDate}T${rescheduleTime}:00Z`).toISOString();
      await api.rescheduleAppointment(
        selectedAppointment.id,
        newIso,
        rescheduleStaffId || selectedAppointment.staff_id
      );
      onRefresh();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Conflict: slot is unavailable.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!selectedAppointment) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await api.cancelAppointment(
        selectedAppointment.id,
        cancelReason || "Cancelled by administrator"
      );
      onRefresh();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to cancel appointment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedAppointment) return;
    try {
      await api.updateAppointment(selectedAppointment.id, { status });
      onRefresh();
      onClose();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
            {mode === "create"
              ? "New Appointment Booking"
              : mode === "reschedule"
              ? "Reschedule Appointment"
              : `Appointment Details (${selectedAppointment?.id})`}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* VIEW MODE */}
        {mode === "view" && selectedAppointment && (
          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl space-y-2 border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  {selectedAppointment.customer_name}
                </span>
                <span className="px-2.5 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full font-bold uppercase text-[10px]">
                  {selectedAppointment.status}
                </span>
              </div>
              <div className="text-slate-500 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                <span>{selectedAppointment.customer_email || "No email provided"}</span>
              </div>
              {selectedAppointment.customer_phone && (
                <div className="text-slate-500 flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{selectedAppointment.customer_phone}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Service</span>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {selectedAppointment.service_name}
                </p>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  ${selectedAppointment.total_price}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Specialist</span>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {selectedAppointment.staff_name}
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Scheduled Time</span>
              <p className="font-bold text-indigo-600 dark:text-indigo-400">
                {new Date(selectedAppointment.start_time).toLocaleString()}
              </p>
            </div>

            {selectedAppointment.customer_notes && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Patient Notes</span>
                <p className="text-slate-600 dark:text-slate-300 italic mt-1">
                  "{selectedAppointment.customer_notes}"
                </p>
              </div>
            )}

            {/* Cancel input toggle */}
            {showCancelInput && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800 space-y-2">
                <label className="block font-bold text-rose-800 dark:text-rose-300">
                  Reason for Cancellation:
                </label>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Patient schedule conflict"
                  className="w-full p-2 bg-white dark:bg-slate-800 border border-rose-300 rounded-lg text-xs"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    onClick={() => setShowCancelInput(false)}
                    className="px-3 py-1 text-xs text-slate-500"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={isSubmitting}
                    className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold"
                  >
                    Confirm Cancellation
                  </button>
                </div>
              </div>
            )}

            {/* Action Bar */}
            {!showCancelInput && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleUpdateStatus("confirmed")}
                    className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-lg font-semibold hover:bg-emerald-100 text-[11px]"
                  >
                    Mark Confirmed
                  </button>
                  <button
                    onClick={() => handleUpdateStatus("completed")}
                    className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-lg font-semibold hover:bg-blue-100 text-[11px]"
                  >
                    Mark Completed
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setRescheduleDate(selectedAppointment.start_time.split("T")[0]);
                      setRescheduleStaffId(selectedAppointment.staff_id);
                      setMode("reschedule");
                    }}
                    className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg font-semibold hover:bg-indigo-100 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Reschedule
                  </button>
                  {selectedAppointment.status !== "cancelled" && (
                    <button
                      onClick={() => setShowCancelInput(true)}
                      className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-lg font-semibold hover:bg-rose-100"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESCHEDULE MODE */}
        {mode === "reschedule" && selectedAppointment && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Select New Date
              </label>
              <input
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Select New Time (24h)
              </label>
              <input
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Practitioner
              </label>
              <select
                value={rescheduleStaffId}
                onChange={(e) => setRescheduleStaffId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                {staffList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.role_title})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setMode("view")}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold"
              >
                Back
              </button>
              <button
                disabled={isSubmitting}
                onClick={handleReschedule}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg font-bold shadow-sm"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        )}

        {/* CREATE MODE */}
        {mode === "create" && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Service *
              </label>
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (${s.price} • {s.duration_minutes}m)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Staff Specialist *
              </label>
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {staffList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.role_title})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Date & Time (UTC) *
              </label>
              <input
                type="datetime-local"
                value={startTime.slice(0, 16)}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sarah Jenkins"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Customer Email *
                </label>
                <input
                  type="email"
                  placeholder="sarah@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Customer Notes
              </label>
              <input
                type="text"
                placeholder="Special medical requirements or requests"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting}
                onClick={handleCreate}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm"
              >
                {isSubmitting ? "Verifying slot..." : "Book Appointment"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
