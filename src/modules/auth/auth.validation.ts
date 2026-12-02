import { z } from "zod";
import { USER_ROLE } from "../../types";

// * role is optional, defaults to attendee
export const signUpSchema = z.object({
  name: z.string().trim().min(3),
  email: z.email(),
  password: z.string().min(5),
  role: z
    .enum([USER_ROLE.attendee, USER_ROLE.organizer])
    .default(USER_ROLE.attendee),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
