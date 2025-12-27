import { drizzle } from "drizzle-orm/bun-sql";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:123456@localhost:5432/medical_db";
export const db = drizzle(databaseUrl);

export * from "./schema";
