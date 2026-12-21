// ============================================================
// ArenaOS — Admin pages logic
// ============================================================

import { mountChrome, toast } from "./ui.js";
import { getTournaments, getGames, createTournament, updateTournament, setTournamentStatus, deleteTournament } from "./api.js";
import { isAdmin, getCurrentUser, ensureAuthReady } from "./auth.js";
import { icon } from "./icons.js";
import { escapeHTML, fmtDate, fmtPrize, statusLabel, statusClass } from "./ui.js";

const path = location.pathname.toLowerCase();

async function guardAdmin() {
  await ensureAuthReady();
  const user = getCurrentUser();
  if (!user) { location.href = "../login.html"; return false; }
  if (user.role !== "ADMIN") { location.href = "../index.html"; toast("Admin access required", "error"); return false; }
  return true;
}

// ---------- List page ----------
async function initList() {
  if (!(await guardAdmin())) return;
  await mountChrome("");
  const main = document.querySelector("main");
  main.innerHTML = `
    <section class="page">
      <div class="page__head" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
        <div>
          <h1 class="page__title">Tournaments (Admin)</h1>
          <p class="page__sub">Create, edit, publish, cancel, and delete tournaments.</p>
        </div>
        <a href="tournament-form.html" class="btn btn--primary">${icon("plus")} Create Tournament</a>
      </div>
      <div id="admin-list" class="card-grid"></div>
    </section>`;
  await loadList();
}

async function loadList() {
  const holder = document.querySelector("#admin-list");
  holder.innerHTML = `<div class="skeleton-card"></div>`.repeat(3);
  try {
    const list = await getTournaments({ all: true, sort: "newest" });
    if (!list.length) { holder.innerHTML = `<div class="empty">${icon("ghost")}<p class="empty__title">No tournaments yet</p></div>`; return; }
    holder.innerHTML = list.map((t) => `
      <article class="tcard">
        <div class="tcard__media"><img src="${t.cover_image}" alt="" loading="lazy" />
          <div class="tcard__badges"><span class="badge badge--platform">${t.platform}</span><span class="badge ${statusClass(t.status)}">${statusLabel(t.status)}</span></div>
        </div>
        <div class="tcard__body">
          <h3 class="tcard__title">${escapeHTML(t.title)}</h3>
          <div class="tcard__meta"><span>${icon("users")} ${t.registered_count}/${t.max_players}</span><span>${icon("clock")} ${fmtDate(t.start_time)}</span></div>
          <div class="tcard__actions" style="flex-wrap:wrap">
            <a href="tournament-form.html?id=${t.id}" class="btn btn--ghost btn--sm">${icon("edit")} Edit</a>
            ${t.status === "DRAFT" ? `<button class="btn btn--success btn--sm" data-publish="${t.id}">Publish</button>` : ""}
            ${t.status !== "CANCELLED" && t.status !== "COMPLETED" ? `<button class="btn btn--danger btn--sm" data-cancel="${t.id}">Cancel</button>` : ""}
            <button class="btn btn--ghost btn--sm" data-delete="${t.id}">${icon("trash")}</button>
          </div>
        </div>
      </article>`).join("");

    holder.querySelectorAll("[data-publish]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Publish this tournament?")) return;
      try { await setTournamentStatus(b.dataset.publish, "REGISTRATION_OPEN"); toast("Published", "success"); loadList(); }
      catch (e) { toast(e.message, "error"); }
    }));
    holder.querySelectorAll("[data-cancel]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Cancel this tournament?")) return;
      try { await setTournamentStatus(b.dataset.cancel, "CANCELLED"); toast("Cancelled", "info"); loadList(); }
      catch (e) { toast(e.message, "error"); }
    }));
    holder.querySelectorAll("[data-delete]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Delete this tournament permanently?")) return;
      try { await deleteTournament(b.dataset.delete); toast("Deleted", "info"); loadList(); }
      catch (e) { toast(e.message, "error"); }
    }));
  } catch (e) {
    holder.innerHTML = `<p class="is-dim">${escapeHTML(e.message)}</p>`;
  }
}

