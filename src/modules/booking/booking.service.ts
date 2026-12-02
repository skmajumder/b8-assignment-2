import { pool } from "../../config/db";
import type { IBooking } from "./booking.interface";
import AppError from "../../utils/AppError";

const createBookingIntoDB = async (payload: IBooking, attendee_id: number) => {
  const { event_id, tickets_booked } = payload;

  // * 1. find the event, throw error if not found
  const eventQuery = `SELECT * FROM events WHERE id = $1;`;
  const eventValue = [event_id];

  const eventResult = await pool.query(eventQuery, eventValue);

  if (eventResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = eventResult.rows[0];

  // * 2. organizers cannot book their own event
  if (event.organizer_id === attendee_id) {
    throw new AppError(403, "Organizers cannot book their own event");
  }

  // * 3. event date has already passed
  if (new Date(event.date) <= new Date()) {
    throw new AppError(400, "Event has already passed");
  }

  // * 4. insufficient available seats
  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  // * 5. total_price = event.price * tickets_booked (calculated in the DB)
  // * $3 is cast explicitly, otherwise postgres cannot decide its type
  const bookingQuery = `
    INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
    SELECT id, $2, $3::int, price * $3::numeric FROM events WHERE id = $1
    RETURNING *
  `;
  const bookingValue = [event_id, attendee_id, tickets_booked];

  const bookingResult = await pool.query(bookingQuery, bookingValue);

  // * 6. decrement available seats
  const updateSeatQuery = `
    UPDATE events
    SET available_seats = available_seats - $2, updated_at = NOW()
    WHERE id = $1
  `;
  const updateSeatValue = [event_id, tickets_booked];

  await pool.query(updateSeatQuery, updateSeatValue);

  return bookingResult.rows[0];
};

export const bookingService = {
  createBookingIntoDB,
};
