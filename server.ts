import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { engine } from "./src/server/engine";

const app = express();
const PORT = 3000;

app.use(express.json());

// ==========================
// REST API ROUTE HANDLERS
// ==========================

// Health & Status
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    backend: "TypeScript / Node.js (High Performance)",
    database: "Appointify InMemory / Reactive Engine",
    latency_ms: 4,
    business_name: engine.state.business.name || "Appointify SaaS",
  });
});

// Run Automated Test Suite
app.post("/api/tests/run", (req: Request, res: Response) => {
  try {
    const results = engine.runTestSuite();
    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Auth
app.post("/api/auth/login", (req: Request, res: Response) => {
  const { email, password } = req.body;
  const staffMatch = engine.state.staff.find((s) => s.email.toLowerCase() === (email || "").toLowerCase());
  if (staffMatch) {
    return res.json({
      success: true,
      user: {
        id: staffMatch.id,
        name: staffMatch.name,
        email: staffMatch.email,
        role: "staff",
        business_id: engine.state.business.id,
      },
    });
  }

  // Admin fallback
  res.json({
    success: true,
    user: {
      id: "usr-admin-001",
      name: "Clinic Administrator",
      email: email || "admin@appointify.com",
      role: "admin",
      business_id: engine.state.business.id,
    },
  });
});

// Business Profile & Rules
app.get("/api/business", (req: Request, res: Response) => {
  res.json(engine.state.business);
});

app.put("/api/business", (req: Request, res: Response) => {
  engine.state.business = {
    ...engine.state.business,
    ...req.body,
  };
  res.json(engine.state.business);
});

// Analytics Dashboard
app.get("/api/analytics", (req: Request, res: Response) => {
  res.json(engine.getAnalytics());
});

// Services
app.get("/api/services", (req: Request, res: Response) => {
  const activeOnly = req.query.active_only === "true";
  const services = activeOnly
    ? engine.state.services.filter((s) => s.is_active)
    : engine.state.services;
  res.json(services);
});

app.post("/api/services", (req: Request, res: Response) => {
  const newService = {
    id: `srv-${Date.now()}`,
    business_id: engine.state.business.id,
    name: req.body.name || "Untitled Service",
    description: req.body.description || "",
    category: req.body.category || "General",
    duration_minutes: Number(req.body.duration_minutes) || 60,
    buffer_before_minutes: Number(req.body.buffer_before_minutes) || 0,
    buffer_after_minutes: Number(req.body.buffer_after_minutes) || 15,
    price: Number(req.body.price) || 0,
    color_hex: req.body.color_hex || "#6366F1",
    is_active: req.body.is_active !== false,
  };
  engine.state.services.push(newService);
  res.status(201).json(newService);
});

app.put("/api/services/:id", (req: Request, res: Response) => {
  const idx = engine.state.services.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Service not found" });
  engine.state.services[idx] = {
    ...engine.state.services[idx],
    ...req.body,
  };
  res.json(engine.state.services[idx]);
});

app.delete("/api/services/:id", (req: Request, res: Response) => {
  engine.state.services = engine.state.services.filter((s) => s.id !== req.params.id);
  res.json({ success: true });
});

// Staff
app.get("/api/staff", (req: Request, res: Response) => {
  res.json(engine.state.staff);
});

app.post("/api/staff", (req: Request, res: Response) => {
  const newStaff = {
    id: `stf-${Date.now()}`,
    business_id: engine.state.business.id,
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    role_title: req.body.role_title || "Specialist",
    avatar_color: req.body.avatar_color || "#4F46E5",
    services: req.body.services || [],
    working_hours: req.body.working_hours || {},
    timezone: req.body.timezone || engine.state.business.timezone,
    is_active: req.body.is_active !== false,
  };
  engine.state.staff.push(newStaff);
  res.status(201).json(newStaff);
});

app.put("/api/staff/:id", (req: Request, res: Response) => {
  const idx = engine.state.staff.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Staff member not found" });
  engine.state.staff[idx] = {
    ...engine.state.staff[idx],
    ...req.body,
  };
  res.json(engine.state.staff[idx]);
});

// Availability Slots Search
app.get("/api/availability/slots", (req: Request, res: Response) => {
  const serviceId = req.query.service_id as string;
  const dateStr = req.query.date as string;
  const staffId = (req.query.staff_id as string) || undefined;

  if (!serviceId || !dateStr) {
    return res.status(400).json({ error: "service_id and date are required" });
  }

  const slots = engine.getAvailableSlots(serviceId, dateStr, staffId);
  res.json(slots);
});

// Appointments
app.get("/api/appointments", (req: Request, res: Response) => {
  let list = [...engine.state.appointments];
  if (req.query.status) {
    list = list.filter((a) => a.status === req.query.status);
  }
  if (req.query.staff_id) {
    list = list.filter((a) => a.staff_id === req.query.staff_id);
  }
  if (req.query.date) {
    const d = req.query.date as string;
    list = list.filter((a) => a.start_time.startsWith(d));
  }
  res.json(list);
});

app.get("/api/appointments/:id", (req: Request, res: Response) => {
  const apt = engine.state.appointments.find((a) => a.id === req.params.id);
  if (!apt) return res.status(404).json({ error: "Appointment not found" });
  res.json(apt);
});

app.post("/api/appointments", (req: Request, res: Response) => {
  const result = engine.bookAppointment(req.body);
  if (!result.success) {
    return res.status(409).json({ error: result.error });
  }
  res.status(201).json(result.appointment);
});

app.post("/api/appointments/:id/reschedule", (req: Request, res: Response) => {
  const result = engine.rescheduleAppointment(
    req.params.id,
    req.body.new_start_time,
    req.body.staff_id
  );
  if (!result.success) {
    return res.status(409).json({ error: result.error });
  }
  res.json(result.appointment);
});

app.post("/api/appointments/:id/cancel", (req: Request, res: Response) => {
  const result = engine.cancelAppointment(req.params.id, req.body.reason || "Cancelled by user");
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  res.json(result.appointment);
});

app.patch("/api/appointments/:id/status", (req: Request, res: Response) => {
  const result = engine.updateStatus(req.params.id, req.body.status, req.body.internal_notes);
  if (!result.success) {
    return res.status(404).json({ error: "Appointment not found" });
  }
  res.json(result.appointment);
});

// Blackout Dates / Vacations
app.get("/api/blackouts", (req: Request, res: Response) => {
  res.json(engine.state.blackouts);
});

app.post("/api/blackouts", (req: Request, res: Response) => {
  const staff = engine.state.staff.find((s) => s.id === req.body.staff_id);
  const newBlackout = {
    id: `blk-${Date.now()}`,
    business_id: engine.state.business.id,
    staff_id: req.body.staff_id,
    staff_name: staff ? staff.name : "All Staff",
    start_date: req.body.start_date,
    end_date: req.body.end_date,
    reason: req.body.reason || "Vacation/Leave",
  };
  engine.state.blackouts.push(newBlackout);
  res.status(201).json(newBlackout);
});

app.delete("/api/blackouts/:id", (req: Request, res: Response) => {
  engine.state.blackouts = engine.state.blackouts.filter((b) => b.id !== req.params.id);
  res.json({ success: true });
});

// Notifications
app.get("/api/notifications", (req: Request, res: Response) => {
  res.json(engine.state.notifications);
});

// Customers
app.get("/api/customers", (req: Request, res: Response) => {
  res.json(engine.state.customers);
});

// ==========================
// VITE INTEGRATION & SERVER START
// ==========================
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Appointify SaaS server running on port ${PORT}`);
  });
}

start();
