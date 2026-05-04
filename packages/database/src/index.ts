import "dotenv/config";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to create the database client");
}

export const queryClient = postgres(databaseUrl, {
  max: Number(process.env.DB_POOL_SIZE ?? 10),
});

export const db = drizzle(queryClient, { schema });

export * from "./schema";
export { seedDatabase } from "./seed-data";
