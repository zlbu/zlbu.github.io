/* Healu Sleep — the owner's corner. Hidden unless you know where it is:
   ?admin=zlbu, or five taps on the title. */

const FLAG = "healu.owner";
const STATS = "healu.stats";
const SESSION = "healu.session";
const ADMIN_TOKEN = "zlbu";

const COUNTER = "https://abacus.jasoncameron.dev";
const NS = "healu-sleep-zlbu";

export function ownerMode() {
  try { return localStorage.getItem(FLAG) === "1"; } catch (e) { return false; }
}

function setOwner(on) {
  try { on ? localStorage.setItem(FLAG, "1") : localStorage.removeItem(FLAG); } catch (e) { /* ignore */ }
}

/* The counter's day key follows the owner's day (Seoul), not the visitor's, so
   "today" in the owner's badge means the owner's today wherever the page is read. */
function today() {
  try {
    const s = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  } catch (e) { /* ignore */ }
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

function loadStats() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STATS) || "null"); } catch (e) { /* ignore */ }
  return Object.assign({
    first: today(), total: 0, days: {}, enters: 0, rooms: {},
    shopOpens: 0, tryOns: 0, buys: 0, adminVisits: 0
  }, s || {});
}

function saveStats(s) {
  try { localStorage.setItem(STATS, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

async function bump(key, once) {
  const tag = "bump:" + key;
  if (once) {
    try { if (sessionStorage.getItem(tag)) return null; } catch (e) { /* ignore */ }
  }
  try {
    const res = await fetch(`${COUNTER}/hit/${NS}/${encodeURIComponent(key)}`, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    if (once) { try { sessionStorage.setItem(tag, "1"); } catch (e) { /* ignore */ } }
    return typeof data.value === "number" ? data.value : null;
  } catch (e) {
    return null;
  }
}

async function read(key) {
  try {
    const res = await fetch(`${COUNTER}/get/${NS}/${encodeURIComponent(key)}`, { cache: "no-store" });
    if (res.status === 404) return 0;
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    return typeof data.value === "number" ? data.value : 0;
  } catch (e) {
    return null;
  }
}

export const ownerStats = {
  visit() {
    const s = loadStats();
    if (ownerMode()) {
      s.adminVisits += 1;
      saveStats(s);
      return { excluded: true };
    }
    s.total += 1;
    const d = today();
    s.days[d] = (s.days[d] || 0) + 1;
    saveStats(s);
    bump("total", true);
    bump("day-" + d, true);
    return { excluded: false };
  },
  enter(spaceId) {
    const s = loadStats();
    s.enters += 1;
    s.rooms[spaceId] = (s.rooms[spaceId] || 0) + 1;
    saveStats(s);
    if (!ownerMode()) bump("enters", false);
  },
  shopOpen() { const s = loadStats(); s.shopOpens += 1; saveStats(s); if (!ownerMode()) bump("shop-opens", false); },
  tryOn() { const s = loadStats(); s.tryOns += 1; saveStats(s); if (!ownerMode()) bump("try-ons", false); },
  buyClick() { const s = loadStats(); s.buys += 1; saveStats(s); if (!ownerMode()) bump("buy-clicks", false); },
  snapshot() { return loadStats(); }
};

/* ------------------------------------------------------------ the owner's badge
   Today and all-time visitors, read from the same public counter the dashboard
   reads (abacus.jasoncameron.dev · healu-sleep-zlbu). Only the owner sees it, and
   only the owner's browser ever polls it: for everyone else it stays `hidden` and
   no request leaves the page. Clicking it opens the owner dashboard. */

const BADGE_MS = 45000;
const VISITS = "healu.visits";   /* last numbers read, so the badge opens with them */

function fmt(n) {
  return typeof n === "number" && isFinite(n)
    ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
    : "—";
}

function cachedVisits() {
  try {
    const o = JSON.parse(localStorage.getItem(VISITS) || "null");
    return o && typeof o.total === "number" && typeof o.today === "number" ? o : null;
  } catch (e) { return null; }
}

function paintBadges(todayN, totalN, at) {
  const tt = fmt(todayN), nt = fmt(totalN);
  const local = typeof todayN !== "number" || typeof totalN !== "number";
  if (!local && typeof at === "number") {
    try { localStorage.setItem(VISITS, JSON.stringify({ today: todayN, total: totalN, at })); } catch (e) { /* ignore */ }
  }
  const when = typeof at === "number" ? new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
  const label = "Owner visitors — today " + (tt === "—" ? "not loaded" : tt) +
    ", total " + (nt === "—" ? "not loaded" : nt) + (when ? ", read at " + when : "") +
    ". Open the owner dashboard.";
  document.querySelectorAll(".owner-visits").forEach((el) => {
    const a = el.querySelector('[data-ov="today"]');
    const b = el.querySelector('[data-ov="total"]');
    if (a) a.textContent = tt;
    if (b) b.textContent = nt;
    el.classList.toggle("is-local", local);
    el.setAttribute("aria-label", label);
    el.title = label;
  });
}

let badgeBusy = false;
let badgeTimer = 0;

async function refreshBadge() {
  if (!ownerMode() || badgeBusy) return;
  /* the dashboard reads the same two keys when it opens: reuse them */
  if (Date.now() - remote.at < 8000) { paintBadges(remote.today, remote.total, remote.at); return; }
  badgeBusy = true;
  try {
    const t = await read("total");
    await new Promise((r) => setTimeout(r, 700));   /* the free counter likes a breath between reads */
    const d = await read("day-" + today());
    if (typeof t === "number") remote.total = t;
    if (typeof d === "number") remote.today = d;
    if (typeof t === "number" || typeof d === "number") remote.at = Date.now();
    paintBadges(remote.today, remote.total, remote.at);
  } finally {
    badgeBusy = false;
  }
}

function startBadge() {
  if (!badgeTimer) {
    /* a moment's grace, so ?admin=zlbu's dashboard reads are not doubled */
    setTimeout(() => { if (!ownerMode() || document.hidden) return; refreshBadge(); }, 2500);
    badgeTimer = setInterval(() => { if (!document.hidden) refreshBadge(); }, BADGE_MS);
  }
}

function stopBadge() {
  if (badgeTimer) { clearInterval(badgeTimer); badgeTimer = 0; }
}

/* keeps the room pill just under the teleport bar (the toolbar's height moves
   when its buttons wrap, so app.js asks for this on every re-measure) */
export function placeOwnerBadge() {
  const badge = document.getElementById("owner-visits-room");
  if (!badge) return;
  const bar = document.getElementById("room3d-beacons");
  const bottom = bar && bar.offsetParent ? bar.getBoundingClientRect().bottom : 0;
  badge.style.top = Math.round((bottom || 84) + 10) + "px";
}

function applyOwner() {
  const on = ownerMode();
  paintOwnerDot();
  document.querySelectorAll(".owner-visits").forEach((el) => { el.hidden = !on; });
  if (on) {
    const c = cachedVisits();
    if (c) paintBadges(c.today, c.total, c.at);
    placeOwnerBadge();
    startBadge();
  } else { stopBadge(); }
}

/* ------------------------------------------------------------ dashboard */

let space3dRef = null;
let netRef = null;
let audioRef = null;
let appInfo = null;

export function initOwner({ space3d, net, audio, info }) {
  space3dRef = space3d;
  netRef = net;
  audioRef = audio;
  appInfo = info;

  // ?admin=zlbu unlocks and opens the dashboard
  try {
    const params = new URLSearchParams(location.search);
    if (params.get("admin") === ADMIN_TOKEN) {
      setOwner(true);
      sessionStorage.setItem(SESSION, "1");
      applyOwner();
      setTimeout(() => openOwner(true), 900);
    }
  } catch (e) { /* ignore */ }

  // five taps on the title
  let taps = 0, last = 0;
  const brand = document.querySelector(".brand");
  if (brand) {
    brand.addEventListener("click", (e) => {
      const now = Date.now();
      taps = now - last < 900 ? taps + 1 : 1;
      last = now;
      if (taps >= 5) {
        taps = 0;
        e.preventDefault();
        setOwner(true);
        applyOwner();
        openOwner(true);
      }
    });
  }

  bind();
  applyOwner();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshBadge(); });
}

function paintOwnerDot() {
  const dot = document.getElementById("owner-dot");
  if (!dot) return;
  dot.hidden = !ownerMode();
}

function bind() {
  document.querySelectorAll(".owner-visits").forEach((el) => {
    el.addEventListener("click", () => openOwner(false));
  });
  const dlg = document.getElementById("owner-dialog");
  if (!dlg) return;
  document.getElementById("owner-close")?.addEventListener("click", () => dlg.close());
  document.getElementById("owner-lock")?.addEventListener("click", () => {
    setOwner(false);
    applyOwner();
    dlg.close();
  });
  document.getElementById("owner-refresh")?.addEventListener("click", () => fill(true));
  document.getElementById("owner-audio")?.addEventListener("click", () => checkAudio());
  document.getElementById("owner-dot")?.addEventListener("click", () => openOwner(false));
  dlg.addEventListener("close", () => { if (timer) { clearInterval(timer); timer = null; } });
}

let timer = null;
let remote = { total: null, today: null, enters: null, at: 0 };

export function openOwner(auto) {
  const dlg = document.getElementById("owner-dialog");
  if (!dlg) return;
  // never stack modals: the onboarding or a shop card may still be open
  document.querySelectorAll("dialog[open]").forEach((d) => {
    if (d === dlg) return;
    try { d.close(); } catch (e) { /* ignore */ }
  });
  paintOwnerDot();
  if (!dlg.open) (dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", ""));
  fill(true);
  if (timer) clearInterval(timer);
  timer = setInterval(() => fill(false), 4000);
}

async function fill(withNetwork) {
  const s = ownerStats.snapshot();
  const d = today();
  const localToday = s.days[d] || 0;

  if (withNetwork) {
    // two small reads, spaced so the free counter's rate limit is respected
    const t = await read("total");
    await new Promise((r) => setTimeout(r, 900));
    const dd = await read("day-" + d);
    remote = {
      total: typeof t === "number" ? t : remote.total,
      today: typeof dd === "number" ? dd : remote.today,
      enters: localEnters(s),
      at: (typeof t === "number" || typeof dd === "number") ? Date.now() : remote.at
    };
    paintBadges(remote.today, remote.total, remote.at);
  }
  const remoteTotal = remote.total, remoteToday = remote.today, remoteEnters = remote.enters;

  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("owner-today", remoteToday == null ? `${localToday} (local)` : `${remoteToday}`);
  set("owner-total", remoteTotal == null ? `${s.total} (local)` : `${remoteTotal}`);
  set("owner-enters", remoteEnters == null ? `${s.enters} (local)` : `${remoteEnters}`);
  set("owner-admin-visits", String(s.adminVisits));

  const room = space3dRef ? space3dRef.debug() : null;
  set("owner-online", String(netRef && netRef.online ? netRef.online() : 1));
  set("owner-room", room ? room.space : "not in a room");
  set("owner-visible", room ? `${room.avatars - 1} of ${room.peerCount}` : "0");

  // monetisation
  set("owner-shop-opens", String(s.shopOpens));
  set("owner-tryons", String(s.tryOns));
  set("owner-buys", String(s.buys));
  const bridge = !!(window.HealuBilling && window.HealuBilling.purchase);
  set("owner-billing", bridge ? "Android app · Google Play Billing" : "Web · Play guide only");
  const owned = appInfo && appInfo.owned ? appInfo.owned().length : 0;
  set("owner-owned", String(owned));

  // health
  const fps = space3dRef && space3dRef.fps ? space3dRef.fps.toFixed(0) : "—";
  set("owner-fps", room ? fps : "—");
  set("owner-triangles", room ? String(room.triangles) : "—");
  set("owner-drawcalls", room ? String(room.calls) : "—");

  const audioState = audioRef && audioRef.state ? audioRef.state() : null;
  set("owner-audio-state", audioState
    ? `${audioState.ctx || "no context"} · ${audioState.rate || "—"} Hz · ${audioState.playing ? "playing" : "idle"} · ${audioState.space || "—"}`
    : "—");

  const status = netRef && netRef.status ? netRef.status() : { transport: "solo", broker: "—", peers: 0 };
  set("owner-transport", `${status.transport}${status.broker ? " · " + status.broker : ""}`);
  set("owner-peers", String(status.peers || 0));

  let version = "—";
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      version = keys.find((k) => k.startsWith("healu")) || "none";
    }
  } catch (e) { /* ignore */ }
  set("owner-sw", version);
  set("owner-now", new Date().toLocaleTimeString("en-GB"));

  // per-space room entries
  const rooms = document.getElementById("owner-rooms");
  if (rooms) {
    rooms.innerHTML = "";
    const entries = Object.entries(s.rooms).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (!entries.length) rooms.innerHTML = '<li class="owner-empty">No walks recorded yet.</li>';
    for (const [id, n] of entries) {
      const li = document.createElement("li");
      li.innerHTML = `<span>${id}</span><b>${n}</b>`;
      rooms.appendChild(li);
    }
  }

  const days = document.getElementById("owner-days");
  if (days) {
    days.innerHTML = "";
    const entries = Object.entries(s.days).sort().slice(-7);
    const max = Math.max(1, ...entries.map((e) => e[1]));
    for (const [day, n] of entries) {
      const li = document.createElement("li");
      li.innerHTML = `<span>${day.slice(5)}</span><i style="width:${Math.round((n / max) * 100)}%"></i><b>${n}</b>`;
      days.appendChild(li);
    }
  }
}

function localEnters(s) { return s && typeof s === "object" ? s.enters : null; }

function reflect() {
  paintOwnerDot();
}

async function updateEnters() { /* kept for symmetry */ }

/* audio check across all twenty rooms */
async function checkAudio() {
  const out = document.getElementById("owner-audio-report");
  if (!out) return;
  out.textContent = "Checking 60 files…";
  let ok = 0, bad = [];
  const stems = ["tone", "piano", "ambience"];
  const spaces = appInfo && appInfo.spaces ? appInfo.spaces() : [];
  for (const id of spaces) {
    for (const stem of stems) {
      try {
        const res = await fetch(`audio/${id}-${stem}.ogg`, { method: "HEAD", cache: "no-store" });
        if (res.ok) ok += 1; else bad.push(`${id}-${stem} (${res.status})`);
      } catch (e) { bad.push(`${id}-${stem} (net)`); }
    }
  }
  out.textContent = `${ok}/60 files OK` + (bad.length ? ` · missing: ${bad.slice(0, 6).join(", ")}` : " · all rooms ready");
}

export { updateEnters };
