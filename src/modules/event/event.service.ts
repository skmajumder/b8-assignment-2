import { pool } from "../../config/db";
import type { ICreateEvent, IUpdateEvent } from "./event.interface";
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

const updateEventFromDB = async (
  payload: IUpdateEvent,
  id: number,
  organizer_id: number,
) => {
  // * 1. find the event, throw error if not found
  const query = `SELECT * FROM events WHERE id = $1;`;
  const value = [id];

  const result = await pool.query(query, value);

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  // * 2. only the organizer of the event can update it
  const event = result.rows[0];
  if (event.organizer_id !== organizer_id) {
    throw new AppError(403, "Forbidden");
  }

  // * 3. build the SET part dynamically from the fields sent in the body
  // * field names come from the validated payload, never from the raw body
  const fields = Object.keys(payload) as (keyof IUpdateEvent)[];
  const setClause: string[] = [];
  const updateValue: unknown[] = [];

  for (const field of fields) {
    updateValue.push(payload[field]);
    setClause.push(`${field} = $${updateValue.length}`);
  }

  // * 4. seat adjustment: available_seats = new total_seats - tickets already sold
  if (payload.total_seats !== undefined) {
    const soldQuery = `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed';
    `;
    const soldValue = [id];

    const soldResult = await pool.query(soldQuery, soldValue);
    const sold = Number(soldResult.rows[0].sold);
    const available_seats = payload.total_seats - sold;

    if (available_seats < 0) {
      throw new AppError(
        400,
        "Total seats cannot be lower than tickets already sold",
      );
    }

    updateValue.push(available_seats);
    setClause.push(`available_seats = $${updateValue.length}`);
  }

  updateValue.push(id);

  const updateQuery = `
    UPDATE events
    SET ${setClause.join(", ")}, updated_at = NOW()
    WHERE id = $${updateValue.length}
    RETURNING *
  `;

  const updateResult = await pool.query(updateQuery, updateValue);

  return updateResult.rows[0];
};

const deleteEventFromDB = async (id: number, organizer_id: number) => {
  const eventQuery = `SELECT * FROM events WHERE id = $1;`;
  const eventValue = [id];

  const eventResult = await pool.query(eventQuery, eventValue);

  if (eventResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }
  if (eventResult.rows[0].organizer_id !== organizer_id) {
    throw new AppError(403, "Forbidden");
  }

  const bookingQuery = `
    SELECT 1 FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
    LIMIT 1;
  `;
  const bookingValue = [id];
  const bookingResult = await pool.query(bookingQuery, bookingValue);
  if (bookingResult.rowCount !== 0)
    
    throw new AppError(400, "Event has confirmed bookings");

  const deleteQuery = `DELETE FROM events WHERE id = $1;`;
  const deleteValue = [id];
  await pool.query(deleteQuery, deleteValue);
};

export const eventService = {
  createEventIntoDB,
  getEventByIDFromDB,
  getAllEventFromDB,
  updateEventFromDB,
  deleteEventFromDB,
};
