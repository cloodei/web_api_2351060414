import { jwt } from "@elysiajs/jwt";
import { bearer } from "@elysiajs/bearer";
import { Elysia, t } from "elysia";
import { eq, and, ne, desc } from "drizzle-orm";
import { successResponse, errorResponse } from "../utils/types";
import { db, appointments, patients, doctors, doctor_schedules } from "../db";

const STUDENT_ID = "2351060414";

const createAppointmentSchema = t.Object({
  doctor_id: t.Number({ minimum: 1 }),
  appointment_date: t.String(),
  appointment_time: t.String(),
  reason: t.String({ minLength: 1 }),
});

const completeAppointmentSchema = t.Object({
  diagnosis: t.String({ minLength: 1 }),
  prescription: t.Optional(t.String()),
  notes: t.Optional(t.String()),
});

async function isDoctorAvailable(doctorId: number, date: string, time: string): Promise<boolean> {
  const appointmentDate = new Date(date);
  const dayOfWeek = appointmentDate.getDay();
  const dayNumber = dayOfWeek === 0 ? 7 : dayOfWeek;

  const schedules = await db.select()
    .from(doctor_schedules)
    .where(and(
      eq(doctor_schedules.doctor_id, doctorId),
      eq(doctor_schedules.day_of_week, dayNumber),
      eq(doctor_schedules.is_available, true)
    ));

  if (schedules.length === 0) return false;

  for (const schedule of schedules) {
    if (time >= schedule.start_time && time < schedule.end_time) {
      return true;
    }
  }

  return false;
}

async function isTimeSlotBooked(doctorId: number, date: string, time: string): Promise<boolean> {
  const appointmentDate = new Date(date);

  const existingAppointments = await db.select()
    .from(appointments)
    .where(and(
      eq(appointments.doctor_id, doctorId),
      eq(appointments.appointment_time, time),
      ne(appointments.status, "cancelled")
    ));

  const filteredAppointments = existingAppointments.filter(apt => {
    const aptDate = new Date(apt.appointment_date).toISOString().split("T")[0];
    const targetDate = appointmentDate.toISOString().split("T")[0];
    return aptDate === targetDate;
  });

  return filteredAppointments.length > 0;
}

