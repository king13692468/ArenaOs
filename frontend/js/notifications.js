// ============================================================
// ArenaOS — Notifications dropdown logic
// ============================================================

import { getNotifications, markAllNotificationsRead as markAllReadApi, markNotificationRead as markNotificationReadApi } from "./api.js";
import { icon } from "./icons.js";
import { hasValidAuth } from "./auth.js";
function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

let _notifications = [];
let _notifOpen = false;

function notifDot() { return document.querySelector("[data-notif-dot]"); }
function notifDropdown() { return document.querySelector("[data-notif-dropdown]"); }
function notifListEl() { return document.querySelector("[data-notif-list]"); }

function isRead(n) { return n.isRead === true || n.read === true || n.is_read === true; }

export function updateNotifDot() {
  const dot = notifDot();
  if (!dot) return;
  const hasUnread = _notifications.some((n) => !isRead(n));
  dot.style.display = hasUnread ? "" : "none";
}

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

export function renderNotifList() {
  const el = notifListEl();
  if (!el) return;
  if (!_notifications.length) {
    el.innerHTML = `<div class="notif-empty">No new notifications</div>`;
    return;
  }
  el.innerHTML = _notifications.map((n) => {
    const type = n.type || "";
    const iconName = type === "MATCH_RESULT" ? "trophy" : "users";
    return `
      <div class="notif-item ${isRead(n) ? "" : "is-unread"}">
        <div class="notif-item__icon">${icon(iconName)}</div>
        <div class="notif-item__body">
          <div class="notif-item__msg">${escapeHTML(n.message || "")}</div>
          <div class="notif-item__time">${escapeHTML(formatTime(n.createdAt || n.created_at))}</div>
        </div>
      </div>`;
  }).join("");
}

export async function fetchNotifications() {
  if (!hasValidAuth()) {
    return;
  }
  try {
    _notifications = (await getNotifications()) || [];
  } catch {
    _notifications = [];
  }
  updateNotifDot();
  if (_notifOpen) renderNotifList();
}

export async function markAllNotificationsRead() {
  try {
    await markAllReadApi();
  } catch {
    await Promise.all(_notifications.filter((n) => !isRead(n)).map(async (n) => {
      try { await markNotificationReadApi(n.id); } catch {}
      n.isRead = true;
    }));
  }
  _notifications.forEach((n) => { n.isRead = true; });
  updateNotifDot();
  renderNotifList();
}

export async function toggleNotifications() {
  const dd = notifDropdown();
  if (!dd) return;
  if (dd.hidden) {
    if (!hasValidAuth()) return;
    dd.hidden = false;
    dd.classList.add("is-open");
    _notifOpen = true;
    await fetchNotifications();
    renderNotifList();
    await markAllNotificationsRead();
  } else {
    dd.hidden = true;
    dd.classList.remove("is-open");
    _notifOpen = false;
  }
}

export function initNotifications() {
  fetchNotifications();
}