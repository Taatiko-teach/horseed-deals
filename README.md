# HORSEED DEALS Backend

Node.js + Express + MySQL API. Public registration always creates a `customer`; only an existing admin can promote users to staff/admin.

## Requirements
- Node.js and npm
- MySQL Server running
- Existing MySQL database `horseed_deals` with tables `users`, `properties`, `enquiries`, `property_images`

## Setup (Windows CMD)
1. Extract this folder.
2. Open CMD in this folder.
3. Run `npm install`
4. Copy `.env.example` to `.env` and edit `DB_PASSWORD` and `JWT_SECRET`.
5. Run `npm run dev`
6. Open `http://localhost:5000/api/health` in a browser.

## API endpoints
- `GET /api/health`
- `POST /api/auth/register` (customer only)
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)
- `GET /api/properties` (filters: purpose, property_type, district, status)
- `GET /api/properties/:id`
- `POST /api/properties` (admin/staff)
- `PATCH /api/properties/:id` (admin/staff)
- `DELETE /api/properties/:id` (admin)
- `POST /api/enquiries` (public)
- `GET /api/enquiries` (admin/staff)
- `PATCH /api/enquiries/:id/status` (admin/staff)
- `GET /api/admin/dashboard` (admin)
- `GET /api/admin/users` (admin)
- `PATCH /api/admin/users/:id/role` (admin)
- `PATCH /api/admin/users/:id/active` (admin)

## Important
This is the backend API starter. It has not yet been connected to the existing website frontend. Never publish `.env` or share your database password. Create the first admin account securely before using admin-only endpoints; public registration cannot create admin accounts.
