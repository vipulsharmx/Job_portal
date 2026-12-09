# Rozgar: Job Portal

A full-stack job portal built by **Vipul Sharma** (BCA, University of Technology, Jaipur) as a final-year project.
Job seekers search and apply for jobs and track every application, employers post jobs and review ranked applicants,
and admins moderate the platform.

**React 19 + TypeScript + Vite + Tailwind CSS** on the front end, **Node.js + Express 5** on the back end,
deployed as **one Vercel project** (static site + `/api` serverless function).

## Features

- Animated preloader (an arch "door" fills, then opens onto the page), dark and light themes, responsive layouts
- Job search: keyword, location, category, type, level, work mode, minimum salary, date posted, sorting, pagination, shareable URLs
- Job pages with skill-match %, company pages, similar jobs
- One-tap apply with cover note, six-stage application tracker, saved jobs, notifications
- Seeker profile with skills and completeness meter
- Employer console: post / edit / close / delete jobs, ranked applicants, status changes, hiring analytics, company profile
- Admin console: platform stats, suspend users, feature or remove jobs
- JWT sessions, bcrypt passwords, role-based access, Zod validation, login throttling
- 33 REST endpoints and 47 automated API tests

## Demo accounts (password `demo1234`)

| Role | Email |
| --- | --- |
| Job seeker | `seeker@demo.in` |
| Employer | `hr@demo.in` |
| Admin | `admin@demo.in` |

The Sign in page also has one-tap buttons for these.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # API on :4000, web on http://localhost:5173
npm test           # 47 API tests
npm run build      # type-check + production build into dist/
```

## Deploy on Vercel

1. Push this repository to GitHub (`vipulsharmx/Job_portal`).
2. In Vercel choose **Add New > Project** and import the repo. Vite is detected automatically; `vercel.json` already routes
   `/api/*` to the Express function (`api/index.js`, a pre-bundled file) and everything else to the single-page app.
   If you change anything in `server/`, run `npm run build:api` and commit the updated `api/index.js`.
3. Add the environment variable `JWT_SECRET` (any long random string) and deploy.
4. *Optional, makes data permanent:* add the **Upstash Redis** integration from the Vercel Marketplace (it fills
   `KV_REST_API_URL` and `KV_REST_API_TOKEN`) and redeploy. Without it data lives in memory, so accounts created on the live
   site can reset when the function restarts; the seeded demo accounts and jobs always come back.

## Project structure

```
api/index.js        GENERATED single-file bundle of the Express API for Vercel (npm run build:api)
server/             Express app (TypeScript source), routes, validation, data store, seed data
src/                React app: pages, components, context, lib, design tokens (index.css)
tests/api.test.ts   Automated API tests (node:test)
vercel.json         Rewrites for /api and the SPA
```

All company names, jobs and people in the sample data are fictional.
