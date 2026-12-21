// ============================================================
// ArenaOS — Friends page logic
// ============================================================

import { mountChrome, toast } from "./ui.js";
import { getFriendRequests, getFriends, searchUsers, sendFriendRequest, acceptFriendRequest, declineFriendRequest, removeFriend } from "./api.js";
import { icon } from "./icons.js";
import { escapeHTML } from "./ui.js";
import { getCurrentUser, ensureAuthReady, hasValidAuth } from "./auth.js";

let requests = [];
let friends = [];
let searchQuery = "";
let searchTimer = null;
let pendingRemoveId = null;
let pendingRemoveName = null;

function avatarFor(name) {
  return escapeHTML((name || "?").charAt(0).toUpperCase());
}

function tierBadge(tier) {
  const t = tier || "BRONZE";
  return `<span class="tier-badge tier--${String(t).toLowerCase()}">${escapeHTML(t)}</span>`;
}

function renderRequests() {
  const el = document.querySelector("#requests-list");
  if (!el) return;
  if (!requests.length) {
    el.innerHTML = `<div class="friends-empty">${icon("users")}<p class="friends-empty__title">No incoming requests</p><p class="friends-empty__text">Friend requests will appear here.</p></div>`;
    return;
  }
  el.innerHTML = requests.map((r) => {
    const name = r.senderDisplayName || r.senderUsername || "Player";
    return `
      <div class="friend-card" data-req="${r.id}">
        <div class="friend-card__avatar">${avatarFor(name)}</div>
        <div class="friend-card__info">
          <div class="friend-card__name">${escapeHTML(name)}</div>
          <div class="friend-card__meta">${escapeHTML(r.senderUsername || "")}</div>
        </div>
        <div class="friend-card__actions">
          <button class="btn btn--accept btn--sm" data-accept="${r.id}">Accept</button>
          <button class="btn btn--decline btn--sm" data-decline="${r.id}">Decline</button>
        </div>
      </div>`;
  }).join("");

  el.querySelectorAll("[data-accept]").forEach((b) => {
    b.addEventListener("click", async () => {
        try {
        b.disabled = true;
        await acceptFriendRequest(b.dataset.accept);
        requests = requests.filter((x) => String(x.id) !== String(b.dataset.accept));
        if (hasValidAuth()) {
          try { friends = await getFriends(); renderFriends(); } catch {}
        }
        renderRequests();
        toast("Friend added", "success");
      } catch (e) {
        b.disabled = false;
        toast(e.message || "Failed to accept", "error");
      }
    });
  });

  el.querySelectorAll("[data-decline]").forEach((b) => {
    b.addEventListener("click", async () => {
      try {
        b.disabled = true;
        await declineFriendRequest(b.dataset.decline);
        requests = requests.filter((x) => String(x.id) !== String(b.dataset.decline));
        renderRequests();
        toast("Request declined", "info");
      } catch (e) {
        b.disabled = false;
        toast(e.message || "Failed to decline", "error");
      }
    });
  });
}

function renderFriends() {
  const el = document.querySelector("#friends-list");
  if (!el) return;
  if (!friends.length) {
    el.innerHTML = `<div class="friends-empty">${icon("users")}<p class="friends-empty__title">No friends yet</p><p class="friends-empty__text">Search players to add friends.</p></div>`;
    return;
  }
  el.innerHTML = friends.map((f) => {
    const name = f.displayName || f.username || "Player";
    const tier = f.currentRankTier || f.current_rank_tier;
    return `
      <div class="friend-card">
        <div class="friend-card__avatar">${avatarFor(name)}</div>
        <div class="friend-card__info">
          <div class="friend-card__name">${escapeHTML(name)}</div>
          <div class="friend-card__meta">${escapeHTML(f.username || f.playerId || "")} ${tier ? tierBadge(tier) : ""}</div>
        </div>
        <div class="friend-card__actions">
          <button class="btn btn--remove btn--sm" data-remove="${f.userId || f.id}">Remove</button>
        </div>
      </div>`;
  }).join("");

  el.querySelectorAll("[data-remove]").forEach((b) => {
    b.addEventListener("click", () => {
      const card = b.closest(".friend-card");
      const name = card?.querySelector(".friend-card__name")?.textContent || "this friend";
      pendingRemoveId = b.dataset.remove;
      pendingRemoveName = name;
      const msg = document.querySelector("#removeFriendModalMsg");
      if (msg) msg.textContent = `Are you sure you want to remove ${name} from your friends list? This action cannot be undone.`;
      document.querySelector("#removeFriendModal")?.classList.add("is-open");
    });
  });
}

