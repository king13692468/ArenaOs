// ============================================================
// ArenaOS — Auth state. Single source of truth for "who is logged in".
// Mock auth uses localStorage for Phase 1 testing.
// ============================================================

const USER_KEY = "arenaos:user";

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    if (!u) return null;
    // Normalize camelCase (backend) <-> snake_case (mock) for compatibility
    if (u.displayName || u.display_name) {
      u.displayName = u.displayName || u.display_name;
      u.display_name = u.display_name || u.displayName;
    }
    if (u.playerId || u.player_id) {
      u.playerId = u.playerId || u.player_id;
      u.player_id = u.player_id || u.playerId;
    }
    if (u.createdAt || u.created_at) {
      u.createdAt = u.createdAt || u.created_at;
      u.created_at = u.created_at || u.createdAt;
    }
    u.username = u.username || u.email || "Player";
    return u;
  } catch {
    return null;
  }
}

export function loginUser(userData) {
  const user = {
    id: userData.id || Date.now(),
    username: userData.username || "Player",
    display_name: userData.display_name || userData.username || "Player",
    email: userData.email || "",
    player_id: userData.player_id || "AOS-000001",
    role: userData.role || "PLAYER",
    created_at: userData.created_at || new Date().toISOString(),
    avatar: userData.avatar || "default",
  };
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new CustomEvent("arenaos:auth-change", { detail: user }));
  try { import("./ui.js").then((m) => m.updateNavbar?.()); } catch {}
}

export function logoutUser() {
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new CustomEvent("arenaos:auth-change", { detail: null }));
  try { import("./ui.js").then((m) => m.updateNavbar?.()); } catch {}
  window.location.href = (location.pathname.includes("/admin/") ? "../" : "") + "index.html";
}

export function isLoggedIn() {
  return !!getCurrentUser();
}

export function isAdmin() {
  const u = getCurrentUser();
  return !!u && u.role === "ADMIN";
}

export function setCurrentUser(u) {
  if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
  else localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new CustomEvent("arenaos:auth-change", { detail: u }));
}

export function ensureAuthReady() {
  return Promise.resolve(getCurrentUser());
}

export function setAuth(userData, token) {
  const user = {
    id: userData.id,
    username: userData.username,
    display_name: userData.display_name,
    email: userData.email,
    player_id: userData.player_id,
    role: userData.role,
    created_at: userData.created_at,
  };
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem("arenaos:token", token);
  window.dispatchEvent(new CustomEvent("arenaos:auth-change", { detail: user }));
}

export function clearAuth() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("arenaos:token");
  window.dispatchEvent(new CustomEvent("arenaos:auth-change", { detail: null }));
}

export function hasValidAuth() {
  const user = getCurrentUser();
  const token = localStorage.getItem("arenaos:token");
  return !!user && !!token;
}

export function initialsFor(user) {
  if (!user) return "?";
  const name = user.display_name || user.username || "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 1).toUpperCase();
}

export async function logout() {
  logoutUser();
}