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

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
        openOwner(true);
      }
    });
  }

  paintOwnerDot();
  bind();
  reflect();
}

function paintOwnerDot() {
  const dot = document.getElementById("owner-dot");
  if (!dot) return;
  dot.hidden = !ownerMode();
}

function bind() {
  const dlg = document.getElementById("owner-dialog");
  if (!dlg) return;
  document.getElementById("owner-close")?.addEventListener("click", () => dlg.close());
  document.getElementById("owner-lock")?.addEventListener("click", () => {
    setOwner(false);
    paintOwnerDot();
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
    remote = { total: t, today: dd, enters: localEnters(s), at: Date.now() };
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
