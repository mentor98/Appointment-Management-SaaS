import React from "react";
import {
  LayoutDashboard,
  Calendar,
  Users,
  Wrench,
  Globe,
  Sliders,
  Contact,
  Bell,
  Terminal,
  Activity,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export type NavView =
  | "dashboard"
  | "calendar"
  | "booking"
  | "staff"
  | "services"
  | "rules"
  | "customers"
  | "notifications"
  | "api_docs";

interface SidebarProps {
  currentView: NavView;
  onSelectView: (view: NavView) => void;
  latencyMs?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onSelectView, latencyMs = 12 }) => {
  const { currentUser } = useAuth();

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, section: "Management", roles: ["admin", "owner", "staff"] },
    { id: "calendar", label: "Appointments", icon: Calendar, section: "Management", roles: ["admin", "owner", "staff", "customer"] },
    { id: "staff", label: "Staff Members", icon: Users, section: "Management", roles: ["admin", "owner"] },
    { id: "services", label: "Services", icon: Wrench, section: "Management", roles: ["admin", "owner"] },
    { id: "booking", label: "Booking Portal", icon: Globe, section: "Management", roles: ["admin", "owner", "staff", "customer", "public"] },
    { id: "rules", label: "Availability & Rules", icon: Sliders, section: "Administration", roles: ["admin", "owner"] },
    { id: "customers", label: "Customers CRM", icon: Contact, section: "Administration", roles: ["admin", "owner", "staff"] },
    { id: "notifications", label: "Notification Logs", icon: Bell, section: "Administration", roles: ["admin", "owner"] },
    { id: "api_docs", label: "API & Test Suite", icon: Terminal, section: "Administration", roles: ["admin", "owner", "staff", "customer", "public"] },
  ];

  const filteredItems = navItems.filter((item) => item.roles.includes(currentUser.role));

  const managementItems = filteredItems.filter((item) => item.section === "Management");
  const adminItems = filteredItems.filter((item) => item.section === "Administration");

  return (
    <aside id="sidebar-main" className="w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 shrink-0 select-none">
      {/* Brand Header */}
      <div id="sidebar-brand-header" className="p-5 flex items-center gap-3 border-b border-slate-800/60">
        <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm shadow-indigo-500/30">
          A
        </div>
        <div>
          <span className="text-xl font-bold text-white tracking-tight block leading-none">Appointify</span>
          <span className="text-[10px] uppercase font-semibold tracking-wider text-indigo-400 mt-1 block">
            SaaS Platform
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav id="sidebar-nav" className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {managementItems.length > 0 && (
          <div className="space-y-1">
            <div className="px-3 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Management
            </div>
            {managementItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-btn-${item.id}`}
                  onClick={() => onSelectView(item.id as NavView)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                    isActive
                      ? "bg-slate-800 text-white font-semibold shadow-sm text-indigo-400"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 ${isActive ? "text-indigo-400" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {adminItems.length > 0 && (
          <div className="space-y-1">
            <div className="px-3 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Administration
            </div>
            {adminItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-btn-${item.id}`}
                  onClick={() => onSelectView(item.id as NavView)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                    isActive
                      ? "bg-slate-800 text-white font-semibold shadow-sm text-indigo-400"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 ${isActive ? "text-indigo-400" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </nav>

      {/* Backend & Engine Status Footer */}
      <div id="sidebar-footer-status" className="p-4 bg-slate-950/70 border-t border-slate-800/70 mt-auto">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </div>
          <span className="text-xs font-mono text-slate-300 font-semibold tracking-tight uppercase">
            Scheduling Engine: Active
          </span>
        </div>
        <div className="text-[11px] text-slate-400 flex items-center justify-between font-mono">
          <span>Engine: TypeScript Native</span>
          <span className="text-slate-500">• {latencyMs}ms</span>
        </div>
      </div>
    </aside>
  );
};
