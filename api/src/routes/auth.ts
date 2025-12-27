import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { bearer } from "@elysiajs/bearer";
import { db, patients, doctors } from "../db";
import { eq } from "drizzle-orm";
import { successResponse, errorResponse } from "../utils/types";

const STUDENT_ID = "2351060414";

const hashPassword = async (password: string): Promise<string> => {
  return await Bun.password.hash(password, {
    algorithm: "bcrypt",
    cost: 10,
  });
};

const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return await Bun.password.verify(password, hash);
};

const registerPatientSchema = t.Object({
  email: t.String({ format: "email" }),
  password: t.String({ minLength: 6 }),
  full_name: t.String({ minLength: 1 }),
  phone_number: t.Optional(t.String()),
  date_of_birth: t.Optional(t.String()),
  gender: t.Optional(t.Union([t.Literal("male"), t.Literal("female"), t.Literal("other")])),
  address: t.Optional(t.String()),
  blood_type: t.Optional(t.Union([t.Literal("A"), t.Literal("B"), t.Literal("AB"), t.Literal("O")])),
  emergency_contact: t.Optional(t.String()),
});

const registerDoctorSchema = t.Object({
  email: t.String({ format: "email" }),
  password: t.String({ minLength: 6 }),
  full_name: t.String({ minLength: 1 }),
  phone_number: t.Optional(t.String()),
  specialization: t.Union([
    t.Literal("Cardiology"),
    t.Literal("Dermatology"),
    t.Literal("Pediatrics"),
    t.Literal("Orthopedics"),
    t.Literal("General"),
  ]),
  qualification: t.Optional(t.String()),
  experience: t.Optional(t.Number({ minimum: 0 })),
  consultation_fee: t.Number({ minimum: 0 }),
});

const loginSchema = t.Object({
  email: t.String({ format: "email" }),
  password: t.String({ minLength: 1 }),
});