async function doSearch(q) {
  const el = document.querySelector("#search-results");
  if (!el) return;
  if (!q) {
    el.innerHTML = `<div class="friends-empty">${icon("search")}<p class="friends-empty__title">Search players</p><p class="friends-empty__text">Type a username or ID to find friends.</p></div>`;
    return;
  }
  el.innerHTML = `<div class="skeleton sk-line" style="height:48px;margin-bottom:8px"></div>`.repeat(3);
  try {
    const res = await searchUsers(q);
    const me = getCurrentUser();
    const filtered = (res || []).filter((u) => !me || String(u.userId) !== String(me.id));
    if (!filtered.length) {
      el.innerHTML = `<div class="friends-empty">${icon("search")}<p class="friends-empty__title">No players found</p></div>`;
      return;
    }
    el.innerHTML = filtered.map((u) => {
      const name = u.displayName || u.username || "Player";
      const isFriend = friends.some((f) => String(f.userId || f.id) === String(u.userId));
      return `
        <div class="friend-card">
          <div class="friend-card__avatar">${avatarFor(name)}</div>
          <div class="friend-card__info">
            <div class="friend-card__name">${escapeHTML(name)}</div>
            <div class="friend-card__meta">${escapeHTML(u.username || "")} ${escapeHTML(u.playerId || "")}</div>
          </div>
          <div class="friend-card__actions">
            ${isFriend
              ? `<span class="badge badge--open">Friends</span>`
              : `<button class="btn btn--add btn--sm" data-add="${u.userId}">Add Friend</button>`}
          </div>
        </div>`;
    }).join("");

    el.querySelectorAll("[data-add]").forEach((b) => {
      b.addEventListener("click", async () => {
        try {
          b.disabled = true;
          b.textContent = "Sending...";
          await sendFriendRequest(b.dataset.add);
          b.textContent = "Requested";
          toast("Friend request sent", "success");
        } catch (e) {
          b.disabled = false;
          b.textContent = "Add Friend";
          toast(e.message || "Failed to send request", "error");
        }
      });
    });
  } catch (e) {
    el.innerHTML = `<p class="is-dim">${escapeHTML(e.message || "Search failed")}</p>`;
  }
}

async function load() {
  if (!hasValidAuth()) { return; }
  try { requests = await getFriendRequests(); } catch { requests = []; }
  try { friends = await getFriends(); } catch { friends = []; }
  renderRequests();
  renderFriends();
}

async function init() {
  await mountChrome("friends");
  await ensureAuthReady();
  const user = getCurrentUser();
  const token = localStorage.getItem("arenaos:token");
  if (!user || !token) { location.href = "login.html?return=friends.html"; return; }
  const main = document.querySelector("main");
  main.innerHTML = `
    <section class="page">
      <div class="container">
        <div class="page__head">
          <div>
            <h1 class="page__title">Friends</h1>
            <p class="page__sub">Manage your friends and requests</p>
          </div>
        </div>
        <div class="friends-search">
          <div class="search-bar">
            ${icon("search")}
            <input id="friends-search" type="text" placeholder="Search players by username or ID..." />
          </div>
        </div>
        <div class="friends-grid">
          <div class="friends-col">
            <h2 class="friends-col__title">Incoming Requests</h2>
            <div id="requests-list" class="friends-list"></div>
          </div>
          <div class="friends-col">
            <h2 class="friends-col__title">My Friends</h2>
            <div id="friends-list" class="friends-list"></div>
          </div>
          <div class="friends-col">
            <h2 class="friends-col__title">Search Results</h2>
            <div id="search-results" class="friends-list">
              <div class="friends-empty">${icon("search")}<p class="friends-empty__title">Search players</p><p class="friends-empty__text">Type a username or ID to find friends.</p></div>
            </div>
          </div>
        </div>
      </div>
    </section>`;

  await load();

  const input = document.querySelector("#friends-search");
  input?.addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => doSearch(e.target.value.trim()), 350);
  });

  const closeModal = () => document.querySelector("#removeFriendModal")?.classList.remove("is-open");
  document.querySelector("#removeFriendModalClose")?.addEventListener("click", closeModal);
  document.querySelector("#removeFriendCancel")?.addEventListener("click", closeModal);
  document.querySelector("#removeFriendModal")?.addEventListener("click", (e) => {
    if (e.target && e.target.id === "removeFriendModal") closeModal();
  });
  document.querySelector("#removeFriendConfirm")?.addEventListener("click", async () => {
    if (!pendingRemoveId) { closeModal(); return; }
    const id = pendingRemoveId;
    const btn = document.querySelector("#removeFriendConfirm");
    try {
      if (btn) { btn.disabled = true; btn.textContent = "Removing..."; }
      await removeFriend(id);
      friends = friends.filter((x) => String(x.userId || x.id) !== String(id));
      renderFriends();
      toast("Friend removed", "info");
    } catch (e) {
      toast(e.message || "Failed to remove", "error");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Remove"; }
      pendingRemoveId = null;
      pendingRemoveName = null;
      closeModal();
    }
  });
}

init();
