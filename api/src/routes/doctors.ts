import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { bearer } from "@elysiajs/bearer";
import { db, doctors, doctor_schedules, appointments, patients } from "../db";
import { eq, like, or, and, desc } from "drizzle-orm";
import { successResponse, errorResponse } from "../utils/types";

const STUDENT_ID = "2351060414";

const updateDoctorSchema = t.Object({
  full_name: t.Optional(t.String({ minLength: 1 })),
  phone_number: t.Optional(t.String()),
  specialization: t.Optional(t.Union([
    t.Literal("Cardiology"),
    t.Literal("Dermatology"),
    t.Literal("Pediatrics"),
    t.Literal("Orthopedics"),
    t.Literal("General"),
  ])),
  qualification: t.Optional(t.String()),
  experience: t.Optional(t.Number({ minimum: 0 })),
  consultation_fee: t.Optional(t.Number({ minimum: 0 })),
  is_active: t.Optional(t.Boolean()),
});

const createScheduleSchema = t.Object({
  day_of_week: t.Number({ minimum: 1, maximum: 7 }),
  start_time: t.String(),
  end_time: t.String(),
  is_available: t.Optional(t.Boolean()),
});

const updateScheduleSchema = t.Object({
  day_of_week: t.Optional(t.Number({ minimum: 1, maximum: 7 })),
  start_time: t.Optional(t.String()),
  end_time: t.Optional(t.String()),
  is_available: t.Optional(t.Boolean()),
});

