import React, { useState } from "react";
import {
  Search,
  Bell,
  Moon,
  Sun,
  ShieldCheck,
  UserCheck,
  User as UserIcon,
  ChevronDown,
  Clock,
  Building,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { UserRole } from "../types";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  notificationCount?: number;
  onOpenNewAppointment: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  notificationCount = 3,
  onOpenNewAppointment,
}) => {
  const { currentUser, setRole } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showNotifPreview, setShowNotifPreview] = useState(false);

  const getInitials = (name: string) => {
    const parts = name.split(" ");
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const roleOptions: { role: UserRole; label: string; desc: string }[] = [
    { role: "admin", label: "Admin (Sarah)", desc: "Full SaaS & platform control" },
    { role: "owner", label: "Business Owner (Dr. Ross)", desc: "Staff, services & rules" },
    { role: "staff", label: "Staff (Dr. Aris)", desc: "Personal schedule & bookings" },
    { role: "customer", label: "Customer (James)", desc: "Self-service booking & history" },
    { role: "public", label: "Public Guest", desc: "Clean customer booking portal" },
  ];

  return (
    <header
      id="header-main"
      className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 shrink-0 z-20 transition-colors"
    >
      {/* Search & Location Info */}
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            id="header-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search bookings, staff, services or customers..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Quick Action Button */}
        {currentUser.role !== "public" && (
          <button
            id="btn-quick-new-appointment"
            onClick={onOpenNewAppointment}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <span>+</span> Book Appointment
          </button>
        )}

        {/* Role Switcher Switch */}
        <div className="relative">
          <button
            id="btn-role-switcher"
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Role: <strong className="capitalize">{currentUser.role}</strong></span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showRoleDropdown && (
            <div
              id="role-dropdown-menu"
              className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2"
            >
              <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Switch Perspective
              </div>
              {roleOptions.map((opt) => (
                <button
                  key={opt.role}
                  id={`role-option-${opt.role}`}
                  onClick={() => {
                    setRole(opt.role);
                    setShowRoleDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex flex-col ${
                    currentUser.role === opt.role
                      ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-semibold"
                      : "hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <span className="font-medium">{opt.label}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">{opt.desc}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dark/Light Mode Toggle */}
        <button
          id="btn-theme-toggle"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            id="btn-notifications-bell"
            onClick={() => setShowNotifPreview(!showNotifPreview)}
            aria-label="Notifications"
            className="w-9 h-9 flex items-center justify-center relative rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full shadow-sm">
                {notificationCount}
              </span>
            )}
          </button>

          {showNotifPreview && (
            <div
              id="notifications-popover"
              className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-50 animate-in fade-in"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700 mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                  Recent Alerts
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Live System</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Physiotherapy Booking Confirmed</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">James Wilson with Elena R. today at 09:30 AM</p>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Pending Review</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Emily Chen (Neurology Intake)</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Card (Matching Theme) */}
        <div id="user-profile-header-badge" className="flex items-center gap-3 pl-4 border-l border-slate-200 dark:border-slate-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
              {currentUser.name}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
              {currentUser.role}
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-indigo-100 dark:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-700 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-xs shadow-sm">
            {getInitials(currentUser.name)}
          </div>
        </div>
      </div>
    </header>
  );
};
