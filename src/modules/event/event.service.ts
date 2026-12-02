import { pool } from "../../config/db";
import type { ICreateEvent } from "./event.interface";
import AppError from "../../utils/AppError";

const createEventIntoDB = async (
  payload: ICreateEvent,
  organizer_id: number,
) => {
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

const getEventByIDFromDB = async (id: number) => {
  // * get the event
  const query = `SELECT * FROM events WHERE id = $1;`;
  const value = [id];

  const result = await pool.query(query, value);

  // * throw error if event not found
  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  // * get the organizer of the event
  const event = result.rows[0];
  const organizerQuery = `SELECT id, name, email FROM users WHERE id = $1;`;
  const organizerValue = [event.organizer_id];

  const organizer = await pool.query(organizerQuery, organizerValue);

  return { ...event, organizer: organizer.rows[0] };
};

const getAllEventFromDB = async (search: string | undefined) => {
  // * without search return all events, with search do a case-insensitive partial match
  const value = search ? [`%${search}%`] : [];

  const query =
    value.length > 0
      ? `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC;`
      : `SELECT * FROM events ORDER BY created_at DESC;`;

  const result = await pool.query(query, value);

  return result.rows;
};

export const eventService = {
  createEventIntoDB,
  getEventByIDFromDB,
  getAllEventFromDB,
};
