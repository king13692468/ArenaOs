// ============================================================
// ArenaOS — Tournaments list page logic
// ============================================================

import { mountChrome, skeletonCards, toast } from "./ui.js";
import { getTournaments, getGames, registerForTournament, withdrawFromTournament, getMyTournaments } from "./api.js";
import { getCurrentUser, hasValidAuth } from "./auth.js";
import { icon } from "./icons.js";
import { escapeHTML, fmtDate, fmtPrize, statusLabel, statusClass } from "./ui.js";

let allGames = [];
let filters = { search: "", game: "", status: "All", sort: "newest", platform: "All" };
let registeredIds = new Set();

const GRADIENTS = {
  "Valorant": "linear-gradient(135deg, #ff4655 0%, #1a0a2e 100%)",
  "Counter-Strike 2": "linear-gradient(135deg, #f5a623 0%, #2a1a0a 100%)",
  "League of Legends": "linear-gradient(135deg, #0ac8b9 0%, #0a1a2e 100%)",
  "Rocket League": "linear-gradient(135deg, #0095ff 0%, #0a1a2e 100%)",
  "Free Fire": "linear-gradient(135deg, #ff6b35 0%, #1a0a0a 100%)",
  "Apex Legends": "linear-gradient(135deg, #da292e 0%, #1a0a0a 100%)",
};

function platformClass(p) { return "badge--" + String(p || "").toLowerCase(); }
function isSaved(id) { try { return (JSON.parse(localStorage.getItem("arenaos:saves") || "[]")).includes(Number(id)); } catch { return false; } }
function checkRegistered(t, userId) {
  if (!userId || !t) return false;
  // 1. Explicit boolean flag from backend (preferred)
  if (typeof t.isRegistered === "boolean") return t.isRegistered;
  // 2. Scan participants array, tolerating different id field names / types
  if (Array.isArray(t.participants)) {
    const uid = String(userId);
    return t.participants.some((p) => {
      const pid = p?.id ?? p?.user_id ?? p?.userId ?? p?.player_id ?? p?.playerId;
      return pid != null && String(pid) === uid;
    });
  }
  // 3. Local fallback using registeredIds set (populated from getMyTournaments)
  return registeredIds.has(Number(t.id));
}
function toggleSaveLocal(id) {
  try {
    const key = "arenaos:saves";
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    const n = Number(id);
    const idx = list.indexOf(n);
    if (idx >= 0) { list.splice(idx, 1); localStorage.setItem(key, JSON.stringify(list)); return false; }
    list.push(n); localStorage.setItem(key, JSON.stringify(list)); return true;
  } catch { return false; }
}

function cardHTML(t) {
  const pct = t.max_players ? Math.min(100, (t.registered_count / t.max_players) * 100) : 0;
  const game = t.game || {};
  const gradient = game.gradient || GRADIENTS[game.name] || "linear-gradient(135deg, rgb(var(--surface-2-rgb)), rgb(var(--surface-3-rgb)))";
  const status = String(t.status || "").toUpperCase();
  const registered = t?.isRegistered ?? false;
  const saved = isSaved(t.id);
  const open = status === "OPEN" || status === "REGISTRATION_OPEN";
  const full = t.registered_count >= t.max_players;
  const isClosed = ["DRAFT", "LIVE", "COMPLETED", "CLOSED"].includes(status);

  let regBtn;
  if (t.isRegistered === true) {
    regBtn = `<button class="btn btn--success btn--sm" data-withdraw="${t.id}">Registered ✓</button>`;
  } else if (['CLOSED', 'LIVE', 'COMPLETED', 'DRAFT', 'REGISTRATION_CLOSED'].includes(status)) {
    regBtn = `<button class="btn btn--ghost btn--sm btn--disabled" disabled>Registration Closed</button>`;
  } else if (status === 'OPEN' || status === 'REGISTRATION_OPEN') {
    regBtn = `<button class="btn btn--primary btn--sm" data-register="${t.id}">Register</button>`;
  } else {
    regBtn = `<button class="btn btn--ghost btn--sm btn--disabled" disabled>Unavailable</button>`;
  }

  return `
    <article class="tcard reveal" data-id="${t.id}">
      <div class="tcard__media" style="background:${gradient}">
        <a href="tournament.html?id=${t.id}" class="tcard__media-overlay">
          <span class="tcard__game">${escapeHTML(game.name || t.gameName || "")}</span>
          <h3 class="tcard__title">${escapeHTML(t.title)}</h3>
        </a>
        <div class="tcard__badges">
          <span class="badge badge--platform ${platformClass(t.platform)}">${t.platform}</span>
          <span class="badge ${statusClass(t.status)}">${statusLabel(t.status)}</span>
        </div>
      </div>
      <div class="tcard__body">
        <div class="tcard__prize">${icon("trophy")} <span>${fmtPrize(t.prize_pool)}</span></div>
        <div class="tcard__meta">
          <span>${icon("users")} <span data-count="${t.id}">${t.registered_count} / ${t.max_players}</span></span>
          <span>${icon("clock")} ${fmtDate(t.start_time)}</span>
        </div>
        <div class="tcard__progress"><span style="width:${pct}%"></span></div>
        <div class="tcard__actions">
          ${regBtn}
          <button class="tcard__save ${saved ? "is-saved" : ""}" data-save="${t.id}" aria-label="Save tournament">${icon("heart")}</button>
        </div>
      </div>
    </article>`;
}

