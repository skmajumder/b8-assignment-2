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

const getUserBookingsFromDB = async (attendee_id: number) => {
  // * get the user's bookings, newest first
  const query = `SELECT * FROM bookings WHERE attendee_id = $1 ORDER BY created_at DESC;`;
  const value = [attendee_id];

  const result = await pool.query(query, value);

  if (result.rowCount === 0) {
    return [];
  }

  // * get the events of those bookings
  const eventIds = result.rows.map((booking) => booking.event_id);
  const eventQuery = `SELECT id, title, date, location FROM events WHERE id = ANY($1::int[]);`;
  const eventValue = [eventIds];

  const eventResult = await pool.query(eventQuery, eventValue);

  // * attach the event object to each booking
  const events = eventResult.rows;

  return result.rows.map((booking) => ({
    id: booking.id,
    event: events.find((event) => event.id === booking.event_id),
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at,
  }));
};

const cancelBookingFromDB = async (id: number, user_id: number) => {
  // * 1. find the booking, throw error if not found
  const query = `SELECT * FROM bookings WHERE id = $1;`;
  const value = [id];

  const result = await pool.query(query, value);

  if (result.rowCount === 0) {
    throw new AppError(404, "Booking not found");
  }

  // * only the owner of the booking can cancel it
  const booking = result.rows[0];
  if (booking.attendee_id !== user_id) {
    throw new AppError(403, "Forbidden");
  }

  // * 2. already cancelled booking
  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  // * 3. event date has already passed
  const eventQuery = `SELECT date FROM events WHERE id = $1;`;
  const eventValue = [booking.event_id];

  const eventResult = await pool.query(eventQuery, eventValue);
  const event = eventResult.rows[0];

  if (new Date(event.date) <= new Date()) {
    throw new AppError(400, "Event has already passed");
  }

  // * 4. update the booking status to cancelled
  const cancelQuery = `
    UPDATE bookings
    SET status = 'cancelled', updated_at = NOW()
    WHERE id = $1
    RETURNING *
  `;
  const cancelValue = [id];

  const cancelResult = await pool.query(cancelQuery, cancelValue);

  // * add tickets_booked back to available seats
  const updateSeatQuery = `
    UPDATE events
    SET available_seats = available_seats + $2, updated_at = NOW()
    WHERE id = $1
  `;
  const updateSeatValue = [booking.event_id, booking.tickets_booked];

  await pool.query(updateSeatQuery, updateSeatValue);

  return cancelResult.rows[0];
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingFromDB,
};
