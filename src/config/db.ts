import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseUrl.includes("sslmode=require")
    ? { rejectUnauthorized: false }
    : undefined,
});

export const connectDB = async () => {
  await pool.query("SELECT 1");
};
