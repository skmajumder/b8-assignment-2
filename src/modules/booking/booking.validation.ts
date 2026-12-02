import { z } from "zod";

// * attendee_id is never taken from the request body
export const createBookingSchema = z.object({
  event_id: z.number().int().positive(),
  tickets_booked: z.number().int().positive(),
});