export const doctorRoutes = new Elysia({ prefix: "/api/doctors" })
  .use(jwt({
    name: "jwt",
    secret: process.env.JWT_SECRET || "medical_appointment_secret_key_2351060414",
    exp: "7d",
    schema: t.Object({
      id: t.String(),
      email: t.String(),
      role: t.String(),
      student_id: t.String(),
    }),
  }))
  .use(bearer())
  .derive(async ({ jwt, bearer }) => {
    if (!bearer) {
      return { user: null, role: null };
    }
    try {
      const decoded = await jwt.verify(bearer) as any;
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

  .get("/", async ({ query }) => {
    try {
      const { search, specialization, available_only } = query;
      let conditions: any[] = [];

      if (search) {
        conditions.push(or(
          like(doctors.full_name, `%${search}%`),
          like(doctors.specialization, `%${search}%`)
        ));
      }

      if (specialization) {
        conditions.push(eq(doctors.specialization, specialization));
      }

      if (available_only === "true") {
        conditions.push(eq(doctors.is_active, true));
      }

      let doctorQuery = db.select({
        id: doctors.id,
        email: doctors.email,
        full_name: doctors.full_name,
        phone_number: doctors.phone_number,
        specialization: doctors.specialization,
        qualification: doctors.qualification,
        experience: doctors.experience,
        consultation_fee: doctors.consultation_fee,
        rating: doctors.rating,
        is_active: doctors.is_active,
        created_at: doctors.created_at,
        updated_at: doctors.updated_at,
      }).from(doctors);

      if (conditions.length > 0) {
        doctorQuery = doctorQuery.where(and(...conditions)) as any;
      }

      const allDoctors = await doctorQuery;

      return successResponse({
        doctors: allDoctors,
        total: allDoctors.length,
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get doctors error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    query: t.Object({
      search: t.Optional(t.String()),
      specialization: t.Optional(t.String()),
      available_only: t.Optional(t.String()),
    }),
  })

  .get("/:id", async ({ params }) => {
    try {
      const doctorId = parseInt(params.id);

      const [doctor] = await db.select({
        id: doctors.id,
        email: doctors.email,
        full_name: doctors.full_name,
        phone_number: doctors.phone_number,
        specialization: doctors.specialization,
        qualification: doctors.qualification,
        experience: doctors.experience,
        consultation_fee: doctors.consultation_fee,
        rating: doctors.rating,
        is_active: doctors.is_active,
        created_at: doctors.created_at,
        updated_at: doctors.updated_at,
      }).from(doctors).where(eq(doctors.id, doctorId)).limit(1);

      if (!doctor) {
        return errorResponse("NOT_FOUND", "Doctor not found");
      }

      const schedules = await db.select().from(doctor_schedules)
        .where(eq(doctor_schedules.doctor_id, doctorId))
        .orderBy(doctor_schedules.day_of_week, doctor_schedules.start_time);

      return successResponse({
        doctor: { ...doctor, schedules },
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get doctor error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
  })

  .put("/:id", async ({ params, body, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const doctorId = parseInt(params.id);

    if (role !== "doctor" || user.id !== doctorId) {
      return errorResponse("FORBIDDEN", "You can only update your own profile");
    }

    try {
      const [existingDoctor] = await db.select().from(doctors).where(eq(doctors.id, doctorId)).limit(1);

      if (!existingDoctor) {
        return errorResponse("NOT_FOUND", "Doctor not found");
      }

      const [updatedDoctor] = await db.update(doctors)
        .set({ ...body, updated_at: new Date() })
        .where(eq(doctors.id, doctorId))
        .returning();

      const { password: _, ...doctorData } = updatedDoctor;

      return successResponse({
        doctor: doctorData,
        student_id: STUDENT_ID,
      }, "Doctor updated successfully");
    } catch (error: any) {
      console.error("Update doctor error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
    body: updateDoctorSchema,
  })

  .get("/:id/appointments", async ({ params, query, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const doctorId = parseInt(params.id);

    if (role !== "doctor" || user.id !== doctorId) {
      return errorResponse("FORBIDDEN", "You can only view your own appointments");
    }

    try {
      const { status, date, page = "1", limit = "10" } = query;
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = (pageNum - 1) * limitNum;

      const [doctor] = await db.select().from(doctors).where(eq(doctors.id, doctorId)).limit(1);
      if (!doctor) {
        return errorResponse("NOT_FOUND", "Doctor not found");
      }

      let doctorAppointments = await db.select({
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
        patient_gender: patients.gender,
        patient_blood_type: patients.blood_type,
      })
        .from(appointments)
        .leftJoin(patients, eq(appointments.patient_id, patients.id))
        .where(eq(appointments.doctor_id, doctorId))
        .orderBy(desc(appointments.appointment_date))
        .limit(limitNum)
        .offset(offset);

      if (status) {
        doctorAppointments = doctorAppointments.filter(apt => apt.status === status);
      }

      if (date) {
        const filterDate = new Date(date).toISOString().split("T")[0];
        doctorAppointments = doctorAppointments.filter(apt => {
          const aptDate = new Date(apt.appointment_date).toISOString().split("T")[0];
          return aptDate === filterDate;
        });
      }

      return successResponse({
        appointments: doctorAppointments,
        total: doctorAppointments.length,
        page: pageNum,
        limit: limitNum,
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get doctor appointments error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
    query: t.Object({
      status: t.Optional(t.String()),
      date: t.Optional(t.String()),
      page: t.Optional(t.String()),
      limit: t.Optional(t.String()),
    }),
  })

  .post("/:id/schedules", async ({ params, body, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const doctorId = parseInt(params.id);

    if (role !== "doctor" || user.id !== doctorId) {
      return errorResponse("FORBIDDEN", "You can only manage your own schedules");
    }

    try {
      const [existingDoctor] = await db.select().from(doctors).where(eq(doctors.id, doctorId)).limit(1);

      if (!existingDoctor) {
        return errorResponse("NOT_FOUND", "Doctor not found");
      }

      if (body.start_time >= body.end_time) {
        return errorResponse("VALIDATION_ERROR", "Start time must be before end time");
      }

      const [newSchedule] = await db.insert(doctor_schedules).values({
        doctor_id: doctorId,
        day_of_week: body.day_of_week,
        start_time: body.start_time,
        end_time: body.end_time,
        is_available: body.is_available ?? true,
      }).returning();

      return successResponse({
        schedule: newSchedule,
        student_id: STUDENT_ID,
      }, "Schedule created successfully");
    } catch (error: any) {
      console.error("Create schedule error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
    body: createScheduleSchema,
  })

  .get("/:id/schedules", async ({ params }) => {
    try {
      const doctorId = parseInt(params.id);

      const [doctor] = await db.select().from(doctors).where(eq(doctors.id, doctorId)).limit(1);

      if (!doctor) {
        return errorResponse("NOT_FOUND", "Doctor not found");
      }

      const schedules = await db.select().from(doctor_schedules)
        .where(eq(doctor_schedules.doctor_id, doctorId))
        .orderBy(doctor_schedules.day_of_week, doctor_schedules.start_time);

      return successResponse({
        schedules,
        total: schedules.length,
        student_id: STUDENT_ID,
      });
    } catch (error: any) {
      console.error("Get schedules error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String() }),
  })

  .put("/:id/schedules/:schedule_id", async ({ params, body, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const doctorId = parseInt(params.id);
    const scheduleId = parseInt(params.schedule_id);

    if (role !== "doctor" || user.id !== doctorId) {
      return errorResponse("FORBIDDEN", "You can only manage your own schedules");
    }

    try {
      const [existingSchedule] = await db.select().from(doctor_schedules)
        .where(and(eq(doctor_schedules.id, scheduleId), eq(doctor_schedules.doctor_id, doctorId)))
        .limit(1);

      if (!existingSchedule) {
        return errorResponse("NOT_FOUND", "Schedule not found");
      }

      const startTime = body.start_time || existingSchedule.start_time;
      const endTime = body.end_time || existingSchedule.end_time;

      if (startTime >= endTime) {
        return errorResponse("VALIDATION_ERROR", "Start time must be before end time");
      }

      const [updatedSchedule] = await db.update(doctor_schedules)
        .set({ ...body, updated_at: new Date() })
        .where(eq(doctor_schedules.id, scheduleId))
        .returning();

      return successResponse({
        schedule: updatedSchedule,
        student_id: STUDENT_ID,
      }, "Schedule updated successfully");
    } catch (error: any) {
      console.error("Update schedule error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String(), schedule_id: t.String() }),
    body: updateScheduleSchema,
  })

  .delete("/:id/schedules/:schedule_id", async ({ params, user, role }) => {
    if (!user) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    const doctorId = parseInt(params.id);
    const scheduleId = parseInt(params.schedule_id);

    if (role !== "doctor" || user.id !== doctorId) {
      return errorResponse("FORBIDDEN", "You can only manage your own schedules");
    }

    try {
      const [existingSchedule] = await db.select().from(doctor_schedules)
        .where(and(eq(doctor_schedules.id, scheduleId), eq(doctor_schedules.doctor_id, doctorId)))
        .limit(1);

      if (!existingSchedule) {
        return errorResponse("NOT_FOUND", "Schedule not found");
      }

      await db.delete(doctor_schedules).where(eq(doctor_schedules.id, scheduleId));

      return successResponse({
        student_id: STUDENT_ID,
      }, "Schedule deleted successfully");
    } catch (error: any) {
      console.error("Delete schedule error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  }, {
    params: t.Object({ id: t.String(), schedule_id: t.String() }),
  });
