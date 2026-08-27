import React, { useState, useEffect, useCallback } from "react";
import { Sidebar, NavView } from "./components/Sidebar";
import { Header } from "./components/Header";
import { DashboardView } from "./components/DashboardView";
import { CalendarView } from "./components/CalendarView";
import { PublicBookingView } from "./components/PublicBookingView";
import { StaffView } from "./components/StaffView";
import { ServicesView } from "./components/ServicesView";
import { AvailabilityRulesView } from "./components/AvailabilityRulesView";
import { CustomersView } from "./components/CustomersView";
import { NotificationsView } from "./components/NotificationsView";
import { ApiExplorerView } from "./components/ApiExplorerView";
import { AppointmentModal } from "./components/AppointmentModal";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import {
  Business,
  Service,
  Staff,
  Appointment,
  AnalyticsData,
  Customer,
  NotificationLog,
} from "./types";
import { api } from "./api";

function AppContent() {
  const { currentUser } = useAuth();
  const [currentView, setCurrentView] = useState<NavView>("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [latencyMs, setLatencyMs] = useState(14);

  // Core App Data
  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [modalPrefilledDate, setModalPrefilledDate] = useState<string | undefined>(undefined);

  // Load All System Data
  const loadData = useCallback(async () => {
    const t0 = performance.now();
    try {
      const [bizRes, srvRes, stfRes, aptRes, anaRes, cusRes, notRes] = await Promise.all([
        api.getBusiness(),
        api.getServices(),
        api.getStaff(),
        api.getAppointments(),
        api.getAnalytics(),
        api.getCustomers(),
        api.getNotifications(),
      ]);

      setBusiness(bizRes);
      setServices(srvRes);
      setStaffList(stfRes);
      setAppointments(aptRes);
      setAnalytics(anaRes);
      setCustomers(cusRes);
      setNotifications(notRes);

      const roundTrip = Math.round(performance.now() - t0);
      setLatencyMs(roundTrip > 0 ? roundTrip : 12);
    } catch (err) {
      console.error("Error loading SaaS data:", err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // If role is switched to "public", auto-switch to booking portal
  useEffect(() => {
    if (currentUser.role === "public" && currentView !== "booking" && currentView !== "api_docs") {
      setCurrentView("booking");
    }
  }, [currentUser.role, currentView]);

  const handleOpenNewAppointment = (prefilledDate?: string) => {
    setSelectedAppointment(null);
    setModalPrefilledDate(prefilledDate);
    setIsModalOpen(true);
  };

  const handleSelectAppointment = (apt: Appointment) => {
    setSelectedAppointment(apt);
    setModalPrefilledDate(undefined);
    setIsModalOpen(true);
  };

  // Filter items if search query is provided
  const filteredAppointments = appointments.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.customer_name.toLowerCase().includes(q) ||
      (a.customer_email && a.customer_email.toLowerCase().includes(q)) ||
      (a.service_name && a.service_name.toLowerCase().includes(q)) ||
      (a.staff_name && a.staff_name.toLowerCase().includes(q))
    );
  });

  return (
    <div id="appointify-app-root" className="h-screen w-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 transition-colors">
      {/* Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onSelectView={setCurrentView}
        latencyMs={latencyMs}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notificationCount={notifications.length > 0 ? notifications.length : 3}
          onOpenNewAppointment={() => handleOpenNewAppointment()}
        />

        {/* Scrollable Main Viewport */}
        <main id="main-content-viewport" className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {currentView === "dashboard" && (
              <DashboardView
                analytics={analytics}
                appointments={filteredAppointments}
                staffList={staffList}
                services={services}
                onOpenNewAppointment={() => handleOpenNewAppointment()}
                onSelectAppointment={handleSelectAppointment}
                onNavigateView={setCurrentView}
              />
            )}

            {currentView === "calendar" && (
              <CalendarView
                appointments={filteredAppointments}
                staffList={staffList}
                services={services}
                onSelectAppointment={handleSelectAppointment}
                onOpenNewAppointment={handleOpenNewAppointment}
              />
            )}

            {currentView === "booking" && (
              <PublicBookingView
                business={business}
                services={services}
                staffList={staffList}
                onBookingComplete={loadData}
              />
            )}

            {currentView === "staff" && (
              <StaffView
                staffList={staffList}
                services={services}
                onRefresh={loadData}
              />
            )}

            {currentView === "services" && (
              <ServicesView
                services={services}
                staffList={staffList}
                onRefresh={loadData}
              />
            )}

            {currentView === "rules" && (
              <AvailabilityRulesView
                business={business}
                onRefresh={loadData}
              />
            )}

            {currentView === "customers" && (
              <CustomersView
                customers={customers}
                appointments={appointments}
              />
            )}

            {currentView === "notifications" && (
              <NotificationsView notifications={notifications} />
            )}

            {currentView === "api_docs" && <ApiExplorerView />}
          </div>
        </main>
      </div>

      {/* Global Appointment Modal */}
      <AppointmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedAppointment={selectedAppointment}
        prefilledDate={modalPrefilledDate}
        services={services}
        staffList={staffList}
        onRefresh={loadData}
      />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
