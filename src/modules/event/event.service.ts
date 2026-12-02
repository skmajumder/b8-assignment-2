import { pool } from "../../config/db";
import type { ICreateEvent } from "./event.interface";

const createEventIntoDB = async (payload: ICreateEvent, organizer_id: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  // * available_seats starts equal to total_seats
  const query = `
    INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
  `;
  const value = [
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
    organizer_id,
  ];

  const result = await pool.query(query, value);

  return result.rows[0];
};

export const eventService = {
  createEventIntoDB,
};
