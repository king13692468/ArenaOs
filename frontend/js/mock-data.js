// ArenaOS — Phase 1 mock data (swap out when backend is live)

export const games = [
  { id: 1, name: "Valorant", cover_image: "assets/games/valorant.svg", category: "FPS", is_popular: true, gradient: "linear-gradient(135deg, #ff4655 0%, #1a0a2e 100%)" },
  { id: 2, name: "Counter-Strike 2", cover_image: "assets/games/cs2.svg", category: "FPS", is_popular: true, gradient: "linear-gradient(135deg, #f5a623 0%, #2a1a0a 100%)" },
  { id: 3, name: "League of Legends", cover_image: "assets/games/lol.svg", category: "MOBA", is_popular: true, gradient: "linear-gradient(135deg, #0ac8b9 0%, #0a1a2e 100%)" },
  { id: 4, name: "Rocket League", cover_image: "assets/games/rocket.svg", category: "Sports", is_popular: true, gradient: "linear-gradient(135deg, #0095ff 0%, #0a1a2e 100%)" },
  { id: 5, name: "Free Fire", cover_image: "assets/games/freefire.svg", category: "Battle Royale", is_popular: true, gradient: "linear-gradient(135deg, #ff6b35 0%, #1a0a0a 100%)" },
  { id: 6, name: "Apex Legends", cover_image: "assets/games/apex.svg", category: "Battle Royale", is_popular: false, gradient: "linear-gradient(135deg, #da292e 0%, #1a0a0a 100%)" },
];

const now = Date.now();
const day = 86_400_000;

export const tournaments = [
  {
    id: 1, title: "Valorant Rise Cup — Season 3",
    slug: "valorant-rise-cup-s3", game_id: 1,
    description: "A 64-slot open bracket for solo and duo players. Two-day Swiss into single-elim playoffs.",
    cover_image: "assets/games/valorant.svg",
    platform: "PC", mode: "MULTIPLAYER", max_players: 64, prize_pool: 5000,
    entry_fee: 0,
    start_time: new Date(now + 4 * day).toISOString(),
    registration_close_time: new Date(now + 3 * day).toISOString(),
    rules: "1. Single elimination after Swiss.\n2. No smurfs.\n3. Check in 20 min before start.",
    format: "Swiss (4 rounds) + 8-team single elimination.",
    status: "REGISTRATION_OPEN",
    created_by: 2, created_at: new Date(now - 2 * day).toISOString(),
  },
  {
    id: 2, title: "CS2 Midweek Clash",
    slug: "cs2-midweek-clash", game_id: 2,
    description: "Fast 5v5 bo1 gauntlet. Ideal for teams warming up for weekend leagues.",
    cover_image: "assets/games/cs2.svg",
    platform: "PC", mode: "MULTIPLAYER", max_players: 32, prize_pool: 1200,
    entry_fee: 0,
    start_time: new Date(now + 2 * day).toISOString(),
    registration_close_time: new Date(now + day).toISOString(),
    rules: "1. Bo1 until semifinals, then Bo3.\n2. No cheats.\n3. 10 min no-show = forfeit.",
    format: "Single elimination, Bo1 → Bo3 semis/final.",
    status: "REGISTRATION_OPEN",
    created_by: 2, created_at: new Date(now - 5 * day).toISOString(),
  },
  {
    id: 3, title: "LoL Rift Rumble",
    slug: "lol-rift-rumble", game_id: 3,
    description: "5v5 ranked-style tournament for intermediate players. Bring your five.",
    cover_image: "assets/games/lol.svg",
    platform: "PC", mode: "MULTIPLAYER", max_players: 40, prize_pool: 2500,
    entry_fee: 0,
    start_time: new Date(now + 8 * day).toISOString(),
    registration_close_time: new Date(now + 6 * day).toISOString(),
    rules: "1. 5v5 Summoner's Rift.\n2. No subs after check-in.",
    format: "Group stage (2 groups of 8) + playoffs.",
    status: "PUBLISHED",
    created_by: 2, created_at: new Date(now - day).toISOString(),
  },
  {
    id: 4, title: "Rocket League 1v1 Open",
    slug: "rocket-league-1v1-open", game_id: 4,
    description: "Solo-duel ladder. Fast games, big bracket. Sign up and hop in.",
    cover_image: "assets/games/rocket.svg",
    platform: "PC", mode: "SINGLE", max_players: 32, prize_pool: 800,
    entry_fee: 0,
    start_time: new Date(now + 1 * day).toISOString(),
    registration_close_time: new Date(now + 12 * 3600_000).toISOString(),
    rules: "1. 5 min matches.\n2. No rumble.\n3. Replays must be saved.",
    format: "Single elimination Bo1.",
    status: "REGISTRATION_OPEN",
    created_by: 2, created_at: new Date(now - 3 * day).toISOString(),
  },
  {
    id: 5, title: "Free Fire Squad Showdown",
    slug: "free-fire-squad-showdown", game_id: 5,
    description: "Squad BR across 6 matches. Points from kills + placement.",
    cover_image: "assets/games/freefire.svg",
    platform: "MOBILE", mode: "MULTIPLAYER", max_players: 48, prize_pool: 1500,
    entry_fee: 0,
    start_time: new Date(now - 2 * 3600_000).toISOString(),
    registration_close_time: new Date(now - 6 * 3600_000).toISOString(),
    rules: "1. Squads of 4.\n2. No emulators.\n3. Voice comms required.",
    format: "6-match BR points ladder.",
    status: "LIVE",
    created_by: 2, created_at: new Date(now - 10 * day).toISOString(),
  },
  {
    id: 6, title: "Apex Legends Trios Cup",
    slug: "apex-trios-cup", game_id: 6,
    description: "Trios BR, 4 drops. Points from kills + placements.",
    cover_image: "assets/games/apex.svg",
    platform: "CONSOLE", mode: "MULTIPLAYER", max_players: 60, prize_pool: 2000,
    entry_fee: 0,
    start_time: new Date(now + 10 * day).toISOString(),
    registration_close_time: new Date(now + 9 * day).toISOString(),
    rules: "1. Trios.\n2. No hacks.\n3. 4 drops, points-weighted.",
    format: "4-drop BR points ladder.",
    status: "PUBLISHED",
    created_by: 2, created_at: new Date(now - 6 * day).toISOString(),
  },
  {
    id: 7, title: "Valorant Weekender (Cancelled)",
    slug: "valorant-weekender-cancelled", game_id: 1,
    description: "Cancelled due to insufficient signups. Stay tuned for reschedule.",
    cover_image: "assets/games/valorant.svg",
    platform: "PC", mode: "MULTIPLAYER", max_players: 32, prize_pool: 500,
    entry_fee: 0,
    start_time: new Date(now - day).toISOString(),
    registration_close_time: new Date(now - 2 * day).toISOString(),
    rules: "N/A",
    format: "N/A",
    status: "CANCELLED",
    created_by: 2, created_at: new Date(now - 8 * day).toISOString(),
  },
  {
    id: 8, title: "CS2 Rookie League",
    slug: "cs2-rookie-league", game_id: 2,
    description: "Reserved for first-time tournament players. Low-pressure 5v5.",
    cover_image: "assets/games/cs2.svg",
    platform: "PC", mode: "MULTIPLAYER", max_players: 24, prize_pool: 300,
    entry_fee: 0,
    start_time: new Date(now + 5 * day).toISOString(),
    registration_close_time: new Date(now + 4 * day).toISOString(),
    rules: "1. First-timers only.\n2. Bo1.\n3. Respect your opponents.",
    format: "Single elimination Bo1.",
    status: "DRAFT",
    created_by: 2, created_at: new Date(now - 3600_000).toISOString(),
  },
];

