# Sweety – Blood Glucose Tracker

A full-stack glucose tracking app built with React, Node.js, Express and PostgreSQL.

## Features
- Sign up and log in with bcrypt password hashing and JWT authentication.
- User-isolated CRUD for glucose readings.
- Four daily slots: Morning (fasting), After breakfast, After lunch, After dinner.
- Server-side validation for required/integer/range/date/duplicate/day limit.
- Daily, month-to-date, and previous-month reports.
- Seed script creates a demo user and sample readings.
- API tests using Jest and Supertest.
- Pagination support on `GET /api/readings?page=1&limit=20`.

## Requirements
- Node.js 18+
- PostgreSQL 14+
- npm

## Setup

### 1. Database
Create a PostgreSQL database and user, or use your existing local PostgreSQL installation.

```sql
CREATE DATABASE sweety;
```

### 2. Environment
Copy `server/.env.example` to `server/.env` and set your database credentials and a strong JWT secret.

### 3. Install
From the project root:

```bash
npm install
npm run install:all
```

### 4. Create tables
```bash
npm run db:setup
```

### 5. Seed demo data
```bash
npm run seed
```

Demo login:
- Email: `demo@sweety.test`
- Password: `SweetyDemo123!`

### 6. Run
In one terminal:
```bash
npm run dev:server
```
In another terminal:
```bash
npm run dev:client
```
Frontend: http://localhost:5173  
API health: http://localhost:5000/api/health

## Tests
```bash
npm test
```
Tests use the configured PostgreSQL database. Ensure the database is created and schema is initialized before running tests.

## API summary
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/readings?page=1&limit=20&date=YYYY-MM-DD`
- `POST /api/readings`
- `PUT /api/readings/:id`
- `DELETE /api/readings/:id`
- `GET /api/reports?date=YYYY-MM-DD`

All reading and report endpoints require `Authorization: Bearer <token>`.

## Notes / assumptions
- Dates are stored as PostgreSQL `DATE`; slot is a fixed enum-like string.
- The app treats the selected date as a local calendar date entered by the user. The server rejects dates after today's server-local date.
- One reading per slot per date is allowed, and at most four readings per date.
- Updating a reading excludes the current row from duplicate checks.
- Average is rounded to one decimal place.
- Previous-month report always covers the entire previous calendar month.
- The sample UI is intentionally simple; with more time I would add accessibility refinements, refresh-token/session management, deployment CI, and richer charts.
- Health disclaimer: this app records values and does not provide diagnosis or treatment advice.
