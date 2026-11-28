# La Patisserie Madras — Stock & Attendance Management

Production-ready 2-in-1 bakery management system:

1. **Stock & Inventory Management**
2. **Employee Attendance Management**

## Stack

- **Frontend:** React (Vite), Tailwind CSS v4, Lucide, Recharts, Framer Motion, jsPDF, PapaParse
- **Backend:** Node.js, Express
- **Database / Auth / Storage:** Supabase (PostgreSQL, Auth, Storage)

## Quick start

```bash
# 1. Install dependencies
npm install
npm install --prefix server

# 2. Configure environment
cp .env.example .env
# Fill in SUPABASE_SERVICE_ROLE_KEY (required for creating employees & bootstrapping manager)
# Optionally configure SMTP_* for attendance email notifications to vikrock516@gmail.com

# 3. Run frontend + API together
npm run dev
```

- Web: http://localhost:5173  
- API: http://localhost:5001  

## Deploy on Vercel

```bash
npx vercel --prod
```

Set these environment variables in the Vercel project (Production):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_BAKERY_NAME`
- `VITE_API_URL` (leave empty)
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `MANAGER_NOTIFICATION_EMAIL`
- `CORS_ORIGIN` (your Vercel URL, or `*`)
- Optional: `SMTP_*` for attendance emails

The React app builds to `dist`; Express runs as a serverless function under `/api`.

## First-time setup

1. Open the app. If no manager exists and the service role key is set, the login page shows **Create Manager**.
2. Sign in as manager.
3. Create employee accounts under **Employee Management** (employees cannot self-register).
4. Configure working days, weekly offs, holidays, and low-stock threshold under **Settings**.
5. Configure SMTP in `.env` so employee check-ins email the manager.

### Required env vars

| Variable | Where | Purpose |
|----------|--------|---------|
| `VITE_SUPABASE_URL` | Frontend | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Create users, reset passwords |
| `SMTP_*` | Server | Attendance notification emails |

**Never** put the service role key in frontend code or `VITE_*` variables.

## Roles

- **Manager:** Overview, stock, employees, attendance, leaves, reports, settings
- **Employee:** Personal attendance calendar, leave requests, own PDF/CSV reports

## Attendance rules

- One record per employee per day (DB unique constraint on `employee_id + attendance_date`)
- First successful login check-in is kept; later logins do not overwrite
- Check-in is performed server-side after auth
- Approved leave marks the calendar yellow and is not counted as absence

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite + Express together |
| `npm run dev:web` | Frontend only |
| `npm run dev:api` | API only |
| `npm run build` | Production frontend build |
