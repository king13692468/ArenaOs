// ============================================================
// ArenaOS — Shared UI: navbar injection, drawer, sidebar, theme, toasts
// ============================================================

import { icon } from "./icons.js";
import {
  ensureAuthReady,
  getCurrentUser,
  setCurrentUser,
  initialsFor,
  logout,
  isLoggedIn,
  isAdmin,
  hasValidAuth,
} from "./auth.js";
import { IS_MOCK } from "./api.js";
import { updateProfile, getFriends, getNotifications, markNotificationRead } from "./api.js";
import { initNotifications, toggleNotifications, markAllNotificationsRead, fetchNotifications } from "./notifications.js";

const BASE = location.pathname.includes("/admin/") ? "../" : "";
const THEME_KEY = "arenaos:theme";
const SAVES_KEY = "arenaos:saves";

// ---------- Theme ----------
export function applyStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  const theme = stored || (prefersLight ? "light" : "dark");
  document.documentElement.setAttribute("data-theme", theme);
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(THEME_KEY, next);
  updateThemeIcon();
}

function updateThemeIcon() {
  const btn = document.querySelector("[data-theme-toggle]");
  if (!btn) return;
  const theme = document.documentElement.getAttribute("data-theme");
  btn.innerHTML = theme === "dark" ? icon("moon") : icon("sun");
  btn.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
  );
}

// ---------- Toasts ----------
export function toast(message, type = "info", duration = 3200) {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  const glyph = type === "success" ? icon("check") : type === "error" ? icon("alert") : icon("info");
  el.innerHTML = `${glyph}<span>${message}</span>`;
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add("is-leaving");
    setTimeout(() => el.remove(), 250);
  }, duration);
}

