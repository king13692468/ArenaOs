# PROJECT_BIBLE — ArenaOS

## Project Summary
ArenaOS is a gaming tournament platform. Frontend: HTML/CSS/Vanilla JS. Backend: Spring Boot + MySQL.

## Design
- Dark mode default: `#0A0A0F`
- Accent Violet: `#7C3AED`
- Fonts: Rajdhani + Inter
- Always use CSS variables (e.g., `var(--accent)`).

## Architecture
- Frontend calls Spring Boot API at `http://localhost:8080/api`.
- JWT Auth via localStorage.
- MySQL database: `arenaos_db`.

## Database
- Users, tournaments, registrations, matches, friend_requests, friendships, notifications.

## Security
- JWT stored in localStorage.
- Only ADMIN can create tournaments.

## Rules
10. Test File Location: Always create test scripts in the `D:\ArenaOS_Tests\` folder. Never put them inside the frontend or backend project folders.

## Code Style
- Clear class names (e.g., `.lb-card`).
- Use async/await for fetch.

## Testing
- No console errors.
- API returns 200 OK.
- UI updates without refresh.

## Workflow
- Plan first → small changes → update docs → verify → report.
