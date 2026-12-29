/* Healu Sleep — home screen, seamless audio engine, rooms, chat and shop. */

import { SPACE_ORDER, SPACE_META } from "./meta.js";
import { ownerStats, initOwner, openOwner, placeOwnerBadge } from "./admin.js";
import { CATEGORIES, ALL_ITEMS, ITEM_BY_ID, ownedSkus, markOwned, ownsItem, loadEquip, saveEquip, startPurchase, hasBillingBridge, PLAY_URL } from "./shop.js";
import { loadPoints, savePoints, recordNight, recordPurchase, resetPoints, dayKey } from "./points.js";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (s) => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
               : `${m}:${String(sec).padStart(2, "0")}`;
};

/* ------------------------------------------------------------ look of each room */
const LOOK = {
  meditation: { sky: ["#0B0713", "#1d1208", "#08060c"], glow: "#FFC27A", sil: "arches" },
  desert: { sky: ["#050A1A", "#12213d", "#2a3c58"], glow: "#9DC4FF", sil: "dunes" },
  cathedral: { sky: ["#0A0918", "#171130", "#08060f"], glow: "#C79BE8", sil: "arches" },
  temple: { sky: ["#04100F", "#0c2224", "#050d10"], glow: "#8FE3C8", sil: "mountains" },
  chapel: { sky: ["#050510", "#0d0b1c", "#040409"], glow: "#B9C4FF", sil: "arches" },
  ancient: { sky: ["#0a0712", "#1a1424", "#0a0810"], glow: "#E8C07A", sil: "arches" },
  church: { sky: ["#070812", "#141a30", "#0a0d16"], glow: "#B0C8FF", sil: "trees" },
  forest: { sky: ["#061410", "#12301f", "#04100b"], glow: "#9FE0A8", sil: "trees" },
  playground: { sky: ["#0a0a1c", "#2a2040", "#1a1424"], glow: "#FFB08A", sil: "trees" },
  meadow: { sky: ["#07101a", "#1b2c40", "#0b141c"], glow: "#B8E89A", sil: "trees" },
  school: { sky: ["#080b14", "#182236", "#0a0e14"], glow: "#9FC8E8", sil: "city" },
  library: { sky: ["#0a0709", "#1a1210", "#0a0808"], glow: "#E0B080", sil: "arches" },
  lake: { sky: ["#060d18", "#132436", "#0a1420"], glow: "#8FC8E8", sil: "mountains" },
  bamboo: { sky: ["#04100a", "#0e2416", "#04100a"], glow: "#9FD880", sil: "trees" },
  snow: { sky: ["#0a1220", "#1e2c44", "#16202e"], glow: "#C8E0FF", sil: "mountains" },
  observatory: { sky: ["#02040c", "#0a1230", "#03060e"], glow: "#9FA8FF", sil: "mountains" },
  cliff: { sky: ["#061018", "#1a3048", "#0a1824"], glow: "#8FD8E0", sil: "mountains" },
  rooftop: { sky: ["#070910", "#1a1c2e", "#0a0a12"], glow: "#FFC8A0", sil: "city" },
  cherry: { sky: ["#0d0a18", "#2a2036", "#140f1c"], glow: "#FFB8D0", sil: "trees" },
  cafe: { sky: ["#0a0a12", "#1c2230", "#0e1218"], glow: "#E8B080", sil: "city" }
};