async function load() {
  const grid = document.querySelector("#tournament-grid");
  const empty = document.querySelector("#empty-state");
  if (!grid) return;
  grid.innerHTML = skeletonCards(6);

  // load registered tournaments for logged-in user
  registeredIds = new Set();
  const user = getCurrentUser();
  if (user) {
    try {
      const mine = await getMyTournaments();
      (mine || []).forEach((t) => registeredIds.add(Number(t.id)));
    } catch {}
  }

  try {
    const list = await getTournaments({
      search: filters.search,
      game: filters.game,
      status: filters.status === "All" ? "" : filters.status,
      sort: filters.sort,
      platform: filters.platform === "All" ? "" : filters.platform,
    });
    const filtered = (filters.platform && filters.platform !== "All")
      ? list.filter((t) => t.platform === filters.platform)
      : list;
    if (!filtered || !filtered.length) {
      grid.innerHTML = "";
      empty?.classList.remove("is-hidden");
      return;
    }
    empty?.classList.add("is-hidden");
    grid.innerHTML = filtered.map(t => {
      console.log("Rendering tournament:", t);
      try {
        return cardHTML(t);
      } catch (err) {
        console.error("Error rendering card for tournament", t.id, err);
        return "";
      }
    }).join("");

    // wire save buttons
    grid.querySelectorAll("[data-save]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.preventDefault();
        const saved = toggleSaveLocal(b.dataset.save);
        b.classList.toggle("is-saved", saved);
      });
    });

    // wire register buttons
    grid.querySelectorAll("[data-register]").forEach((btn) => {
      const id = btn.dataset.register;
      btn.onclick = async (e) => {
        e.preventDefault();
        const user = getCurrentUser();
        if (!user) { window.location.href = "login.html?return=tournaments.html"; return; }
        btn.disabled = true;
        btn.textContent = "Registering...";
        try {
          await registerForTournament(id);
          toast("Registered successfully", "success");
          load(); // Re-render to get fresh button state
        } catch (err) {
          btn.disabled = false;
          btn.classList.remove("btn--disabled");
          if (err.message && err.message.toLowerCase().includes("already registered")) {
            toast("You are already registered for this tournament.", "info");
            load();
          } else {
            btn.textContent = "Register";
            toast(err.message || "Registration failed", "error");
          }
        }
      };
    });

    // wire withdraw buttons
    grid.querySelectorAll("[data-withdraw]").forEach((btn) => {
      const id = btn.dataset.withdraw;
      btn.onclick = async (e) => {
        e.preventDefault();
        const user = getCurrentUser();
        if (!user) return;
        btn.disabled = true;
        btn.textContent = "Withdrawing...";
        try {
          await withdrawFromTournament(id);
          toast("You have withdrawn from the tournament", "success");
          load(); // Re-render to get fresh button state
        } catch (err) {
          btn.disabled = false;
          btn.classList.remove("btn--disabled");
          btn.textContent = "Withdraw";
          toast(err.message || "Withdraw failed", "error");
        }
      };
    });
  } catch (err) {
    grid.innerHTML = `<p class="is-dim">${escapeHTML(err.message)}</p>`;
    toast(err.message || "Failed to load tournaments", "error");
  }
}

