import { z } from "zod";

// * organizer_id and available_seats are never taken from the request body
export const createEventSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  category: z.string().trim().min(1),
  date: z.coerce.date(),
  location: z.string().trim().min(1),
  total_seats: z.number().int().positive(),
  price: z.number().min(0),
});

// * route params are always strings, so convert to a number
export const eventIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// * only the fields sent in the body are updated, at least one is required
export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    category: z.string().trim().min(1),
    date: z.coerce.date(),
    location: z.string().trim().min(1),
    total_seats: z.number().int().positive(),
    price: z.number().min(0),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
    path: ["body"],
  });
