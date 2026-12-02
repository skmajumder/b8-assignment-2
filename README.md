# EventHive API

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

- **Live Deployment:** https://assignment-2-azure-zeta.vercel.app/
- **GitHub Repository:** https://github.com/skmajumder/b8-assignment-2
- **Interview Video:** https://drive.google.com/drive/folders/1u9j7us3liX2EG3_6erbgPkHJFyKAqscg?usp=drive_link

## Technology Stack

| Technology | Usage |
| :--- | :--- |
| Node.js (24.x) | Runtime |
| TypeScript (strict mode) | Language |
| Express 5.x | Web framework, feature-based layered architecture (`route` → `controller` → `service`) |
| PostgreSQL (NeonDB) | Database, accessed with the native `pg` Pool driver (no ORM) |
| Raw SQL | Parameterized queries (`$1, $2`) for every database operation |
| bcryptjs | Password hashing (salt rounds 10) |
| jsonwebtoken | JWT generation and verification |
| Zod | Request body, query and path parameter validation |

## Features

- **Authentication:** signup and login with hashed passwords and JWT.
- **Roles:** `attendee` and `organizer`, enforced by role-based auth middleware.
- **Events:** organizers create, update (with automatic seat adjustment) and delete their own events; everyone can browse and search (case-insensitive partial match on title/description).
- **Bookings:** authenticated users book tickets with automatic price calculation and seat validation, view their own booking history and cancel their own bookings (seats are released back).

## Database Schema

Three tables, with rules enforced at the database level using `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints:

- **`users`** – `id`, `name`, `email` (unique), `password` (hashed, never returned), `role` (`attendee`/`organizer`), timestamps.
- **`events`** – `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 ≤ x ≤ total_seats), `price` (≥ 0), `organizer_id` (FK → users), timestamps.
- **`bookings`** – `id`, `event_id` (FK → events, cascade delete), `attendee_id` (FK → users), `tickets_booked` (> 0), `total_price`, `status` (`confirmed`/`cancelled`), timestamps.

Tables are created automatically on server start (`CREATE TABLE IF NOT EXISTS`).

## Setup Instructions

### 1. Clone and install

```bash
git clone https://github.com/skmajumder/b8-assignment-2
cd b8-assignment-2
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root (see `.env.example`):

```env
PORT=3000
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
```

### 3. Run

```bash
npm run dev      # development (tsx watch)
npm run build    # compile to dist/
npm start        # run the compiled build
```

The server connects to PostgreSQL and creates the tables automatically, then listens on `PORT`.

## API Documentation

Base URL: `https://assignment-2-azure-zeta.vercel.app` (or `http://localhost:3000` locally)

All protected endpoints expect the JWT in the `Authorization` header. Both `Authorization: Bearer <JWT_TOKEN>` and `Authorization: <JWT_TOKEN>` are accepted.

**Success response structure:**

```json
{ "success": true, "message": "...", "data": {} }
```

**Error response structure:**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

---

### 1. User Registration

`POST /api/v1/auth/signup` — Public

Request body (`role` is optional, defaults to `attendee`; only `attendee` and `organizer` are accepted):

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Success `201 Created`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure · `409` email already registered

### 2. User Login

`POST /api/v1/auth/login` — Public

Request body:

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Success `200 OK`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```

Errors: `400` validation failure · `401` invalid email or password (same message for both)

### 3. Create Event

`POST /api/v1/events` — Protected (organizer only)

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` is taken from the JWT payload, never from the request body. `available_seats` is initialized equal to `total_seats`.

Success `201 Created`: the created event object.

Errors: `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

### 4. Get All Events

`GET /api/v1/events` — Public

Optional query parameter `search`: case-insensitive partial match (`ILIKE`) on `title` or `description`. Without it, all events are returned ordered by `created_at` descending. An empty result returns `200` with `"data": []`.

Example: `GET /api/v1/events?search=TypeScript`

Success `200 OK`: array of event objects.

### 5. Get Single Event

`GET /api/v1/events/:id` — Public

Success `200 OK`: the event with a nested organizer object.

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "available_seats": 50,
    "price": "1500.00"
  }
}
```

Errors: `400` invalid id · `404` event not found

### 6. Update Event

`PATCH /api/v1/events/:id` — Protected (the organizer who created the event)

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the fields present in the request body are changed; the `SET` clause is built dynamically with parameterized values.

Seat adjustment rule: when `total_seats` is updated, `available_seats = new_total_seats − confirmed tickets sold`. If that would be negative, the request is rejected with `400`.

Request body example:

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

Success `200 OK`: the updated event object.

Errors: `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete Event

`DELETE /api/v1/events/:id` — Protected (the organizer who created the event)

If the event has any bookings with status `confirmed`, deletion is prohibited with `400`. Otherwise the event is deleted; remaining `cancelled` bookings are removed with it (cascade).

Success `200 OK`:

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book Event Tickets

`POST /api/v1/bookings` — Protected (any authenticated user)

Request body:

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Business rules, in order: event not found → `404`; organizer booking their own event → `403`; event date already passed → `400`; `available_seats` insufficient → `400` `"Insufficient available seats for this event"`. Otherwise `total_price = event.price × tickets_booked`, the booking is created with status `confirmed` and `available_seats` is decremented.

Success `201 Created`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

### 9. Get User Bookings

`GET /api/v1/bookings` — Protected (any authenticated user, returns only their bookings, newest first)

Success `200 OK`:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": { "id": 1, "title": "TypeScript Masterclass", "date": "2026-12-10T10:00:00.000Z", "location": "Dhaka Tech Hub" },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` — Protected (the user who owns the booking)

Business rules, in order: booking not found → `404`; booking belongs to another user → `403`; already cancelled → `409`; event date already passed → `400`. Otherwise the status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`.

Success `200 OK`: the updated booking with `"status": "cancelled"`.

Errors: `400` invalid id / event already passed · `401` · `403` not the owner · `404` booking not found · `409` already cancelled

---

## Project Structure

```text
├── package.json
├── tsconfig.json
├── vercel.json
└── src/
    ├── app.ts                  # express app, mounts routes and error handling
    ├── server.ts               # entry point, connects DB then listens
    ├── config/
    │   ├── db.ts               # pg Pool + table creation (initDB)
    │   └── env.ts              # validated environment variables
    ├── middleware/
    │   ├── auth.middleware.ts  # JWT verification + role check, sets req.user
    │   ├── error.middleware.ts # centralized error handler
    │   └── notFound.middleware.ts
    ├── types/
    │   ├── index.ts            # Role / USER_ROLE
    │   └── express.d.ts        # req.user type declaration
    ├── utils/
    │   └── AppError.ts         # custom error class with statusCode
    └── modules/
        ├── auth/               # route, controller, service, validation, interface
        ├── event/
        └── booking/
```