/* ------------------------------------------------------------ the slow backdrop */
class Backdrop {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.id = "meditation";
    this.w = 0; this.h = 0; this.dpr = 1;
    this.start = performance.now();
    this.motes = [];
    this.resize();
    this.build();
    window.addEventListener("resize", () => { this.resize(); this.build(); }, { passive: true });
  }
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = this.w + "px";
    this.canvas.style.height = this.h + "px";
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
  setSpace(id) { this.id = id; this.build(); }
  build() {
    const rnd = mulberry(idSeed(this.id));
    this.motes = Array.from({ length: 46 }, () => ({
      x: rnd(), y: rnd(), s: 0.5 + rnd() * 1.8, v: 0.004 + rnd() * 0.012, ph: rnd() * 6.28
    }));
    this.stars = Array.from({ length: 120 }, () => ({ x: rnd(), y: rnd() * 0.8, s: 0.3 + rnd() * 1.1, ph: rnd() * 6.28 }));
    this.ridge = Array.from({ length: 40 }, () => rnd());
  }
  draw(now) {
    const t = (now - this.start) / 1000;
    const look = LOOK[this.id] || LOOK.meditation;
    const ctx = this.ctx, w = this.w, h = this.h;
    let g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, look.sky[0]);
    g.addColorStop(0.55, look.sky[1]);
    g.addColorStop(1, look.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // two slow aurora blooms
    for (let i = 0; i < 2; i++) {
      const cx = w * (0.3 + 0.4 * i) + Math.sin(t * 0.05 + i * 2) * w * 0.16;
      const cy = h * (0.42 + 0.12 * Math.sin(t * 0.07 + i));
      const rr = Math.min(w, h) * (0.5 + 0.1 * Math.sin(t * 0.09 + i));
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rr);
      rg.addColorStop(0, hexA(look.glow, i ? 0.16 : 0.2));
      rg.addColorStop(0.5, hexA(look.glow, 0.05));
      rg.addColorStop(1, hexA(look.glow, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }

    // stars
    for (const s of this.stars) {
      const a = 0.2 + 0.6 * Math.abs(Math.sin(t * 0.5 * (0.5 + s.s) + s.ph));
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h * 0.85, s.s, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(226,236,255,${a * 0.8})`;
      ctx.fill();
    }

    // ground silhouette
    const base = h * 0.78;
    if (look.sil === "mountains" || look.sil === "dunes") {
      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 10) {
          const u = x / w;
          const y = base + layer * h * 0.05
            - Math.abs(Math.sin(u * Math.PI * (1.2 + layer * 0.7) + layer + t * 0.004 * layer)) * h * (0.16 - layer * 0.04);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = `rgba(${8 + layer * 6},${10 + layer * 7},${18 + layer * 8},${0.75 - layer * 0.12})`;
        ctx.fill();
      }
    } else if (look.sil === "trees") {
      ctx.fillStyle = "rgba(6,14,10,0.85)";
      ctx.fillRect(0, base + h * 0.1, w, h);
      for (let i = 0; i < 26; i++) {
        const x = (i / 25) * w + (this.ridge[i] - 0.5) * 20;
        const hh = h * (0.1 + this.ridge[i] * 0.14);
        ctx.beginPath();
        ctx.moveTo(x, base + h * 0.12);
        ctx.lineTo(x - w * 0.02, base + h * 0.12);
        ctx.lineTo(x, base + h * 0.12 - hh);
        ctx.lineTo(x + w * 0.02, base + h * 0.12);
        ctx.closePath();
        ctx.fillStyle = "rgba(6,16,11,0.9)";
        ctx.fill();
      }
    } else if (look.sil === "arches") {
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const aw = w * (0.52 + i * 0.14);
        const cx = w / 2;
        ctx.beginPath();
        ctx.moveTo(cx - aw / 2, h);
        ctx.lineTo(cx - aw / 2, h * 0.42);
        ctx.quadraticCurveTo(cx - aw * 0.3, h * 0.14, cx, h * 0.08);
        ctx.quadraticCurveTo(cx + aw * 0.3, h * 0.14, cx + aw / 2, h * 0.42);
        ctx.lineTo(cx + aw / 2, h);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(6,6,12,0.55)";
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    } else if (look.sil === "city") {
      for (let i = 0; i < 22; i++) {
        const bw = w / 22;
        const bh = h * (0.06 + this.ridge[i] * 0.2);
        ctx.fillStyle = "rgba(8,9,14,0.9)";
        ctx.fillRect(i * bw, h * 0.86 - bh, bw * 0.92, bh);
        for (let k = 0; k < 3; k++) {
          if (this.ridge[(i + k) % 40] > 0.6) {
            ctx.fillStyle = "rgba(255,214,160,0.35)";
            ctx.fillRect(i * bw + bw * 0.2 + k * 6, h * 0.86 - bh + 8 + k * 10, 3, 3);
          }
        }
      }
    }

    // floating motes
    for (const m of this.motes) {
      const y = ((m.y - t * m.v) % 1 + 1) % 1;
      const a = (0.16 + 0.4 * Math.abs(Math.sin(t * 0.5 + m.ph))) * (1 - Math.abs(y - 0.5) * 0.6);
      ctx.beginPath();
      ctx.arc(m.x * w + Math.sin(t * 0.1 + m.ph) * 10, y * h, m.s, 0, Math.PI * 2);
      ctx.fillStyle = hexA(look.glow, a);
      ctx.fill();
    }
  }
}

function idSeed(id) {
  let s = 7;
  for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) >>> 0;
  return s;
}
function mulberry(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* ------------------------------------------------------------ audio */
const EXT = (() => {
  const a = document.createElement("audio");
  if (a.canPlayType('audio/ogg; codecs="vorbis"')) return "ogg";
  if (a.canPlayType("audio/mpeg")) return "mp3";
  return "ogg";
})();

const STEMS = ["tone", "piano", "ambience"];
const FADE = 0.12; // seconds of loop used to stitch the seam

const audio = {
  ctx: null, master: null, analyser: null,
  gains: {}, sources: {},
  buffers: new Map(), loading: null, loadingSpace: null,
  space: null, playing: false,
  mix: { tone: 0.55, piano: 0.6, ambience: 0.7 },
  volume: 0.95,
  startedAt: 0, elapsed: 0,
  seams: {}
};

function ensureCtx() {
  if (audio.ctx) return audio.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio.ctx = new AC();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = audio.volume;
  audio.analyser = audio.ctx.createAnalyser();
  audio.analyser.fftSize = 2048;
  audio.master.connect(audio.analyser);
  audio.analyser.connect(audio.ctx.destination);
  for (const stem of STEMS) {
    const g = audio.ctx.createGain();
    g.gain.value = 0;
    g.connect(audio.master);
    audio.gains[stem] = g;
  }
  return audio.ctx;
}

function targetGain(stem) {
  return clamp(audio.mix[stem] * audio.volume, 0, 1);
}

/* Stitch the end of the loop to its start: skip a short head, and fold it into
   the last samples, so the wrap lands in the middle of a continuous waveform. */
function seamless(ctx, buffer, fadeSec) {
  const sr = buffer.sampleRate;
  const N = buffer.length;
  const W = Math.min(Math.round(fadeSec * sr), Math.floor(N * 0.08));
  const L = N - W;
  const out = ctx.createBuffer(buffer.numberOfChannels, L, sr);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = out.getChannelData(c);
    dst.set(src.subarray(W, N));
    for (let i = 0; i < W; i++) {
      const f = i / (W - 1 || 1);
      const a = Math.cos(f * Math.PI / 2), b = Math.sin(f * Math.PI / 2);
      const idx = L - W + i;
      dst[idx] = src[idx + W] * a + src[i] * b;
    }
  }
  let peak = 0, sum = 0;
  const ch0 = out.getChannelData(0);
  for (let i = 0; i < L; i++) { const v = Math.abs(ch0[i]); if (v > peak) peak = v; sum += v * v; }
  const seam = Math.abs(ch0[0] - ch0[L - 1]);
  const rms = Math.sqrt(sum / L) || 1e-6;
  return { buffer: out, seam, rms, peak, seconds: L / sr };
}

async function loadSpaceBuffers(spaceId) {
  if (audio.buffers.has(spaceId)) return audio.buffers.get(spaceId);
  if (audio.loadingSpace === spaceId && audio.loading) return audio.loading;
  const ctx = ensureCtx();
  const src = spaceId;
  const job = (async () => {
    const result = {};
    for (const stem of STEMS) {
      const res = await fetch(`audio/${src}-${stem}.${EXT}`, { cache: "force-cache" });
      if (!res.ok) throw new Error(`audio ${src}-${stem} ${res.status}`);
      const data = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(data);
      const st = seamless(ctx, decoded, stem === "tone" ? 0.09 : FADE);
      result[stem] = st.buffer;
      audio.seams[`${src}-${stem}`] = {
        seam: st.seam, rms: st.rms, peak: st.peak, seconds: st.seconds,
        ratio: st.seam / (st.rms || 1e-6)
      };
    }
    return result;
  })();
  audio.loading = job;
  audio.loadingSpace = spaceId;
  try {
    const buffers = await job;
    // keep only the two most recent rooms decoded
    if (audio.buffers.size >= 2) {
      const first = audio.buffers.keys().next().value;
      if (first !== spaceId && first !== audio.space) audio.buffers.delete(first);
    }
    audio.buffers.set(spaceId, buffers);
    return buffers;
  } finally {
    if (audio.loading === job) { audio.loading = null; audio.loadingSpace = null; }
  }
}

function startSources(spaceId, buffers, fadeMs) {
  const ctx = audio.ctx;
  stopSources(fadeMs);
  const t0 = ctx.currentTime;
  for (const stem of STEMS) {
    const src = ctx.createBufferSource();
    src.buffer = buffers[stem];
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = buffers[stem].duration;
    src.connect(audio.gains[stem]);
    src.start(t0);
    audio.sources[stem] = src;
    const g = audio.gains[stem];
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(targetGain(stem), t0 + fadeMs / 1000);
  }
  audio.space = spaceId;
  audio.startedAt = performance.now();
}

function stopSources(fadeMs) {
  if (!audio.ctx) return;
  const t0 = audio.ctx.currentTime;
  for (const stem of STEMS) {
    const g = audio.gains[stem];
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(g.gain.value, t0);
    g.gain.linearRampToValueAtTime(0, t0 + Math.max(0.02, fadeMs / 1000));
    const src = audio.sources[stem];
    if (src) {
      try { src.stop(t0 + Math.max(0.05, fadeMs / 1000) + 0.05); } catch (e) { /* ignore */ }
    }
    audio.sources[stem] = null;
  }
}

async function playSpace(spaceId, opts = {}) {
  const ctx = ensureCtx();
  if (!ctx) { toast("This browser cannot play the audio."); return false; }
  if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) { /* ignore */ } }
  setNowLabel("Loading the room…");
  let buffers;
  try {
    buffers = await loadSpaceBuffers(spaceId);
  } catch (e) {
    toast("The sound could not be loaded. Check your connection and try again.");
    setNowLabel("Ready when you are");
    return false;
  }
  startSources(spaceId, buffers, opts.fadeMs || 700);
  audio.playing = true;
  setPlayingUI(true);
  return true;
}

async function switchToSpace(spaceId, opts = {}) {
  if (audio.playing) {
    await playSpace(spaceId, { fadeMs: 900 });
  } else {
    loadSpaceBuffers(spaceId).catch(() => {});
  }
}

async function pauseAudio(fadeMs = 420) {
  stopSources(fadeMs);
  audio.playing = false;
  setPlayingUI(false);
  if (audio.ctx) {
    setTimeout(() => { /* keep the context warm */ }, fadeMs + 100);
  }
}

function setLayerGain(stem, value) {
  audio.mix[stem] = clamp(value, 0, 1);
  if (audio.ctx && audio.playing) {
    const t0 = audio.ctx.currentTime;
    audio.gains[stem].gain.cancelScheduledValues(t0);
    audio.gains[stem].gain.setTargetAtTime(targetGain(stem), t0, 0.06);
  }
}

function setVolume(v) {
  audio.volume = clamp(v, 0, 1);
  if (audio.master && audio.ctx) {
    audio.master.gain.setTargetAtTime(audio.volume, audio.ctx.currentTime, 0.08);
  }
}

/* ------------------------------------------------------------ state */
const state = {
  spaceId: "meditation",
  timerMin: null,
  timerEnd: null,
  inRoom: false,
  profile: loadProfile()
};

/* the little number over your head */
let points = loadPoints();
let playSince = 0;
let lastNightCheck = 0;

function haloValue() { return points.total; }

function paintHalo() {
  if (space3d) space3d.setHalo(haloValue());
  if (net) net.setProfile(state.profile, outfitMask(), haloValue());
  const chip = $("#profile-chip-score");
  if (chip) {
    chip.textContent = points.total > 0 ? String(points.total) : "";
    chip.hidden = points.total <= 0;
  }
  const home = $("#home-score");
  if (home) {
    home.textContent = points.total > 0 ? `${points.total} night${points.total === 1 ? "" : "s"} in the light` : "";
    home.hidden = points.total <= 0;
  }
}

function gainNight(why) {
  const res = recordNight(points);
  savePoints(points);
  if (res.gained) {
    toast(`Night ${res.streak} kept — your halo grows to ${res.total}.`, 5200);
    paintHalo();
  }
  return res;
}

function gainPurchase() {
  const res = recordPurchase(points);
  savePoints(points);
  paintHalo();
  return res;
}

let space3d = null;
let net = null;
let traveling = false;
let toastTimer = null;
let timerInterval = null;

function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem("healu.profile") || "null"); } catch (e) { /* ignore */ }
  const fallback = { nick: randomNick(), animal: "rabbit", gender: "neutral", firstRun: true };
  if (!p || typeof p !== "object") return fallback;
  return {
    nick: String(p.nick || randomNick()).slice(0, 18),
    animal: ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "sheep", "monkey", "rooster", "dog", "pig"].includes(p.animal) ? p.animal : "rabbit",
    gender: ["girl", "boy", "neutral"].includes(p.gender) ? p.gender : "neutral",
    firstRun: !!p.firstRun
  };
}
function saveProfile() {
  try { localStorage.setItem("healu.profile", JSON.stringify(state.hasProfile ? state.profile : { ...state.profile, firstRun: false })); } catch (e) { /* ignore */ }
  try { localStorage.setItem("healu.nick", state.profile.nick); } catch (e) { /* ignore */ }
}
function randomNick() {
  const a = ["Quiet", "Still", "Soft", "Amber", "Warm", "Slow", "Gentle", "Pale", "Silent", "Moonlit"];
  const b = ["Otter", "Fawn", "Heron", "Moth", "Lynx", "Sparrow", "Crane", "Fox", "Doe", "Finch"];
  return `${a[(Math.random() * a.length) | 0]} ${b[(Math.random() * b.length) | 0]} ${10 + ((Math.random() * 89) | 0)}`;
}

function current() { return SPACE_META[state.spaceId] || SPACE_META.meditation; }

/* ------------------------------------------------------------ toast */
function toast(msg, ms = 4200) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), ms);
}
function setNowLabel(text) { $("#now-label").textContent = text; }

/* ------------------------------------------------------------ home UI */
function buildRail() {
  const rail = $("#space-rail");
  rail.innerHTML = "";
  SPACE_ORDER.forEach((id) => {
    const meta = SPACE_META[id];
    const b = document.createElement("button");
    b.className = "space-btn";
    b.dataset.id = id;
    b.type = "button";
    b.setAttribute("aria-label", `Enter ${meta.name}`);
    const look = LOOK[id] || LOOK.meditation;
    b.innerHTML = `<span class="swatch" style="--c1:${look.sky[1]};--c2:${look.glow}"></span>
      <span class="label"><span class="short">${meta.short}</span><span class="full">${meta.name}</span></span>`;
    b.addEventListener("click", () => {
      if (id === state.spaceId) enterRoom(id);
      else { setSpace(id); enterRoom(id); }
    });
    rail.appendChild(b);
  });
}

function paintSpace() {
  const space = current();
  $("#space-index").textContent = `Space ${String(SPACE_ORDER.indexOf(state.spaceId) + 1).padStart(2, "0")} / ${SPACE_ORDER.length}`;
  $("#space-mood").textContent = space.eyebrow;
  $("#space-title").textContent = space.name;
  $("#space-sub").textContent = space.sub;
  $("#space-line").textContent = space.line;
  $("#space-name-mini").textContent = space.name;
  $$(".space-btn").forEach((b) => b.setAttribute("aria-current", b.dataset.id === state.spaceId ? "true" : "false"));
  document.title = `${space.name} · Healu Sleep — 20 quiet 3D rooms`;
  document.body.dataset.space = state.spaceId;
  backdrop.setSpace(state.spaceId);
  updateMediaSession();
}

function setSpace(id) {
  if (!SPACE_META[id]) return;
  state.spaceId = id;
  try { localStorage.setItem("healu.space", id); } catch (e) { /* ignore */ }
  paintSpace();
  switchToSpace(id);
  if (state.inRoom) refreshRoomHud();
}

/* ------------------------------------------------------------ profile / onboarding */
const ANIMAL_SVG = {
  rat: (c, a) => `<svg viewBox="0 0 64 64"><circle cx="18" cy="26" r="11" fill="${c}"/><circle cx="46" cy="26" r="11" fill="${c}"/>
    <circle cx="18" cy="26" r="6" fill="${a}"/><circle cx="46" cy="26" r="6" fill="${a}"/>
    <circle cx="32" cy="40" r="17" fill="${c}"/><path d="M32 38 24 54 40 54z" fill="${c}"/>
    <circle cx="26" cy="38" r="2.4" fill="#2a2233"/><circle cx="38" cy="38" r="2.4" fill="#2a2233"/>
    <circle cx="32" cy="48" r="2.2" fill="${a}"/><path d="M30 44h-8M30 48h-8M34 44h8M34 48h8" stroke="${a}" stroke-width="1.2"/></svg>`,
  ox: (c, a) => `<svg viewBox="0 0 64 64"><path d="M14 26C6 22 8 12 14 12c2 6 6 8 10 8z" fill="${a}"/><path d="M50 26c8-4 6-14 0-14-2 6-6 8-10 8z" fill="${a}"/>
    <circle cx="32" cy="38" r="18" fill="${c}"/><circle cx="25" cy="36" r="2.4" fill="#2a2233"/><circle cx="39" cy="36" r="2.4" fill="#2a2233"/>
    <ellipse cx="32" cy="46" rx="8" ry="5" fill="${a}"/><circle cx="29" cy="46" r="1.4" fill="#2a2233"/><circle cx="35" cy="46" r="1.4" fill="#2a2233"/></svg>`,
  tiger: (c, a) => `<svg viewBox="0 0 64 64"><circle cx="18" cy="24" r="8" fill="${c}"/><circle cx="46" cy="24" r="8" fill="${c}"/>
    <circle cx="32" cy="40" r="18" fill="${c}"/><path d="M20 22l4 8M44 22l-4 8M32 18v8" stroke="#2a1a10" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="25" cy="38" r="2.6" fill="#2a1a10"/><circle cx="39" cy="38" r="2.6" fill="#2a1a10"/>
    <ellipse cx="32" cy="46" rx="5" ry="4" fill="${a}"/><path d="M32 50v3" stroke="#2a1a10" stroke-width="1.8"/></svg>`,
  rabbit: (c, a) => `<svg viewBox="0 0 64 64"><ellipse cx="24" cy="18" rx="6" ry="16" fill="${c}"/><ellipse cx="40" cy="18" rx="6" ry="16" fill="${c}"/>
    <ellipse cx="24" cy="18" rx="3" ry="11" fill="${a}"/><ellipse cx="40" cy="18" rx="3" ry="11" fill="${a}"/>
    <circle cx="32" cy="42" r="18" fill="${c}"/><circle cx="25" cy="40" r="2.4" fill="#2a2233"/><circle cx="39" cy="40" r="2.4" fill="#2a2233"/>
    <path d="M29 47q3 3 6 0" stroke="#2a2233" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
  dragon: (c, a) => `<svg viewBox="0 0 64 64"><path d="M18 24 14 8l14 8z" fill="${a}"/><path d="M46 24 50 8 36 16z" fill="${a}"/>
    <circle cx="32" cy="38" r="18" fill="${c}"/><path d="M32 20l-4-8 8 0z" fill="${a}"/>
    <circle cx="25" cy="36" r="2.6" fill="#2a2233"/><circle cx="39" cy="36" r="2.6" fill="#2a2233"/>
    <path d="M32 44l-3 4h6z" fill="${a}"/><path d="M22 44h-9M42 44h9" stroke="${a}" stroke-width="1.6"/></svg>`,
  snake: (c, a) => `<svg viewBox="0 0 64 64"><path d="M18 54c14 0 26-6 26-16 0-8-8-12-8-19 0-6 6-9 12-9" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="18" r="8" fill="${c}"/><circle cx="45" cy="16" r="2" fill="#2a2233"/><circle cx="51" cy="16" r="2" fill="#2a2233"/>
    <path d="M54 22h8M58 22l-2 3M58 22l-2-3" stroke="#d85a6a" stroke-width="1.6"/></svg>`,
  horse: (c, a) => `<svg viewBox="0 0 64 64"><circle cx="32" cy="40" r="17" fill="${c}"/>
    <path d="M32 20c-6 0-9 4-9 8h18c0-4-3-8-9-8z" fill="${a}"/><path d="M24 22l-4-10 8 6zM40 22l4-10-8 6z" fill="${c}"/>
    <circle cx="26" cy="38" r="2.4" fill="#2a2233"/><circle cx="38" cy="38" r="2.4" fill="#2a2233"/>
    <ellipse cx="32" cy="48" rx="6" ry="4" fill="${a}"/><circle cx="30" cy="48" r="1.2" fill="#2a2233"/><circle cx="34" cy="48" r="1.2" fill="#2a2233"/></svg>`,
  sheep: (c, a) => `<svg viewBox="0 0 64 64"><circle cx="32" cy="38" r="19" fill="#fdf8f0"/>
    <circle cx="20" cy="22" r="8" fill="#fdf8f0"/><circle cx="32" cy="18" r="9" fill="#fdf8f0"/><circle cx="44" cy="22" r="8" fill="#fdf8f0"/>
    <circle cx="26" cy="38" r="2.4" fill="#2a2233"/><circle cx="38" cy="38" r="2.4" fill="#2a2233"/>
    <ellipse cx="32" cy="46" rx="6" ry="4" fill="${a}"/><path d="M14 28c-6 0-8-4-4-7 1 3 3 4 5 3" stroke="${a}" stroke-width="2" fill="none"/></svg>`,
  monkey: (c, a) => `<svg viewBox="0 0 64 64"><circle cx="14" cy="34" r="9" fill="${c}"/><circle cx="50" cy="34" r="9" fill="${c}"/>
    <circle cx="32" cy="38" r="17" fill="${c}"/><ellipse cx="32" cy="40" rx="11" ry="12" fill="${a}"/>
    <circle cx="27" cy="36" r="2.4" fill="#2a2233"/><circle cx="37" cy="36" r="2.4" fill="#2a2233"/>
    <path d="M27 46q5 4 10 0" stroke="#2a2233" stroke-width="1.6" fill="none"/></svg>`,
  rooster: (c, a) => `<svg viewBox="0 0 64 64"><circle cx="32" cy="40" r="17" fill="${c}"/>
    <path d="M24 22c0-6 4-9 8-9s8 3 8 9z" fill="${a}"/><path d="M28 16c1-4 7-4 8 0" stroke="${a}" stroke-width="2" fill="none"/>
    <circle cx="25" cy="38" r="2.4" fill="#2a2233"/><circle cx="39" cy="38" r="2.4" fill="#2a2233"/>
    <path d="M32 44l-4 5h8z" fill="#f0b040"/><path d="M32 50c-2 2-2 4 0 5" stroke="#d8304a" stroke-width="2" fill="none"/></svg>`,
  dog: (c, a) => `<svg viewBox="0 0 64 64"><ellipse cx="14" cy="34" rx="8" ry="14" fill="${a}"/><ellipse cx="50" cy="34" rx="8" ry="14" fill="${a}"/>
    <circle cx="32" cy="38" r="18" fill="${c}"/><circle cx="25" cy="36" r="2.4" fill="#2a2233"/><circle cx="39" cy="36" r="2.4" fill="#2a2233"/>
    <ellipse cx="32" cy="45" rx="4" ry="3" fill="#2a2233"/><path d="M32 48v3" stroke="#2a2233" stroke-width="1.6"/>
    <path d="M22 52q4 4 8 0" stroke="#2a2233" stroke-width="1.4" fill="none"/></svg>`,
  pig: (c, a) => `<svg viewBox="0 0 64 64"><path d="M14 24 12 12l14 8z" fill="${c}"/><path d="M50 24 52 12 38 20z" fill="${c}"/>
    <circle cx="32" cy="40" r="17" fill="${c}"/><circle cx="25" cy="36" r="2.2" fill="#2a2233"/><circle cx="39" cy="36" r="2.2" fill="#2a2233"/>
    <ellipse cx="32" cy="46" rx="7" ry="5" fill="${a}"/><circle cx="29" cy="46" r="1.4" fill="#2a2233"/><circle cx="35" cy="46" r="1.4" fill="#2a2233"/></svg>`
};

const ANIMAL_NAMES = { rat: "Rat", ox: "Ox", tiger: "Tiger", rabbit: "Rabbit", dragon: "Dragon", snake: "Snake",
  horse: "Horse", sheep: "Sheep", monkey: "Monkey", rooster: "Rooster", dog: "Dog", pig: "Pig" };
const GENDER_COLORS = {
  girl: ["#F7C6D9", "#E39CB6"], boy: ["#A8C8F0", "#7BA6D6"], neutral: ["#D9C8F0", "#B29CDF"]
};

let profileDraft = null;
let preview3d = null;

async function ensurePreview() {
  if (preview3d) return preview3d;
  const canvas = $("#preview-canvas");
  if (!canvas) return null;
  try {
    const mod = await import("./avatarPreview.js");
    preview3d = new mod.CharacterPreview(canvas);
  } catch (e) {
    preview3d = null;
  }
  return preview3d;
}

function openProfile(firstRun) {
  profileDraft = { ...state.profile };
  const dlg = $("#profile-dialog");
  $("#profile-nick").value = profileDraft.nick;
  renderProfileChoices();
  $("#profile-continue").textContent = firstRun ? "Start" : "Save";
  $("#profile-skip").hidden = !!firstRun;
  dlg.dataset.first = firstRun ? "1" : "0";
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  // the turning 3D character at the top of the picker
  ensurePreview().then((p) => {
    if (!p) return;
    p.set(profileDraft, currentFit());
    p.start();
    p.resize();
  });
}

function refreshPreview() {
  if (preview3d) preview3d.set(profileDraft || state.profile, currentFit());
}

function renderProfileChoices() {
  const [c, a] = GENDER_COLORS[profileDraft.gender];
  $$("#profile-gender .seg").forEach((el) => el.classList.toggle("on", el.dataset.gender === profileDraft.gender));
  const wrap = $("#profile-animals");
  wrap.innerHTML = "";
  Object.keys(ANIMAL_SVG).forEach((animal) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "animal-card" + (profileDraft.animal === animal ? " on" : "");
    b.dataset.animal = animal;
    b.innerHTML = `<span class="animal-art">${ANIMAL_SVG[animal](c, a)}</span><span class="animal-name">${ANIMAL_NAMES[animal]}</span>`;
    b.addEventListener("click", () => { profileDraft.animal = animal; renderProfileChoices(); });
    wrap.appendChild(b);
  });
  const preview = $("#profile-preview");
  if (preview) preview.innerHTML = ANIMAL_SVG[profileDraft.animal](c, a);
  refreshPreview();
}

function commitProfile() {
  const nickInput = $("#profile-nick").value.trim();
  state.profile = {
    nick: (nickInput || randomNick()).slice(0, 18),
    animal: profileDraft.animal,
    gender: profileDraft.gender,
    firstRun: false
  };
  state.hasProfile = true;
  saveProfile();
  paintProfileChip();
  if (space3d && state.inRoom) {
    space3d.setProfile({ animal: state.profile.animal, gender: state.profile.gender });
    space3d.setNickname(state.profile.nick);
  }
  if (net) net.setProfile(state.profile, outfitMask());
  refreshRoomHud();
}

function paintProfileChip() {
  const [c, a] = GENDER_COLORS[state.profile.gender];
  const svg = ANIMAL_SVG[state.profile.animal](c, a);
  $("#profile-chip-art").innerHTML = svg;
  $("#profile-chip-name").textContent = state.profile.nick;
  $("#room3d-nick").textContent = state.profile.nick;
}

/* ------------------------------------------------------------ what you are wearing */
const OUTFIT_IDS = ["none", "priest", "monk", "suit", "pajamas", "silk", "sheer"];
const HEAD_IDS = ["none", "headband", "mask", "earplugs", "headset"];

let equip = loadEquip();
let previewTags = [];

function effectiveEquip() {
  const res = { outfit: "none", head: "none", blanket: false, pillow: false };
  if (equip.outfit !== "none" && ownsItem(equip.outfit)) res.outfit = equip.outfit;
  if (equip.head !== "none" && ownsItem(equip.head)) res.head = equip.head;
  res.blanket = !!equip.blanket && ownsItem("blanket");
  res.pillow = !!equip.pillow && ownsItem("pillow");
  for (const id of previewTags) {
    const item = ITEM_BY_ID[id];
    if (!item) continue;
    if (id === "blanket" || id === "pillow") res[id] = true;
    else if (OUTFIT_IDS.includes(id)) res.outfit = id;
    else if (HEAD_IDS.includes(id)) res.head = id;
  }
  return res;
}

function currentFit() { return effectiveEquip(); }

function outfitMask() {
  const eq = effectiveEquip();
  return (Math.max(0, OUTFIT_IDS.indexOf(eq.outfit))) |
         (Math.max(0, HEAD_IDS.indexOf(eq.head)) << 3) |
         (eq.blanket ? 64 : 0) | (eq.pillow ? 128 : 0);
}

function applyOutfit() {
  const mask = outfitMask();
  if (space3d && state.inRoom) space3d.setEquip(mask);
  if (net) net.setProfile(state.profile, mask);
}

function wear(id) {
  const item = ITEM_BY_ID[id];
  if (!item) return;
  if (id === "blanket" || id === "pillow") equip[id] = !equip[id];
  else if (OUTFIT_IDS.includes(id)) equip.outfit = equip.outfit === id ? "none" : id;
  else if (HEAD_IDS.includes(id)) equip.head = equip.head === id ? "none" : id;
  saveEquip(equip);
  applyOutfit();
  renderShop();
}

/* ------------------------------------------------------------ shop */
function openShop(tab = "shop") {
  ownerStats.shopOpen();
  const dlg = $("#shop-dialog");
  renderShop();
  setShopTab(tab);
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

function setShopTab(tab) {
  $$("#shop-tabs .tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === tab));
  $("#shop-pane-shop").hidden = tab !== "shop";
  $("#shop-pane-travel").hidden = tab !== "travel";
}

function renderShop() {
  const owned = ownedSkus();
  const eq = effectiveEquip();
  const wrap = $("#shop-items");
  wrap.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const section = document.createElement("section");
    section.className = "shop-cat";
    section.dataset.cat = cat.id;
    section.innerHTML = `<header class="shop-cat-head"><h3>${cat.label}</h3><span>${cat.hint}</span></header>`;
    const grid = document.createElement("div");
    grid.className = "shop-grid";
    cat.items.forEach((item) => {
      const isOwned = owned.includes(item.sku);
      const worn = cat.id === "bed" ? eq[item.id] : (cat.id === "outfit" ? eq.outfit === item.id : eq.head === item.id);
      const trying = previewTags.includes(item.id);
      const card = document.createElement("article");
      card.className = "shop-item" + (isOwned ? " owned" : "") + (worn ? " worn" : "");
      card.dataset.sku = item.sku;
      card.innerHTML = `
        <div class="item-art" style="--a:${item.accent};--b:${item.accent2}">
          <span class="item-glow"></span><span class="item-glyph">${item.icon}</span>
        </div>
        <div class="item-body">
          <h4>${item.name}</h4>
          <p>${item.line}</p>
          <div class="item-foot">
            <span class="price">${item.price}</span>
            <div class="item-actions">
              <button class="btn ghost" data-act="try">${trying ? "Trying" : "Try on"}</button>
              ${isOwned
                ? `<button class="btn ${worn ? "worn-btn" : "soft"}" data-act="wear">${worn ? "Worn" : "Wear"}</button>`
                : `<button class="btn primary" data-act="buy">Buy</button>`}
            </div>
          </div>
        </div>`;
      card.querySelector("[data-act=try]").addEventListener("click", () => {
        ownerStats.tryOn();
        const i = previewTags.indexOf(item.id);
        if (i >= 0) previewTags.splice(i, 1);
        else {
          // only one outfit and one headwear at a time
          if (cat.id === "outfit") previewTags = previewTags.filter((t) => !OUTFIT_IDS.includes(t) || t === "none");
          if (cat.id === "head") previewTags = previewTags.filter((t) => !HEAD_IDS.includes(t) || t === "none");
          previewTags.push(item.id);
        }
        applyOutfit();
        renderShop();
      });
      const wearBtn = card.querySelector("[data-act=wear]");
      if (wearBtn) wearBtn.addEventListener("click", () => wear(item.id));
      const buy = card.querySelector("[data-act=buy]");
      if (buy) buy.addEventListener("click", () => buyItem(item));
      grid.appendChild(card);
    });
    section.appendChild(grid);
    wrap.appendChild(section);
  });
  $("#shop-note").textContent = hasBillingBridge()
    ? "Purchases are handled by Google Play on this device."
    : "Purchases happen in the Android app on Google Play. Try anything on here first.";
}

function buyItem(item) {
  if (!item) return;
  ownerStats.buyClick();
  const route = startPurchase(item.sku);
  if (route === "native") { toast("Finishing your purchase with Google Play…"); return; }
  if (route === "error") { toast("Google Play could not start the purchase."); return; }
  openPlayInfo(item);
}

function openPlayInfo(item) {
  const dlg = $("#play-dialog");
  $("#play-item").textContent = item.name;
  $("#play-price").textContent = item.price;
  $("#play-link").href = PLAY_URL;
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

/* ------------------------------------------------------------ support
   One Support button, two shops behind it. In a browser (and a home-screen
   PWA) it is a plain link to Healu Sleep's own support page (./support.html —
   English, dollar amounts). Inside the Play app it must stay inside Google Play
   billing, so the tap opens this sheet instead and the amount buttons go through
   HealuBilling — no outside payment page is loaded in the app. The support
   products are one-time items in Play Console. */
const SUPPORT_SKUS = ["healu_support_1000", "healu_support_5000", "healu_support_10000"];

function inPlayApp() {
  return hasBillingBridge() || !!(window.HealuNative && window.HealuNative.postState);
}

function openSupportDialog() {
  const dlg = $("#support-dialog");
  const note = $("#support-note");
  if (note) {
    note.textContent = hasBillingBridge()
      ? "Google Play shows the price and takes the payment. Nothing is charged until you confirm there."
      : "Update the Healu Sleep app from Google Play to send support from inside it. Nothing is charged here.";
  }
  const amounts = $("#support-amounts");
  if (amounts) amounts.hidden = !hasBillingBridge();
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

function closeSupportDialog() {
  const dlg = $("#support-dialog");
  if (!dlg) return;
  if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
}

function buySupport(sku) {
  if (SUPPORT_SKUS.indexOf(sku) < 0) return;
  const route = startPurchase(sku);
  if (route === "native") { toast("Finishing your support with Google Play…"); return; }
  if (route === "error") { toast("Google Play could not start the purchase."); return; }
  toast("Support is bought inside the Healu Sleep app on Google Play.");
}

window.addEventListener("healu:purchase", (ev) => {
  const d = ev.detail || {};
  if (d.restore) { renderShop(); applyOutfit(); return; }
  if (d.ok && d.sku && d.sku.indexOf("healu_support_") === 0) {
    closeSupportDialog();
    toast("Thank you — that keeps the twenty rooms open.");
    return;
  }
  if (d.ok && d.sku) {
    const item = ALL_ITEMS.find((i) => i.sku === d.sku);
    if (item) wear(item.id);
    gainPurchase();
    toast("Bought — it is on your character now, and your halo grows by one.");
    renderShop();
    applyOutfit();
  } else if (d.sku) {
    toast("The purchase did not go through. Nothing was charged.");
  }
});

/* ------------------------------------------------------------ chat */
const chatMessages = [];
function addChat(nick, text, self) {
  chatMessages.push({ nick, text, self, t: Date.now() });
  if (chatMessages.length > 80) chatMessages.shift();
  renderChat();
}
function renderChat() {
  const list = $("#chat-list");
  if (!list) return;
  list.innerHTML = "";
  chatMessages.slice(-40).forEach((m) => {
    const li = document.createElement("li");
    li.className = m.self ? "self" : "";
    const n = document.createElement("span");
    n.className = "chat-nick";
    n.textContent = m.nick;
    const t = document.createElement("span");
    t.className = "chat-text";
    t.textContent = m.text;
    li.appendChild(n); li.appendChild(t);
    list.appendChild(li);
  });
  list.scrollTop = list.scrollHeight;
  const badge = $("#chat-badge");
  if (badge) {
    const unread = chatMessages.filter((m) => !m.self && Date.now() - m.t < 4000).length;
    badge.textContent = unread > 0 ? String(unread) : "";
    badge.hidden = unread === 0;
  }
}

/* where a gently booped character wakes up: a quiet room, never this one */
const QUIET_ROOMS = ["meditation", "chapel", "library", "bamboo", "snow", "temple", "hermitage", "meadow"];

function quietRoomOtherThan(here) {
  const pool = QUIET_ROOMS.filter((id) => SPACE_META[id] && id !== here);
  return pool[Math.floor(Math.random() * pool.length)] || "meditation";
}

/* ------------------------------------------------------------ 3D room */
async function ensureSpace3D() {
  if (space3d) return space3d;
  const mod = await import("./space3d.js");
  space3d = new mod.Space3D({
    canvas: $("#room3d-canvas"),
    container: $("#room3d"),
    beaconsEl: $("#room3d-beacons"),
    profile: { animal: state.profile.animal, gender: state.profile.gender },
    onTravel: (dest) => travelTo(dest),
    onTalk: (dest) => { if (!dialogOpen()) openGuide(dest); },
    onShop: (building) => { if (!dialogOpen()) openKeeper(building); },
    onWarden: () => { if (!dialogOpen()) openWarden(); },
    bedHintEl: $("#room3d-bedhint"),
    onPushed: (id) => pushAway(id),
    onNearPeer: (id) => {
      const btn = $("#room3d-push");
      if (!btn) return;
      btn.hidden = !id;
      btn.dataset.peer = id || "";
      placeBeacons();
    },
    onMove: (x, z, ry, sleeping) => { if (net) net.setPose(x, z, ry, sleeping); },
    onInsideChange: (inside) => { document.body.classList.toggle("inside", inside); }
  });
  space3d.nick = state.profile.nick;
  space3d.outfitMask = outfitMask();
  space3d.haloScore = haloValue();
  return space3d;
}

async function enterRoom(id) {
  if (state.inRoom && state.spaceId === id) return;
  await ensureSpace3D();
  if (state.spaceId !== id) { state.spaceId = id; paintSpace(); }
  const overlay = $("#room3d");
  overlay.hidden = false;
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("in-room");
  state.inRoom = true;
  space3d.setProfile({ animal: state.profile.animal, gender: state.profile.gender });
  space3d.nick = state.profile.nick;
  space3d.setEquip(outfitMask());
  space3d.setHalo(haloValue());
  space3d.enter(id, state.profile.nick);
  ownerStats.enter(id);
  refreshRoomHud();
  joinRoom(id);
  if (!audio.playing) playSpace(id);
  setTimeout(() => { space3d.resize(); placeBeacons(); }, 60);
}

function leaveRoom() {
  if (!state.inRoom) return;
  state.inRoom = false;
  releaseJoystick();
  document.body.classList.remove("in-room");
  const overlay = $("#room3d");
  overlay.hidden = true;
  overlay.setAttribute("aria-hidden", "true");
  if (space3d) space3d.leave();
  if (net) net.leave();
  setOnline(1);
}

function joinRoom(id) {
  if (!net) {
    net = new NetRoomProxy();
  }
  net.join(id, state.profile, outfitMask());
}

/* small wrapper so the room networking module is loaded only when needed */
class NetRoomProxy {
  constructor() { this.inner = null; this.pending = null; }
  async ready() {
    if (this.inner) return this.inner;
    const mod = await import("./net.js");
    this.inner = new mod.RoomNet({
      onPeer: (p) => space3d && space3d.movePeer(p.id, p.x, p.z, p.ry, p.nick, p.outfit, { animal: p.animal, gender: p.gender }, p.halo, p.sleeping),
      onLeave: (id) => space3d && space3d.removePeer(id),
      onChat: ({ id, nick, text }) => {
        addChat(nick, text, false);
        if (space3d) space3d.showBubble(id, text);
        const panel = $("#chat");
        if (panel.classList.contains("collapsed")) {
          panel.classList.remove("collapsed");
          setTimeout(() => { const b = $("#chat-badge"); if (b) { b.hidden = false; } }, 10);
        }
      },
      onOnline: (n) => setOnline(n),
      onStatus: (s) => setTransport(s),
      onSelf: (nick) => { $("#room3d-nick").textContent = nick; },
      onPush: ({ room }) => {
        const dest = SPACE_META[room] ? room : quietRoomOtherThan(state.spaceId);
        toast(`Moved to a quiet room… ${SPACE_META[dest].name}.`, 5200);
        if (state.inRoom) travelTo(dest);
        else { setSpace(dest); }
      }
    });
    if (this.pending) { this.inner.join(this.pending.id); this.inner.setProfile(this.pending.profile, this.pending.outfit, haloValue()); this.pending = null; }
    return this.inner;
  }
  join(id, profile, outfit) {
    if (this.inner) {
      this.inner.setProfile(profile, outfit, haloValue());
      this.inner.nick = profile.nick;
      this.inner.join(id);
    } else this.pending = { id, profile, outfit };
    this.ready();
  }
  leave() { if (this.inner) this.inner.leave(); this.pending = null; }
  setProfile(profile, outfit) { if (this.inner) this.inner.setProfile(profile, outfit, haloValue()); }
  setPose(x, z, ry) { if (this.inner) this.inner.setPose(x, z, ry); }
  chat(text) { return this.inner ? this.inner.chat(text) : null; }
  push(id, room) { return this.inner ? this.inner.push(id, room) : null; }
  get online() { return this.inner ? this.inner.online : 1; }
}

/* a friendly boop: they bounce out of the room and wake up somewhere quieter */
function pushAway(peerId) {
  if (!peerId || !space3d) return;
  const room = quietRoomOtherThan(state.spaceId);
  space3d.pushPeer(peerId);
  if (net) net.push(peerId, room);
  toast(`Boop! ${SPACE_META[room].name} is a quieter room — off they go.`, 4200);
}

/* the corner badge holds the last number it drew: the room's pose tick asks for
   this several times a second, and rewriting the same text made the badge blink.
   A number that only blips for a heartbeat (a peer joining and dropping again) is
   left alone until it has settled, so the badge never flickers. */
let onlineShown = 1;
let onlinePending = 0;
let onlineTimer = 0;
function paintOnline(el, count) {
  onlineShown = count;
  if (el.textContent !== `Online: ${count}`) el.textContent = `Online: ${count}`;
}
function setOnline(n) {
  const el = $("#room3d-online");
  if (!el) return;
  const count = Math.max(1, Math.round(Number(n) || 1));
  if (count === onlineShown) {          // back to the number already on screen
    clearTimeout(onlineTimer);
    onlineTimer = 0;
    onlinePending = 0;
    return;
  }
  if (count === onlinePending) return;  // already waiting to be shown
  onlinePending = count;
  clearTimeout(onlineTimer);
  onlineTimer = setTimeout(() => {
    onlineTimer = 0;
    onlinePending = 0;
    paintOnline(el, count);
  }, 1200);
}
let transportShown = "";
function setTransport(s) {
  document.body.dataset.transport = s;
  const el = $("#room3d-link");
  if (!el) return;
  const text = s === "relay" ? "live" : s === "local" ? "this browser" : "alone";
  if (text === transportShown && el.textContent === text) return;
  transportShown = text;
  el.textContent = text;
}

function refreshRoomHud() {
  const meta = current();
  $("#room3d-name").textContent = meta.name;
  $("#room3d-hz").textContent = meta.sub;
  $("#room3d-nick").textContent = state.profile.nick;
  $("#room3d-hint").textContent = meta.place
    ? `Joystick or tap the ground to walk · drag to look · ${meta.place} stands in this room`
    : "Joystick or tap the ground to walk · drag to look · touch a pillar, a warden or a shopkeeper";
  setOnline(net && net.inner ? net.inner.online : 1);
  placeBeacons();
}

/* the teleport bar sits just under the toolbar. On a narrow phone the tools wrap
   onto a second row (Shop · Levels / name · Places), so a fixed top left the bar
   on top of the Places button and swallowed its taps. Measure the toolbar instead. */
function placeBeacons() {
  const top = $(".room3d-top");
  const bar = $("#room3d-beacons");
  if (!top || !bar || !bar.offsetParent) return;
  watchToolbar(top);
  const y = top.getBoundingClientRect().bottom + 4;
  bar.style.top = Math.round(y) + "px";
  placeOwnerBadge();
}

/* the toolbar can grow after we measured it (the Push button appears, the title
   wraps): follow its real height instead of assuming one */
let topObserver = null;
function watchToolbar(top) {
  if (topObserver || typeof ResizeObserver !== "function") return;
  topObserver = new ResizeObserver(() => {
    const t = $(".room3d-top");
    const bar = $("#room3d-beacons");
    if (!t || !bar || !bar.offsetParent) return;
    bar.style.top = Math.round(t.getBoundingClientRect().bottom + 4) + "px";
    placeOwnerBadge();
  });
  topObserver.observe(top);
}
window.addEventListener("resize", () => placeBeacons());
window.addEventListener("orientationchange", () => setTimeout(placeBeacons, 240));

/* the little joystick: drag it to walk, and a tap on the ground still walks there
   too. Any deflection clears a tapped destination and takes over.

   A phone is not a desktop. Three things used to leave the pad dead under the
   thumb, so it is fed by both input families now:
   - pointer events alone. Android WebView and some older Android browsers end the
     pointer stream with a pointercancel as soon as the finger moves, and a
     pointerleave from an ordinary slide off the little pad used to reset the stick
     mid-walk. Touch events (non-passive, preventDefault) keep the gesture alive,
     and leaving the pad is no longer a release.
   - a tap with no drag. Pressing the pad and letting go without travelling used to
     leave the stick at zero, which reads as "the joystick does nothing". A quick
     tap on the rim now steps that way for a moment.
   - waking up. A hand on the pad wakes the character even before the thumb moves,
     so a lying or sleeping character gets up and walks instead of ignoring input. */
function bindJoystick() {
  const el = $("#room3d-stick"), knob = $("#room3d-knob");
  if (!el || !knob) return;
  let owner = null;          // the pointer/touch id that owns the pad
  let kind = null;           // "pointer" | "touch"
  let cx = 0, cy = 0, rad = 40;
  let downAt = 0, nx = 0, ny = 0;
  let hold = 0;              // the little step a tap leaves behind
  window.__stickLog = window.__stickLog || [];
  const log = (name, e) => {
    if (window.__stickLog.length < 120) {
      const t = e && e.changedTouches && e.changedTouches.length ? "touch" + e.changedTouches[0].identifier : "";
      window.__stickLog.push(name + (t || (e && e.pointerId != null ? ":" + e.pointerType + e.pointerId : "")));
    }
  };
  ["pointerdown", "pointermove", "pointerup", "pointercancel", "pointerleave", "pointerout",
   "lostpointercapture", "touchstart", "touchmove", "touchend", "touchcancel"].forEach((n) =>
    el.addEventListener(n, (e) => log(n, e), { passive: true }));

  const centre = () => {
    const b = el.getBoundingClientRect();
    cx = b.left + b.width / 2;
    cy = b.top + b.height / 2;
    rad = Math.max(18, b.width / 2 - 14);
  };
  const paint = (x, y) => {
    knob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    nx = x / rad;
    ny = y / rad;
    if (space3d) space3d.setStick(nx, ny);
  };
  const push = (x, y) => {
    const d = Math.hypot(x, y) || 1;
    const k = d > rad ? rad / d : 1;
    paint(x * k, y * k);
  };
  const rest = () => {
    knob.style.transform = "translate(0, 0)";
    nx = ny = 0;
    el.classList.remove("on");
    if (space3d) space3d.setStick(0, 0);
  };
  const clearHold = () => { if (hold) { clearTimeout(hold); hold = 0; } };

  const begin = (x, y) => {
    clearHold();
    centre();
    downAt = performance.now();
    el.classList.add("on");
    if (space3d) space3d.noteInput();   // a hand on the pad is a person who wants to walk
    push(x - cx, y - cy);
  };
  const end = (quick) => {
    const held = performance.now() - downAt;
    if (quick && held < 300 && Math.hypot(nx, ny) > 0.28) {
      /* a tap on the rim: take a short step that way, so a press alone is never
         answered with nothing */
      const x = nx, y = ny;
      if (space3d) space3d.setStick(x, y);
      hold = setTimeout(() => { hold = 0; rest(); }, 460);
      return;
    }
    rest();
  };
  const forget = () => { owner = null; kind = null; };

  /* pointer path */
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (owner !== null) return;                 // one thumb owns the pad
    owner = e.pointerId;
    kind = "pointer";
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    begin(e.clientX, e.clientY);
    e.preventDefault();
    e.stopPropagation();
  }, { passive: false });
  el.addEventListener("pointermove", (e) => {
    if (kind !== "pointer" || owner !== e.pointerId) return;
    push(e.clientX - cx, e.clientY - cy);
    e.preventDefault();
    e.stopPropagation();
  }, { passive: false });
  el.addEventListener("pointerup", (e) => {
    if (kind !== "pointer" || owner !== e.pointerId) return;
    forget();
    end(true);
  });
  el.addEventListener("pointercancel", (e) => {
    if (kind !== "pointer" || owner !== e.pointerId) return;
    forget();
    end(false);
  });
  el.addEventListener("lostpointercapture", (e) => {
    if (kind === "pointer" && owner === e.pointerId) { forget(); end(false); }
  });

  /* touch path: the one that still works when a browser cancels the pointer
     stream half way through the drag */
  const touchOf = (list, id) => {
    for (let i = 0; i < list.length; i += 1) if (list[i].identifier === id) return list[i];
    return null;
  };
  el.addEventListener("touchstart", (e) => {
    if (!e.changedTouches.length) return;
    const t = e.changedTouches[0];
    if (kind === "touch") return;                     // this gesture is already ours
    if (kind === "pointer") {
      /* the same finger, now with touch events: a WebView can cancel the pointer
         stream mid-drag, and touch is the stream that keeps coming, so it takes
         over without interrupting the walk */
      owner = t.identifier;
      kind = "touch";
      push(t.clientX - cx, t.clientY - cy);
    } else {
      owner = t.identifier;
      kind = "touch";
      begin(t.clientX, t.clientY);
    }
    e.preventDefault();
    e.stopPropagation();
  }, { passive: false });
  el.addEventListener("touchmove", (e) => {
    if (kind !== "touch") return;
    const t = touchOf(e.changedTouches, owner) || touchOf(e.touches, owner);
    if (!t) return;
    push(t.clientX - cx, t.clientY - cy);
    e.preventDefault();
    e.stopPropagation();
  }, { passive: false });
  const touchEnd = (e) => {
    if (kind !== "touch" || !touchOf(e.changedTouches, owner)) return;
    forget();
    end(e.type === "touchend");
  };
  el.addEventListener("touchend", touchEnd);
  el.addEventListener("touchcancel", touchEnd);
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}

function releaseJoystick() {
  const knob = $("#room3d-knob");
  if (knob) knob.style.transform = "translate(0, 0)";
  const el = $("#room3d-stick");
  if (el) el.classList.remove("on");
  if (space3d) space3d.setStick(0, 0);
}

async function travelTo(dest) {
  if (traveling || !SPACE_META[dest]) return;
  traveling = true;
  releaseJoystick();
  const fade = $("#room3d-fade");
  fade.classList.add("on");
  await new Promise((r) => setTimeout(r, 420));
  state.spaceId = dest;
  try { localStorage.setItem("healu.space", dest); } catch (e) { /* ignore */ }
  paintSpace();
  space3d.travelTo(dest);
  refreshRoomHud();
  if (net) { net.inner && net.inner.join(dest); }
  switchToSpace(dest, { fadeMs: 1100 });
  addChat("Healu", `You walked into ${SPACE_META[dest].name}.`, false, true);
  setTimeout(() => fade.classList.remove("on"), 260);
  setTimeout(() => { traveling = false; }, 900);
}

/* guide dialog: destination + shop */
function dialogOpen() {
  return Array.from(document.querySelectorAll("dialog")).some((d) => d.open);
}

function openGuide(dest) {
  if (dialogOpen()) return;
  const dlg = $("#guide-dialog");
  const meta = SPACE_META[dest];
  $("#guide-name").textContent = meta.name;
  $("#guide-line").textContent = meta.line;
  $("#guide-sub").textContent = meta.sub;
  $("#guide-travel").onclick = () => {
    dlg.close();
    travelTo(dest);
  };
  $("#guide-shop").onclick = () => { dlg.close(); openShop("shop"); };
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

/* the shopkeeper by every door: the shop and the way out of the room */
function openKeeper(building) {
  if (dialogOpen()) return;
  const dlg = $("#keeper-dialog");
  const meta = current();
  const name = (building && building.name) || meta.name;
  $("#keeper-name").textContent = name;
  $("#keeper-sub").textContent = `${meta.name} · cozy shop & teleports`;
  $("#keeper-line").textContent = `The keeper of ${name} keeps blankets, pillows and nightwear, and knows every cloud in ${meta.name}.`;
  $("#keeper-shop").onclick = () => { dlg.close(); openShop("shop"); };
  $("#keeper-travel").onclick = () => { dlg.close(); openMap(); };
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

/* the officer of the cloud posts: the way on, the map, the shop */
function openWarden() {
  if (dialogOpen()) return;
  const dlg = $("#portal-dialog");
  const meta = current();
  const n = space3d ? space3d.portals.length : 10;
  $("#portal-name").textContent = "Cloud posts";
  $("#portal-sub").textContent = `${meta.name} · ${n} pillars here · 20 places`;
  $("#portal-line").textContent = `${n} cloud-and-fire pillars stand in ${meta.name} today — ten of the nineteen other places, drawn fresh each visit. Step into one, or I will open the map for you.`;
  $("#portal-shop").onclick = () => { dlg.close(); openShop("shop"); };
  $("#portal-map").onclick = () => { dlg.close(); openMap(); };
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

/* ------------------------------------------------------------ map
   One list of the twenty places, each with the K-Pop Demon Hunters landmark
   that lives inside it. The dialog is looked up inside the renderer itself:
   the card handler used to close a `dlg` that only existed in openMap(). */
function openMap() {
  const dlg = $("#map-dialog");
  /* the map is opened from the shop and from the keeper too: close whatever is
     in the way first, so the map never stacks behind an open dialog */
  $$("dialog").forEach((d) => { if (d !== dlg && d.open) d.close(); });
  renderMapGrid();
  if (dlg.open) return;
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  const inner = dlg.querySelector(".modal-inner");
  if (inner) inner.scrollTop = 0;
}

function renderMapGrid() {
  const grid = $("#map-grid");
  const dlg = $("#map-dialog");
  grid.innerHTML = "";
  SPACE_ORDER.forEach((id) => {
    const i = SPACE_ORDER.indexOf(id);
    const meta = SPACE_META[id];
    const look = LOOK[id];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "map-card" + (id === state.spaceId ? " on" : "");
    b.dataset.id = id;
    b.style.setProperty("--c1", look.sky[1]);
    b.style.setProperty("--c2", look.glow);
    b.innerHTML = `<span class="map-art"></span><span class="map-num">${String(i + 1).padStart(2, "0")}</span>
      <span class="map-name">${meta.name}</span><span class="map-hz">${meta.hz}</span>` +
      (meta.place ? `<span class="map-place">${meta.place}</span>` : "");
    b.addEventListener("click", () => {
      dlg.close();
      if (state.inRoom) travelTo(id);
      else { setSpace(id); enterRoom(id); }
    });
    grid.appendChild(b);
  });
}

/* ------------------------------------------------------------ timer */
function setTimer(minutes) {
  clearTimer(true);
  if (minutes === 0) {
    state.timerMin = 0;
    state.timerEnd = null;
    $$("#timer-chips .chip").forEach((c) => c.classList.toggle("active", c.dataset.min === "0"));
    toast("All night — the sound keeps going until you stop it.");
    updateTimerUI();
    return;
  }
  state.timerMin = minutes;
  state.timerEnd = Date.now() + minutes * 60000;
  $$("#timer-chips .chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.min) === minutes));
  if (!audio.playing) playSpace(state.spaceId);
  timerInterval = setInterval(tickTimer, 1000);
  tickTimer();
  toast(minutes >= 60
    ? `Sleep timer set for ${minutes / 60 === 1 ? "1 hour" : minutes / 60 + " hours"}. It fades out gently.`
    : `Sleep timer set for ${minutes} minutes. It fades out gently.`);
}

function clearTimer(silent) {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  state.timerMin = state.timerEnd = null;
  $$("#timer-chips .chip").forEach((c) => c.classList.remove("active"));
  updateTimerUI();
  if (!silent) toast("Sleep timer off.");
}

function tickTimer() {
  if (!state.timerEnd) { updateTimerUI(); return; }
  const left = (state.timerEnd - Date.now()) / 1000;
  if (left <= 0) {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    state.timerEnd = null; state.timerMin = null;
    $$("#timer-chips .chip").forEach((c) => c.classList.remove("active"));
    const ctx = audio.ctx;
    if (ctx) {
      const t0 = ctx.currentTime;
      for (const stem of STEMS) {
        const g = audio.gains[stem];
        g.gain.cancelScheduledValues(t0);
        g.gain.setValueAtTime(g.gain.value, t0);
        g.gain.linearRampToValueAtTime(0, t0 + 20);
      }
      setTimeout(() => { stopSources(10); audio.playing = false; setPlayingUI(false); }, 20500);
    }
    setNowLabel("Fading out");
    gainNight("timer");
    updateTimerUI();
    return;
  }
  updateTimerUI(left);
}

function updateTimerUI(left) {
  const el = $("#now-timer");
  if (state.timerEnd) {
    const l = left != null ? left : (state.timerEnd - Date.now()) / 1000;
    el.textContent = `${fmt(l)} left · fades out`;
  } else if (state.timerMin === 0) {
    el.textContent = "Playing all night";
  } else {
    el.textContent = "";
  }
  $("#timer-jump").classList.toggle("active", !!state.timerEnd);
}

/* ------------------------------------------------------------ playing UI */
function setPlayingUI(on) {
  if (on && !audio.playing2) playSince = Date.now();
  if (!on) playSince = 0;
  document.body.classList.toggle("playing", on);
  const btn = $("#play-btn");
  btn.setAttribute("aria-label", (on ? "Pause " : "Play ") + current().name);
  $("#now-label").textContent = on ? "Now playing" : "Ready when you are";
  const roomBtn = $("#room3d-play");
  if (roomBtn) {
    roomBtn.classList.toggle("on", on);
    roomBtn.setAttribute("aria-label", on ? "Pause" : "Play");
  }
  updateMediaSession();
  if (on) armIdle(); else resetIdle();
}

/* if the room has been playing undisturbed for a while, tonight counts */
setInterval(() => {
  if (!audio.playing || !playSince) return;
  const mins = (Date.now() - playSince) / 60000;
  if (mins >= 20 && Date.now() - lastNightCheck > 60000) {
    lastNightCheck = Date.now();
    gainNight("continuous");
  }
}, 60000);

/* ------------------------------------------------------------ media session */
function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const space = current();
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: space.name,
      artist: "Healu Sleep",
      album: "Twenty quiet places",
      artwork: [
        { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }
      ]
    });
    navigator.mediaSession.playbackState = audio.playing ? "playing" : "paused";
  } catch (e) { /* ignore */ }
}

if ("mediaSession" in navigator) {
  const handlers = {
    play: () => { if (!audio.playing) playSpace(state.spaceId); },
    pause: () => { if (audio.playing) pauseAudio(); },
    stop: () => { pauseAudio(200); clearTimer(true); },
    nexttrack: () => stepSpace(1),
    previoustrack: () => stepSpace(-1)
  };
  for (const [action, fn] of Object.entries(handlers)) {
    try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) { /* ignore */ }
  }
}

