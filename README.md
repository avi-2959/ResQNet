# Disaster Response Platform

Full-stack disaster coordination starter built with:

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Database: MongoDB Atlas
- Live updates: Socket.io
- Maps: Leaflet.js + OpenStreetMap
- Auth: JWT
- Deployment targets: Vercel (frontend) + Render (backend)

## What’s Included

- Public landing page with live stats and alert banner
- Login and registration flows
- Offline emergency guide page with service worker caching
- Citizen dashboard, SOS creation, shelter finder, alerts, and live map
- Volunteer dashboard, nearby SOS queue, accepted tasks, and volunteer map
- Admin dashboard, SOS management, danger zones, shelters, resources, shortages, alerts, analytics, and heatmap
- MongoDB models for users, SOS requests, shelters, danger zones, alerts, and resources
- Socket.io events for SOS updates, alert broadcasts, volunteer availability, and live location
- Admin-only role management

## Role Security

Role changes are restricted in two places:

- Frontend: only the admin-only `Users & Role Management` page exposes role controls.
- Backend: `PATCH /api/users/:id/role` is protected by `authorize("admin")`, so non-admin users cannot change roles even if they try to call the API directly.

Also:

- Public signup only allows `citizen` and `volunteer`.
- Admin accounts are not self-registered through the public register page.
- Normal profile updates at `PATCH /api/users/me` ignore any `role` field.

## Project Structure

```text
.
├── backend
│   ├── src
│   │   ├── config
│   │   ├── middleware
│   │   ├── models
│   │   ├── routes
│   │   ├── scripts
│   │   └── utils
│   └── .env.example
├── frontend
│   ├── public
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   ├── context
│   │   ├── data
│   │   ├── hooks
│   │   ├── lib
│   │   └── pages
│   └── .env.example
└── package.json
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env files:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

3. Create the first admin user:

```bash
npm run seed:admin --workspace backend
```

4. Add demo data for testing dashboards and maps:

```bash
npm run seed:demo --workspace backend
```

Optional:

```bash
npm run seed:demo --workspace backend -- --reset
```

`seed:demo` refreshes only demo-tagged data and demo users.
`--reset` wipes operational collections before reseeding.

Demo login users are created with emails like `citizen1@demo.resqnet.local` and `volunteer1@demo.resqnet.local`.
Their password comes from `DEMO_USER_PASSWORD` in `backend/.env`.

5. Start the backend:

```bash
npm run dev:backend
```

6. Start the frontend:

```bash
npm run dev:frontend
```

## Important API Routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/users/me`
- `PATCH /api/users/:id/role` admin only
- `GET /api/sos`
- `POST /api/sos`
- `PATCH /api/sos/:id/assign`
- `PATCH /api/sos/:id/status`
- `PATCH /api/sos/:id/admin` admin workflow updates
- `GET /api/shelters`
- `POST /api/shelters` admin only
- `GET /api/danger-zones`
- `POST /api/danger-zones` admin only
- `GET /api/resources` admin only
- `GET /api/resources/shortages` admin only
- `POST /api/alerts` admin only

## Deployment Notes

### Frontend on Vercel

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://your-render-api.onrender.com/api`

### Backend on Render

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Add MongoDB Atlas connection string and JWT secret in Render environment variables
- Set `CLIENT_URL` to your deployed Vercel frontend URL

## Future Premium Add-ons

- AI next danger zone prediction
- Drone request module
- Voice SOS
- Multi-language alerts
- No-internet SMS mode
