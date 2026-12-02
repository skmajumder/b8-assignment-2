import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db";
import config from "../../config/env";
import type { ILogin, ISignup } from "./auth.interface";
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

const loginUserIntoDB = async (payload: ILogin) => {
  const { email, password: loginPassword } = payload;

  // * check if the user exist
  const query = `SELECT * FROM users WHERE email = $1`;
  const value = [email];
  const user = await pool.query(query, value);

  if (user.rowCount === 0) {
    throw new AppError(401, "Invalid email or password");
  }

  // * check if the password match
  const dbPassword = user.rows[0].password;
  const isPasswordMatch = await bcrypt.compare(loginPassword, dbPassword);
  if (!isPasswordMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  // * generate JWT token
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const token: string = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in,
  });

  // * never return the password
  const loggedInUser = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role,
  };

  return { token, user: loggedInUser };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