export const appointmentRoutes = new Elysia({ prefix: "/api/appointments" })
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

  .post("/", async ({ body, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    if (role !== "patient") {
      return errorResponse("FORBIDDEN", "Only patients can book appointments");
    }

    try {
      const { doctor_id, appointment_date, appointment_time, reason } = body;

      const appointmentDateTime = new Date(`${appointment_date}T${appointment_time}:00`);
      const now = new Date();

      if (appointmentDateTime < now) {
        return errorResponse("VALIDATION_ERROR", "Appointment date cannot be in the past");
      }

      const [doctor] = await db.select()
        .from(doctors)
        .where(eq(doctors.id, doctor_id))
        .limit(1);

      if (!doctor) {
        return errorResponse("NOT_FOUND", "Doctor not found");
      }

      if (!doctor.is_active) {
        return errorResponse("VALIDATION_ERROR", "Doctor is not available");
      }

      const available = await isDoctorAvailable(doctor_id, appointment_date, appointment_time);
      if (!available) {
        return errorResponse("VALIDATION_ERROR", "Doctor is not available at this time slot");
      }

      const booked = await isTimeSlotBooked(doctor_id, appointment_date, appointment_time);
      if (booked) {
        return errorResponse("VALIDATION_ERROR", "This time slot is already booked");
      }

      const [newAppointment] = await db.insert(appointments).values({
        patient_id: user.id,
        doctor_id,
        appointment_date: new Date(appointment_date),
        appointment_time,
        reason,
        status: "scheduled",
      }).returning();

      const { password: _, ...doctorData } = doctor;

      return successResponse({
        appointment: { ...newAppointment, doctor: doctorData },
        student_id: STUDENT_ID,
      }, "Appointment created successfully");

    } catch (error: any) {
      console.error("Create appointment error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, { body: createAppointmentSchema })

  .get("/", async ({ query, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    try {
      const { date, status, page = "1", limit = "10" } = query;
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = (pageNum - 1) * limitNum;

      let allAppointments: any[] = [];

      if (role === "doctor") {
        allAppointments = await db.select({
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
          patient_name: patients.full_name,
          patient_email: patients.email,
          patient_phone: patients.phone_number,
        })
          .from(appointments)
          .leftJoin(patients, eq(appointments.patient_id, patients.id))
          .where(eq(appointments.doctor_id, user.id))
          .orderBy(desc(appointments.appointment_date))
          .limit(limitNum)
          .offset(offset);
      } else if (role === "patient") {
        allAppointments = await db.select({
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
        })
          .from(appointments)
          .leftJoin(doctors, eq(appointments.doctor_id, doctors.id))
          .where(eq(appointments.patient_id, user.id))
          .orderBy(desc(appointments.appointment_date))
          .limit(limitNum)
          .offset(offset);
      }

      if (date) {
        const filterDate = new Date(date).toISOString().split("T")[0];
        allAppointments = allAppointments.filter(apt => {
          const aptDate = new Date(apt.appointment_date).toISOString().split("T")[0];
          return aptDate === filterDate;
        });
      }

      if (status) {
        allAppointments = allAppointments.filter(apt => apt.status === status);
      }

      return successResponse({
        appointments: allAppointments,
        total: allAppointments.length,
        page: pageNum,
        limit: limitNum,
        student_id: STUDENT_ID,
      });

    } catch (error: any) {
      console.error("Get appointments error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    query: t.Object({
      date: t.Optional(t.String()),
      status: t.Optional(t.String()),
      page: t.Optional(t.String()),
      limit: t.Optional(t.String()),
    }),
  })

  .get("/:id", async ({ params, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    try {
      const appointmentId = parseInt(params.id);

      const [appointment] = await db.select()
        .from(appointments)
        .where(eq(appointments.id, appointmentId))
        .limit(1);

      if (!appointment) {
        return errorResponse("NOT_FOUND", "Appointment not found");
      }

      if (role === "patient" && appointment.patient_id !== user.id) {
        return errorResponse("FORBIDDEN", "You can only view your own appointments");
      }

      if (role === "doctor" && appointment.doctor_id !== user.id) {
        return errorResponse("FORBIDDEN", "You can only view appointments assigned to you");
      }

      const [patient] = await db.select({
        id: patients.id,
        email: patients.email,
        full_name: patients.full_name,
        phone_number: patients.phone_number,
        gender: patients.gender,
        blood_type: patients.blood_type,
      }).from(patients).where(eq(patients.id, appointment.patient_id)).limit(1);

      const [doctor] = await db.select({
        id: doctors.id,
        email: doctors.email,
        full_name: doctors.full_name,
        phone_number: doctors.phone_number,
        specialization: doctors.specialization,
        qualification: doctors.qualification,
        consultation_fee: doctors.consultation_fee,
        rating: doctors.rating,
      }).from(doctors).where(eq(doctors.id, appointment.doctor_id)).limit(1);

      return successResponse({
        appointment: { ...appointment, patient, doctor },
        student_id: STUDENT_ID,
      });

    } catch (error: any) {
      console.error("Get appointment error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
  })

  .put("/:id/confirm", async ({ params, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    if (role !== "doctor") {
      return errorResponse("FORBIDDEN", "Only doctors can confirm appointments");
    }

    try {
      const appointmentId = parseInt(params.id);

      const [appointment] = await db.select()
        .from(appointments)
        .where(eq(appointments.id, appointmentId))
        .limit(1);

      if (!appointment) {
        return errorResponse("NOT_FOUND", "Appointment not found");
      }

      if (appointment.doctor_id !== user.id) {
        return errorResponse("FORBIDDEN", "You can only confirm your own appointments");
      }

      if (appointment.status !== "scheduled") {
        return errorResponse("VALIDATION_ERROR", `Cannot confirm appointment with status: ${appointment.status}`);
      }

      const [updatedAppointment] = await db.update(appointments)
        .set({ status: "confirmed", updated_at: new Date() })
        .where(eq(appointments.id, appointmentId))
        .returning();

      return successResponse({
        appointment: updatedAppointment,
        student_id: STUDENT_ID,
      }, "Appointment confirmed successfully");

    } catch (error: any) {
      console.error("Confirm appointment error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
  })

  .put("/:id/complete", async ({ params, body, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    if (role !== "doctor") {
      return errorResponse("FORBIDDEN", "Only doctors can complete appointments");
    }

    try {
      const appointmentId = parseInt(params.id);

      const [appointment] = await db.select()
        .from(appointments)
        .where(eq(appointments.id, appointmentId))
        .limit(1);

      if (!appointment) {
        return errorResponse("NOT_FOUND", "Appointment not found");
      }

      if (appointment.doctor_id !== user.id) {
        return errorResponse("FORBIDDEN", "You can only complete your own appointments");
      }

      if (appointment.status !== "scheduled" && appointment.status !== "confirmed") {
        return errorResponse("VALIDATION_ERROR", `Cannot complete appointment with status: ${appointment.status}`);
      }

      const [updatedAppointment] = await db.update(appointments)
        .set({
          status: "completed",
          diagnosis: body.diagnosis,
          prescription: body.prescription,
          notes: body.notes,
          updated_at: new Date(),
        })
        .where(eq(appointments.id, appointmentId))
        .returning();

      return successResponse({
        appointment: updatedAppointment,
        student_id: STUDENT_ID,
      }, "Appointment completed successfully");

    } catch (error: any) {
      console.error("Complete appointment error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
    body: completeAppointmentSchema,
  })

  .delete("/:id", async ({ params, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    try {
      const appointmentId = parseInt(params.id);

      const [appointment] = await db.select()
        .from(appointments)
        .where(eq(appointments.id, appointmentId))
        .limit(1);

      if (!appointment) {
        return errorResponse("NOT_FOUND", "Appointment not found");
      }

      if (role === "patient") {
        if (appointment.patient_id !== user.id) {
          return errorResponse("FORBIDDEN", "You can only cancel your own appointments");
        }

        if (appointment.status !== "scheduled" && appointment.status !== "confirmed") {
          return errorResponse("VALIDATION_ERROR", `Cannot cancel appointment with status: ${appointment.status}`);
        }
      } else if (role === "doctor") {
        if (appointment.doctor_id !== user.id) {
          return errorResponse("FORBIDDEN", "You can only cancel appointments assigned to you");
        }
      }

      const [updatedAppointment] = await db.update(appointments)
        .set({ status: "cancelled", updated_at: new Date() })
        .where(eq(appointments.id, appointmentId))
        .returning();

      return successResponse({
        appointment: updatedAppointment,
        student_id: STUDENT_ID,
      }, "Appointment cancelled successfully");

    } catch (error: any) {
      console.error("Cancel appointment error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
  });
