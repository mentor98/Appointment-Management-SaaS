import React, { createContext, useContext, useState, useEffect } from "react";
import { User, UserRole } from "../types";

interface AuthContextType {
  currentUser: User;
  setRole: (role: UserRole) => void;
  businessId: string;
  setBusinessId: (id: string) => void;
}

const DEFAULT_USERS: Record<UserRole, User> = {
  admin: {
    id: "usr-admin-001",
    business_id: "biz-default-001",
    email: "sarah.admin@appointify.com",
    name: "Sarah Mitchell",
    role: "admin",
    phone: "+1 (555) 000-1111",
    timezone: "America/New_York",
  },
  owner: {
    id: "usr-owner-001",
    business_id: "biz-default-001",
    email: "owner@aurawellness.com",
    name: "Dr. Alexander Ross",
    role: "owner",
    phone: "+1 (555) 123-4567",
    timezone: "America/New_York",
  },
  staff: {
    id: "usr-staff-001",
    business_id: "biz-default-001",
    email: "aris@aurawellness.com",
    name: "Dr. Aris Thorne",
    role: "staff",
    phone: "+1 (555) 111-2222",
    timezone: "America/New_York",
  },
  customer: {
    id: "usr-cust-001",
    business_id: "biz-default-001",
    email: "james.wilson@example.com",
    name: "James Wilson",
    role: "customer",
    phone: "+1 (555) 777-8888",
    timezone: "America/New_York",
  },
  public: {
    id: "usr-guest-000",
    business_id: "biz-default-001",
    email: "guest@example.com",
    name: "Guest Visitor",
    role: "public",
    timezone: "America/New_York",
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentRole, setCurrentRole] = useState<UserRole>("admin");
  const [businessId, setBusinessId] = useState<string>("biz-default-001");

  const setRole = (role: UserRole) => {
    setCurrentRole(role);
  };

  const currentUser = DEFAULT_USERS[currentRole];

  return (
    <AuthContext.Provider value={{ currentUser, setRole, businessId, setBusinessId }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
