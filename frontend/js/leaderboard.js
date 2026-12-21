// ============================================================
// ArenaOS — Leaderboard page logic
// ============================================================

import { mountChrome, toast } from "./ui.js";
import { getLeaderboard, getGames } from "./api.js";
import { icon } from "./icons.js";
import { escapeHTML } from "./ui.js";

let allData = [];
let games = [];
let activePill = "All";
let searchQuery = "";

function tierClass(tier) {
  return "tier--" + String(tier || "BRONZE").toLowerCase();
}

function matchesPlayed(entry) {
  return entry.tournamentsPlayed || 0;
}

function avatarInitial(entry) {
  const name = entry.displayName || entry.username || "?";
  return escapeHTML((entry.avatar || name.charAt(0) || "?").toUpperCase());
}

function gameFor(entry) {
  return games.find((g) => String(g.id) === String(entry.gameId));
}

function filteredData() {
  let data = allData.slice();
  if (activePill !== "All") {
    data = data.filter((e) => {
      const g = gameFor(e);
      return g && String(g.category || "").toUpperCase() === activePill.toUpperCase();
    });
  }
  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    data = data.filter((e) => (e.displayName || e.username || "").toLowerCase().includes(q));
  }
  return data;
}

function cardHTML(entry, index) {
  const rank = entry.rank || (index + 1);
  const leftIcon = rank <= 3 ? (rank === 1 ? "🥇" : rank === 2 ? "🥈" : "🥉") : `#${rank}`;
  const tier = entry.currentRankTier || "BRONZE";
  const name = entry.displayName || entry.username || "Unknown";
  const id = entry.username || "";
  const wins = entry.tournamentsWon || 0;
  const points = entry.totalPoints || 0;
  const mp = matchesPlayed(entry);
  const medalOrRank = rank <= 3
    ? `<div class="lb-medal">${leftIcon}</div>`
    : `<div class="lb-medal" style="font-size:18px;font-weight:700;color:var(--text-muted);">#${rank}</div>`;
  return `
    <div class="lb-card top-tier">
      <div class="lb-left">
        ${medalOrRank}
        <div class="lb-avatar">${avatarInitial(entry)}</div>
        <div class="lb-details">
          <div class="lb-name">${escapeHTML(name)}</div>
          <div class="lb-id">${escapeHTML(id)} <span class="lb-badge tier-badge ${tierClass(tier)}">${escapeHTML(tier)}</span></div>
        </div>
      </div>
      <div class="lb-stats">
        <div class="lb-stat-col">
          <div class="lb-stat-val white">${wins} WIN</div>
          <div class="lb-stat-lbl">${mp} Matches</div>
        </div>
        <div class="lb-stat-col">
          <div class="lb-stat-val violet">${points} POINTS</div>
          <div class="lb-stat-lbl">Match History: ${mp} Matches</div>
        </div>
      </div>
    </div>`;
}

function render() {
  const list = document.querySelector("#lb-list");
  const empty = document.querySelector("#lb-empty");
  if (!list) return;
  const data = filteredData();
  if (!data.length) {
    list.innerHTML = "";
    empty?.classList.remove("is-hidden");
    return;
  }
  empty?.classList.add("is-hidden");
  list.innerHTML = data.map(cardHTML).join("");
}

async function load() {
  const list = document.querySelector("#lb-list");
  if (list) list.innerHTML = `<div class="skeleton sk-line" style="height:96px;margin-bottom:8px"></div>`.repeat(5);
  try {
    const [lb, gs] = await Promise.all([getLeaderboard(null), getGames().catch(() => [])]);
    allData = lb || [];
    games = gs || [];
    render();
  } catch (err) {
    if (list) list.innerHTML = `<p class="is-dim">${escapeHTML(err.message)}</p>`;
    toast(err.message, "error");
  }
}

async function init() {
  await mountChrome("leaderboard");
  const main = document.querySelector("main");
  main.innerHTML = `
    <div class="leaderboard-container">
      <h1 class="lb-title">Leaderboard</h1>
      <p class="lb-subtitle">Global competitive player rankings by points</p>
      <div class="lb-controls">
        <div class="lb-search">
          ${icon("search")}
          <input id="lb-search-input" type="text" placeholder="Search players..." />
        </div>
        <div class="lb-pills">
          ${["All", "MOBA", "FPS", "Battle Royale"].map((p) => `<button class="lb-pill ${p === "All" ? "is-active" : ""}" data-pill="${p}">${p}</button>`).join("")}
        </div>
      </div>
      <div class="lb-perf-header">Performance Overview</div>
      <div id="lb-list" class="lb-list"></div>
      <div id="lb-empty" class="empty is-hidden">
        ${icon("trophy")}
        <p class="empty__title">The leaderboard is currently empty</p>
        <p class="empty__text">Play a tournament to claim the top spot!</p>
      </div>
    </div>`;

  document.querySelectorAll(".lb-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".lb-pill").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activePill = btn.dataset.pill;
      render();
    });
  });

  document.querySelector("#lb-search-input")?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    render();
  });

  load();
}

init();