function stepSpace(dir) {
  const i = SPACE_ORDER.indexOf(state.spaceId);
  const next = SPACE_ORDER[(i + dir + SPACE_ORDER.length) % SPACE_ORDER.length];
  if (state.inRoom) travelTo(next);
  else { setSpace(next); }
}

/* ------------------------------------------------------------ idle dim */
let idleTimer = null;
function armIdle() {
  resetIdle();
  idleTimer = setTimeout(() => {
    if (audio.playing && !state.inRoom) document.body.classList.add("dim");
  }, 15000);
}
function resetIdle() {
  document.body.classList.remove("dim");
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
}
["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) =>
  window.addEventListener(ev, () => { if (audio.playing) armIdle(); else resetIdle(); }, { passive: true })
);

/* ------------------------------------------------------------ events */
function bindUI() {
  $("#play-btn").addEventListener("click", () => {
    audio.playing ? pauseAudio() : playSpace(state.spaceId);
  });
  $("#enter-3d").addEventListener("click", () => enterRoom(state.spaceId));
  $("#shop-jump").addEventListener("click", () => openShop("shop"));
  $("#room3d-shop").addEventListener("click", () => openShop("shop"));
  $("#room3d-push").addEventListener("click", () => {
    const id = $("#room3d-push").dataset.peer;
    if (id) pushAway(id);
  });
  $("#map-btn").addEventListener("click", openMap);
  $("#mixer-jump").addEventListener("click", () => $("#layers").scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#timer-jump").addEventListener("click", () => $("#timer").scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#about-btn").addEventListener("click", () => {
    const d = $("#about-dialog");
    d.showModal ? d.showModal() : d.setAttribute("open", "");
  });
  $("#about-close").addEventListener("click", () => $("#about-dialog").close());

  /* Support: the Play app stays inside Google Play billing (see openSupportDialog);
     every other surface follows the link to Healu Sleep's own support page. */
  const supportBtn = $("#top-support");
  if (supportBtn) {
    supportBtn.addEventListener("click", (e) => {
      if (!inPlayApp()) return; // a browser: let the link open the web support page
      e.preventDefault();
      openSupportDialog();
    });
  }
  const supportClose = $("#support-close");
  if (supportClose) supportClose.addEventListener("click", closeSupportDialog);
  const supportShop = $("#support-shop");
  if (supportShop) supportShop.addEventListener("click", () => { closeSupportDialog(); openShop("shop"); });
  $$("#support-amounts [data-support]").forEach((b) => {
    b.addEventListener("click", () => buySupport(b.dataset.support));
  });
  const supportDlg = $("#support-dialog");
  if (supportDlg) supportDlg.addEventListener("click", (e) => { if (e.target === supportDlg) closeSupportDialog(); });

  $("#profile-btn").addEventListener("click", () => openProfile(false));
  $("#profile-continue").addEventListener("click", () => {
    commitProfile();
    $("#profile-dialog").close();
  });
  $("#profile-skip").addEventListener("click", () => $("#profile-dialog").close());
  $$("#profile-gender .seg").forEach((el) => el.addEventListener("click", () => {
    profileDraft.gender = el.dataset.gender;
    renderProfileChoices();
  }));
  $("#profile-dialog").addEventListener("close", () => {
    previewTags = [];
    applyOutfit();
    if (preview3d) preview3d.stop();
  });

  $("#shop-close").addEventListener("click", () => $("#shop-dialog").close());
  $$("#shop-tabs .tab").forEach((t) => t.addEventListener("click", () => setShopTab(t.dataset.tab)));
  $("#play-close").addEventListener("click", () => $("#play-dialog").close());
  $("#shop-map").addEventListener("click", () => { $("#shop-dialog").close(); openMap(); });
  $("#map-close").addEventListener("click", () => $("#map-dialog").close());
  $("#guide-close").addEventListener("click", () => $("#guide-dialog").close());
  $("#keeper-close").addEventListener("click", () => $("#keeper-dialog").close());
  $("#portal-close").addEventListener("click", () => $("#portal-dialog").close());

  // room hud
  $("#room3d-exit").addEventListener("click", leaveRoom);
  bindJoystick();
  $("#room3d-map").addEventListener("click", openMap);
  $("#room3d-profile").addEventListener("click", () => openProfile(false));
  $("#room3d-play").addEventListener("click", () => { audio.playing ? pauseAudio() : playSpace(state.spaceId); });
  $("#room3d-sound").addEventListener("click", () => {
    const sheet = $("#sound-sheet");
    sheet.hidden = !sheet.hidden;
  });
  $("#chat-toggle").addEventListener("click", () => {
    const panel = $("#chat");
    panel.classList.toggle("collapsed");
    const b = $("#chat-badge"); if (b) b.hidden = true;
  });
  $("#chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#chat-input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    addChat(state.profile.nick, text, true);
    if (space3d) space3d.showBubble("self", text);
    if (net) net.chat(text);
  });

  STEMS.forEach((stem) => {
    const input = $("#mix-" + stem);
    const out = $("#val-" + stem);
    const roomInput = $("#room-mix-" + stem);
    const sync = (v) => {
      const val = Math.round(Number(v));
      audio.mix[stem] = val / 100;
      out.textContent = Math.round(val) + "%";
      input.value = String(val);
      input.style.setProperty("--fill", val + "%");
      if (roomInput) { roomInput.value = String(val); roomInput.style.setProperty("--fill", val + "%"); }
      setLayerGain(stem, val / 100);
      saveMix();
    };
    input.addEventListener("input", () => sync(input.value));
    if (roomInput) roomInput.addEventListener("input", () => sync(roomInput.value));
    sync(audio.mix[stem] * 100);
  });

  const vol = $("#room-volume");
  vol.addEventListener("input", () => setVolume(Number(vol.value) / 100));

  $$("#timer-chips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const min = Number(chip.dataset.min);
      if (chip.classList.contains("active")) clearTimer(false);
      else setTimer(min);
    });
  });

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || state.inRoom) return;
    if (e.code === "Space") { e.preventDefault(); audio.playing ? pauseAudio() : playSpace(state.spaceId); }
    else if (e.key === "ArrowRight") stepSpace(1);
    else if (e.key === "ArrowLeft") stepSpace(-1);
  });

  document.addEventListener("visibilitychange", () => { if (!document.hidden) tickTimer(); });
  const installPill = $("#install-btn");
  const sharePill = $("#share-btn");
  if (installPill) installPill.addEventListener("click", () => requestInstall());
  if (sharePill) sharePill.addEventListener("click", () => shareApp());
  $("#install-card").addEventListener("click", () => requestInstall());
  $("#share-card").addEventListener("click", () => shareApp());
  const topShare = $("#top-share");
  if (topShare) topShare.addEventListener("click", () => shareApp(topShare));
  $("#install-close").addEventListener("click", closeInstallHint);
  $("#install-copy").addEventListener("click", () => copyShareLink("Link copied — paste it into Safari's address bar."));
  const installDlg = $("#install-dialog");
  installDlg.addEventListener("click", (e) => { if (e.target === installDlg) closeInstallHint(); });
  const here = platform();
  if (installPill) installPill.hidden = here.standalone || here.nativeApp;
  // the big install card only makes sense in a browser — the Android app is already installed
  if (here.nativeApp) $("#install-card").hidden = true;
  markInstalled(here.standalone);
}

