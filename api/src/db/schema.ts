import { pgTable, text, integer, real, boolean, timestamp, serial, unique, index, varchar } from "drizzle-orm/pg-core";

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  full_name: varchar("full_name", { length: 128 }).notNull(),
  phone_number: varchar("phone_number", { length: 32 }),
  date_of_birth: varchar("date_of_birth", { length: 255 }),
  gender: varchar("gender", { length: 32 }),
  address: text("address"),
  blood_type: text("blood_type"),
  emergency_contact: text("emergency_contact"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const doctors = pgTable("doctors", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  full_name: varchar("full_name", { length: 128 }).notNull(),
  phone_number: varchar("phone_number", { length: 32 }),
  specialization: varchar("specialization", { length: 128 }).notNull(),
  qualification: varchar("qualification", { length: 128 }),
  experience: integer("experience").default(0),
  consultation_fee: real("consultation_fee").notNull(),
  rating: real("rating").default(0.0),
  is_active: boolean("is_active").default(true),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  patient_id: integer("patient_id")
    .notNull()
    .references(() => patients.id),
  doctor_id: integer("doctor_id")
    .notNull()
    .references(() => doctors.id),
  appointment_date: timestamp("appointment_date").notNull(),
  appointment_time: text("appointment_time").notNull(), // 9:00, 14:00
  reason: text("reason").notNull(),
  status: varchar("status", { length: 32 }).default("scheduled"),
  diagnosis: text("diagnosis"),
  prescription: text("prescription"),
  notes: text("notes"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_appointments_patient_id").on(table.patient_id),
  index("idx_appointments_doctor_id").on(table.doctor_id),
  index("idx_appointments_date").on(table.appointment_date),
]);

export const doctor_schedules = pgTable("doctor_schedules", {
  id: serial("id").primaryKey(),
  doctor_id: integer("doctor_id")
    .notNull()
    .references(() => doctors.id, { onDelete: "cascade" }),
  day_of_week: integer("day_of_week").notNull(),
  start_time: varchar("start_time", { length: 64 }).notNull(), // 9:00, 14:00
  end_time: varchar("end_time", { length: 64 }).notNull(), // 11:00, 16:00
  is_available: boolean("is_available").default(true),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_doctor_schedules_doctor_id").on(table.doctor_id),
]);

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;

export type Doctor = typeof doctors.$inferSelect;
export type NewDoctor = typeof doctors.$inferInsert;

export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;

export type DoctorSchedule = typeof doctor_schedules.$inferSelect;
export type NewDoctorSchedule = typeof doctor_schedules.$inferInsert;
