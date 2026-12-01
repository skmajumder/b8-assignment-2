declare global {
  namespace Express {
    // Decoded JWT payload attached by the auth middleware
    interface User {
      id: number;
      role: "attendee" | "organizer";
    }

    interface Request {
      user?: User;
    }
  }
}

export {};
