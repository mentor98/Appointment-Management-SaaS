import React, { useState } from "react";
import {
  Wrench,
  Plus,
  Edit2,
  Trash2,
  Clock,
  DollarSign,
  Shield,
  Layers,
  CheckCircle2,
  X,
} from "lucide-react";
import { Service, Staff } from "../types";
import { api } from "../api";

interface ServicesViewProps {
  services: Service[];
  staffList: Staff[];
  onRefresh: () => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({ services, staffList, onRefresh }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [targetService, setTargetService] = useState<Service | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("General");
  const [formDescription, setFormDescription] = useState("");
  const [formDuration, setFormDuration] = useState(60);
  const [formBufferBefore, setFormBufferBefore] = useState(0);
  const [formBufferAfter, setFormBufferAfter] = useState(15);
  const [formPrice, setFormPrice] = useState(120);
  const [formColor, setFormColor] = useState("#6366F1");
  const [formStaffIds, setFormStaffIds] = useState<string[]>([]);

  const categories = ["all", ...Array.from(new Set(services.map((s) => s.category || "General")))];

  const filteredServices = services.filter((s) => {
    if (selectedCategory !== "all" && (s.category || "General") !== selectedCategory) {
      return false;
    }
    return true;
  });

  const handleOpenAdd = () => {
    setTargetService(null);
    setFormName("");
    setFormCategory("General");
    setFormDescription("");
    setFormDuration(60);
    setFormBufferBefore(0);
    setFormBufferAfter(15);
    setFormPrice(150);
    setFormColor("#6366F1");
    setFormStaffIds(staffList.map((st) => st.id));
    setIsAddingNew(true);
    setIsEditing(false);
  };

  const handleOpenEdit = (srv: Service) => {
    setTargetService(srv);
    setFormName(srv.name);
    setFormCategory(srv.category || "General");
    setFormDescription(srv.description || "");
    setFormDuration(srv.duration_minutes);
    setFormBufferBefore(srv.buffer_before_minutes || 0);
    setFormBufferAfter(srv.buffer_after_minutes || 15);
    setFormPrice(srv.price);
    setFormColor(srv.color_hex || "#6366F1");
    setFormStaffIds(srv.staff_ids || []);
    setIsEditing(true);
    setIsAddingNew(false);
  };

  const handleSave = async () => {
    if (!formName) return;
    try {
      const payload = {
        name: formName,
        category: formCategory,
        description: formDescription,
        duration_minutes: Number(formDuration),
        buffer_before_minutes: Number(formBufferBefore),
        buffer_after_minutes: Number(formBufferAfter),
        price: Number(formPrice),
        color_hex: formColor,
        staff_ids: formStaffIds,
      };

      if (isAddingNew) {
        await api.createService(payload);
      } else if (targetService) {
        await api.updateService(targetService.id, payload);
      }

      setIsEditing(false);
      setIsAddingNew(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to save service");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this service?")) return;
    try {
      await api.deleteService(id);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete service");
    }
  };

  const toggleStaff = (stfId: string) => {
    if (formStaffIds.includes(stfId)) {
      setFormStaffIds(formStaffIds.filter((id) => id !== stfId));
    } else {
      setFormStaffIds([...formStaffIds, stfId]);
    }
  };

  return (
    <div id="services-view-container" className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Service Offerings & Treatment Catalog
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure pricing, appointment duration, buffer gaps, and assigned staff
          </p>
        </div>
        <button
          id="btn-add-service"
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 self-start"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Service</span>
        </button>
      </div>

      {/* Category Pills Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
              selectedCategory === cat
                ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat === "all" ? "All Categories" : cat}
          </button>
        ))}
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredServices.map((srv) => {
          return (
            <div
              key={srv.id}
              id={`service-card-item-${srv.id}`}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: srv.color_hex || "#6366F1" }}
                    ></span>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {srv.category || "General"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(srv)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-700"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(srv.id)}
                      className="p-1 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base mt-2">
                  {srv.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  {srv.description}
                </p>

                {/* Duration & Buffer Badges */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                    <span className="text-[10px] text-slate-400 block font-semibold">Duration</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-indigo-500" /> {srv.duration_minutes} mins
                    </span>
                  </div>
                  <div className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                    <span className="text-[10px] text-slate-400 block font-semibold">Post-Buffer</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                      <Shield className="w-3 h-3 text-emerald-500" /> {srv.buffer_after_minutes} mins
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400">
                  ${srv.price}
                </div>
                <button
                  onClick={() => handleOpenEdit(srv)}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600"
                >
                  Configure →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Create/Edit Service */}
      {(isEditing || isAddingNew) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                {isAddingNew ? "Add New Service Offering" : `Edit ${targetService?.name}`}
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

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Service Title *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Cardiology Consultation & EKG"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="e.g. Cardiology"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Price ($ USD) *
                  </label>
                  <input
                    type="number"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Detailed description for patients..."
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    value={formDuration}
                    onChange={(e) => setFormDuration(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Buffer Before (min)
                  </label>
                  <input
                    type="number"
                    value={formBufferBefore}
                    onChange={(e) => setFormBufferBefore(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Buffer After (min)
                  </label>
                  <input
                    type="number"
                    value={formBufferAfter}
                    onChange={(e) => setFormBufferAfter(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Staff Assignment */}
              <div className="space-y-1.5 pt-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300">
                  Assigned Staff Specialists
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {staffList.map((st) => {
                    const isChecked = formStaffIds.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => toggleStaff(st.id)}
                        className={`p-2 rounded-lg border text-left flex items-center justify-between ${
                          isChecked
                            ? "bg-indigo-50 dark:bg-indigo-950 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-semibold"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600"
                        }`}
                      >
                        <span className="truncate">{st.name}</span>
                        <span>{isChecked ? "✓" : "+"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setIsAddingNew(false);
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                id="btn-save-service-submit"
                type="button"
                onClick={handleSave}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm"
              >
                Save Service
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