function saveMix() {
  try { localStorage.setItem("healu.mix", JSON.stringify(audio.mix)); } catch (e) { /* ignore */ }
}

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
});
window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  const b = $("#install-btn"); if (b) b.hidden = true;
  markInstalled(true);
  toast("Healu Sleep is on your Home screen now.");
});

/* ------------------------------------------------------------ install & share
   Chrome hands over a prompt; iPhone Safari and every in-app browser never will,
   so there the Install button teaches the two taps that do exist. */
const APP_URL = "https://zlbu.github.io/healu-sleep/";
const APP_TITLE = "Healu Sleep";
const APP_TEXT = "Turn it on and fall asleep — sleep frequencies for a restless night, a 3D room of quiet places, and sound that keeps playing with the screen off.";
const GLYPH_SHARE = '<span class="glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 14.5V4.2m0 0 3.2 3.2M12 4.2 8.8 7.4M6.4 11.2v7.1c0 .9.7 1.6 1.6 1.6h8c.9 0 1.6-.7 1.6-1.6v-7.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const GLYPH_MENU = '<span class="glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="5.4" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="18.6" r="1.5" fill="currentColor"/></svg></span>';

function platform() {
  const ua = navigator.userAgent || "";
  const iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeapp|Snapchat|Twitter/i.test(ua);
  const otherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const android = /Android/i.test(ua);
  let standalone = false;
  try {
    standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  } catch (e) { /* ignore */ }
  const nativeApp = !!(window.HealuNative && window.HealuNative.postState);
  return { ua, iOS, inApp, otherIOSBrowser, android, standalone, nativeApp };
}

