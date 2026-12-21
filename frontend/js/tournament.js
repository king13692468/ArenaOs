// ============================================================
// ArenaOS — Tournament detail page logic
// ============================================================

import { mountChrome, toast } from "./ui.js";
import { getTournament, registerForTournament, withdrawFromTournament, getMatches, generateMatches, enterMatchResult } from "./api.js";
import { getCurrentUser, ensureAuthReady, isAdmin } from "./auth.js";
import { icon } from "./icons.js";
import { escapeHTML, fmtDate, fmtPrize, statusLabel, statusClass } from "./ui.js";

function getId() { return new URLSearchParams(location.search).get("id"); }

function isSavedLocal(id) {
  try { return (JSON.parse(localStorage.getItem("arenaos:saves") || "[]")).includes(Number(id)); } catch { return false; }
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

function enrichMatches(list) {
  return (list || []).map((m) => ({
    ...m,
    player1: m.player1 || (m.player1Id ? { id: m.player1Id, displayName: m.player1Name, username: m.player1Name } : null),
    player2: m.player2 || (m.player2Id ? { id: m.player2Id, displayName: m.player2Name, username: m.player2Name } : null),
    winner: m.winner || (m.winnerId ? { id: m.winnerId } : null),
    status: m.status,
  }));
}

let tournament = null;
let registered = false;
let matches = [];

async function checkRegistered(userId) {
  if (!userId || !tournament) return false;
  const t = tournament;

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

  // 3. Local fallback so a page refresh doesn't lose the registered state
  //    when the API omits participants. Cleared on withdraw.
  try {
    const keys = JSON.parse(localStorage.getItem("arenaos:registered") || "[]").map(String);
    return keys.includes(String(t.id));
  } catch { return false; }
}

function heroHTML(t) {
  const img = t.cover_image || "assets/games/valorant.svg";
  return `
    <div class="tournament-hero">
      <img src="${img}" alt="" class="tournament-hero__img" />
      <div class="tournament-hero__overlay">
        <div class="tournament-hero__badges">
          <span class="badge ${statusClass(t.status) === 'badge--live' ? 'badge--live' : 'badge--open'}">${t.status === 'LIVE' ? '● LIVE' : statusLabel(t.status)}</span>
          <span class="badge badge--platform">${t.platform}</span>
        </div>
        <h1 class="tournament-hero__title">${escapeHTML(t.title)}</h1>
        <div class="tournament-hero__meta">Start: ${fmtDate(t.start_time)}</div>
      </div>
    </div>`;
}

function infoBarHTML(t) {
  const adminBtn = isAdmin() ? `<button class="btn btn--primary btn--sm" id="generate-matches-btn">Generate Bracket</button>` : "";
  const regBtn = registered
    ? `<button class="btn btn--success btn--sm" disabled>Registered ✓</button> <button class="btn btn--danger btn--sm" id="withdraw-btn">Withdraw</button>`
    : (t.status === "REGISTRATION_OPEN" && t.registered_count < t.max_players
        ? `<button class="btn btn--primary" id="register-btn">REGISTER NOW</button>`
        : `<button class="btn btn--ghost btn--sm" disabled>Registration Closed</button>`);
  return `
    <div class="infobar infobar--floating">
      <div class="infobar__item"><span class="infobar__label">Prize Pool</span><span class="infobar__value text-accent">${fmtPrize(t.prize_pool)}</span></div>
      <div class="infobar__item"><span class="infobar__label">Slots</span><span class="infobar__value" id="slot-count">${t.registered_count} / ${t.max_players}</span></div>
      <div class="infobar__item"><span class="infobar__label">Registration Closes</span><span class="infobar__value">${fmtDate(t.registration_close_time)}</span></div>
      <div class="infobar__item"><span class="infobar__label">Start Time</span><span class="infobar__value">${fmtDate(t.start_time)}</span></div>
      <div class="infobar__actions" id="register-area">
      </div>`;
}

function tabsHTML() {
  return `
    <div class="tabs-row">
      <div class="tabs" role="tablist">
        <button class="tab is-active" data-tab="overview" role="tab">OVERVIEW</button>
        <button class="tab" data-tab="rules" role="tab">RULES</button>
        <button class="tab" data-tab="participants" role="tab">PARTICIPANTS</button>
        <button class="tab" data-tab="schedule" role="tab">SCHEDULE</button>
        <button class="tab" data-tab="results" role="tab">RESULTS</button>
        <button class="tab" data-tab="bracket" role="tab">BRACKET</button>
      </div>
      <button class="btn btn--ghost btn--sm" data-save="${tournament?.id}">Add to Saved</button>
    </div>
    <div class="tab-panel is-active" data-panel="overview"></div>
    <div class="tab-panel" data-panel="rules"></div>
    <div class="tab-panel" data-panel="participants"></div>
    <div class="tab-panel" data-panel="schedule"></div>
    <div class="tab-panel" data-panel="results"></div>
    <div class="tab-panel" data-panel="bracket" id="bracket-container"></div>`;
}

function overviewHTML(t) {
  return `<div class="detail-box">
    <h2 class="detail-heading">About this Tournament</h2>
    <p class="detail-text">${escapeHTML(t.description)}</p>
    <h3 class="detail-subheading">Format</h3>
    <p class="detail-text">${escapeHTML(t.format)}</p>
    <h3 class="detail-subheading">Platforms</h3>
    <p class="detail-text">${t.platform} · ${t.mode}</p>
  </div>`;
}

function rulesHTML(t) {
  return `<div class="detail-box">
    <div class="callout">
      <h2 class="detail-heading">Rules</h2>
      <pre class="rules">${escapeHTML(t.rules)}</pre>
    </div>
  </div>`;
}

function participantsHTML(t) {
  if (!t.participants?.length) return `<div class="detail-box"><div class="empty">${icon("users")}<p class="empty__title">No participants yet</p><p class="empty__text">Be the first to register.</p></div></div>`;
  return `<div class="detail-box">${t.participants.map((p) => `
    <div class="participant">
      <div class="avatar">${initials(p)}</div>
      <div>
        <div style="font-weight:600">${escapeHTML(p.display_name)}</div>
        <div class="is-dim" style="font-size:12px">${p.player_id} · ${fmtDate(p.registered_at)}</div>
      </div>
    </div>`).join("")}</div>`;
}

function initials(u) {
  const name = u.display_name || u.username || "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function matchRowHTML(m, showEnter) {
  const p1 = m.player1Name || "TBD";
  const p2 = m.player2Name || "TBD";
  const adminBtn = (showEnter && isAdmin() && m.status !== "COMPLETED")
    ? `<button class="btn btn--ghost btn--sm" data-enter-result="${m.id}">Enter Result</button>` : "";
  const p1Winner = m.winnerId === m.player1Id;
  const p2Winner = m.winnerId === m.player2Id;
  if (m.status === "COMPLETED") {
    return `
      <div class="scoreboard-row">
        <div class="scoreboard-row__player ${p1Winner ? "is-winner" : "is-loser"}">
          <div class="avatar avatar--sm">${initials({ display_name: p1 })}</div>
          <div class="scoreboard-row__name">
            ${escapeHTML(p1)}
            ${p1Winner ? `<span class="winner-badge">Winner</span>` : ""}
          </div>
        </div>
        <div class="scoreboard-row__score">
          <span class="${p1Winner ? "score--win" : "score--lose"}">${m.score1}</span>
          <span class="scoreboard-row__sep">-</span>
          <span class="${p2Winner ? "score--win" : "score--lose"}">${m.score2}</span>
        </div>
        <div class="scoreboard-row__player scoreboard-row__player--right ${p2Winner ? "is-winner" : "is-loser"}">
          <div class="scoreboard-row__name">
            ${p2Winner ? `<span class="winner-badge">Winner</span>` : ""}
            ${escapeHTML(p2)}
          </div>
          <div class="avatar avatar--sm">${initials({ display_name: p2 })}</div>
        </div>
        ${adminBtn ? `<div class="scoreboard-row__actions">${adminBtn}</div>` : ""}
      </div>`;
  }
  return `
    <div class="scoreboard-row">
      <div class="scoreboard-row__player">
        <div class="avatar avatar--sm">${initials({ display_name: p1 })}</div>
        <div class="scoreboard-row__name">${escapeHTML(p1)}</div>
      </div>
      <div class="scoreboard-row__meta">
        <span class="match-status">${m.status}</span>
        <span class="match-time">${m.scheduledAt ? fmtDate(m.scheduledAt) : ""}</span>
      </div>
      <div class="scoreboard-row__player scoreboard-row__player--right">
        <div class="scoreboard-row__name">${escapeHTML(p2)}</div>
        <div class="avatar avatar--sm">${initials({ display_name: p2 })}</div>
      </div>
      ${adminBtn ? `<div class="scoreboard-row__actions">${adminBtn}</div>` : ""}
    </div>`;
}

function renderSchedule() {
  const panel = document.querySelector('[data-panel="schedule"]');
  if (!panel) return;
  if (!matches.length) { panel.innerHTML = `<div class="detail-box"><div class="empty">${icon("clock")}<p class="empty__title">No matches generated yet</p><p class="empty__text">Admin can generate the bracket.</p></div></div>`; return; }
  const scheduled = matches.filter((m) => m.status !== "COMPLETED");
  panel.innerHTML = `<div class="detail-box">${scheduled.length ? scheduled.map((m) => matchRowHTML(m, true)).join("") : `<div class="empty">${icon("check")}<p class="empty__title">All matches completed</p></div>`}</div>`;
  wireEnterResultButtons();
}

function renderResults() {
  const panel = document.querySelector('[data-panel="results"]');
  if (!panel) return;
  if (!matches.length) { panel.innerHTML = `<div class="detail-box"><div class="empty">${icon("trophy")}<p class="empty__title">No results yet</p></div></div>`; return; }
  const completed = matches.filter((m) => m.status === "COMPLETED");
  panel.innerHTML = `<div class="detail-box">${completed.length ? completed.map((m) => matchRowHTML(m, false)).join("") : `<div class="empty">${icon("clock")}<p class="empty__title">No completed matches yet</p></div>`}</div>`;
}
function renderBracket(matches) {
    const container = document.getElementById('bracket-container'); // Make sure this ID matches your HTML
    if (!container) return;

    if (!matches || matches.length === 0) {
        container.innerHTML = '<p style="text-align:center; color: var(--text-muted); padding: 40px;">No matches generated yet.</p>';
        return;
    }

    // 1. Group matches by round
    const matchesByRound = {};
    matches.forEach(match => {
        const round = match.round || 1;
        if (!matchesByRound[round]) matchesByRound[round] = [];
        matchesByRound[round].push(match);
    });

    let bracketHtml = '<div class="bracket-wrapper">';

    // 2. Loop through each round and build a column
    Object.keys(matchesByRound).sort((a, b) => a - b).forEach(round => {
        const roundMatches = matchesByRound[round];
        let roundName = `ROUND ${round}`;
        
        if (roundMatches.length === 1) roundName = 'FINAL';
        else if (roundMatches.length === 2) roundName = 'SEMI-FINALS';
        else if (roundMatches.length <= 4) roundName = 'QUARTER-FINALS';

        bracketHtml += `
            <div class="bracket-column">
                <div class="bracket-column__title">${roundName}</div>
                <div class="bracket-column__matches">
        `;
        
        roundMatches.forEach(match => {
            // Handle null players (if match is TBD)
            const p1Name = match.player1 ? (match.player1.displayName || match.player1.username) : 'TBD';
            const p2Name = match.player2 ? (match.player2.displayName || match.player2.username) : 'TBD';
            
            const isCompleted = match.status === 'COMPLETED';
            const s1 = isCompleted && match.score1 !== null ? match.score1 : '-';
            const s2 = isCompleted && match.score2 !== null ? match.score2 : '-';
            
            // Determine winners/losers
            let p1Class = '', p2Class = '';
            if (isCompleted && match.winner) {
                const winnerId = match.winner.id || match.winner;
                if (match.player1 && winnerId === match.player1.id) {
                    p1Class = 'is-winner'; p2Class = 'is-loser';
                } else if (match.player2 && winnerId === match.player2.id) {
                    p1Class = 'is-loser'; p2Class = 'is-winner';
                }
            }

            bracketHtml += `
                <div class="bracket-match">
                    <div class="bracket-match__player ${p1Class}">
                        <span class="bracket-match__name">${p1Name}</span>
                        <span class="bracket-match__score">${s1}</span>
                    </div>
                    <div class="bracket-match__player ${p2Class}">
                        <span class="bracket-match__name">${p2Name}</span>
                        <span class="bracket-match__score">${s2}</span>
                    </div>
                </div>
            `;
        });
        
        bracketHtml += `</div></div>`;
    });

    bracketHtml += '</div>';
    
    // Inject into the DOM
    container.innerHTML = bracketHtml;
}

function wireEnterResultButtons() {
  document.querySelectorAll("[data-enter-result]").forEach((btn) => {
    btn.addEventListener("click", () => openResultModal(btn.dataset.enterResult));
  });
}

function openResultModal(matchId) {
  const m = matches.find((x) => String(x.id) === String(matchId));
  if (!m) return;
  const modal = document.getElementById("resultModal");
  if (!modal) return;
  modal.querySelector("#rm-matchId").value = matchId;
  modal.querySelector("#rm-p1").textContent = m.player1Name || "Player 1";
  modal.querySelector("#rm-p2").textContent = m.player2Name || "Player 2";
  modal.querySelector("#rm-score1").value = m.score1 || 0;
  modal.querySelector("#rm-score2").value = m.score2 || 0;
  const sel = modal.querySelector("#rm-winner");
  sel.innerHTML = `<option value="${m.player1Id}">${escapeHTML(m.player1Name)}</option><option value="${m.player2Id}">${escapeHTML(m.player2Name)}</option>`;
  if (m.winnerId) sel.value = m.winnerId;
  modal.classList.add("is-open");
}

function closeResultModal() { document.getElementById("resultModal")?.classList.remove("is-open"); }

async function submitResult() {
  const modal = document.getElementById("resultModal");
  const matchId = modal.querySelector("#rm-matchId").value;
  const score1 = parseInt(modal.querySelector("#rm-score1").value) || 0;
  const score2 = parseInt(modal.querySelector("#rm-score2").value) || 0;
  const winnerId = parseInt(modal.querySelector("#rm-winner").value);
  const btn = modal.querySelector("#rm-submit");
  btn.classList.add("is-loading");
  btn.textContent = "Saving...";
  try {
    await enterMatchResult(matchId, { score1, score2, winnerId, status: "COMPLETED" });
    toast("Result saved", "success");
    closeResultModal();
    matches = enrichMatches(await getMatches(tournament.id));
    renderSchedule();
    renderResults();
  } catch (e) {
    toast(e.message || "Failed to save result", "error");
  } finally {
    btn.classList.remove("is-loading");
    btn.textContent = "Save Result";
  }
}

function renderRegisterArea() {
  const area = document.querySelector("#register-area");
  if (!area || !tournament) return;
  const t = tournament;
  const user = getCurrentUser();
  const adminBtn = isAdmin() ? `<button class="btn btn--primary btn--sm" id="generate-matches-btn">Generate Bracket</button>` : "";
  const saveBtn = `<button class="tcard__save ${isSavedLocal(t.id) ? "is-saved" : ""}" data-save="${t.id}" aria-label="Save">${icon("heart")}</button>`;
  const status = String(t.status || "").toUpperCase();
  const open = status === "REGISTRATION_OPEN";
  const full = Number(t.registered_count) >= Number(t.max_players);
  const closed = !open || full || ["CANCELLED", "COMPLETED", "REGISTRATION_CLOSED", "LIVE"].includes(status);

  let html;
  let bindRegister = false;
  let bindWithdraw = false;

  if (isAdmin()) {
    html = adminBtn;
  } else if (closed) {
    const btnText = (open && full) ? "Tournament Full" : "Registration Closed";
    html = adminBtn + `<button class="btn btn--ghost btn--sm btn--disabled" disabled>${btnText}</button> ` + saveBtn;
  } else if (!user) {
    html = adminBtn + `<a href="login.html?return=${encodeURIComponent(location.pathname + location.search)}" class="btn btn--primary btn--sm">Log in to register</a> ` + saveBtn;
  } else if (registered) {
    html = adminBtn + `<button class="btn btn--success btn--sm" disabled>Registered ✓</button> <button class="btn btn--danger btn--sm" id="withdraw-btn">Withdraw</button> ` + saveBtn;
    bindWithdraw = true;
  } else {
    html = adminBtn + `<button class="btn btn--primary" id="register-btn">REGISTER NOW</button> ` + saveBtn;
    bindRegister = true;
  }

  area.innerHTML = html;
  if (bindRegister) document.querySelector("#register-btn")?.addEventListener("click", doRegister);
  if (bindWithdraw) document.querySelector("#withdraw-btn")?.addEventListener("click", doWithdraw);
  wireGenerate();
  wireSaveButtons(area);
}

function wireSaveButtons(scope = document) {
  scope.querySelectorAll("[data-save]").forEach((b) => {
    if (b.dataset.wired) return;
    b.dataset.wired = "1";
    b.addEventListener("click", (e) => {
      e.preventDefault();
      const saved = toggleSaveLocal(b.dataset.save);
      b.classList.toggle("is-saved", saved);
      toast(saved ? "Saved" : "Removed", "info");
    });
  });
}

function markRegisteredLocal(tid, on) {
  try {
    const key = "arenaos:registered";
    const list = JSON.parse(localStorage.getItem(key) || "[]").map(String);
    const n = String(tid);
    const idx = list.indexOf(n);
    if (on && idx < 0) list.push(n);
    if (!on && idx >= 0) list.splice(idx, 1);
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

function wireGenerate() {
  document.querySelector("#generate-matches-btn")?.addEventListener("click", async () => {
    const btn = document.querySelector("#generate-matches-btn");
    if (btn) { btn.disabled = true; btn.classList.add("is-loading"); btn.textContent = "Generating..."; }
    try {
      matches = enrichMatches(await generateMatches(tournament.id));
      toast("Bracket generated successfully", "success");
      // Hide the Generate Bracket button since bracket now exists
      if (btn) btn.style.display = 'none';
      document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("is-active", x.dataset.tab === "schedule"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === "schedule"));
      if (!matches.length) matches = enrichMatches(await getMatches(tournament.id));
      renderSchedule();
    } catch (e) {
      if (btn) { btn.disabled = false; }
      toast(e.message || "Failed to generate", "error");
      // If bracket already exists, hide the button
      if (e.message && e.message.toLowerCase().includes("already been generated")) {
        if (btn) btn.style.display = 'none';
      }
    } finally {
      if (btn) { btn.classList.remove("is-loading"); btn.textContent = "Generate Bracket"; }
    }
  });
}

async function doRegister() {
  const btn = document.querySelector("#register-btn");
  if (btn) { btn.disabled = true; btn.classList.add("is-loading"); btn.textContent = "Registering..."; }
  try {
    await registerForTournament(tournament.id);
    registered = true;
    markRegisteredLocal(tournament.id, true);
    tournament.registered_count = Number(tournament.registered_count || 0) + 1;
    toast("Registered successfully", "success");
    const sc = document.querySelector("#slot-count");
    if (sc) sc.textContent = `${tournament.registered_count} / ${tournament.max_players}`;
    renderRegisterArea();
    try {
      const fresh = await getTournament(tournament.id);
      fresh.isRegistered = true;
      tournament = fresh;
      tournament.isRegistered = true;
    } catch {}
    registered = true;
    const pp = document.querySelector('[data-panel="participants"]');
    if (pp) pp.innerHTML = participantsHTML(tournament);
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = "REGISTER NOW"; }
    toast(e.message || "Registration failed", "error");
  } finally {
    if (btn) btn.classList.remove("is-loading");
  }
}
async function doWithdraw() {
  const btn = document.querySelector("#withdraw-btn");
  if (btn) { btn.disabled = true; btn.classList.add("is-loading"); btn.textContent = "Withdrawing..."; }
  try {
    await withdrawFromTournament(tournament.id);
    registered = false;
    markRegisteredLocal(tournament.id, false);
    tournament.registered_count = Math.max(0, Number(tournament.registered_count || 0) - 1);
    toast("You have withdrawn from the tournament", "success");
    const sc = document.querySelector("#slot-count");
    if (sc) sc.textContent = `${tournament.registered_count} / ${tournament.max_players}`;
    renderRegisterArea();
    try {
      const fresh = await getTournament(tournament.id);
      fresh.isRegistered = false;
      tournament = fresh;
      tournament.isRegistered = false;
    } catch {}
    registered = false;
    const pp = document.querySelector('[data-panel="participants"]');
    if (pp) pp.innerHTML = participantsHTML(tournament);
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = "Withdraw"; }
    toast(e.message || "Withdraw failed", "error");
  } finally {
    if (btn) btn.classList.remove("is-loading");
  }
}




