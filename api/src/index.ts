import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { authRoutes } from "./routes/auth";
import { patientRoutes } from "./routes/patients";
import { doctorRoutes } from "./routes/doctors";
import { appointmentRoutes } from "./routes/appointments";
import { errorResponse } from "./utils/types";
import openapi from "@elysiajs/openapi";

const STUDENT_ID = "2351060414";

const app = new Elysia()
  .use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }))
  .use(openapi({
    path: "/docs",
    documentation: {
      info: {
        title: "Medical Appointment API",
        version: "1.0.0",
        description: "API for Medical Appointment System - Student ID: 2351060414",
      },
      tags: [
        { name: "Auth", description: "Authentication endpoints" },
        { name: "Doctors", description: "Doctor management endpoints" },
        { name: "Patients", description: "Patient management endpoints" },
        { name: "Appointments", description: "Appointment management endpoints" },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  }))
  .onError(({ code, error, set }) => {
    switch (code) {
      case "VALIDATION":
        set.status = 400;
        return errorResponse("VALIDATION_ERROR", error.message || "Invalid request data");

      case "NOT_FOUND":
        set.status = 404;
        return errorResponse("NOT_FOUND", "Resource not found");

      case "PARSE":
        set.status = 400;
        return errorResponse("PARSE_ERROR", "Invalid JSON format");

      case "INVALID_COOKIE_SIGNATURE":
        set.status = 401;
        return errorResponse("UNAUTHORIZED", "Invalid authentication");

      default:
        set.status = 500;
        const err = error as Error;
        return errorResponse("INTERNAL_ERROR", err?.message || "Something went wrong");
    }
  })
  .get("/", () => ({
    success: true,
    message: "Medical Appointment API is running",
    student_id: STUDENT_ID,
    version: "1.0.0",
    endpoints: {
      docs: "/docs",
      health: "/health",
      auth: "/api/auth",
      patients: "/api/patients",
      doctors: "/api/doctors",
      appointments: "/api/appointments",
    },
  }))
  .get("/health", () => ({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    student_id: STUDENT_ID,
  }))
  .use(authRoutes)
  .use(patientRoutes)
  .use(doctorRoutes)
  .use(appointmentRoutes)
  .listen(process.env.PORT || 3000);

console.log(`
🏥 Medical Appointment API
📍 Server: http://${app.server?.hostname}:${app.server?.port}
📚 Docs: http://${app.server?.hostname}:${app.server?.port}/docs
🎓 Student ID: ${STUDENT_ID}

Available Endpoints:
  Auth:
    POST /api/auth/register/patient
    POST /api/auth/register/doctor
    POST /api/auth/login
    GET  /api/auth/me

  Patients:
    GET  /api/patients
    GET  /api/patients/:id
    PUT  /api/patients/:id
    GET  /api/patients/:id/appointments

  Doctors:
    GET  /api/doctors
    GET  /api/doctors/:id
    PUT  /api/doctors/:id
    GET  /api/doctors/:id/appointments
    POST /api/doctors/:id/schedules
    GET  /api/doctors/:id/schedules
    PUT  /api/doctors/:id/schedules/:schedule_id
    DELETE /api/doctors/:id/schedules/:schedule_id

  Appointments:
    POST /api/appointments
    GET  /api/appointments
    GET  /api/appointments/:id
    PUT  /api/appointments/:id/confirm
    PUT  /api/appointments/:id/complete
    DELETE /api/appointments/:id
`);

export type App = typeof app;