async function requestInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice.catch(() => null);
    deferredPrompt = null;
    if (choice && choice.outcome === "accepted") {
      const b = $("#install-btn"); if (b) b.hidden = true;
      markInstalled(true);
    }
    return;
  }
  openInstallHint();
}

/* the top card answers on its own: once the app sits on the Home screen the
   title says so instead of asking again */
function markInstalled(on) {
  const card = $("#install-card");
  if (!card) return;
  card.classList.toggle("is-installed", !!on);
  const title = $("#install-card-title");
  const sub = $("#install-card-sub");
  if (title) title.textContent = on ? "Installed on Home Screen" : "Add to Home Screen";
  if (sub) {
    sub.textContent = on
      ? "You are in the app — it opens full screen, no address bar"
      : "Opens full screen like an app, no address bar";
  }
}

function openInstallHint() {
  const p = platform();
  const title = $("#install-title");
  const lead = $("#install-lead");
  const steps = $("#install-steps");
  const note = $("#install-note");
  const copy = $("#install-copy");
  let t = "Add Healu Sleep to your Home screen";
  let l = "Safari keeps this on your phone as an app — full screen, no address bar, and your room opens straight away.";
  let s = [];
  let n = "Open it from the new icon on your Home screen — that copy runs full screen and keeps the sound going with the screen off.";
  let showCopy = false;

  if (p.standalone) {
    t = "Healu Sleep is already on your Home screen";
    l = "You are reading this inside the installed app — no address bar, and the sound keeps going with the screen off.";
    n = "";
  } else if (p.inApp) {
    t = "Open this page in Safari first";
    l = "You are inside another app's browser (KakaoTalk, Instagram, Facebook…). On iPhone only Safari can put Healu Sleep on the Home screen, so open this page there first.";
    s = [
      `Tap ${GLYPH_MENU} or the share icon at the top of this screen.`,
      "Tap <b>Open in Safari</b>.",
      `In Safari, tap ${GLYPH_SHARE} → <b>Add to Home Screen</b> → <b>Add</b>.`,
    ];
    n = "Nothing on the next screen? Copy the link below and paste it into Safari's address bar.";
    showCopy = true;
  } else if (p.iOS && !p.otherIOSBrowser) {
    s = [
      `Tap the Share button at the bottom of Safari ${GLYPH_SHARE}.`,
      "Scroll down and tap <b>Add to Home Screen</b>.",
      "Tap <b>Add</b> at the top right.",
    ];
    showCopy = true;
  } else if (p.iOS) {
    t = "Open Healu Sleep in Safari";
    l = "This is an iPhone browser other than Safari, and only Safari can add apps to the Home screen.";
    s = [
      "Copy the link below.",
      "Open <b>Safari</b> and paste it into the address bar.",
      `Tap ${GLYPH_SHARE} → <b>Add to Home Screen</b> → <b>Add</b>.`,
    ];
    n = "";
    showCopy = true;
  } else if (p.android) {
    l = "Chrome keeps this on your phone as an app — full screen, no address bar.";
    s = [
      `Tap the ${GLYPH_MENU} menu at the top right of Chrome.`,
      "Tap <b>Add to Home screen</b> (or <b>Install app</b>).",
      "Tap <b>Add</b> / <b>Install</b>.",
    ];
    showCopy = true;
  } else {
    l = "In Chrome or Edge, use the install icon at the right end of the address bar — Healu Sleep then opens like an app, full screen.";
    s = [
      "Look for the install icon at the right end of the address bar.",
      "Click <b>Install</b>.",
    ];
    n = "On Safari for Mac: File → Add to Dock.";
    showCopy = true;
  }

  title.textContent = t;
  lead.textContent = l;
  steps.innerHTML = s.map((x) => `<li>${x}</li>`).join("");
  steps.hidden = s.length === 0;
  note.textContent = n;
  note.hidden = !n;
  copy.hidden = !showCopy;
  const dlg = $("#install-dialog");
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}

