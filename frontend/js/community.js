// ============================================================
// ArenaOS — Community (Player Directory) page logic
// ============================================================

import { mountChrome, toast } from "./ui.js";
import { getCommunityPlayers } from "./api.js";
import { icon } from "./icons.js";
import { escapeHTML } from "./ui.js";
import { getCurrentUser, hasValidAuth } from "./auth.js";

let allPlayers = [];
let searchQuery = "";
let searchTimer = null;

function tierClass(tier) {
  return "tier--" + String(tier || "BRONZE").toLowerCase();
}

function playerCardHTML(p) {
  const tier = p.currentRankTier || "BRONZE";
  const name = p.displayName || p.username || "Player";
  const avatarChar = p.avatar || name.charAt(0).toUpperCase();
  const playerId = p.playerId || "";
  const profileUrl = `profile.html?id=${p.id}`;

  return `
    <article class="player-card">
      <div class="player-card__avatar">${escapeHTML(avatarChar)}</div>
      <div class="player-card__info">
        <div class="player-card__name">${escapeHTML(name)}</div>
        <div class="player-card__meta">
          <span class="player-card__id">${escapeHTML(playerId)}</span>
          <span class="tier-badge ${tierClass(tier)}">${escapeHTML(tier)}</span>
        </div>
      </div>
      <div class="player-card__actions">
        <a href="${profileUrl}" class="btn btn--view btn--sm">${icon("arrowRight")} View Profile</a>
        <button class="btn btn--add btn--sm" data-add="${p.id}">${icon("plus")} Add Friend</button>
      </div>
    </article>`;
}

function filteredPlayers() {
  if (!searchQuery.trim()) return allPlayers;
  const q = searchQuery.trim().toLowerCase();
  return allPlayers.filter((p) =>
    (p.displayName || p.username || "").toLowerCase().includes(q) ||
    (p.playerId || "").toLowerCase().includes(q)
  );
}

function render() {
  const grid = document.querySelector("#players-grid");
  const empty = document.querySelector("#players-empty");
  if (!grid) return;

  const players = filteredPlayers();

  if (!players.length) {
    grid.innerHTML = "";
    if (empty) empty.classList.remove("is-hidden");
    return;
  }

  if (empty) empty.classList.add("is-hidden");
  grid.innerHTML = players.map(playerCardHTML).join("");

  // Wire up Add Friend buttons
  grid.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!hasValidAuth()) {
        toast("Please log in to add friends", "error");
        window.location.href = "login.html?return=community.html";
        return;
      }
      const userId = btn.dataset.add;
      btn.disabled = true;
      btn.textContent = "Sending...";
      try {
        const { sendFriendRequest } = await import("./api.js");
        await sendFriendRequest(userId);
        btn.textContent = "Requested";
        btn.classList.remove("btn--add");
        btn.classList.add("btn--disabled");
        toast("Friend request sent", "success");
      } catch (e) {
        btn.disabled = false;
        btn.textContent = `${icon("plus")} Add Friend`;
        toast(e.message || "Failed to send request", "error");
      }
    });
  });
}

async function load() {
  const grid = document.querySelector("#players-grid");
  if (grid) grid.innerHTML = `<div class="skeleton skeleton-card" aria-hidden="true"><div class="skeleton sk-media"></div><div class="sk-body"><div class="skeleton sk-line sk-line--lg"></div><div class="skeleton sk-line sk-line--sm"></div><div class="skeleton sk-line sk-line--xs"></div></div></div>`.repeat(6);

  try {
    allPlayers = await getCommunityPlayers();
    render();
  } catch (err) {
    if (grid) grid.innerHTML = `<p class="is-dim">${escapeHTML(err.message)}</p>`;
    toast(err.message, "error");
  }
}

async function init() {
  await mountChrome("community");

  const main = document.querySelector("main");
  main.innerHTML = `
    <section class="page">
      <div class="container">
        <div class="page__head">
          <div>
            <h1 class="page__title">Community</h1>
            <p class="page__title">Player Directory</p>
            <p class="page__sub">Browse players, view profiles, and make friends</p>
          </div>
        </div>
        <div class="community-search">
          <div class="search-bar">
            ${icon("search")}
            <input id="community-search" type="text" placeholder="Search players by name or ID..." />
          </div>
        </div>
        <div id="players-grid" class="card-grid"></div>
        <div id="players-empty" class="empty is-hidden">
          ${icon("users")}
          <p class="empty__title">No players found</p>
          <p class="empty__text">Try adjusting your search.</p>
        </div>
      </div>
    </section>`;

  document.querySelector("#community-search")?.addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchQuery = e.target.value;
      render();
    }, 350);
  });

  await load();
}

init();