import React, { useState, useEffect } from "react";
import {
  Users,
  Plus,
  Edit2,
  Calendar,
  Clock,
  Trash2,
  CheckCircle2,
  Shield,
  Phone,
  Mail,
  X,
} from "lucide-react";
import { Staff, Service, BlackoutDate, WeeklySchedule } from "../types";
import { api } from "../api";

interface StaffViewProps {
  staffList: Staff[];
  services: Service[];
  onRefresh: () => void;
}

export const StaffView: React.FC<StaffViewProps> = ({ staffList, services, onRefresh }) => {
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Blackouts
  const [blackouts, setBlackouts] = useState<BlackoutDate[]>([]);
  const [isAddingBlackout, setIsAddingBlackout] = useState(false);
  const [newBoStaffId, setNewBoStaffId] = useState<string>("");
  const [newBoStartDate, setNewBoStartDate] = useState<string>("");
  const [newBoEndDate, setNewBoEndDate] = useState<string>("");
  const [newBoReason, setNewBoReason] = useState<string>("");

  // Staff Form State
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formRole, setFormRole] = useState("");
  const [formColor, setFormColor] = useState("#4F46E5");
  const [formServices, setFormServices] = useState<string[]>([]);
  const [formWorkingHours, setFormWorkingHours] = useState<WeeklySchedule>({
    monday: [{ start: "09:00", end: "17:00" }],
    tuesday: [{ start: "09:00", end: "17:00" }],
    wednesday: [{ start: "09:00", end: "17:00" }],
    thursday: [{ start: "09:00", end: "17:00" }],
    friday: [{ start: "09:00", end: "17:00" }],
    saturday: [{ start: "10:00", end: "14:00" }],
    sunday: [],
  });

  useEffect(() => {
    loadBlackouts();
  }, []);

  const loadBlackouts = async () => {
    try {
      const data = await api.getBlackouts();
      setBlackouts(data);
    } catch (err) {
      console.error("Failed to load blackouts", err);
    }
  };

  const handleOpenEdit = (staff: Staff) => {
    setSelectedStaff(staff);
    setFormName(staff.name);
    setFormEmail(staff.email);
    setFormPhone(staff.phone || "");
    setFormRole(staff.role_title);
    setFormColor(staff.avatar_color || "#4F46E5");
    setFormServices(staff.service_ids || []);
    if (staff.working_hours) {
      setFormWorkingHours(staff.working_hours);
    }
    setIsEditing(true);
    setIsAddingNew(false);
  };

  const handleOpenAdd = () => {
    setSelectedStaff(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormRole("Specialist");
    setFormColor("#4F46E5");
    setFormServices(services.map((s) => s.id));
    setFormWorkingHours({
      monday: [{ start: "09:00", end: "17:00" }],
      tuesday: [{ start: "09:00", end: "17:00" }],
      wednesday: [{ start: "09:00", end: "17:00" }],
      thursday: [{ start: "09:00", end: "17:00" }],
      friday: [{ start: "09:00", end: "17:00" }],
      saturday: [{ start: "10:00", end: "14:00" }],
      sunday: [],
    });
    setIsAddingNew(true);
    setIsEditing(false);
  };

  const handleSaveStaff = async () => {
    try {
      const payload = {
        name: formName,
        email: formEmail,
        phone: formPhone,
        role_title: formRole,
        avatar_color: formColor,
        service_ids: formServices,
        working_hours: formWorkingHours,
      };

      if (isAddingNew) {
        await api.createStaff(payload);
      } else if (selectedStaff) {
        await api.updateStaff(selectedStaff.id, payload);
      }

      setIsEditing(false);
      setIsAddingNew(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to save staff");
    }
  };

  const handleAddBlackout = async () => {
    if (!newBoStartDate || !newBoEndDate) return;
    try {
      await api.createBlackout({
        staff_id: newBoStaffId || undefined,
        start_date: newBoStartDate,
        end_date: newBoEndDate,
        reason: newBoReason || "Scheduled Vacation / Time-off",
      });
      setIsAddingBlackout(false);
      setNewBoReason("");
      loadBlackouts();
    } catch (err: any) {
      alert(err.message || "Failed to save time-off date");
    }
  };

  const handleDeleteBlackout = async (id: string) => {
    try {
      await api.deleteBlackout(id);
      loadBlackouts();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleService = (srvId: string) => {
    if (formServices.includes(srvId)) {
      setFormServices(formServices.filter((id) => id !== srvId));
    } else {
      setFormServices([...formServices, srvId]);
    }
  };

  const updateShiftDay = (dayKey: keyof WeeklySchedule, isWorking: boolean) => {
    setFormWorkingHours((prev) => ({
      ...prev,
      [dayKey]: isWorking ? [{ start: "09:00", end: "17:00" }] : [],
    }));
  };

  const daysList: (keyof WeeklySchedule)[] = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];

  return (
    <div id="staff-view-container" className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Staff & Practitioner Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure working hours, service assignments, and vacation schedules
          </p>
        </div>
        <div className="flex gap-2">
          <button
            id="btn-add-timeoff"
            onClick={() => setIsAddingBlackout(true)}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Schedule Time-Off</span>
          </button>
          <button
            id="btn-add-staff-member"
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Staff Member</span>
          </button>
        </div>
      </div>

      {/* Staff Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {staffList.map((stf) => {
          return (
            <div
              key={stf.id}
              id={`staff-card-${stf.id}`}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-sm"
                      style={{ backgroundColor: stf.avatar_color || "#4F46E5" }}
                    >
                      {stf.name.split(" ")[0][0]}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                        {stf.name}
                      </h3>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                        {stf.role_title}
                      </p>
                    </div>
                  </div>
                  <button
                    id={`btn-edit-staff-${stf.id}`}
                    onClick={() => handleOpenEdit(stf)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-700"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{stf.email}</span>
                  </div>
                  {stf.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{stf.phone}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Assigned Services
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {stf.service_ids && stf.service_ids.length > 0 ? (
                      stf.service_ids.map((sId) => {
                        const s = services.find((x) => x.id === sId);
                        return (
                          <span
                            key={sId}
                            className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md text-[10px] font-medium"
                          >
                            {s ? s.name : sId}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-xs text-slate-400">All Clinic Services</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active Practitioner
                </span>
                <button
                  onClick={() => handleOpenEdit(stf)}
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Edit Hours →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Blackout / Vacation Dates Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              Staff Time-Off & Blackout Dates
            </h3>
            <p className="text-xs text-slate-500">Scheduled leave automatically blocks slot generation</p>
          </div>
          <button
            onClick={() => setIsAddingBlackout(true)}
            className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-semibold hover:bg-indigo-100"
          >
            + Add Blackout
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-2.5">Staff Member</th>
                <th className="px-4 py-2.5">Start Date</th>
                <th className="px-4 py-2.5">End Date</th>
                <th className="px-4 py-2.5">Reason</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {blackouts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    No active blackout or vacation periods.
                  </td>
                </tr>
              ) : (
                blackouts.map((bo) => (
                  <tr key={bo.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                      {bo.staff_name || "All Staff (Clinic Wide)"}
                    </td>
                    <td className="px-4 py-3 font-mono">{bo.start_date}</td>
                    <td className="px-4 py-3 font-mono">{bo.end_date}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{bo.reason}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDeleteBlackout(bo.id)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Edit / Add Staff */}
      {(isEditing || isAddingNew) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                {isAddingNew ? "Add New Staff Member" : `Edit ${selectedStaff?.name}`}
              </h3>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setIsAddingNew(false);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Role / Title *
                </label>
                <input
                  type="text"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>
            </div>

            {/* Service Assignment */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Authorized Services
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {services.map((srv) => {
                  const isChecked = formServices.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className={`p-2.5 rounded-lg border text-xs text-left transition-colors flex items-center justify-between ${
                        isChecked
                          ? "bg-indigo-50 dark:bg-indigo-950 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-semibold"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600"
                      }`}
                    >
                      <span className="truncate">{srv.name}</span>
                      <span>{isChecked ? "✓" : "+"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Working Hours Weekly Schedule */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Weekly Shift Schedule (Recurring Availability)
              </label>
              <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                {daysList.map((day) => {
                  const shifts = formWorkingHours[day] || [];
                  const isWorking = shifts.length > 0;

                  return (
                    <div key={day} className="flex items-center justify-between py-1">
                      <div className="w-24 capitalize font-semibold text-slate-800 dark:text-slate-200">
                        {day}
                      </div>
                      <div className="flex items-center gap-3">
                        {isWorking ? (
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded font-mono text-[11px]">
                              {shifts[0]?.start || "09:00"} - {shifts[0]?.end || "17:00"}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateShiftDay(day, false)}
                              className="text-[11px] text-rose-500 hover:underline"
                            >
                              Off
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateShiftDay(day, true)}
                            className="text-[11px] text-indigo-600 font-semibold hover:underline"
                          >
                            + Set Working (09:00-17:00)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setIsAddingNew(false);
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                id="btn-save-staff-submit"
                type="button"
                onClick={handleSaveStaff}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm"
              >
                Save Staff Member
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Schedule Blackout */}
      {isAddingBlackout && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
              Schedule Staff Time-Off / Blackout
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Practitioner / Staff
                </label>
                <select
                  value={newBoStaffId}
                  onChange={(e) => setNewBoStaffId(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="">All Staff (Clinic Wide Closure)</option>
                  {staffList.map((stf) => (
                    <option key={stf.id} value={stf.id}>
                      {stf.name} ({stf.role_title})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={newBoStartDate}
                  onChange={(e) => setNewBoStartDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  value={newBoEndDate}
                  onChange={(e) => setNewBoEndDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Reason / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Annual Medical Conference"
                  value={newBoReason}
                  onChange={(e) => setNewBoReason(e.target.value)}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsAddingBlackout(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                id="btn-save-blackout-submit"
                onClick={handleAddBlackout}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
              >
                Save Blackout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
