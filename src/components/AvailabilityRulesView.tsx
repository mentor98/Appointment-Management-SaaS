import React, { useState } from "react";
import {
  Sliders,
  Clock,
  Globe,
  ShieldCheck,
  Save,
  CheckCircle2,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { Business } from "../types";
import { api } from "../api";

interface AvailabilityRulesViewProps {
  business: Business | null;
  onRefresh: () => void;
}

export const AvailabilityRulesView: React.FC<AvailabilityRulesViewProps> = ({
  business,
  onRefresh,
}) => {
  const [minNotice, setMinNotice] = useState(business?.min_notice_hours || 2);
  const [maxAdvance, setMaxAdvance] = useState(business?.max_advance_days || 60);
  const [cancelCutoff, setCancelCutoff] = useState(business?.cancellation_cutoff_hours || 24);
  const [slotInterval, setSlotInterval] = useState(business?.slot_interval_minutes || 30);
  const [timezone, setTimezone] = useState(business?.timezone || "America/New_York");
  const [bizName, setBizName] = useState(business?.name || "Aura Health & Wellness Clinic");
  const [bizEmail, setBizEmail] = useState(business?.email || "contact@aurahealth.example.com");
  const [bizPhone, setBizPhone] = useState(business?.phone || "+1 (555) 321-9876");

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const timezones = [
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Paris",
    "Asia/Tokyo",
    "Asia/Singapore",
    "Australia/Sydney",
    "UTC",
  ];

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await api.updateBusiness({
        id: business?.id,
        name: bizName,
        email: bizEmail,
        phone: bizPhone,
        timezone: timezone,
        slot_interval_minutes: Number(slotInterval),
        min_notice_hours: Number(minNotice),
        max_advance_days: Number(maxAdvance),
        cancellation_cutoff_hours: Number(cancelCutoff),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to update business rules");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="availability-rules-container" className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Clinic Rules & Scheduling Constraints
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure global appointment intervals, notice periods, and timezone logic
          </p>
        </div>
        <button
          id="btn-save-rules"
          disabled={isSaving}
          onClick={handleSave}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center gap-2 self-start"
        >
          {isSaving ? (
            <span>Updating...</span>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>

      {saveSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Rules and constraints updated successfully!</span>
        </div>
      )}

      {/* Grid of Rule Groups */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Booking Constraints */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Clock className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              Booking Windows & Buffers
            </h3>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Minimum Advance Notice (Hours)
              </label>
              <input
                id="input-min-notice"
                type="number"
                value={minNotice}
                onChange={(e) => setMinNotice(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Patients cannot book appointments starting sooner than this notice window.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Maximum Advance Booking Window (Days)
              </label>
              <input
                id="input-max-advance"
                type="number"
                value={maxAdvance}
                onChange={(e) => setMaxAdvance(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                How far into the future clients are permitted to schedule slots.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cancellation Cutoff Window (Hours)
              </label>
              <input
                id="input-cancel-cutoff"
                type="number"
                value={cancelCutoff}
                onChange={(e) => setCancelCutoff(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Self-service cancellations are forbidden past this threshold before start time.
              </p>
            </div>
          </div>
        </div>

        {/* Global Settings & Timezone */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Globe className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              Timezone & Slot Granularity
            </h3>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Default Clinic Timezone
              </label>
              <select
                id="select-biz-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                All staff schedules and notifications resolve to this primary timezone.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Slot Grid Interval (Minutes)
              </label>
              <select
                id="select-slot-interval"
                value={slotInterval}
                onChange={(e) => setSlotInterval(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
              >
                <option value={15}>15 Minutes (High Granularity)</option>
                <option value={30}>30 Minutes (Recommended Standard)</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes (Hourly Blocks)</option>
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Determines the step increment when searching available booking slots.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Deterministic Conflict Engine</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                All overlapping slots, double-bookings, staff vacations, and buffer overlap are strictly rejected by the backend.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