// ---------- Form page ----------
async function initForm() {
  if (!(await guardAdmin())) return;
  await mountChrome("");
  const main = document.querySelector("main");
  const params = new URLSearchParams(location.search);
  const editId = params.get("id");

  let games = [];
  try { games = await getGames(); } catch {}
  let existing = null;
  if (editId) {
    try {
      const list = await getTournaments({ all: true });
      existing = list.find((t) => String(t.id) === String(editId));
    } catch {}
  }

  const g = (f) => (existing ? existing[f] ?? "" : "");
  const gameOptions = games.map((gm) => `<option value="${gm.id}" ${String(gm.id) === String(g("game_id")) ? "selected" : ""}>${escapeHTML(gm.name)}</option>`).join("");

  main.innerHTML = `
    <section class="page">
      <div class="page__head">
        <h1 class="page__title">${existing ? "Edit Tournament" : "Create Tournament"}</h1>
        <p class="page__sub">Fill in the details below.</p>
      </div>
      <form id="t-form" class="form-card" novalidate>
        <div class="field">
          <label class="field__label" for="f-title">Title</label>
          <input class="input" id="f-title" required value="${escapeHTML(g("title"))}" />
          <p class="field__error">Title is required.</p>
        </div>
        <div class="field">
          <label class="field__label" for="f-game">Game</label>
          <select class="select" id="f-game" required>
            <option value="">Select a game</option>
            ${gameOptions}
          </select>
          <p class="field__error">Game is required.</p>
        </div>
        <div class="field">
          <label class="field__label" for="f-cover">Cover image URL</label>
          <input class="input" id="f-cover" value="${escapeHTML(g("cover_image"))}" placeholder="assets/games/valorant.svg" />
        </div>
        <div class="field">
          <label class="field__label" for="f-desc">Description</label>
          <textarea class="textarea" id="f-desc">${escapeHTML(g("description"))}</textarea>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="field__label" for="f-platform">Platform</label>
            <select class="select" id="f-platform">
              ${["MOBILE", "PC", "CONSOLE"].map((p) => `<option value="${p}" ${g("platform") === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="f-mode">Mode</label>
            <select class="select" id="f-mode">
              ${["SINGLE", "MULTIPLAYER"].map((m) => `<option value="${m}" ${g("mode") === m ? "selected" : ""}>${m}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="field__label" for="f-max">Max players</label>
            <input class="input" id="f-max" type="number" min="2" required value="${g("max_players") || 32}" />
            <p class="field__error">Enter a valid number.</p>
          </div>
          <div class="field">
            <label class="field__label" for="f-prize">Prize pool</label>
            <input class="input" id="f-prize" type="number" min="0" value="${g("prize_pool") || 0}" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="field__label" for="f-start">Start date/time</label>
            <input class="input" id="f-start" type="datetime-local" required value="${toLocalInput(g("start_time"))}" />
            <p class="field__error">Start time is required.</p>
          </div>
          <div class="field">
            <label class="field__label" for="f-close">Registration close</label>
            <input class="input" id="f-close" type="datetime-local" value="${toLocalInput(g("registration_close_time"))}" />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="f-rules">Rules</label>
          <textarea class="textarea" id="f-rules">${escapeHTML(g("rules"))}</textarea>
        </div>
        <div class="field">
          <label class="field__label" for="f-format">Format</label>
          <textarea class="textarea" id="f-format">${escapeHTML(g("format"))}</textarea>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn--ghost" data-action="draft">Save as Draft</button>
          <button type="submit" class="btn btn--primary" data-action="publish">Publish</button>
          ${existing ? `<button type="button" class="btn btn--danger" data-cancel="${existing.id}">Cancel Tournament</button>` : ""}
        </div>
      </form>
    </section>`;

  let submitAction = "draft";
  document.querySelectorAll("[data-action]").forEach((b) => {
    b.addEventListener("click", () => { submitAction = b.dataset.action; });
  });

  document.querySelector("#t-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    const data = collectForm();
    if (submitAction === "publish") data.status = "REGISTRATION_OPEN";
    else if (!existing) data.status = "DRAFT";
    try {
      if (existing) {
        await updateTournament(existing.id, data);
        toast("Tournament updated", "success");
      } else {
        await createTournament(data);
        toast("Tournament created", "success");
      }
      setTimeout(() => (location.href = "tournaments.html"), 400);
    } catch (err) {
      toast(err.message || "Save failed", "error");
    }
  });

  document.querySelector("[data-cancel]")?.addEventListener("click", async (e) => {
    const id = e.target.dataset.cancel;
    if (!confirm("Cancel this tournament?")) return;
    try { await setTournamentStatus(id, "CANCELLED"); toast("Cancelled", "info"); location.href = "tournaments.html"; }
    catch (err) { toast(err.message, "error"); }
  });
}

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function validateForm() {
  let ok = true;
  const title = document.querySelector("#f-title");
  const game = document.querySelector("#f-game");
  const max = document.querySelector("#f-max");
  const start = document.querySelector("#f-start");
  [
    [title, !title.value.trim()],
    [game, !game.value],
    [max, !max.value || Number(max.value) < 2],
    [start, !start.value],
  ].forEach(([el, bad]) => {
    const field = el.closest(".field");
    if (bad) { field?.classList.add("has-error"); ok = false; }
    else field?.classList.remove("has-error");
  });
  return ok;
}

function collectForm() {
  return {
    title: document.querySelector("#f-title").value.trim(),
    game_id: Number(document.querySelector("#f-game").value),
    cover_image: document.querySelector("#f-cover").value.trim() || "assets/games/valorant.svg",
    description: document.querySelector("#f-desc").value.trim(),
    platform: document.querySelector("#f-platform").value,
    mode: document.querySelector("#f-mode").value,
    max_players: Number(document.querySelector("#f-max").value),
    prize_pool: Number(document.querySelector("#f-prize").value) || 0,
    start_time: new Date(document.querySelector("#f-start").value).toISOString(),
    registration_close_time: document.querySelector("#f-close").value ? new Date(document.querySelector("#f-close").value).toISOString() : null,
    rules: document.querySelector("#f-rules").value.trim(),
    format: document.querySelector("#f-format").value.trim(),
  };
}

if (path.endsWith("tournaments.html") && path.includes("/admin/")) initList();
else if (path.endsWith("tournament-form.html")) initForm();
