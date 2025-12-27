import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { bearer } from "@elysiajs/bearer";
import { db, patients, appointments, doctors } from "../db";
import { eq, desc } from "drizzle-orm";
import { successResponse, errorResponse } from "../utils/types";

const STUDENT_ID = "2351060414";

const updatePatientSchema = t.Object({
  full_name: t.Optional(t.String({ minLength: 1 })),
  phone_number: t.Optional(t.String()),
  date_of_birth: t.Optional(t.String()),
  gender: t.Optional(t.Union([t.Literal("male"), t.Literal("female"), t.Literal("other")])),
  address: t.Optional(t.String()),
  blood_type: t.Optional(t.Union([t.Literal("A"), t.Literal("B"), t.Literal("AB"), t.Literal("O")])),
  emergency_contact: t.Optional(t.String()),
});

export const patientRoutes = new Elysia({ prefix: "/api/patients" })
  .use(jwt({
    name: "jwt",
    secret: process.env.JWT_SECRET || "medical_appointment_secret_key_2351060414",
    exp: "7d",
    schema: t.Object({
      id: t.String(),
      email: t.String(),
      role: t.String(),
    })
  }))
  .use(bearer())
  .derive(async ({ jwt, bearer }) => {
    if (!bearer) {
      return { user: null, role: null };
    }
    try {
      const decoded = await jwt.verify(bearer);
      if (!decoded) {
        return { user: null, role: null };
      }
      return {
        user: { id: Number(decoded.id), email: decoded.email, role: decoded.role },
        role: decoded.role,
      };
    } catch {
      return { user: null, role: null };
    }
  })

  .get("/", async ({ user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }
    if (role !== "doctor") {
      return errorResponse("FORBIDDEN", "Access denied. Doctor access only");
    }

    try {
      const allPatients = await db.select({
        id: patients.id,
        email: patients.email,
        full_name: patients.full_name,
        phone_number: patients.phone_number,
        date_of_birth: patients.date_of_birth,
        gender: patients.gender,
        address: patients.address,
        blood_type: patients.blood_type,
        emergency_contact: patients.emergency_contact,
        created_at: patients.created_at,
        updated_at: patients.updated_at,
      }).from(patients);

      return successResponse({
        patients: allPatients,
        total: allPatients.length,
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get patients error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  })

  .get("/:id", async ({ params, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const patientId = parseInt(params.id);

    if (role === "patient" && user.id !== patientId) {
      return errorResponse("FORBIDDEN", "You can only view your own profile");
    }

    try {
      const [patient] = await db.select({
        id: patients.id,
        email: patients.email,
        full_name: patients.full_name,
        phone_number: patients.phone_number,
        date_of_birth: patients.date_of_birth,
        gender: patients.gender,
        address: patients.address,
        blood_type: patients.blood_type,
        emergency_contact: patients.emergency_contact,
        created_at: patients.created_at,
        updated_at: patients.updated_at,
      }).from(patients).where(eq(patients.id, patientId)).limit(1);

      if (!patient) {
        return errorResponse("NOT_FOUND", "Patient not found");
      }

      return successResponse({
        patient,
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get patient error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
  })

  .put("/:id", async ({ params, body, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const patientId = parseInt(params.id);

    if (role !== "patient" || user.id !== patientId) {
      return errorResponse("FORBIDDEN", "You can only update your own profile");
    }

    try {
      const [existingPatient] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);

      if (!existingPatient) {
        return errorResponse("NOT_FOUND", "Patient not found");
      }

      const [updatedPatient] = await db.update(patients)
        .set({ ...body, updated_at: new Date() })
        .where(eq(patients.id, patientId))
        .returning();

      const { password: _, ...patientData } = updatedPatient;

      return successResponse({
        patient: patientData,
        student_id: STUDENT_ID,
      }, "Patient updated successfully");
    } catch (error: any) {
      console.error("Update patient error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
    body: updatePatientSchema,
  })

  .get("/:id/appointments", async ({ params, query, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const patientId = parseInt(params.id);

    if (role === "patient" && user.id !== patientId) {
      return errorResponse("FORBIDDEN", "You can only view your own appointments");
    }

    try {
      const { status, page = "1", limit = "10" } = query;
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = (pageNum - 1) * limitNum;

      const [patient] = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
      if (!patient) {
        return errorResponse("NOT_FOUND", "Patient not found");
      }

      let patientAppointments = await db.select({
        id: appointments.id,
        patient_id: appointments.patient_id,
        doctor_id: appointments.doctor_id,
        appointment_date: appointments.appointment_date,
        appointment_time: appointments.appointment_time,
        reason: appointments.reason,
        status: appointments.status,
        diagnosis: appointments.diagnosis,
        prescription: appointments.prescription,
        notes: appointments.notes,
        created_at: appointments.created_at,
        updated_at: appointments.updated_at,
        doctor_name: doctors.full_name,
        doctor_email: doctors.email,
        doctor_specialization: doctors.specialization,
        doctor_phone: doctors.phone_number,
      })
        .from(appointments)
        .leftJoin(doctors, eq(appointments.doctor_id, doctors.id))
        .where(eq(appointments.patient_id, patientId))
        .orderBy(desc(appointments.appointment_date))
        .limit(limitNum)
        .offset(offset);

      if (status) {
        patientAppointments = patientAppointments.filter(apt => apt.status === status);
      }

      return successResponse({
        appointments: patientAppointments,
        total: patientAppointments.length,
        page: pageNum,
        limit: limitNum,
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get patient appointments error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
    query: t.Object({
      status: t.Optional(t.String()),
      page: t.Optional(t.String()),
      limit: t.Optional(t.String()),
    }),
  });