export const users = [
  {
    id: 1, player_id: "AOS-000001", username: "playerone",
    display_name: "Player One", email: "player@arenaos.gg",
    password: "password123", role: "PLAYER",
    created_at: new Date(now - 12 * day).toISOString(),
  },
  {
    id: 2, player_id: "AOS-000002", username: "admin",
    display_name: "ArenaOS Admin", email: "admin@arenaos.gg",
    password: "admin1234", role: "ADMIN",
    created_at: new Date(now - 30 * day).toISOString(),
  },
];

// Registrations: { id, tournament_id, user_id, status, registered_at }
export const registrations = [
  { id: 1, tournament_id: 1, user_id: 1, status: "REGISTERED", registered_at: new Date(now - 3600_000).toISOString() },
  { id: 2, tournament_id: 2, user_id: 1, status: "REGISTERED", registered_at: new Date(now - 7200_000).toISOString() },
  { id: 3, tournament_id: 4, user_id: 2, status: "REGISTERED", registered_at: new Date(now - 1800_000).toISOString() },
];

export const announcements = [
  { id: 1, title: "Season 3 has begun", body: "New cups, new leaderboards. Jump into a tournament today." },
  { id: 2, title: "CS2 Midweek Clash signups open", body: "32 slots, free entry, $1,200 prize pool." },
  { id: 3, title: "Leaderboards coming soon", body: "We're building rankings and player profiles. Stay tuned." },
];

export const leaderboardPreview = [
  { rank: 1, name: "ShadowFox", score: 0 },
  { rank: 2, name: "Vex", score: 0 },
  { rank: 3, name: "Nova", score: 0 },
  { rank: 4, name: "Riven", score: 0 },
  { rank: 5, name: "Kai", score: 0 },
];