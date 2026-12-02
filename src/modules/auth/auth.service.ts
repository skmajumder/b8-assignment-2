import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type { ISignup } from "./auth.interface";
import AppError from "../../utils/AppError";

const createUserIntoDB = async (payload: ISignup) => {
  const { name, email, password, role } = payload;

  // * hash the password
  const salt = await bcrypt.genSalt(10);
  const hashPassword = await bcrypt.hash(password, salt);

  // * never return the password
  const query = `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
  `;
  const value = [name, email, hashPassword, role];

  try {
    const result = await pool.query(query, value);

    return result.rows[0];
  } catch (error: any) {
    // * unique violation on email
    if (error.code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
};

export const authService = {
  createUserIntoDB,
};
