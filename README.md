# JobPilot UI

React + Vite + Tailwind dashboard for the JobPilot backend. Shows what came in
per day, what you approved / applied / rejected, and a review queue with actions.

## Run
```bash
npm install
cp .env.example .env        # point VITE_API_BASE_URL at your FastAPI backend
npm run dev                 # http://localhost:5173
```
The backend already allows CORS from http://localhost:5173 (see config.py cors_origins).
For production: `npm run build` -> static files in dist/ (serve anywhere, or add a
Render static site).

## What it reads
- GET /stats/summary  — today's added/scored/decided + pipeline totals
- GET /stats/daily    — last 14 days: added / approved / applied / rejected
- GET /jobs?status=scored&min_score=  — the review queue
- POST /jobs/{id}/approve | /applied | /reject  — the row actions