function wireFilters() {
  const search = document.querySelector("#search-input");
  const gameSel = document.querySelector("#filter-game");
  const statusSel = document.querySelector("#filter-status");
  const sortSel = document.querySelector("#filter-sort");

  search?.addEventListener("input", (e) => { filters.search = e.target.value; debounce(load, 250)(); });
  gameSel?.addEventListener("change", (e) => { filters.game = e.target.value; load(); });
  statusSel?.addEventListener("change", (e) => { filters.status = e.target.value; load(); });
  sortSel?.addEventListener("change", (e) => { filters.sort = e.target.value; load(); });
  document.querySelectorAll("#clear-filters").forEach((btn) => btn.addEventListener("click", () => {
    filters = { search: "", game: "", status: "All", sort: "newest", platform: "All" };
    if (search) search.value = "";
    if (gameSel) gameSel.value = "";
    if (statusSel) statusSel.value = "All";
    if (sortSel) sortSel.value = "newest";
    document.querySelectorAll(".platform-tab").forEach((b) => b.classList.toggle("is-active", b.dataset.platform === "All"));
    load();
  }));

  document.querySelectorAll(".platform-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      filters.platform = btn.dataset.platform;
      document.querySelectorAll(".platform-tab").forEach((b) => b.classList.toggle("is-active", b === btn));
      load();
    });
  });
}

let _debounceTimer;
function debounce(fn, ms) {
  return function () {
    clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(fn, ms);
  };
}

async function init() {
  await mountChrome("tournaments");
  const main = document.querySelector("main");
  main.innerHTML = `
    <div class="page-header-hero" style="background-image:linear-gradient(to right, rgba(10,10,15,0.95), rgba(10,10,15,0.6)), url('https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070')">
      <div class="page-header-hero__inner">
        <h1 class="page__title">Explore Tournaments</h1>
        <p class="page__sub">Find your next challenge and compete for glory.</p>
      </div>
    </div>

    <div class="container">
      <div class="filter-panel-glass">
        <div class="platform-tabs">
          <button class="platform-tab is-active" data-platform="All">${icon("globe")} All Platforms</button>
          <button class="platform-tab" data-platform="MOBILE">${icon("gamepad")} Mobile</button>
          <button class="platform-tab" data-platform="PC"></button>
          <button class="platform-tab" data-platform="CONSOLE">${icon("gamepad")} Console</button>
        </div>
        <div class="filter-dropdowns">
          <div class="search-bar">
            ${icon("search")}
            <input id="search-input" class="input" type="search" placeholder="Search tournaments or games…" />
          </div>
          <select id="filter-game" class="select"><option value="">All games</option></select>
          <select id="filter-status" class="select">
            <option value="All">All statuses</option>
            <option value="REGISTRATION_OPEN">Open</option>
            <option value="PUBLISHED">Closed</option>
            <option value="LIVE">Live</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select id="filter-sort" class="select">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="prize">Prize pool (high→low)</option>
            <option value="start">Start date (soonest)</option>
          </select>
          <button id="clear-filters" class="btn btn--ghost btn--sm">Clear</button>
        </div>
      </div>

      <section class="page" style="padding-top:24px">
        <div id="tournament-grid" class="card-grid"></div>
        <div id="empty-state" class="empty is-hidden">
          ${icon("ghost")}
          <p class="empty__title">No tournaments match your filters</p>
          <p class="empty__text">Try adjusting or clearing your filters.</p>
          <button id="clear-filters" class="btn btn--primary">Clear filters</button>
        </div>
      </section>
    </div>`;

  // fix PC tab icon
  const pcBtn = document.querySelector('[data-platform="PC"]');
  if (pcBtn) pcBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> PC`;

  try {
    allGames = await getGames();
    const sel = document.querySelector("#filter-game");
    allGames.forEach((g) => {
      const o = document.createElement("option");
      o.value = g.id; o.textContent = g.name;
      sel?.appendChild(o);
    });
  } catch {}

  wireFilters();
  load();
}

init();