function closeInstallHint() {
  const dlg = $("#install-dialog");
  if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
}

async function shareApp(trigger) {
  const data = { title: APP_TITLE, text: APP_TEXT, url: APP_URL };
  if (navigator.share) {
    try {
      await navigator.share(data);
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  const ok = await copyShareLink("Link copied — paste it anywhere you like.");
  const card = trigger || $("#share-card");
  if (ok && card) {
    card.classList.add("is-copied");
    setTimeout(() => card.classList.remove("is-copied"), 2600);
  }
}

async function copyShareLink(message) {
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(APP_URL);
      ok = true;
    }
  } catch (err) { ok = false; }
  if (!ok) {
    const ta = document.createElement("textarea");
    ta.value = APP_URL;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    ta.remove();
  }
  toast(ok ? message : `Copy is blocked here — the link is ${APP_URL}`, ok ? 4200 : 7000);
  return ok;
}

/* ------------------------------------------------------------ native bridge */
const isNative = !!(window.HealuNative && window.HealuNative.postState);
if (isNative) document.documentElement.classList.add("native");

window.HealuNativeReceive = {
  play() { if (!audio.playing) playSpace(state.spaceId); },
  pause() { if (audio.playing) pauseAudio(220); },
  toggle() { audio.playing ? pauseAudio() : playSpace(state.spaceId); },
  next() { stepSpace(1); },
  prev() { stepSpace(-1); },
  stop() { pauseAudio(180); clearTimer(true); },
  setTimer(min) { setTimer(Number(min) || 0); }
};

