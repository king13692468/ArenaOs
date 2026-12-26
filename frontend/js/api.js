/**
 * api.js — Central API layer. All fetches go through this.
 * Phase 1 uses mock data; later switches to Spring Boot.
 * Filled in next session.
 */
'use strict';
// ============================================================
// ArenaOS — API layer.
// Phase 1: mock. Swap API_BASE to backend URL later.
// ============================================================

import {
  games,
  tournaments,
  users,
  registrations,
  announcements,
  leaderboardPreview,
} from "./mock-data.js";

// 'MOCK' | 'http://localhost:8080' | 'https://your-app.onrender.com'
export const API_BASE = "https://arenaos-yk5e.onrender.com/api";
export const IS_MOCK = API_BASE === "MOCK";

// ---- internal mock state ----
// clone so mutations survive across function calls in a session
let _tournaments = tournaments.map((t) => ({ ...t }));
let _registrations = registrations.map((r) => ({ ...r }));
let _users = users.map((u) => ({ ...u }));
let _nextTournamentId = Math.max(..._tournaments.map((t) => t.id)) + 1;
let _nextRegistrationId = Math.max(..._registrations.map((r) => r.id)) + 1;

const USER_KEY = "arenaos:user";
const TOKEN_KEY = "arenaos:token";

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function setToken(t) { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }
function authHeaders() {
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

function isAuthFailure(res) {
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new CustomEvent("arenaos:auth-change", { detail: null }));
    setToken(null);
    return true;
  }
  return false;
}

export function hasToken() {
  return !!localStorage.getItem(TOKEN_KEY);
}

async function readError(res) {
  if (isAuthFailure(res)) return "Authentication required";
  try {
    const data = await res.json();
    return data.message || data.error || JSON.stringify(data);
  } catch {
    return res.statusText || "Request failed";
  }
}

const GRADIENTS = {
  "Valorant": "linear-gradient(135deg, #ff4655 0%, #1a0a2e 100%)",
  "Counter-Strike 2": "linear-gradient(135deg, #f5a623 0%, #2a1a0a 100%)",
  "League of Legends": "linear-gradient(135deg, #0ac8b9 0%, #0a1a2e 100%)",
  "Rocket League": "linear-gradient(135deg, #0095ff 0%, #0a1a2e 100%)",
  "Free Fire": "linear-gradient(135deg, #ff6b35 0%, #1a0a0a 100%)",
  "Apex Legends": "linear-gradient(135deg, #da292e 0%, #1a0a0a 100%)",
};

function toFrontendGame(g) {
  if (!g) return g;
  return {
    id: g.id,
    name: g.name,
    cover_image: g.coverImage || g.cover_image,
    category: g.category,
    is_popular: g.isPopular != null ? g.isPopular : g.is_popular,
    gradient: GRADIENTS[g.name] || "linear-gradient(135deg, rgb(var(--surface-2-rgb)), rgb(var(--surface-3-rgb)))",
  };
}

function toFrontendTournament(t) {
  if (!t) return t;
  return {
    id: t.id,
    title: t.title,
    slug: t.slug,
    game_id: t.gameId != null ? t.gameId : t.game_id,
    game: { id: t.gameId != null ? t.gameId : t.game_id, name: t.gameName, cover_image: t.gameCoverImage, gradient: GRADIENTS[t.gameName] },
    description: t.description,
    cover_image: t.coverImage != null ? t.coverImage : t.cover_image,
    platform: t.platform,
    mode: t.mode,
    max_players: t.maxPlayers != null ? t.maxPlayers : t.max_players,
    prize_pool: t.prizePool != null ? t.prizePool : t.prize_pool,
    entry_fee: t.entryFee != null ? t.entryFee : t.entry_fee,
    start_time: t.startTime != null ? t.startTime : t.start_time,
    registration_close_time: t.registrationCloseTime != null ? t.registrationCloseTime : t.registration_close_time,
    rules: t.rules,
    format: t.format,
    status: t.status,
    isRegistered: t.isRegistered,
    registered_count: t.registeredCount != null ? t.registeredCount : t.registered_count,
    created_at: t.createdAt != null ? t.createdAt : t.created_at,
    participants: (t.participants || []).map((p) => ({
      id: p.id,
      display_name: p.displayName != null ? p.displayName : p.display_name,
      player_id: p.playerId != null ? p.playerId : p.player_id,
      registered_at: p.registeredAt != null ? p.registeredAt : p.registered_at,
    })),
  };
}

