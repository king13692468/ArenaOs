# ArenaOS

A gaming tournament platform.

## Structure
- `frontend/` — HTML, CSS, vanilla JS (multi-page site)
- `backend/` — Spring Boot + MySQL (built later)

## Frontend development
Open `frontend/index.html` in a browser, or serve the `frontend/`
folder with any static file server
(e.g. `python -m http.server 5500` from inside `frontend/`).

## Deployment
- Frontend: Cloudflare Pages
- Backend: Render free tier
- Database: Aiven MySQL free tier

## Build phases
- Phase 1 (current): Auth, admin tournaments, browse, register
- Phase 2: Matches, results, brackets, leaderboard
- Phase 3: Friends, notifications, announcements, polish