function notifyNative() {
  if (!isNative) return;
  try { window.HealuNative.postState(current().name, current().sub, audio.playing); } catch (e) { /* ignore */ }
}

/* ------------------------------------------------------------ boot */
let backdrop = null;

function boot() {
  state.hasProfile = !state.profile.firstRun;
  try {
    const saved = localStorage.getItem("healu.space");
    if (saved && SPACE_META[saved]) state.spaceId = saved;
    const mix = JSON.parse(localStorage.getItem("healu.mix") || "null");
    if (mix) for (const s of STEMS) if (typeof mix[s] === "number") audio.mix[s] = clamp(mix[s], 0, 1);
  } catch (e) { /* ignore */ }

  backdrop = new Backdrop($("#scene"));
  buildRail();
  bindUI();
  paintSpace();
  paintProfileChip();
  paintHalo();
  setPlayingUI(false);
  updateTimerUI();
  document.body.classList.add("ready");

  (function frame(now) {
    backdrop.draw(now);
    requestAnimationFrame(frame);
  })(performance.now());

  initOwner({
    space3d: { debug: () => (space3d ? space3d.debug() : null), get fps() { return space3d ? space3d.fps : 0; } },
    net: {
      online: () => (net && net.inner ? net.inner.online : 1),
      status: () => (net && net.inner ? net.inner.status() : { transport: "solo", broker: "—", peers: 0 })
    },
    audio: {
      state: () => ({
        ctx: audio.ctx ? audio.ctx.state : null,
        rate: audio.ctx ? audio.ctx.sampleRate : null,
        playing: audio.playing,
        space: audio.space
      })
    },
    info: { owned: () => ownedSkus(), spaces: () => SPACE_ORDER }
  });
  ownerStats.visit();

  if (!state.hasProfile) {
    setTimeout(() => openProfile(true), 420);
  } else if (net === null) {
    /* nothing joins until a room is entered */
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      /* Register without the HTTP cache in the way, and move a page that is already
         open onto the new build the moment it takes over: a phone that keeps an old
         page alive must not keep walking around in old code. */
      const hadController = !!navigator.serviceWorker.controller;
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || reloading) return;
        reloading = true;
        location.reload();
      });
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
        const refresh = () => { try { reg.update(); } catch (e) { /* ignore */ } };
        refresh();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") refresh();
        });
        window.addEventListener("online", refresh);
      }).catch(() => { /* offline caching unavailable */ });
    });
  }

  // a small read-only surface used by the automated checks
  window.HealuSleep = {
    get state() {
      return { spaceId: state.spaceId, playing: audio.playing, timerEnd: state.timerEnd, inRoom: state.inRoom, profile: { ...state.profile } };
    },
    get layers() {
      return STEMS.map((s) => ({
        stem: s,
        playing: !!(audio.sources[s]),
        gain: audio.dynamic ? 0 : (audio.ctx ? +(audio.gains[s].gain.value.toFixed(3)) : 0),
        t: audio.playing ? (performance.now() - audio.startedAt) / 1000 : 0
      }));
    },
    get mix() { return { ...audio.mix }; },
    get room() { return space3d ? space3d.debug() : null; },
    get scene3d() { return space3d; },
    get preview() { return preview3d ? preview3d.info() : null; },
    get points() { return { ...points }; },
    get halo() { return haloValue(); },
    get online() { return net && net.inner ? net.inner.online : 1; },
    get seams() { return { ...audio.seams }; },
    get profile() { return { ...state.profile }; },
    get owned() { return ownedSkus(); },
    get outfit() { return currentFit(); },
    get equip() { return { ...equip }; },
    test: {
      openProfile: (first) => openProfile(!!first),
      setProfile: (nick, animal, gender) => {
        state.profile = { nick: nick || state.profile.nick, animal: animal || state.profile.animal, gender: gender || state.profile.gender, firstRun: false };
        saveProfile(); paintProfileChip();
        if (space3d && state.inRoom) {
          space3d.setProfile({ animal: state.profile.animal, gender: state.profile.gender });
          space3d.setNickname(state.profile.nick);
        }
        if (net) net.setProfile(state.profile, outfitMask());
      },
      enter: (id) => enterRoom(id || state.spaceId),
      leave: () => leaveRoom(),
      travel: (id) => travelTo(id),
      chat: (text) => {
        addChat(state.profile.nick, text, true);
        if (space3d) space3d.showBubble("self", text);
        if (net) net.chat(text);
      },
      online: () => (net && net.inner ? net.inner.online : 1),
      peers: () => (space3d ? space3d.debug().peers : []),
      guide: (dest) => openGuide(dest),
      keeper: (i = 0) => {
        if (!space3d) return null;
        const k = space3d.keepers[i];
        if (!k) return null;
        openKeeper(k.building);
        return k.building.name;
      },
      openShop: (tab) => openShop(tab || "shop"),
      halo: (n) => { points.total = Math.max(0, Math.round(Number(n) || 0)); savePoints(points); paintHalo(); return haloValue(); },
      level: (n) => { points.total = Math.max(0, Math.round(Number(n) || 0)); savePoints(points); paintHalo(); return haloValue(); },
      push: (id) => { pushAway(id); return quietRoomOtherThan(state.spaceId); },
      fakePeer: (id, x, z) => {
        if (!space3d) return null;
        space3d.movePeer(id, x, z, 0, "Boop Target", 0, { animal: "tiger", gender: "boy" }, 4);
        return id;
      },
      night: () => gainNight("test"),
      purchase: () => gainPurchase(),
      resetPoints: () => { resetPoints(points); paintHalo(); return haloValue(); },
      owner: (open) => { if (open !== false) openOwner(true); },
      nearPortal: (i = 0) => {
        if (!space3d) return null;
        const p = space3d.portals[i];
        if (!p) return null;
        space3d.teleportLock = 0;
        space3d.self.group.position.set(p.group.position.x + 1.0, 0, p.group.position.z + 1.0);
        return p.destId;
      },
      portalList: () => (space3d ? space3d.portals.map((p) => p.destId) : []),
      bedList: () => (space3d ? space3d.beds.map((b) => ({
        name: b.name, x: +b.x.toFixed(2), z: +b.z.toFixed(2), top: +b.top.toFixed(2), ry: +b.ry.toFixed(2)
      })) : []),
      surfaceList: () => (space3d ? space3d.surfaces.map((s) => ({
        kind: s.kind, name: s.name, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: +s.y.toFixed(2)
      })) : []),
      climbList: () => (space3d ? space3d.climbs.map((c) => ({ name: c.name, x: +c.x.toFixed(2), z: +c.z.toFixed(2), topY: c.topY })) : []),
      lie: (i = 0) => {
        if (!space3d) return null;
        const b = space3d.beds[i || 0];
        if (!b) return null;
        space3d.lieOn(b);
        return b.name;
      },
      mount: (i = 0) => {
        if (!space3d) return null;
        const s = space3d.surfaces[i || 0];
        if (!s) return null;
        space3d.self.group.position.set(s.x, 0, s.z);
        space3d.mountSurface(s);
        return { name: s.name, y: s.y };
      },
      climb: (i = 0) => {
        if (!space3d) return null;
        const c = space3d.climbs[i || 0];
        if (!c) return null;
        space3d.climbTo(c);
        return c.name;
      },
      warden: () => { openWarden(); return true; },
      stick: (x = 0, y = 0) => (space3d ? space3d.setStick(x, y) : false),
      stickState: () => (space3d ? { x: +space3d.stick.x.toFixed(2), y: +space3d.stick.y.toFixed(2), on: !!space3d.stickOn } : null),
      pos: () => (space3d && space3d.self ? {
        x: +space3d.self.group.position.x.toFixed(2), z: +space3d.self.group.position.z.toFixed(2),
        y: +space3d.playerY.toFixed(2), lying: !!space3d.lying, sleeping: !!space3d.selfSleeping
      } : null),
      advance: (s = 1) => (space3d ? space3d.advance(s) : 0),
      wardenAt: () => (space3d && space3d.wardens[0] ? { x: space3d.wardens[0].position.x, z: space3d.wardens[0].position.z } : null),
      floors: () => (space3d ? {
        surfaces: space3d.surfaces.length, platforms: space3d.platforms.length,
        ramps: space3d.ramps.length, climbs: space3d.climbs.length, beds: space3d.beds.length
      } : null),
      guideList: () => (space3d ? space3d.guides.map((g) => ({ dest: g.destId, label: g.label.material.map.image.width })) : []),
      transport: () => (net && net.inner ? net.inner.status() : null),
      face: (ry) => { if (space3d && space3d.self) space3d.self.group.rotation.y = Number(ry) || 0; },
      turnTo: (id) => {
        if (!space3d || !space3d.self) return null;
        const d = space3d.peerData.get(id);
        if (!d) return null;
        const me = space3d.self.group.position;
        space3d.vel.set(0, 0, 0);
        space3d.self.speed = 0;
        space3d.self.group.rotation.y = Math.atan2(d.x - me.x, d.z - me.z);
        return space3d.self.group.rotation.y;
      },
      stats: () => ownerStats.snapshot(),
      shop: () => openShop("shop"),
      buy: (sku) => buyItem(ALL_ITEMS.find((i) => i.sku === sku)),
      own: (sku) => { const list = markOwned(sku); const item = ALL_ITEMS.find((i) => i.sku === sku); if (item) wear(item.id); renderShop(); applyOutfit(); return list; },
      wear: (tags) => { previewTags = tags.slice(); applyOutfit(); renderShop(); },
      seamReport: () => audio.seams,
      async continuity(ms = 6000, stepMs = 80) {
        if (!audio.analyser) return [];
        const buf = new Float32Array(audio.analyser.fftSize);
        const out = [];
        const end = performance.now() + ms;
        while (performance.now() < end) {
          audio.analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          out.push({ t: +(performance.now() - audio.startedAt).toFixed(0), rms: +Math.sqrt(sum / buf.length).toFixed(5) });
          await new Promise((r) => setTimeout(r, stepMs));
        }
        return out;
      }
    }
  };
  notifyNative();
}

boot();