function startCountdown() {
  const el = document.querySelector("#countdown");
  if (!el) return;
  const target = new Date(tournament.start_time).getTime();
  const tick = () => {
    const diff = target - Date.now();
    if (diff <= 0) { el.textContent = "Started"; return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    el.textContent = `${d}d ${h}h ${m}m`;
  };
  tick();
  setInterval(tick, 60000);
}

async function init() {
  await mountChrome("");
  const main = document.querySelector("main");
  const id = getId();
  if (!id) { main.innerHTML = `<div class="empty">${icon("alert")}<p class="empty__title">No tournament specified</p></div>`; return; }

  main.innerHTML = `<div class="page-spinner"><div class="page-spinner__ring"></div></div>`;
  try {
    await ensureAuthReady();
    tournament = await getTournament(id);
    registered = await checkRegistered(getCurrentUser()?.id);

    main.innerHTML = `
      <div class="tournament-wrapper">
        ${heroHTML(tournament)}
        ${infoBarHTML(tournament)}
        <div class="tournament-body">
          ${tabsHTML()}
        </div>
      </div>`;

    document.querySelector('[data-panel="overview"]').innerHTML = overviewHTML(tournament);
    document.querySelector('[data-panel="rules"]').innerHTML = rulesHTML(tournament);
    document.querySelector('[data-panel="participants"]').innerHTML = participantsHTML(tournament);

    document.querySelectorAll(".tab").forEach((b) => {
      b.addEventListener("click", async () => {
        document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("is-active", x === b));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === b.dataset.tab));
        if (b.dataset.tab === "schedule" && !matches.length) {
          try { matches = enrichMatches(await getMatches(tournament.id)); renderSchedule(); } catch (e) { toast(e.message, "error"); }
        }
        if (b.dataset.tab === "results" && !matches.length) {
          try { matches = enrichMatches(await getMatches(tournament.id)); renderResults(); } catch (e) { toast(e.message, "error"); }
        }
        if (b.dataset.tab === "schedule") renderSchedule();
        if (b.dataset.tab === "results") renderResults();
        if (b.dataset.tab === "bracket") {
          if (!matches.length) {
            try { matches = enrichMatches(await getMatches(tournament.id)); } catch (e) { toast(e.message, "error"); }
          }
          renderBracket(matches);
        }
      });
    });

    renderRegisterArea();
    startCountdown();
    try { matches = enrichMatches(await getMatches(tournament.id)); } catch {}
    // Hide Generate Bracket button if matches already exist
    if (matches.length > 0) {
      const generateBtn = document.getElementById("generate-matches-btn");
      if (generateBtn) generateBtn.style.display = 'none';
    }
    document.querySelector("#copy-link-btn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(location.href).then(() => toast("Link copied", "success")).catch(() => toast("Copy failed", "error"));
    });
    // wire save buttons
    document.querySelectorAll("[data-save]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.preventDefault();
        const saved = toggleSaveLocal(b.dataset.save);
        b.classList.toggle("is-saved", saved);
        toast(saved ? "Saved" : "Removed", "info");
      });
    });
  } catch (e) {
    main.innerHTML = `<div class="empty">${icon("alert")}<p class="empty__title">Tournament not found</p><p class="empty__text">${escapeHTML(e.message)}</p><a href="tournaments.html" class="btn btn--primary">Back to tournaments</a></div>`;
  }
}

