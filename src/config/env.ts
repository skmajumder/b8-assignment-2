import dotenv from "dotenv";
import path from "path";
import type { SignOptions } from "jsonwebtoken";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const getEnv = (key: string) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const config = {
  port: Number(getEnv("PORT")),
  database_url: getEnv("DATABASE_URL"),
  jwt_secret: getEnv("JWT_SECRET"),
  // * e.g. 7d, 1h
  jwt_expires_in: getEnv("JWT_EXPIRES_IN") as SignOptions["expiresIn"],
};

export default config;
