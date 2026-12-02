import dotenv from "dotenv";
import path from "path";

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
  jwt_expires_in: getEnv("JWT_EXPIRES_IN"),
};

export default config;