export const authRoutes = new Elysia({ prefix: "/api/auth" })
  .use(jwt({
    name: "jwt",
    secret: process.env.JWT_SECRET || "medical_appointment_secret_key_2351060414",
    exp: "7d",
    schema: t.Object({
      id: t.String(),
      email: t.String(),
      role: t.String(),
      student_id: t.String(),
    })
  }))
  .use(bearer())
  .post("/register/patient", async ({ body, jwt }) => {
    try {
      const { email, password, full_name, phone_number, date_of_birth, gender, address, blood_type, emergency_contact } = body;

      const existingPatient = await db.select().from(patients).where(eq(patients.email, email)).limit(1);
      if (existingPatient.length > 0) {
        return errorResponse("EMAIL_EXISTS", "Email already registered as patient");
      }

      const existingDoctor = await db.select().from(doctors).where(eq(doctors.email, email)).limit(1);
      if (existingDoctor.length > 0) {
        return errorResponse("EMAIL_EXISTS", "Email already registered as doctor");
      }

      const hashedPassword = await hashPassword(password);

      const [newPatient] = await db.insert(patients).values({
        email,
        password: hashedPassword,
        full_name,
        phone_number,
        date_of_birth,
        gender,
        address,
        blood_type,
        emergency_contact,
      }).returning();

      const token = await jwt.sign({
        id: String(newPatient.id),
        email: newPatient.email,
        role: "patient",
        student_id: STUDENT_ID,
      });

      const { password: _, ...patientData } = newPatient;

      return successResponse({
        token,
        user: patientData,
        role: "patient",
        student_id: STUDENT_ID,
      }, "Patient registered successfully");

    } catch (error: any) {
      console.error("Register patient error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred during registration");
    }
  }, { body: registerPatientSchema })

  .post("/register/doctor", async ({ body, jwt }) => {
    try {
      const { email, password, full_name, phone_number, specialization, qualification, experience, consultation_fee } = body;

      const existingPatient = await db.select().from(patients).where(eq(patients.email, email)).limit(1);
      if (existingPatient.length > 0) {
        return errorResponse("EMAIL_EXISTS", "Email already registered as patient");
      }

      const existingDoctor = await db.select().from(doctors).where(eq(doctors.email, email)).limit(1);
      if (existingDoctor.length > 0) {
        return errorResponse("EMAIL_EXISTS", "Email already registered as doctor");
      }

      const hashedPassword = await hashPassword(password);

      const [newDoctor] = await db.insert(doctors).values({
        email,
        password: hashedPassword,
        full_name,
        phone_number,
        specialization,
        qualification,
        experience: experience || 0,
        consultation_fee,
        rating: 0.0,
        is_active: true,
      }).returning();

      const token = await jwt.sign({
        id: String(newDoctor.id),
        email: newDoctor.email,
        role: "doctor",
        student_id: STUDENT_ID,
      });

      const { password: _, ...doctorData } = newDoctor;

      return successResponse({
        token,
        user: doctorData,
        role: "doctor",
        student_id: STUDENT_ID,
      }, "Doctor registered successfully");

    } catch (error: any) {
      console.error("Register doctor error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred during registration");
    }
  }, { body: registerDoctorSchema })

  .post("/login", async ({ body, jwt }) => {
    try {
      const { email, password } = body;

      const patientResults = await db.select().from(patients).where(eq(patients.email, email)).limit(1);

      if (patientResults.length > 0) {
        const patient = patientResults[0];

        const isValidPassword = await verifyPassword(password, patient.password);
        if (!isValidPassword) {
          return errorResponse("INVALID_CREDENTIALS", "Invalid password");
        }

        const token = await jwt.sign({
          id: String(patient.id),
          email: patient.email,
          role: "patient",
          student_id: STUDENT_ID,
        });

        const { password: _, ...patientData } = patient;

        return successResponse({
          token,
          user: patientData,
          role: "patient",
          student_id: STUDENT_ID,
        }, "Login successful");
      }

      const doctorResults = await db.select().from(doctors).where(eq(doctors.email, email)).limit(1);

      if (doctorResults.length > 0) {
        const doctor = doctorResults[0];

        const isValidPassword = await verifyPassword(password, doctor.password);
        if (!isValidPassword) {
          return errorResponse("INVALID_CREDENTIALS", "Invalid password");
        }

        if (!doctor.is_active) {
          return errorResponse("ACCOUNT_INACTIVE", "Your account has been deactivated");
        }

        const token = await jwt.sign({
          id: String(doctor.id),
          email: doctor.email,
          role: "doctor",
          student_id: STUDENT_ID,
        });

        const { password: _, ...doctorData } = doctor;

        return successResponse({
          token,
          user: doctorData,
          role: "doctor",
          student_id: STUDENT_ID,
        }, "Login successful");
      }

      return errorResponse("INVALID_CREDENTIALS", "Invalid email or password");

    } catch (error: any) {
      console.error("Login error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred during login");
    }
  }, { body: loginSchema })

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

  .get("/me", async ({ user, role }) => {
    if (!user || !role) {
      return errorResponse("UNAUTHORIZED", "Authentication required");
    }

    try {
      if (role === "patient") {
        const [patient] = await db.select().from(patients).where(eq(patients.id, user.id)).limit(1);
        if (!patient) {
          return errorResponse("NOT_FOUND", "Patient not found");
        }
        const { password: _, ...patientData } = patient;
        return successResponse({
          user: patientData,
          role: "patient",
          student_id: STUDENT_ID,
        });
      } else if (role === "doctor") {
        const [doctor] = await db.select().from(doctors).where(eq(doctors.id, user.id)).limit(1);
        if (!doctor) {
          return errorResponse("NOT_FOUND", "Doctor not found");
        }
        const { password: _, ...doctorData } = doctor;
        return successResponse({
          user: doctorData,
          role: "doctor",
          student_id: STUDENT_ID,
        });
      }

      return errorResponse("UNAUTHORIZED", "Invalid role");
    } catch (error: any) {
      console.error("Get me error:", error);
      return errorResponse("INTERNAL_ERROR", error.message || "An error occurred");
    }
  });