function ensureResultModal() {
  if (document.getElementById("resultModal")) return;
  const div = document.createElement("div");
  div.innerHTML = `
    <div class="modal-overlay" id="resultModal">
      <div class="modal-content">
        <div class="modal__head">
          <h2 class="modal__title">Enter Result</h2>
          <button class="icon-btn" data-close-result aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <input type="hidden" id="rm-matchId" />
        <div class="field"><label class="field__label" id="rm-p1"></label><input class="input" id="rm-score1" type="number" min="0" /></div>
        <div class="field"><label class="field__label" id="rm-p2"></label><input class="input" id="rm-score2" type="number" min="0" /></div>
        <div class="field">
          <label class="field__label" for="rm-winner">Winner</label>
          <select class="select" id="rm-winner"></select>
        </div>
        <button class="btn btn--primary btn--block" id="rm-submit">Save Result</button>
      </div>
    </div>`;
  document.body.appendChild(div.firstElementChild);
  document.getElementById("resultModal").addEventListener("click", (e) => { if (e.target.id === "resultModal") closeResultModal(); });
  document.querySelector("[data-close-result]")?.addEventListener("click", closeResultModal);
  document.querySelector("#rm-submit")?.addEventListener("click", submitResult);
}

init().then(() => ensureResultModal());