// ---------- Skeleton helpers ----------
export function skeletonCards(n = 6) {
  return Array.from({ length: n })
    .map(
      () => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton sk-media"></div>
      <div class="sk-body">
        <div class="skeleton sk-line sk-line--lg"></div>
        <div class="skeleton sk-line sk-line--sm"></div>
        <div class="skeleton sk-line sk-line--xs"></div>
      </div>
    </div>`
    )
    .join("");
}

// ---------- Saves (localStorage) ----------
export function getSaves() {
  try {
    return JSON.parse(localStorage.getItem(SAVES_KEY)) || [];
  } catch {
    return [];
  }
}
export function isSaved(id) {
  return getSaves().includes(Number(id));
}
export function toggleSave(id) {
  const list = getSaves();
  const n = Number(id);
  const idx = list.indexOf(n);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(n);
  localStorage.setItem(SAVES_KEY, JSON.stringify(list));
  return isSaved(n);
}

// ---------- Navbar / Drawer / Sidebar ----------
function navbarHTML(active) {
  if (!active) {
    const p = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (p.includes("tournament")) active = "tournaments";
    else if (p.includes("leaderboard")) active = "leaderboard";
    else if (p.includes("community")) active = "community";
    else active = "home";
  }
  const activeLink = (name) => (active === name ? "active" : "");
  return `
    <header class="navbar">
      <div class="nav-left">
        <button class="icon-btn" data-open-drawer aria-label="Open menu">${icon("menu")}</button>
        <a href="${BASE}index.html" class="navbar__brand">ArenaOS</a>
      </div>
      <div class="nav-center">
        <a href="${BASE}index.html" class="nav-link ${activeLink("home")}">Home</a>
        <a href="${BASE}tournaments.html" class="nav-link ${activeLink("tournaments")}">Tournaments</a>
        <a href="${BASE}community.html" class="nav-link ${activeLink("community")}">Community</a>
        <a href="${BASE}leaderboard.html" class="nav-link ${activeLink("leaderboard")}">Leaderboard</a>
      </div>
      <div class="nav-right">
        <a href="${BASE}tournaments.html" class="icon-btn" aria-label="Search tournaments">${icon("search")}</a>
        <div class="nav-notif">
          <button class="icon-btn" data-open-notifications aria-label="Notifications" title="Notifications">
            ${icon("bell")}<span class="icon-btn__dot" data-notif-dot style="display:none"></span>
          </button>
          <div class="notif-dropdown" data-notif-dropdown hidden>
            <div class="notif-dropdown__head">
              <span class="notif-dropdown__title">Notifications</span>
              <button class="notif-dropdown__markall" data-mark-all-read>Mark all as read</button>
            </div>
            <div class="notif-dropdown__list" data-notif-list>
              <div class="notif-empty">Loading...</div>
            </div>
          </div>
        </div>
        <button class="icon-btn" data-theme-toggle aria-label="Toggle theme"></button>
        <div data-navbar-user></div>
      </div>
    </header>`;
}

function drawerHTML(active) {
  const item = (href, ic, label, key) =>
    `<a href="${href}" class="drawer__item ${active === key ? "is-active" : ""}">${icon(ic)}<span>${label}</span></a>`;
  return `
    <div class="backdrop" data-backdrop></div>
    <aside class="drawer" data-drawer aria-label="Navigation menu">
      <div class="drawer__section">
        <p class="drawer__label">Main Navigation</p>
        ${item("index.html", "home", "Home", "home")}
        ${item("tournaments.html", "gamepad", "Tournaments", "tournaments")}
        ${item("my-tournaments.html", "trophy", "My Tournaments", "my")}
        ${item("community.html", "users", "Community", "community")}
        ${item("leaderboard.html", "trophy", "Leaderboard", "leaderboard")}
        ${item("#", "history", "Match History", "")}
        ${item("#", "news", "News & Updates", "")}
      </div>
      <div class="drawer__section">
        <p class="drawer__label">Information & Support</p>
        ${item(BASE + "about.html", "info", "About Us", "")}
        ${item(BASE + "contact.html", "phone", "Contact Us", "")}
        ${item(BASE + "help.html", "help", "Help & FAQ", "")}
        ${item(BASE + "terms.html", "file", "Terms & Conditions", "")}
        ${item(BASE + "privacy.html", "lock", "Privacy Policy", "")}
      </div>
      <div class="drawer__section">
<p class="drawer__label">User Features</p>
<a href="${BASE}friends.html" class="drawer__item">${icon("users")}<span>👥 Friends</span></a>
<a href="#" class="drawer__item" data-open-sidebar data-sidebar-tab="activity">${icon("bell")}<span>Notifications</span></a>
        <a href="#" class="drawer__item" data-open-sidebar data-sidebar-tab="settings">${icon("settings")}<span>Settings</span></a>
        <a href="#" class="drawer__item" data-theme-toggle>${icon("moon")}<span>Dark/Light Mode</span></a>
        <button type="button" class="drawer__item" data-open-language>${icon("globe")}<span>Language</span></button>
        <a href="${BASE}admin/tournaments.html" class="drawer__item" id="nav-admin" style="display:none">${icon("shield")}<span>Admin Dashboard</span></a>
      </div>
    </aside>`;
}

function sidebarHTML() {
  return `
    <aside class="sidebar" data-sidebar aria-label="Profile panel">
      <div class="sidebar__head">
        <div class="sidebar__tabs" role="tablist">
          <button class="sidebar__tab is-active" data-sidebar-tab="profile" role="tab">Profile</button>
          <button class="sidebar__tab" data-sidebar-tab="activity" role="tab">My Activity</button>
          <button class="sidebar__tab" data-sidebar-tab="settings" role="tab">Settings</button>
        </div>
        <button class="icon-btn sidebar__close" data-close-sidebar aria-label="Close sidebar">${icon("close")}</button>
      </div>
      <div class="sidebar__body">
        <div class="sidebar__panel is-active" data-sidebar-panel="profile"></div>
        <div class="sidebar__panel" data-sidebar-panel="activity"></div>
        <div class="sidebar__panel" data-sidebar-panel="settings"></div>
      </div>
      <div class="sidebar__footer">
        <button class="btn btn--ghost btn--block" data-logout style="color:var(--danger);border-color:var(--danger)">${icon("logout")} Log out</button>
      </div>
    </aside>`;
}

// ---------- Format time ----------
function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + "m ago";
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + "h ago";
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return days + "d ago";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

async function loadSidebarNotifications() {
  const notifPanel = document.querySelector('[data-sidebar-notif-list]');
  if (!notifPanel) return;
  
  const user = getCurrentUser();
  if (!user || !hasValidAuth()) {
    notifPanel.innerHTML = `<p class="is-dim" style="font-size:13px">Login to view alerts.</p>`;
    return;
  }
  
  notifPanel.innerHTML = `<p class="is-dim" style="font-size:13px">Loading alerts...</p>`;
  try {
    const list = (await getNotifications()) || [];
    if (!list.length) {
      notifPanel.innerHTML = `<div class="empty" style="padding:16px 8px">
        ${icon("bell")}
        <p class="empty__title">You're all caught up!</p>
        <p class="empty__text">No new alerts.</p>
      </div>`;
      return;
    }
    notifPanel.innerHTML = `<div class="sidebar-notifs">
      ${list.map((n) => {
        const type = n.type || "";
        const iconName = type === "MATCH_RESULT" ? "trophy" : "users";
        const isRead = n.isRead === true || n.read === true || n.is_read === true;
        return `<div class="sidebar-notif ${isRead ? "" : "is-unread"}">
          <div class="sidebar-notif__icon">${icon(iconName)}</div>
          <div class="sidebar-notif__body">
            <div class="sidebar-notif__msg">${escapeHTML(n.message || "")}</div>
            <div class="sidebar-notif__time">${escapeHTML(formatTime(n.createdAt || n.created_at))}</div>
          </div>
        </div>`;
      }).join("")}
    </div>`;
  } catch {
    notifPanel.innerHTML = `<p class="is-dim" style="font-size:13px">Could not load alerts.</p>`;
  }
}

// ---------- Render sidebar content based on auth ----------
function renderSidebarContent() {
  const user = getCurrentUser();
  const profilePanel = document.querySelector('[data-sidebar-panel="profile"]');
  const activityPanel = document.querySelector('[data-sidebar-panel="activity"]');
  const settingsPanel = document.querySelector('[data-sidebar-panel="settings"]');
  if (!profilePanel) return;

  if (!user) {
    profilePanel.innerHTML = `
      <div class="empty" style="padding:32px 8px">
        ${icon("lock")}
        <p class="empty__title">You're not logged in</p>
        <p class="empty__text">Log in to see your profile.</p>
        <a href="${BASE}login.html" class="btn btn--primary">Log in</a>
      </div>`;
    if (activityPanel) activityPanel.innerHTML = `<p class="empty__text">Log in to see your activity.</p>`;
    settingsPanel.innerHTML = `<p class="empty__text">Log in to manage settings.</p>`;
    return;
  }

  const name = user.display_name || user.displayName || user.username || "Player";
  const pid = user.player_id || user.playerId || "AOS-000000";
  let joined = "Joined Recently";
  const rawDate = user.created_at || user.createdAt;
  if (rawDate) {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) joined = "Joined " + d.toLocaleDateString();
  }

  profilePanel.innerHTML = `
    ${isAdmin() ? `<a href="${BASE}admin/tournaments.html" class="btn btn--primary btn--block mb-4">Go to Admin Panel</a>` : ""}
    <div class="sidebar__profile-head">
      <div class="avatar avatar--lg">${initialsFor(user)}</div>
      <div>
        <div style="font-family:var(--font-display);font-weight:700;font-size:18px">${escapeHTML(name)}</div>
        <div class="is-dim" style="font-size:12px">${escapeHTML(pid)}</div>
        <div class="is-dim" style="font-size:12px">${joined}</div>
      </div>
    </div>
    <a href="${BASE}player/${encodeURIComponent(pid)}" class="btn btn--ghost btn--block mt-2">View Public Profile</a>
    <div class="stat-grid">
      <div class="chip">0 Tournaments</div>
      <div class="chip">0 Wins</div>
      <div class="chip">0 Losses</div>
      <div class="chip">0 Matches</div>
    </div>
    <p class="is-dim mt-4 mb-2" style="font-size:12px">FAVORITE GAMES</p>
    <p class="is-dim" style="font-size:13px">None yet.</p>
    <p class="is-dim mt-4 mb-2" style="font-size:12px">ACHIEVEMENTS</p>
    <p class="is-dim" style="font-size:13px">No achievements yet.</p>`;

  if (activityPanel) {
    activityPanel.innerHTML = `
      <div class="sidebar-activity">
        <div class="sidebar-activity__section">
          <h4 class="sidebar-activity__title">My Tournaments</h4>
          <p class="is-dim" style="font-size:13px">Open your <a href="${BASE}my-tournaments.html">My Tournaments</a> page to see the full list.</p>
        </div>
        <div class="sidebar-activity__section">
          <h4 class="sidebar-activity__title">Friends</h4>
          <div class="sidebar-activity__friends" data-sidebar-friends>
            <p class="is-dim" style="font-size:13px">Loading friends...</p>
          </div>
          <a href="${BASE}friends.html" class="btn btn--ghost btn--block mt-2">View All Friends</a>
        </div>
        <div class="sidebar-activity__section">
          <div class="sidebar-activity__head">
            <h4 class="sidebar-activity__title">Alerts</h4>
            <button class="btn btn--ghost btn--sm" data-mark-all-read-sidebar>Mark all as read</button>
          </div>
          <div class="sidebar-activity__alerts" data-sidebar-notif-list style="max-height:260px;overflow-y:auto;">
            <p class="is-dim" style="font-size:13px">Loading alerts...</p>
          </div>
        </div>
      </div>`;
    // load friends
    const friendsHolder = activityPanel.querySelector("[data-sidebar-friends]");
    getFriends().then((list) => {
      if (!friendsHolder) return;
      if (!list || !list.length) {
        friendsHolder.innerHTML = `<p class="is-dim" style="font-size:13px">No friends yet.</p>`;
        return;
      }
      friendsHolder.innerHTML = `
        <div class="sidebar-friends">
          ${list.slice(0, 8).map((f) => {
            const name = f.displayName || f.username || "Player";
            return `<div class="sidebar-friend">
              <div class="avatar avatar--sm">${escapeHTML((name || "?").charAt(0).toUpperCase())}</div>
              <span>${escapeHTML(name)}</span>
            </div>`;
          }).join("")}
        </div>`;
    }).catch(() => {
      if (friendsHolder) friendsHolder.innerHTML = `<p class="is-dim" style="font-size:13px">Could not load friends.</p>`;
    });
    // load alerts
    loadSidebarNotifications();
  }

  settingsPanel.innerHTML = `
    <form data-sidebar-settings novalidate>
      <div class="field">
        <label class="field__label" for="sb-display">Display name</label>
        <input class="input" id="sb-display" value="${escapeHTML(user.display_name || user.displayName || "")}" />
        <p class="field__error">Please enter a display name.</p>
      </div>
      <div class="field">
        <label class="field__label" for="sb-current">Current password</label>
        <input class="input" id="sb-current" type="password" placeholder="Required to change password" />
      </div>
      <div class="field">
        <label class="field__label" for="sb-pass">New password</label>
        <input class="input" id="sb-pass" type="password" placeholder="Min 8 characters" />
        <p class="field__hint">Leave blank to keep current password.</p>
      </div>
      <button type="submit" class="btn btn--primary btn--block">Save changes</button>
      <button type="button" class="btn btn--danger btn--block mt-2" data-delete-account>Delete account</button>
    </form>`;
  if (activityPanel) {
    loadSidebarNotifications();
  }
}

export function updateNavbar() {
  renderNavbarUser();
  renderSidebarContent();
  const admin = isAdmin();
  const navAdmin = document.getElementById("nav-admin");
  if (navAdmin) navAdmin.style.display = admin ? "flex" : "none";
}

function renderNavbarUser() {
  const holder = document.querySelector("[data-navbar-user]");
  if (!holder) return;
  const user = getCurrentUser();
  if (!user) {
    holder.innerHTML = `<a href="${BASE}login.html" class="btn btn--primary btn--sm">Login</a>`;
  } else {
    holder.innerHTML = `<button class="avatar" data-open-sidebar data-sidebar-tab="profile" aria-label="Open profile menu">${initialsFor(user)}</button>`;
  }
}

export function openLanguageModal() {
  const m = document.getElementById("languageModal");
  if (!m) return;
  m.classList.add("is-open");
}
export function closeLanguageModal() {
  const m = document.getElementById("languageModal");
  if (!m) return;
  m.classList.remove("is-open");
}

// ---------- Open / close ----------
export function openDrawer() {
  document.querySelector("[data-drawer]")?.classList.add("is-open");
  document.querySelector("[data-backdrop]")?.classList.add("is-open");
}
export function closeDrawer() {
  document.querySelector("[data-drawer]")?.classList.remove("is-open");
  document.querySelector("[data-backdrop]")?.classList.remove("is-open");
}
export function openSidebar(tab = "profile") {
  const sb = document.querySelector("[data-sidebar]");
  if (!sb) return;
  sb.classList.add("is-open");
  document.querySelector("[data-backdrop]")?.classList.add("is-open");
  switchSidebarTab(tab);
  if (tab === "activity") loadSidebarNotifications();
}
export function closeSidebar() {
  document.querySelector("[data-sidebar]")?.classList.remove("is-open");
  document.querySelector("[data-backdrop]")?.classList.remove("is-open");
}
function switchSidebarTab(name) {
  document.querySelectorAll(".sidebar__tab").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.sidebarTab === name)
  );
  document.querySelectorAll(".sidebar__panel").forEach((p) =>
    p.classList.toggle("is-active", p.dataset.sidebarPanel === name)
  );
  if (name === "activity") loadSidebarNotifications();
}

// ---------- Mount ----------
export async function mountChrome(active = "") {
  try {
    applyStoredTheme();

    const header = document.createElement("div");
    header.innerHTML = navbarHTML(active);
    document.body.prepend(header.firstElementChild);

    const extras = document.createElement("div");
    extras.innerHTML = drawerHTML(active) + sidebarHTML();
    document.body.append(...extras.children);

  await ensureAuthReady();
  updateNavbar();
  updateThemeIcon();
  
  // Only fetch notifications if user has valid authentication
  if (hasValidAuth()) {
    fetchNotifications();
  }

    // Delegated events
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-open-drawer],[data-open-sidebar],[data-backdrop],[data-theme-toggle],[data-logout],[data-sidebar-tab],[data-delete-account],[data-open-language],[data-lang-close],[data-lang],#languageModal,[data-close-sidebar],[data-open-notifications],[data-mark-all-read],[data-mark-all-read-sidebar]");
      if (!t) {
        // close notif dropdown if click outside
        const dd = document.querySelector("[data-notif-dropdown]");
        if (dd && !dd.hidden && !e.target.closest(".nav-notif")) {
          dd.hidden = true;
          dd.classList.remove("is-open");
        }
        return;
      }

      if (t.matches("[data-open-drawer]")) {
        e.preventDefault();
        openDrawer();
      } else if (t.matches("[data-open-sidebar]")) {
        e.preventDefault();
        closeDrawer();
        openSidebar(t.dataset.sidebarTab || "profile");
      } else if (t.matches("[data-backdrop]")) {
        closeDrawer();
        closeSidebar();
      } else if (t.matches("[data-theme-toggle]")) {
        e.preventDefault();
        toggleTheme();
        updateThemeIcon();
      } else if (t.matches("[data-logout]")) {
        e.preventDefault();
        (async () => { await logout(); toast("Logged out", "info"); setTimeout(() => (window.location.href = BASE + "index.html"), 400); })();
      } else if (t.matches("[data-sidebar-tab]")) {
        switchSidebarTab(t.dataset.sidebarTab);
      } else if (t && t.id === "languageModal") {
        closeLanguageModal();
      } else if (t.matches("[data-close-sidebar]")) {
        e.preventDefault();
        closeSidebar();
      } else if (t.matches("[data-open-language]")) {
        e.preventDefault();
        closeDrawer();
        openLanguageModal();
      } else if (t.matches("[data-open-notifications]")) {
        e.preventDefault();
        e.stopPropagation();
        toggleNotifications();
      } else if (t.matches("[data-mark-all-read]")) {
        e.preventDefault();
        e.stopPropagation();
        markAllNotificationsRead();
      } else if (t.matches("[data-mark-all-read-sidebar]")) {
        e.preventDefault();
        e.stopPropagation();
        markAllNotificationsRead().then(() => loadSidebarNotifications());
      } else if (t.matches("[data-lang-close]")) {
        e.preventDefault();
        closeLanguageModal();
      } else if (t.matches("[data-lang]")) {
        e.preventDefault();
        const name = t.dataset.lang;
        document.querySelectorAll(".lang-item").forEach((x) => {
          x.classList.remove("is-active");
          const chk = x.querySelector(".lang-check");
          if (chk) chk.remove();
        });
        t.classList.add("is-active");
        if (!t.querySelector(".lang-check")) {
          const span = document.createElement("span");
          span.className = "lang-check";
          span.textContent = "✓";
          t.appendChild(span);
        }
        closeLanguageModal();
        if (name !== "English") toast(`Language changed to ${name}. (Note: Full translation coming in a future update.)`, "info");
        else toast("Language set to English.", "info");
      }
    });

    // Sidebar settings submit — non-functional in Phase 1
    document.addEventListener("submit", (e) => {
      if (e.target.matches("[data-sidebar-settings]")) {
        e.preventDefault();
        const nameInput = document.querySelector("#sb-display");
        const currentInput = document.querySelector("#sb-current");
        const newPassInput = document.querySelector("#sb-pass");
        const newName = nameInput ? nameInput.value.trim() : "";
        const currentPass = currentInput ? currentInput.value : "";
        const newPass = newPassInput ? newPassInput.value : "";
        if (!newName) { toast("Please enter a display name.", "error"); return; }
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) { btn.classList.add("is-loading"); btn.textContent = "Saving..."; }
        updateProfile({ displayName: newName, currentPassword: currentPass, newPassword: newPass })
          .then((user) => {
            setCurrentUser(user);
            toast("Profile updated successfully", "success");
            if (nameInput) nameInput.value = user.display_name || user.displayName || newName;
            if (currentInput) currentInput.value = "";
            if (newPassInput) newPassInput.value = "";
          })
          .catch((err) => {
            toast(err.message || "Update failed", "error");
          })
          .finally(() => {
            if (btn) { btn.classList.remove("is-loading"); btn.textContent = "Save changes"; }
          });
      }
    });

    // Auth change → re-render
    window.addEventListener("arenaos:auth-change", () => {
      updateNavbar();
    });

    // Dev banner
    if (IS_MOCK) {
      const b = document.createElement("div");
      b.className = "dev-banner is-on";
      b.textContent = "DEV · Mock data";
      document.body.appendChild(b);
    }
  } catch (err) {
    console.error("[ArenaOS] mountChrome failed:", err);
    const m = document.createElement("div");
    m.style.cssText = "padding:24px;color:#ef4444;font-family:monospace;white-space:pre-wrap";
    m.textContent = "mountChrome error: " + (err && err.stack ? err.stack : err);
    document.body.prepend(m);
  } finally {
    document.querySelector(".page-spinner")?.classList.add("is-done");
  }
}

// ---------- Helpers used across pages ----------
export function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

export function fmtDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtPrize(n) {
  return n > 0 ? `$${n.toLocaleString()}` : "Free";
}

export function statusLabel(status) {
  return (
    {
      DRAFT: "Draft",
      PUBLISHED: "Published",
      REGISTRATION_OPEN: "Registration Open",
      REGISTRATION_CLOSED: "Registration Closed",
      LIVE: "Live",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled",
    }[status] || status
  );
}

export function statusClass(status) {
  switch (status) {
    case "REGISTRATION_OPEN":
      return "badge--open";
    case "LIVE":
      return "badge--live";
    case "CANCELLED":
      return "badge--cancelled";
    case "DRAFT":
      return "badge--draft";
    default:
      return "badge--closed";
  }
}
