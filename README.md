# MediSlot Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set B)

---

## Project Structure

- `backend/` — Node.js + Express + MongoDB (Mongoose) REST API
- `frontend/` — React (Vite) + React Router SPA

---

## Setup & Run Instructions

### 1. MongoDB Setup
1. Create a `.env` file in `backend/` using `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/medislot
   JWT_SECRET=your_jwt_secret_here
   ```
   *(Replace `MONGO_URI` with your local MongoDB or MongoDB Atlas connection string.)*
2. Seed the initial 3 doctors (one with `isAvailable: false`) and a default doctor user (`doctor@medislot.com` / `doctor123`):
   ```bash
   cd backend
   npm install
   npm run seed
   ```

### 2. Run Backend
```bash
cd backend
npm start
# or: node server.js
```
The API runs on `http://localhost:5000`.

### 3. Run Frontend
1. Confirm `frontend/.env` has:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
The frontend runs on `http://localhost:5173`.

---

## Richardson Maturity Model (Task 3)

Our API reaches **Level 2 (HTTP Verbs & Status Codes)**.  
It models distinct resources (`/api/v1/auth`, `/api/v1/doctors`, `/api/v1/appointments`) and uses proper HTTP methods (`GET`, `POST`, `PATCH`) along with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links (Level 3).

---

## Lazy Loading Bundle-Size Comparison (Task 2)

| Build Mode | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| --- | --- | --- |
| Before `React.lazy` (single bundle) | ~289.32 kB | — |
| After `React.lazy` + `Suspense` | 284.24 kB (gzip: 87.83 kB) | 5.08 kB (gzip: 1.82 kB) |

`DoctorPanel` is split into its own chunk and only downloaded when `/doctor` is visited.

---

## Cache Response-Time Evidence (Task 5b)

Measured against `GET http://localhost:5000/api/v1/doctors` (MongoDB Atlas vs `node-cache` RAM):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | 147.9 | 7.2 |
| 2 | 39.1 | 9.6 |
| 3 | 47.9 | 15.2 |
| **Average** | **78.3 ms** | **10.7 ms** |

**Interpretation:** Cache hits are significantly faster than cache misses because `node-cache` serves the doctor list directly from process RAM instead of querying MongoDB over the network.

---

## Scaling Analysis (Task 5d)

When running 3 backend instances behind a load balancer, each instance has its own isolated memory, so `node-cache` becomes inconsistent across instances (invalidating on Instance 1 leaves stale data on Instances 2 and 3), in-process `EventEmitter` reminders are lost if an instance crashes, and the `findOne` slot-clash check has a race condition where two concurrent requests on different instances can both pass the check and double-book the same slot. To make the API truly stateless, replace `node-cache` with a shared **Redis** cache, replace `EventEmitter` with a distributed message queue (such as **BullMQ/Redis** or **RabbitMQ**), and enforce slot uniqueness at the database layer using a **MongoDB partial unique index** on `{ doctorId, date, timeSlot }` (for non-cancelled appointments) or a transaction.