function toBackendTournament(data) {
  if (!data) return data;
  const out = { ...data };
  if (data.game_id != null && data.gameId == null) out.gameId = data.game_id;
  if (data.cover_image != null && data.coverImage == null) out.coverImage = data.cover_image;
  if (data.max_players != null && data.maxPlayers == null) out.maxPlayers = data.max_players;
  if (data.prize_pool != null && data.prizePool == null) out.prizePool = data.prize_pool;
  if (data.start_time != null && data.startTime == null) out.startTime = data.start_time;
  if (data.registration_close_time != null && data.registrationCloseTime == null) out.registrationCloseTime = data.registration_close_time;
  // remove snake_case duplicates
  delete out.game_id; delete out.cover_image; delete out.max_players; delete out.prize_pool; delete out.start_time; delete out.registration_close_time;
  return out;
}

function delay(ms = 400) {
  return new Promise((r) => setTimeout(r, ms + Math.random() * 200));
}

function mockSessionUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    return u ? publicUser(u) : null;
  } catch {
    return null;
  }
}

function publicUser(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
}

// ---- helpers ----
function enrichTournament(t) {
  const game = games.find((g) => g.id === t.game_id) || null;
  const taken = _registrations.filter(
    (r) => r.tournament_id === t.id && r.status === "REGISTERED"
  ).length;
  return { ...t, game, registered_count: taken };
}

function filteredTournaments({ search = "", game = "", status = "", sort = "", all = false } = {}) {
  let list = _tournaments.slice();

  if (!all) {
    list = list.filter((t) => t.status !== "DRAFT");
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter((t) => {
      const g = games.find((x) => x.id === t.game_id);
      return (
        t.title.toLowerCase().includes(q) ||
        (g && g.name.toLowerCase().includes(q))
      );
    });
  }
  if (game) list = list.filter((t) => String(t.game_id) === String(game));
  if (status && status !== "All") list = list.filter((t) => t.status === status);

  switch (sort) {
    case "prize":
      list.sort((a, b) => b.prize_pool - a.prize_pool);
      break;
    case "start":
      list.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
      break;
    default: // newest
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  return list.map(enrichTournament);
}

// ============================================================
// Auth
// ============================================================

export async function register({ username, email, password }) {
  if (IS_MOCK) {
    await delay();
    if (_users.some((u) => u.email === email)) throw new Error("Email already in use");
    if (_users.some((u) => u.username === username)) throw new Error("Username taken");
    const id = Math.max(..._users.map((u) => u.id)) + 1;
    const user = {
      id,
      player_id: `AOS-${String(id).padStart(6, "0")}`,
      username,
      display_name: username,
      email,
      password,
      role: "PLAYER",
      created_at: new Date().toISOString(),
    };
    _users.push(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return publicUser(user);
  }
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Registration failed");
  const data = await res.json();
  setToken(data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
}

export async function login({ email, password }) {
  if (IS_MOCK) {
    await delay();
    const user = _users.find((u) => u.email === email && u.password === password);
    if (!user) throw new Error("Invalid email or password");
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return publicUser(user);
  }
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Login failed");
  const data = await res.json();
  setToken(data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
}

export async function forgotPassword({ email }) {
  if (IS_MOCK) {
    await delay();
    // Always return success to prevent email enumeration
    // In real implementation, send email with reset token
    const user = _users.find((u) => u.email === email);
    if (user) {
      console.log(`[MOCK] Password reset email would be sent to: ${email}`);
    }
    return { success: true };
  }
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to send reset link");
  return await res.json();
}

export async function resetPassword({ token, password }) {
  if (IS_MOCK) {
    await delay();
    // In mock mode, we can't verify tokens without a backend
    // For demo purposes, just log and return success
    console.log(`[MOCK] Password reset with token: ${token}`);
    return { success: true };
  }
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to reset password");
  return await res.json();
}

export async function logout() {
  if (IS_MOCK) {
    await delay(150);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers: { ...authHeaders() },
  });
  setToken(null);
  localStorage.removeItem(USER_KEY);
}

export async function getMe() {
  if (IS_MOCK) {
    await delay(150);
    return mockSessionUser();
  }
  const res = await fetch(`${API_BASE}/auth/me`, { headers: { ...authHeaders() } });
  if (!res.ok) return null;
  const data = await res.json();
  localStorage.setItem(USER_KEY, JSON.stringify(data));
  return data;
}

// ============================================================
// Games
// ============================================================

export async function getPlatformStats() {
  const res = await fetch(`${API_BASE}/stats`);
  if (!res.ok) throw new Error(await readError(res) || "Failed to load stats");
  const data = await res.json();
  console.log("getPlatformStats response:", data);
  return data;
}

export async function getGames() {
  if (IS_MOCK) {
    await delay(150);
    return games.slice();
  }
  const res = await fetch(`${API_BASE}/games`);
  const data = await res.json();
  return (data || []).map(toFrontendGame);
}

// ============================================================
// Tournaments
// ============================================================

export async function getTournaments(filters = {}) {
  if (IS_MOCK) {
    await delay(450);
    return filteredTournaments(filters);
  }
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
  const res = await fetch(`${API_BASE}/tournaments?${params}`, { headers: { ...authHeaders() } });
  const data = await res.json();
  return (data || []).map(toFrontendTournament);
}

export async function getTournament(id) {
  if (IS_MOCK) {
    await delay(350);
    const t = _tournaments.find((x) => String(x.id) === String(id));
    if (!t) throw new Error("Tournament not found");
    const enriched = enrichTournament(t);
    const participants = _registrations
      .filter((r) => r.tournament_id === t.id && r.status === "REGISTERED")
      .map((r) => {
        const u = _users.find((x) => x.id === r.user_id);
        return u ? { ...publicUser(u), registered_at: r.registered_at } : null;
      })
      .filter(Boolean);
    return { ...enriched, participants };
  }
  const res = await fetch(`${API_BASE}/tournaments/${id}`);
  if (!res.ok) throw new Error(await readError(res) || "Tournament not found");
  const data = await res.json();
  return toFrontendTournament(data);
}

export async function createTournament(data) {
  if (IS_MOCK) {
    await delay();
    const id = _nextTournamentId++;
    const t = {
      ...data,
      id,
      slug: (data.title || "tournament").toLowerCase().replace(/\s+/g, "-"),
      created_at: new Date().toISOString(),
      created_by: 2,
      entry_fee: 0,
    };
    _tournaments.push(t);
    return enrichTournament(t);
  }
  const res = await fetch(`${API_BASE}/tournaments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(toBackendTournament(data)),
  });
  if (!res.ok) throw new Error(await readError(res) || "Create failed");
  const result = await res.json();
  return toFrontendTournament(result);
}

export async function updateTournament(id, data) {
  if (IS_MOCK) {
    await delay();
    const idx = _tournaments.findIndex((x) => String(x.id) === String(id));
    if (idx === -1) throw new Error("Not found");
    _tournaments[idx] = { ..._tournaments[idx], ...data };
    return enrichTournament(_tournaments[idx]);
  }
  const res = await fetch(`${API_BASE}/tournaments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(toBackendTournament(data)),
  });
  if (!res.ok) throw new Error(await readError(res) || "Update failed");
  const result = await res.json();
  return toFrontendTournament(result);
}

export async function setTournamentStatus(id, status) {
  if (IS_MOCK) {
    await delay();
    const t = _tournaments.find((x) => String(x.id) === String(id));
    if (!t) throw new Error("Not found");
    t.status = status;
    return enrichTournament(t);
  }
  const res = await fetch(`${API_BASE}/tournaments/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await readError(res) || "Status update failed");
  const result = await res.json();
  return toFrontendTournament(result);
}

export async function deleteTournament(id) {
  if (IS_MOCK) {
    await delay();
    const idx = _tournaments.findIndex((x) => String(x.id) === String(id));
    if (idx === -1) throw new Error("Not found");
    _tournaments.splice(idx, 1);
    for (let i = _registrations.length - 1; i >= 0; i--) {
      if (_registrations[i].tournament_id === Number(id)) _registrations.splice(i, 1);
    }
    return;
  }
  const res = await fetch(`${API_BASE}/tournaments/${id}`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await readError(res) || "Delete failed");
}

export async function registerForTournament(tournamentId) {
  console.log("Register POST fired for tournament:", tournamentId);
  if (IS_MOCK) {
    await delay();
    const user = mockSessionUser();
    if (!user) throw new Error("Not logged in");
    const t = _tournaments.find((x) => String(x.id) === String(tournamentId));
    if (!t) throw new Error("Tournament not found");
    const taken = _registrations.filter((r) => r.tournament_id === t.id && r.status === "REGISTERED").length;
    if (taken >= t.max_players) throw new Error("Tournament is full");
    const existing = _registrations.find((r) => r.tournament_id === t.id && r.user_id === user.id && r.status === "REGISTERED");
    if (existing) throw new Error("Already registered");
    const reg = { id: _nextRegistrationId++, tournament_id: t.id, user_id: user.id, status: "REGISTERED", registered_at: new Date().toISOString() };
    _registrations.push(reg);
    return reg;
  }
  const res = await fetch(`${API_BASE}/tournaments/${tournamentId}/register`, {
    method: "POST",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await readError(res) || "Registration failed");
  try { return await res.json(); } catch { return null; }
}

export async function withdrawFromTournament(tournamentId) {
  console.log("Withdraw DELETE fired for tournament:", tournamentId);
  if (IS_MOCK) {
    await delay();
    const user = mockSessionUser();
    if (!user) throw new Error("Not logged in");
    const reg = _registrations.find((r) => r.tournament_id === Number(tournamentId) && r.user_id === user.id && r.status === "REGISTERED");
    if (!reg) throw new Error("Not registered");
    reg.status = "WITHDRAWN";
    return;
  }
  const res = await fetch(`${API_BASE}/tournaments/${tournamentId}/register`, {
    method: "DELETE",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(await readError(res) || "Withdraw failed");
  try { return await res.json(); } catch { return null; }
}

export async function updateProfile(data) {
  if (IS_MOCK) {
    await delay();
    const user = mockSessionUser();
    if (!user) throw new Error("Not logged in");
    if (data.displayName) {
      user.display_name = data.displayName;
      user.displayName = data.displayName;
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    return publicUser(user);
  }
  const res = await fetch(`${API_BASE}/users/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({
      displayName: data.displayName || data.display_name,
      currentPassword: data.currentPassword || data.current_password,
      newPassword: data.newPassword || data.new_password,
    }),
  });
  if (!res.ok) throw new Error(await readError(res) || "Update failed");
  const result = await res.json();
  localStorage.setItem(USER_KEY, JSON.stringify(result));
  return result;
}
export async function getLeaderboard(gameId) {
  if (IS_MOCK) {
    await delay(200);
    return [];
  }
  const params = gameId ? `?gameId=${gameId}` : "";
  const res = await fetch(`${API_BASE}/leaderboard${params}`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load leaderboard");
  const data = await res.json();
  return data || [];
}
export async function getMatches(tournamentId) {
  if (IS_MOCK) { await delay(); return []; }
  const res = await fetch(`${API_BASE}/tournaments/${tournamentId}/matches`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load matches");
  const data = await res.json();
  return data || [];
}

export async function generateMatches(tournamentId) {
  if (IS_MOCK) { await delay(); return []; }
  const res = await fetch(`${API_BASE}/tournaments/${tournamentId}/matches`, { method: "POST", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to generate matches");
  const data = await res.json();
  return data || [];
}

export async function enterMatchResult(matchId, data) {
  if (IS_MOCK) { await delay(); return null; }
  const res = await fetch(`${API_BASE}/matches/${matchId}/result`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await readError(res) || "Failed to enter result");
  const result = await res.json();
  return result;
}
export async function getMyTournaments() {
  if (IS_MOCK) {
    await delay(300);
    const user = mockSessionUser();
    if (!user) return [];
    return _registrations
      .filter((r) => r.user_id === user.id && r.status === "REGISTERED")
      .map((r) => {
        const t = _tournaments.find((x) => x.id === r.tournament_id);
        return t ? { ...enrichTournament(t), registered_at: r.registered_at } : null;
      })
      .filter(Boolean);
  }
  const res = await fetch(`${API_BASE}/me/tournaments`, { headers: { ...authHeaders() } });
  if (!hasToken()) return [];
  if (!res.ok) return [];
  const data = await res.json();
  return (data || []).map(toFrontendTournament);
}

// ---------- Phase 3: Friends, Notifications, Announcements ----------

export async function searchUsers(query) {
  const res = await fetch(`${API_BASE}/users/search?query=${encodeURIComponent(query)}`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Search failed");
  return (await res.json()) || [];
}

export async function sendFriendRequest(userId) {
  const res = await fetch(`${API_BASE}/friends/request/${userId}`, { method: "POST", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to send request");
  return await res.json();
}

export async function getFriendRequests() {
  const res = await fetch(`${API_BASE}/friends/requests`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load requests");
  return (await res.json()) || [];
}

export async function acceptFriendRequest(requestId) {
  const res = await fetch(`${API_BASE}/friends/request/${requestId}/accept`, { method: "PATCH", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to accept");
  return await res.json();
}

export async function declineFriendRequest(requestId) {
  const res = await fetch(`${API_BASE}/friends/request/${requestId}/decline`, { method: "PATCH", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to decline");
  return true;
}

export async function getFriends() {
  const res = await fetch(`${API_BASE}/friends`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load friends");
  return (await res.json()) || [];
}

export async function removeFriend(friendId) {
  const res = await fetch(`${API_BASE}/friends/${friendId}`, { method: "DELETE", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to remove friend");
  return true;
}

export async function getNotifications() {
  const res = await fetch(`${API_BASE}/notifications`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load notifications");
  return (await res.json()) || [];
}

export async function markNotificationRead(id) {
  const res = await fetch(`${API_BASE}/notifications/${id}/read`, { method: "PATCH", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to mark read");
  return true;
}

export async function markAllNotificationsRead() {
  const res = await fetch(`${API_BASE}/notifications/read-all`, { method: "PATCH", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to mark all read");
  return true;
}

export async function getAnnouncements() {
  const res = await fetch(`${API_BASE}/announcements`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load announcements");
  return (await res.json()) || [];
}

export async function getCommunityPlayers() {
  const res = await fetch(`${API_BASE}/community/players`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to load players");
  return (await res.json()) || [];
}

export async function createAnnouncement(title, content) {
  const res = await fetch(`${API_BASE}/announcements?title=${encodeURIComponent(title)}&content=${encodeURIComponent(content)}`, { method: "POST", headers: { ...authHeaders() } });
  if (!res.ok) throw new Error(await readError(res) || "Failed to create announcement");
  return await res.json();
}