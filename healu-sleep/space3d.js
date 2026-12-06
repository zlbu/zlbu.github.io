/* Healu Sleep — the walkable rooms, the character, the keepers, the guides and
   the cloud-and-fire pillars you travel through. Tap the ground to walk, drag
   to look around. */

import * as THREE from "./vendor/three.module.min.js";
import { buildSpace, SPACE_ORDER, SPACE_META, ARENA } from "./spaces.js";
import { GEO, lam, glow, mesh, glowTexture, cloudTexture, sprite, textSprite, rand, clamp } from "./props.js";
import { Avatar, maskToEquip, AVATAR_GEOMETRIES } from "./avatar.js";
import { Guard, NPC_GEOMETRIES } from "./npc.js";

const MAX_VISIBLE_PEERS = 10;
const MAX_BUBBLES = 4;
const BUBBLE_RANGE = 9.5;
/* ten cloud pillars at a time, drawn from the nineteen other places */
const PORTALS_PER_ROOM = 10;

const PORTAL_COLORS = {
  meditation: [0xFFC27A, 0xFFE6C4], desert: [0x9DC4FF, 0xDCEBFF],
  cathedral: [0xC79BE8, 0xF0D8FF], temple: [0x8FE3C8, 0xD8FFF2],
  chapel: [0xB9C4FF, 0xE6ECFF], ancient: [0xE8C07A, 0xFFF0CC],
  church: [0xB0C8FF, 0xE8F0FF], forest: [0x9FE0A8, 0xE8FFD8],
  playground: [0xFFB08A, 0xFFE0C0], meadow: [0xB8E89A, 0xF0FFD8],
  school: [0x9FC8E8, 0xE0F0FF], library: [0xE0B080, 0xFFE8C8],
  lake: [0x8FC8E8, 0xDCF0FF], bamboo: [0x9FD880, 0xE8FFD0],
  snow: [0xC8E0FF, 0xFFFFFF], observatory: [0x9FA8FF, 0xE0E4FF],
  cliff: [0x8FD8E0, 0xE0FFFF], rooftop: [0xFFC8A0, 0xFFE8D0],
  cherry: [0xFFB8D0, 0xFFE4EE], cafe: [0xE8B080, 0xFFE0C0]
};

/* ------------------------------------------------------------ textures */

let _colTex = null;
function columnTexture() {
  if (_colTex) return _colTex;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, "rgba(255,255,255,0.95)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grd.addColorStop(0.7, "rgba(255,255,255,0.16)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
  _colTex = new THREE.CanvasTexture(c);
  _colTex.colorSpace = THREE.SRGBColorSpace;
  return _colTex;
}

let _flameTex = null;
function flameTexture() {
  if (_flameTex) return _flameTex;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 128, 0, 0);
  grd.addColorStop(0, "rgba(255,255,255,0.0)");
  grd.addColorStop(0.18, "rgba(255,236,190,0.95)");
  grd.addColorStop(0.5, "rgba(255,168,70,0.6)");
  grd.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 64, 128);
  _flameTex = new THREE.CanvasTexture(c);
  _flameTex.colorSpace = THREE.SRGBColorSpace;
  return _flameTex;
}

/* ------------------------------------------------------------ the pillar
   Nineteen of these stand in every room, one for each other place, so each one
   is built as light as it can be: shared geometry, one additive light column,
   one ground ring, one glow, two flame sprites and the name. No point light and
   no particles of its own — the plaza's lamps light the way instead. */

const PORTAL_SLOTS = [[38.0, 0.0], [29.1, 24.4], [6.6, 37.4], [-19.0, 32.9], [-35.7, 13.0], [-35.7, -13.0], [-19.0, -32.9], [6.6, -37.4], [29.1, -24.4], [44.1, 34.5], [15.4, 53.8], [-19.2, 52.6], [-46.4, 31.3], [-56.0, -2.0], [-44.1, -34.5], [-15.4, -53.8], [19.2, -52.6], [46.4, -31.3], [56.0, 2.0]];

const _PGEO = {};
export const PORTAL_GEOMETRIES = [];
function portalGeo() {
  if (_PGEO.col) return _PGEO;
  _PGEO.col = new THREE.CylinderGeometry(1.15, 1.85, 26, 18, 1, true);
  _PGEO.ring = new THREE.TorusGeometry(2.15, 0.075, 6, 40);
  _PGEO.ring2 = new THREE.TorusGeometry(1.55, 0.035, 6, 32);
  PORTAL_GEOMETRIES.push(_PGEO.col, _PGEO.ring, _PGEO.ring2);
  return _PGEO;
}
const _labelTex = new Map();
function labelTexture(destId) {
  if (_labelTex.has(destId)) return _labelTex.get(destId);
  const meta = SPACE_META[destId];
  const sp = textSprite(meta.name, { size: 46, height: 1.15, color: "#FFF6E8" });
  const tex = sp.material.map;
  tex.userData = { shared: true };
  _labelTex.set(destId, tex);
  return tex;
}

class Portal {
  constructor(destId, position, onTravel) {
    this.destId = destId;
    this.onTravel = onTravel;
    this.group = new THREE.Group();
    this.group.position.copy(position);
    const [c1, c2] = PORTAL_COLORS[destId] || [0xffc27a, 0xffe6c4];
    this.c1 = c1; this.c2 = c2;
    const geo = portalGeo();

    this.ringA = new THREE.Mesh(geo.ring, glow(c1, 0.85));
    this.ringA.rotation.x = -Math.PI / 2;
    this.ringA.position.y = 0.09;
    this.group.add(this.ringA);
    this.ringB = new THREE.Mesh(geo.ring2, glow(c2, 0.55));
    this.ringB.rotation.x = -Math.PI / 2;
    this.ringB.position.y = 0.18;
    this.group.add(this.ringB);

    this.column = new THREE.Mesh(geo.col, new THREE.MeshBasicMaterial({
      map: columnTexture(), color: c2, transparent: true, opacity: 0.26,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    }));
    this.column.position.y = 13.0;
    this.group.add(this.column);

    this.halo = sprite(glowTexture(), c1, 0.3, 9.0);
    this.halo.position.y = 1.2;
    this.group.add(this.halo);

    this.flames = [];
    for (let i = 0; i < 2; i++) {
      const f = sprite(flameTexture(), i ? 0xff9a4a : 0xffd9a0, 0.55, 4.6);
      f.position.set(i ? 0.45 : -0.45, 2.2, 0);
      this.group.add(f);
      this.flames.push(f);
    }

    // the destination's name, high above the light
    const tex = labelTexture(destId);
    const img = tex.image;
    const h = 1.45;
    this.label = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false, fog: false
    }));
    this.label.scale.set(h * (img.width / img.height), h, 1);
    this.label.position.y = 19.4;
    this.label.renderOrder = 25;
    this.group.add(this.label);

    for (const h2 of [this.column, this.ringA, this.ringB, this.halo, this.label, ...this.flames]) {
      h2.userData.portal = this;
    }
    this.phase = Math.random() * 6.28;
  }

  get position() { return this.group.position; }

  /* one pulse for the whole ring of pillars, run from the room */
  update(t) {
    const k = 0.5 + 0.5 * Math.sin(t * 0.9 + this.phase);
    this.column.material.opacity = 0.18 + 0.12 * k;
    this.ringA.material.opacity = 0.55 + 0.3 * k;
    this.halo.material.opacity = 0.2 + 0.12 * k;
    for (let i = 0; i < this.flames.length; i++) {
      this.flames[i].position.y = 1.8 + Math.sin(t * 2.2 + i * 2 + this.phase) * 0.22;
      this.flames[i].material.opacity = 0.4 + 0.2 * Math.sin(t * 3.1 + i + this.phase);
    }
  }
}

/* ------------------------------------------------------------ people */

class Guide {
  constructor(destId, position, portal, seed = 0) {
    this.destId = destId;
    this.portal = portal;
    this.id = "guide-" + destId;
    const color = (PORTAL_COLORS[destId] || [0xffc27a])[0];
    const guard = new Guard({ kind: "guide", accent: color });
    guard.group.position.copy(position);
    guard.group.rotation.y = Math.atan2(portal.group.position.x - position.x, portal.group.position.z - position.z);
    this.avatar = guard;
    this.group = guard.group;
    this.group.traverse((o) => { o.userData.guide = this; });

    const meta = SPACE_META[destId];
    this.label = textSprite("→ " + meta.name, { size: 40, height: 0.36, color: "#FFF3E2", depth: true });
    this.label.position.set(0, 2.62, 0);
    this.group.add(this.label);
    this.sub = textSprite(meta.hz + " · on duty", { size: 26, height: 0.24, color: "#F0DCC2", weight: 400, depth: true });
    this.sub.position.set(0, 2.32, 0);
    this.group.add(this.sub);
    this.group.traverse((o) => { o.userData.guide = this; });

    this.bubble = null;
    this.bubbleUntil = 0;
    this.lastHint = -99;
  }

  get position() { return this.group.position; }

  showBubble(text, seconds, now) {
    if (this.bubble) this.group.remove(this.bubble);
    const b = textSprite(wrap(text, 28).join("\n"), {
      size: 34, height: 0.36, color: "#241f2b", bg: "rgba(255,249,238,0.95)", stroke: "rgba(255,255,255,0.7)"
    });
    b.position.set(0, 3.2, 0);
    this.group.add(b);
    this.bubble = b;
    this.bubbleUntil = now + seconds;
  }

  update(t, dt, now, playerPos) {
    this.avatar.update(dt, t, playerPos);
    const d = Math.hypot(playerPos.x - this.group.position.x, playerPos.z - this.group.position.z);
    if (d < 4.6 && now - this.lastHint > 24) {
      this.lastHint = now;
      const meta = SPACE_META[this.destId];
      this.showBubble(`${meta.name}. ${meta.line}`, 8, now);
    }
    if (this.bubble) {
      if (now > this.bubbleUntil) { this.group.remove(this.bubble); this.bubble = null; }
      else this.bubble.material.opacity = clamp((this.bubbleUntil - now) / 1.2, 0, 1);
    }
    this.label.material.opacity = d < 16 ? 1 : 0.72;
  }
}

/* the shopkeeper who stands by every building */
class Keeper {
  constructor(building, index, position, onShop, seed = 0) {
    this.building = building;
    this.index = index;
    this.id = "keeper-" + index;
    const guard = new Guard({ kind: "keeper", accent: index === 0 ? 0xffc79a : 0xe6c8f0 });
    guard.group.position.copy(position);
    guard.group.rotation.y = Math.PI;               // faces the room
    this.avatar = guard;
    this.group = guard.group;
    this.onShop = onShop;

    this.label = textSprite("Cozy shop", { size: 34, height: 0.32, color: "#FFF0DA", depth: true });
    this.label.position.set(0, 2.56, 0);
    this.group.add(this.label);
    this.sub = textSprite("keeper · " + building.name, { size: 24, height: 0.22, color: "#F0DCC2", weight: 400, depth: true });
    this.sub.position.set(0, 2.28, 0);
    this.group.add(this.sub);
    this.group.traverse((o) => { o.userData.keeper = this; });

    this.bubble = null;
    this.bubbleUntil = 0;
    this.lastHint = -99;
  }

  get position() { return this.group.position; }

  showBubble(text, seconds, now) {
    if (this.bubble) this.group.remove(this.bubble);
    const b = textSprite(wrap(text, 26).join("\n"), {
      size: 32, height: 0.34, color: "#241f2b", bg: "rgba(255,249,238,0.95)", stroke: "rgba(255,255,255,0.7)"
    });
    b.position.set(0, 3.0, 0);
    this.group.add(b);
    this.bubble = b;
    this.bubbleUntil = now + seconds;
  }

  update(t, dt, now, playerPos) {
    this.avatar.update(dt, t, playerPos);
    const d = Math.hypot(playerPos.x - this.group.position.x, playerPos.z - this.group.position.z);
    if (d < 3.4 && now - this.lastHint > 20) {
      this.lastHint = now;
      this.showBubble(`${this.building.name}. Blankets, pillows and a warm word.`, 7, now);
    }
    if (this.bubble) {
      if (now > this.bubbleUntil) { this.group.remove(this.bubble); this.bubble = null; }
      else this.bubble.material.opacity = clamp((this.bubbleUntil - now) / 1.2, 0, 1);
    }
    this.label.material.opacity = d < 14 ? 1 : 0.7;
  }
}

/* the officer of the cloud posts: the same royal guard, with a gold sash and a
   signpost, standing where the pillar ring begins. Tap him (or come close) for
   the way on, the map and the shop. */
class Warden {
  constructor(position, onOpen) {
    this.id = "warden";
    this.onOpen = onOpen;
    const guard = new Guard({ kind: "warden", accent: 0xffd27a });
    guard.group.position.copy(position);
    guard.group.rotation.y = Math.atan2(-position.x, -position.z);
    this.avatar = guard;
    this.group = guard.group;

    // a gold sash across the tunic, so he is not one of the shop guards
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.2, 16, 1, true, Math.PI * 0.15, Math.PI * 0.7),
      new THREE.MeshPhongMaterial({ color: 0xf0cf7a, shininess: 70, side: THREE.DoubleSide }));
    sash.position.y = 1.16;
    sash.rotation.z = 0.32;
    this.group.add(sash);

    this.label = textSprite("Cloud posts →", { size: 40, height: 0.36, color: "#FFF3E2", depth: true });
    this.label.position.set(0, 2.68, 0);
    this.group.add(this.label);
    this.sub = textSprite("travel · map · shop", { size: 26, height: 0.24, color: "#F6E6C4", weight: 400, depth: true });
    this.sub.position.set(0, 2.36, 0);
    this.group.add(this.sub);

    // a signpost beside him, its board turned toward the middle of the plaza
    const post = new THREE.Group();
    post.position.set(1.5, 0, -0.6);
    post.add(mesh(GEO.cyl, lam(0x4a3a28), 0, 1.15, 0, 0.09, 2.3, 0.09));
    const board = mesh(GEO.box, lam(0xf2e2c4), 0, 2.1, 0, 1.5, 0.44, 0.08);
    post.add(board);
    const arrow = textSprite("10 pillars · Where to?", { size: 26, height: 0.22, color: "#2a2118", weight: 600 });
    arrow.position.set(0, 2.1, 0.06);
    post.add(arrow);
    this.group.add(post);

    this.group.traverse((o) => { o.userData.warden = this; });
    this.bubble = null;
    this.bubbleUntil = 0;
    this.lastHint = -99;
  }

  get position() { return this.group.position; }

  showBubble(text, seconds, now) {
    if (this.bubble) this.group.remove(this.bubble);
    const b = textSprite(wrap(text, 28).join("\n"), {
      size: 34, height: 0.36, color: "#241f2b", bg: "rgba(255,249,238,0.95)", stroke: "rgba(255,255,255,0.7)"
    });
    b.position.set(0, 3.2, 0);
    this.group.add(b);
    this.bubble = b;
    this.bubbleUntil = now + seconds;
  }

  update(t, dt, now, playerPos) {
    this.avatar.update(dt, t, playerPos);
    const d = Math.hypot(playerPos.x - this.group.position.x, playerPos.z - this.group.position.z);
    if (d < 5.0 && now - this.lastHint > 22) {
      this.lastHint = now;
      this.showBubble("Ten cloud pillars stand in this room. Step into one, or let me open the map.", 8, now);
    }
    if (this.bubble) {
      if (now > this.bubbleUntil) { this.group.remove(this.bubble); this.bubble = null; }
      else this.bubble.material.opacity = clamp((this.bubbleUntil - now) / 1.2, 0, 1);
    }
    this.label.material.opacity = d < 20 ? 1 : 0.7;
  }
}

export function wrap(text, max) {
  const out = [];
  let line = "";
  for (const w of String(text).split(" ")) {
    if ((line + " " + w).trim().length > max) { out.push(line.trim()); line = w; }
    else line += " " + w;
  }
  if (line.trim()) out.push(line.trim());
  return out.slice(0, 4);
}

/* ------------------------------------------------------------ the room */

export class Space3D {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.container = opts.container;
    this.beaconsEl = opts.beaconsEl || null;
    this.onTravel = opts.onTravel || (() => {});
    this.onMove = opts.onMove || (() => {});
    this.onTalk = opts.onTalk || (() => {});
    this.onShop = opts.onShop || (() => {});
    this.onReady = opts.onReady || (() => {});
    this.onInsideChange = opts.onInsideChange || (() => {});

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.clock = new THREE.Clock();
    this.active = false;
    this.spaceId = null;
    this.world = null;
    this.portals = [];
    this.guides = [];
    this.keepers = [];
    this.avatars = new Map();
    this.peerData = new Map();
    this.lastVisiblePick = 0;
    this.updaters = [];
    this.input = { keys: new Set() };
    this.stick = { x: 0, y: 0 };
    this.stickOn = false;
    this.yaw = 0; this.pitch = 0.42; this.dist = 17.5; this.baseDist = 17.5;
    this.vel = new THREE.Vector3();
    this.moveTarget = null;
    this.moveQueue = null;
    this.stuck = 0;
    this.haloScore = 0;
    this.level = 0;
    this.waves = [];
    this.pushes = [];
    this.nearPeer = null;
    this.onNearPeer = opts.onNearPeer || (() => {});
    this.onPushed = opts.onPushed || (() => {});
    this.raf = null;
    this.time = 0;
    this.pointer = null;
    this.pointers = null;
    this.pinch = null;
    this.dragged = 0;
    this.downAt = 0;
    this.self = null;
    this.nick = "";
    this.outfitMask = 0;
    this.profile = Object.assign({ animal: "rabbit", gender: "neutral" }, opts.profile || {});
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._tmp = new THREE.Vector3();
    this._ray = new THREE.Raycaster();
    this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.inside = false;
    this.insideBuilding = null;
    this.selfBubble = null;
    this.fps = 0;
    this._fpsAcc = 0;
    this._fpsN = 0;
    this.teleportLock = 0;
    this.lastInput = performance.now() / 1000;
    this.selfSleeping = false;
    this.sleepAfter = 5.0;
    this.beacons = [];
    this.npcArmed = true;
    this.npcCooldown = 0;
    this.lastProx = 0;
    this.nearNpc = null;

    /* ---- the floor under the character, and everything she can lie on ---- */
    this.playerY = 0;             // the real height of the character
    this.beds = [];               // mattresses, hammocks, boulders, deck beds
    this.surfaces = [];           // table tops, desks, boulders: floors to step up on
    this.platforms = [];          // the loft deck, the treehouse deck, the landing
    this.ramps = [];              // the loft stair
    this.climbs = [];             // ladders you climb instead of walk
    this.lying = null;            // the bed the character is lying in, if any
    this.climbAnim = null;
    this.bedDwell = 0;
    this.hintBed = null;
    this.bedHintEl = opts.bedHintEl || null;
    this.bedHintText = "";
    this.mountTarget = null;
    this.hopY = null;
    this.lieCooldown = 0;
    this.wardens = [];
    this.onWarden = opts.onWarden || (() => {});
    this.waterLevel = 0;
  }

  ensureRenderer() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: false, alpha: false,
      powerPreference: "high-performance", preserveDrawingBuffer: false
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.camera = new THREE.PerspectiveCamera(74, 1, 0.1, 900);
    if (this.beaconsEl) this.buildBeacons();
    this.bindInput();
  }

  buildBeacons() {
    this.beaconsEl.innerHTML = "";
    this.beacons = [];
    for (let i = 0; i < 4; i++) {
      const el = document.createElement("button");
      el.className = "beacon";
      el.type = "button";
      el.innerHTML = '<span class="b-arrow">▲</span><span class="b-name"></span>';
      el.addEventListener("click", () => {
        const p = this.portals[i];
        if (p) this.walkTo(new THREE.Vector3(p.group.position.x, 0, p.group.position.z + 2.2));
      });
      this.beaconsEl.appendChild(el);
      this.beacons.push({ el, arrow: el.querySelector(".b-arrow"), name: el.querySelector(".b-name") });
    }
  }

  resize() {
    if (!this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  enter(spaceId, nick) {
    this.ensureRenderer();
    this.nick = nick || this.nick;
    this.active = true;
    this.resize();
    this.buildSpace(spaceId);
    if (!this.raf) {
      this.clock.start();
      const loop = () => {
        if (!this.active) { this.raf = null; return; }
        this.raf = requestAnimationFrame(loop);
        this.frame();
      };
      this.raf = requestAnimationFrame(loop);
    }
    this.onReady();
  }

  leave() { this.active = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = null; }

  buildSpace(spaceId) {
    if (this.spaceId === spaceId && this.world) return;
    this.spaceId = spaceId;
    if (this.scene) this.disposeScene();
    const scene = new THREE.Scene();
    this.scene = scene;
    this.portals = [];
    this.guides = [];
    this.keepers = [];
    this.wardens = [];

    const built = buildSpace(spaceId);
    this.world = built;
    built.group.traverse((o) => {
      if (!o.isLight) return;
      if (o.isHemisphereLight) o.intensity *= 4.4;
      else if (o.isDirectionalLight) o.intensity *= 3.8;
      else if (o.isPointLight) o.intensity *= 10;
    });
    scene.fog = new THREE.FogExp2(new THREE.Color(built.fog || "#0a0812").getHex(), 0.0062);
    scene.add(new THREE.AmbientLight(0xc4b4d4, 0.58));
    scene.add(built.group);
    this.updaters = built.updaters || [];
    this.collectFloor(built);

    // ten pillars, drawn fresh from the nineteen other places each time you step
    // into a room: ten you can see across, nineteen fenced the view in. Every
    // place stays reachable from the Places map and from "Where to?".
    const n = SPACE_ORDER.length;
    const fi = Math.max(0, SPACE_ORDER.indexOf(spaceId));
    const pool = [];
    for (let k = 1; k < n; k++) pool.push(SPACE_ORDER[(fi + k) % n]);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    const destinations = pool.slice(0, Math.min(PORTALS_PER_ROOM, pool.length));
    const turn = (fi * 2 * Math.PI) / n;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    destinations.forEach((dest, i) => {
      const slot = PORTAL_SLOTS[i % PORTAL_SLOTS.length];
      const px = slot[0] * cos - slot[1] * sin;
      const pz = slot[0] * sin + slot[1] * cos;
      const p = new Portal(dest, new THREE.Vector3(px, 0, pz), this.onTravel);
      p.group.rotation.y = Math.atan2(-px, -pz);
      scene.add(p.group);
      this.portals.push(p);
    });
    // one pulse update for all ten, not ten timers
    this.portalPulse = (t) => { for (const p of this.portals) p.update(t); };
    this.updaters.push(this.portalPulse);

    // a keeper and a little stall at every building
    (built.buildings || []).forEach((b, i) => {
      const kx = b.keeper ? b.keeper.x : b.door.x + 1.8;
      const kz = b.keeper ? b.keeper.z : b.door.z + 1.2;
      const keeper = new Keeper(b, i, new THREE.Vector3(kx, 0, kz), this.onShop, i);
      scene.add(keeper.group);
      this.keepers.push(keeper);
    });

    // the officer of the cloud posts, where the pillars begin
    const warden = new Warden(new THREE.Vector3(2.2, 0, 34.0), this.onWarden);
    scene.add(warden.group);
    this.wardens.push(warden);

    const self = new Avatar({ animal: this.profile.animal, gender: this.profile.gender });
    self.setEquip(maskToEquip(this.outfitMask));
    self.setScore(this.haloScore);
    self.setLevel(this.level);
    scene.add(self.group);
    this.self = self;
    const spawn = built.spawn;
    self.group.position.set(spawn.x, 0, spawn.z);
    self.group.rotation.y = Math.PI;
    this.playerY = 0;
    this.lying = null;
    this.climbAnim = null;
    this.mountTarget = null;
    self.baseY = 0;
    this.yaw = 0;
    this.moveTarget = null;
    this.camera.position.set(spawn.x, 6.4, spawn.z + 13);
    this.vel.set(0, 0, 0);
    this.teleportLock = this.time + 1.0;

    this.avatars.clear();
    this.peerData.clear();
    const mine = { avatar: self, isSelf: true, target: { x: spawn.x, z: spawn.z, ry: 0 }, tag: null, bubble: null, bubbleUntil: 0 };
    mine.tag = this.addTag(self, this.nick || "You", true);
    this.avatars.set("self", mine);
  }

  /* ---- the floor: every surface is tagged where it is built ----
     The hall beds, the cot, the hammock and the rest boulders are beds; the
     table tops, the school desks and the plaza boulders are surfaces to step
     up on; the loft deck, the stair and the treehouse deck are platforms and a
     ramp; the treehouse has a ladder. Collect them once, in world space. */
  collectFloor(built) {
    const beds = [], surfaces = [], platforms = [], ramps = [], climbs = [], adds = [], climbMeshes = [], foliage = [];
    const p = new THREE.Vector3();
    const e = new THREE.Euler();
    built.group.updateMatrixWorld(true);
    built.group.traverse((o) => {
      const u = o.userData;
      if (u && u.foliage) foliage.push(o);
      if (!u || (!u.bed && !u.surface && !u.platform && !u.ramp && !u.climb && !u.collider)) return;
      p.setFromMatrixPosition(o.matrixWorld);
      e.setFromRotationMatrix(o.matrixWorld, "YXZ");
      const ry = e.y;
      if (u.surface) {
        surfaces.push({
          x: p.x, z: p.z, y: p.y + (u.surface.dy || 0),
          hw: u.surface.hw || 0.6, hd: u.surface.hd || 0.6, rot: ry,
          step: u.surface.lie ? 0.42 : 1.08,
          kind: u.surface.kind || "surface",
          name: u.surface.name || u.surface.kind || "surface"
        });
      }
      if (u.bed) {
        const b = u.bed;
        const s = u.surface || {};
        beds.push({
          x: p.x, z: p.z, top: p.y + (b.dy || 0.17),
          ry: ry + (b.alongZ ? Math.PI / 2 : 0),
          hw: s.hw || 0.8, hd: s.hd || 1.1,
          name: b.name || "bed"
        });
      }
      if (u.platform) {
        platforms.push({ x: p.x, z: p.z, y: p.y + (u.platform.dy || 0), hw: u.platform.hw, hd: u.platform.hd, rot: ry, name: u.platform.name || "deck" });
      }
      if (u.ramp) {
        ramps.push({ x: p.x, z: p.z, hw: u.ramp.hw, hd: u.ramp.hd, y0: u.ramp.y0, y1: u.ramp.y1, rot: ry, axis: u.ramp.axis || "z", dir: u.ramp.dir || 1, name: u.ramp.name });
      }
      if (u.climb) {
        climbs.push({ x: p.x, z: p.z, topY: u.climb.topY, topDx: u.climb.topDx || 0, topDz: u.climb.topDz || 0, rot: ry, name: u.climb.name || "ladder" });
        climbMeshes.push(o);
      }
      if (u.collider) {
        adds.push({ x: p.x, z: p.z, hw: u.collider.hw, hd: u.collider.hd, yMin: u.collider.yMin, yMax: u.collider.yMax, cam: u.collider.cam });
      }
    });
    this.beds = beds;
    this.surfaces = surfaces;
    this.platforms = platforms;
    this.ramps = ramps;
    this.climbs = climbs;
    this.climbMeshes = climbMeshes;
    this.foliage = foliage;
    built.colliders = (built.colliders || []).concat(adds);
  }

  /* a point in the surface's own frame */
  toLocal(s, x, z) {
    const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0);
    const dx = x - s.x, dz = z - s.z;
    return [dx * c - dz * sn, dx * sn + dz * c];
  }

  /* The height of the floor under a point: 0 for the plaza, a table top, a
     boulder, a bed, a deck, or the slope of the stair. A step up no taller
     than the step limit is taken by walking; anything higher needs the stair,
     a hop onto it, or the ladder. */
  groundY(x, z, cy = 0) {
    let y = 0;
    for (const s of this.surfaces) {
      const [lx, lz] = this.toLocal(s, x, z);
      if (Math.abs(lx) > s.hw || Math.abs(lz) > s.hd) continue;
      if (s.y > cy + (s.step || 1.08)) continue;
      if (s.y > y) y = s.y;
    }
    for (const p of this.platforms) {
      const [lx, lz] = this.toLocal(p, x, z);
      if (Math.abs(lx) > p.hw || Math.abs(lz) > p.hd) continue;
      if (p.y > cy + 0.6) continue;
      if (p.y > y) y = p.y;
    }
    for (const r of this.ramps) {
      const [lx, lz] = this.toLocal(r, x, z);
      if (Math.abs(lx) > r.hw || Math.abs(lz) > r.hd) continue;
      const t = r.axis === "x"
        ? (r.dir > 0 ? (lx + r.hw) / (2 * r.hw) : (r.hw - lx) / (2 * r.hw))
        : (r.dir > 0 ? (lz + r.hd) / (2 * r.hd) : (r.hd - lz) / (2 * r.hd));
      const yy = r.y0 + (r.y1 - r.y0) * clamp(t, 0, 1);
      if (yy > cy + 0.6) continue;
      if (yy > y) y = yy;
    }
    return y;
  }

  surfaceAt(x, z, near = 0) {
    let best = null;
    for (const s of this.surfaces) {
      const [lx, lz] = this.toLocal(s, x, z);
      if (Math.abs(lx) > s.hw + near || Math.abs(lz) > s.hd + near) continue;
      if (!best || s.y > best.y) best = s;
    }
    return best;
  }

  bedAt(x, z, slack = 1.0) {
    let best = null, bd = 1e9;
    for (const b of this.beds) {
      if (Math.abs(b.top - this.playerY) > 2.0) continue;   // another floor's bed
      const d = Math.hypot(x - b.x, z - b.z);
      if (d > Math.max(b.hw, b.hd) * 1.1 + slack) continue;
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  nearestBed(radius = 4.5) {
    if (!this.self) return null;
    const me = this.self.group.position;
    let best = null, bd = radius;
    for (const b of this.beds) {
      if (Math.abs(b.top - this.playerY) > 1.7) continue;   // a deck bed above is not under your feet
      const d = Math.hypot(me.x - b.x, me.z - b.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  nearestClimb(radius = 3.2) {
    if (!this.self) return null;
    const me = this.self.group.position;
    let best = null, bd = radius;
    for (const c of this.climbs) {
      const d = Math.hypot(me.x - c.x, me.z - c.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  /* lie down on a bed (or a hammock, or a boulder): the character moves onto it,
     settles at its height, and closes its eyes */
  lieOn(bed) {
    if (!this.self || !bed) return false;
    if (this.lying === bed) { this.wake(); return false; }
    /* a bed a floor away is not the one you are standing beside */
    if (Math.abs(bed.top - this.playerY) > 2.0) return false;
    this.selfSleeping = true;
    this.lying = bed;
    this.climbAnim = null;
    this.hopY = null;
    this.moveTarget = null;
    this.moveQueue = null;
    this.hideRing();
    this.vel.set(0, 0, 0);
    const ry = bed.ry || 0;
    // the body lies along the bed, the feet toward its foot end
    this.self.group.position.x = bed.x + Math.cos(ry) * 0.42;
    this.self.group.position.z = bed.z - Math.sin(ry) * 0.42;
    this.self.group.rotation.y = ry;
    this.playerY = Math.max(0, bed.top - 0.34);
    this.self.baseY = this.playerY;
    this.self.setSleeping(true);
    /* look at the bed from its side, so the body is not hidden behind its own
       head — and so a hammock's two trees are at the ends of the frame */
    let viewYaw = ry;
    if (this.camera) {
      const a1x = Math.sin(ry), a1z = Math.cos(ry);
      const vx = this.camera.position.x - bed.x, vz = this.camera.position.z - bed.z;
      if (vx * -a1x + vz * -a1z > vx * a1x + vz * a1z) viewYaw = ry + Math.PI;
    }
    this.yaw = viewYaw;
    this.pitch = Math.max(this.pitch, 0.46);
    if (bed.top > 2.5) this.dist = Math.min(this.dist, 9.5);
    /* the name tag swings into the camera when the body lies down: let it rest */
    const mine = this.avatars.get("self");
    if (mine && mine.tag) mine.tag.visible = false;
    this.lastInput = performance.now() / 1000;
    this.lieCooldown = this.time + 3.0;
    return true;
  }

  /* step up onto a table, a desk or a boulder that is taller than a step */
  mountSurface(s) {
    if (!s) return false;
    this.hopY = s.y;
    this.lastInput = performance.now() / 1000;
    return true;
  }

  /* up (or down) the treehouse ladder */
  climbTo(c) {
    if (!this.self || !c) return false;
    const up = this.playerY < c.topY - 0.5;
    const c0 = Math.cos(c.rot || 0), s0 = Math.sin(c.rot || 0);
    const tx = c.x + c.topDx * c0 + c.topDz * s0;
    const tz = c.z - c.topDx * s0 + c.topDz * c0;
    this.wake();
    this.moveTarget = null;
    this.moveQueue = null;
    this.hideRing();
    this.vel.set(0, 0, 0);
    const pos = this.self.group.position;
    this.climbAnim = {
      t: 0, dur: up ? 1.7 : 1.5,
      fromX: pos.x, fromZ: pos.z, fromY: this.playerY,
      toX: up ? tx : c.x, toZ: up ? tz : c.z, toY: up ? c.topY : 0,
      name: c.name
    };
    if (up) { this.self.group.rotation.y = Math.atan2(tx - c.x, tz - c.z) || this.self.group.rotation.y; }
    return true;
  }

  /* the hint under the HUD, and lying down when you simply stop beside a bed */
  tickBeds(dt, now, pos) {
    if (!this.self) return;
    let text = "";
    const climb = this.lying || this.climbAnim ? null : this.nearestClimb(3.4);
    const bed = this.lying ? this.lying : this.nearestBed(4.2);
    if (this.lying) {
      text = "Asleep · touch anywhere to get up";
    } else if (climb) {
      text = this.playerY > climb.topY - 1.2 ? "Tap the ladder to climb down" : "Tap the ladder to climb up";
    } else if (bed) {
      text = `Tap the ${bed.name} to lie down`;
    } else {
      const s = this.nearestSurface(3.0, 0.5);
      if (s) text = `Tap the ${s.name} to climb up`;
    }
    this.setBedHint(text);

    // stop beside a bed for a moment, and down she lies
    if (!this.lying && !this.climbAnim && bed && this.time > (this.lieCooldown || 0)) {
      const d = Math.hypot(pos.x - bed.x, pos.z - bed.z);
      const near = d < Math.min(Math.max(bed.hw, bed.hd) * 0.8 + 1.0, 1.9);
      const still = this.self.speed < 0.6 && !this.moveTarget;
      this.bedDwell = near && still ? this.bedDwell + dt : 0;
      if (this.bedDwell > 0.9) { this.bedDwell = 0; this.lieOn(bed); }
    } else if (!this.lying) {
      this.bedDwell = 0;
    }
    void now;
  }

  nearestSurface(radius = 3.0, minAbove = 0.45) {
    if (!this.self) return null;
    const me = this.self.group.position;
    let best = null, bd = radius;
    for (const s of this.surfaces) {
      if (s.y < this.playerY + minAbove || s.y > this.playerY + 3.4) continue;
      if (s.kind === "bed") continue;
      const d = Math.hypot(me.x - s.x, me.z - s.z) - Math.max(s.hw, s.hd);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  setBedHint(text) {
    if (!this.bedHintEl || text === this.bedHintText) return;
    this.bedHintText = text;
    this.bedHintEl.textContent = text;
    this.bedHintEl.hidden = !text;
  }

  disposeScene() {
    const shared = new Set([...Object.values(GEO), ...AVATAR_GEOMETRIES, ...NPC_GEOMETRIES, ...PORTAL_GEOMETRIES]);
    this.scene.traverse((node) => {
      if (node.geometry && !shared.has(node.geometry)) node.geometry.dispose();
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (!m || typeof m.dispose !== "function") continue;
          if (m.map && m.map.isCanvasTexture && !(m.map.userData && m.map.userData.shared)) m.map.dispose();
          m.dispose();
        }
      }
    });
    this.scene.clear();
    this.scene = null;
    this.world = null;
  }

  addTag(avatar, text, isSelf) {
    const tag = textSprite(text, { size: 38, height: 0.3, color: isSelf ? "#FFEFD6" : "#E9ECFF", depth: true });
    tag.userData.isTag = true;
    avatar.group.add(tag);
    this.fitTag(avatar, tag);
    return tag;
  }

  /* a name stays the same size on screen however tall the guardian grows */
  fitTag(avatar, tag) {
    if (!tag) return;
    const sc = avatar.group.scale.x || 1;
    tag.scale.setScalar(1 / sc);
    tag.position.set(0, 2.58 / sc, 0);
  }

  setNickname(nick) {
    this.nick = nick;
    const me = this.avatars.get("self");
    if (me) {
      if (me.tag) me.avatar.group.remove(me.tag);
      me.tag = this.addTag(me.avatar, nick, true);
    }
  }

  setHalo(n) {
    const value = Math.max(0, Math.round(Number(n) || 0));
    this.haloScore = value;
    this.level = value;
    if (this.self) { this.self.setScore(value); this.self.setLevel(value); }
    const tier = Math.min(3, Math.floor(value / 100));
    if (this.baseDist) this.dist = this.baseDist * (1 + 0.3 * tier);
    for (const [, p] of this.avatars) {
      if (p.isSelf) continue;
      p.avatar.setScore(p.halo != null ? p.halo : value);
      p.avatar.setLevel(p.level != null ? p.level : value);
      this.fitTag(p.avatar, p.tag);
    }
    const mine = this.avatars.get("self");
    if (mine) this.fitTag(mine.avatar, mine.tag);
  }

  setLevel(n) { this.setHalo(n); }

  /* A playful boop: the other character is knocked back with a shockwave,
     spins, and leaves for a quieter room. */
  pushPeer(id) {
    const p = this.avatars.get(id);
    if (!p || p.isSelf) return false;
    const pos = p.avatar.group.position;
    const now = performance.now() / 1000;
    const me = this.self ? this.self.group.position : pos;
    const dir = new THREE.Vector3(pos.x - me.x, 0, pos.z - me.z);
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
    dir.normalize();
    p.target.x = pos.x + dir.x * 3.4;
    p.target.z = pos.z + dir.z * 3.4;
    p.pushedAt = this.time;
    // the shockwave
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.46, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(pos.x, 0.09, pos.z);
    this.scene.add(wave);
    this.waves.push({ m: wave, life: 0.9, t0: now });
    // a puff of light where he stood
    for (let i = 0; i < 6; i++) {
      const sp = sprite(glowTexture(), 0xfff0c8, 0.9, 0.5);
      sp.position.set(pos.x + rand(-0.4, 0.4), 0.9 + rand(0, 0.8), pos.z + rand(-0.4, 0.4));
      this.scene.add(sp);
      this.waves.push({ m: sp, life: 0.7, t0: now, sprite: true, y0: sp.position.y });
    }
    this.pushes.push({ id, at: now + 0.9 });
    if (this.self) this.self.celebrate(0.5);
    return true;
  }

  nearestPeer(maxDist = 2.8) {
    if (!this.self) return null;
    const me = this.self.group.position;
    let best = null, bestD = maxDist;
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      const d = Math.hypot(p.avatar.group.position.x - me.x, p.avatar.group.position.z - me.z);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  setEquip(mask) {
    this.outfitMask = mask;
    if (this.self) this.self.setEquip(maskToEquip(mask));
    for (const [, p] of this.avatars) {
      if (p.isSelf) continue;
      if (p.outfitMask !== undefined) p.avatar.setEquip(maskToEquip(p.outfitMask));
    }
  }

  addPeer(id, nick, pose, profile, halo) {
    const existing = this.peerData.get(id);
    this.peerData.set(id, Object.assign({
      id, nick: nick || "Someone",
      x: pose.x || 0, z: pose.z || 0, ry: pose.ry || 0,
      animal: (profile && profile.animal) || "rabbit",
      gender: (profile && profile.gender) || "neutral",
      outfit: undefined,
      halo: Number(halo) || 0,
      level: Number(halo) || 0
    }, existing || {}));
    if (nick) this.peerData.get(id).nick = nick;
    if (profile) { this.peerData.get(id).animal = profile.animal; this.peerData.get(id).gender = profile.gender; }
    this.lastVisiblePick = 0;
  }

  renamePeer(id, nick) {
    const data = this.peerData.get(id);
    if (data && nick) data.nick = nick;
    const p = this.avatars.get(id);
    if (!p || !nick || p.nick === nick) return;
    p.nick = nick;
    if (p.tag) p.avatar.group.remove(p.tag);
    p.tag = this.addTag(p.avatar, nick, false);
  }

  movePeer(id, x, z, ry, nick, outfit, profile, halo, sleeping) {
    let d = this.peerData.get(id);
    if (!d) {
      this.addPeer(id, nick || "Someone", { x, z, ry }, profile, halo);
      d = this.peerData.get(id);
    }
    if (typeof halo === "number" && d) { d.halo = halo; d.level = halo; }
    if (!d) return;
    if (nick) d.nick = nick;
    d.x = x; d.z = z;
    if (typeof ry === "number") d.ry = ry;
    if (typeof outfit === "number") d.outfit = outfit;
    if (profile && profile.animal) { d.animal = profile.animal; d.gender = profile.gender; }
    const p = this.avatars.get(id);
    if (p) {
      if (nick) this.renamePeer(id, nick);
      p.target.x = x; p.target.z = z;
      if (typeof ry === "number") p.target.ry = ry;
      if ((profile && (p.profile.animal !== d.animal || p.profile.gender !== d.gender))) {
        this.rebuildPeerAvatar(p, { animal: d.animal, gender: d.gender });
      }
      if (typeof outfit === "number" && p.outfitMask !== outfit) {
        p.outfitMask = outfit;
        p.avatar.setEquip(maskToEquip(outfit));
      }
      if (typeof halo === "number" && p.avatar) { p.avatar.setScore(halo); p.avatar.setLevel(halo); }
      if (typeof sleeping === "boolean") p.avatar.setSleeping(sleeping);
      p.sleeping = !!sleeping;
    }
  }

  rebuildPeerAvatar(p, profile) {
    const pos = p.avatar.group.position.clone();
    const ry = p.avatar.group.rotation.y;
    this.scene.remove(p.avatar.group);
    const av = new Avatar({ animal: profile.animal, gender: profile.gender });
    av.group.position.copy(pos);
    av.group.rotation.y = ry;
    this.scene.add(av.group);
    p.avatar = av;
    p.profile = { animal: profile.animal, gender: profile.gender };
    p.tag = this.addTag(av, p.nick || "Someone", false);
    if (p.outfitMask !== undefined) av.setEquip(maskToEquip(p.outfitMask));
    av.setScore(p.halo || 0);
    av.setLevel(p.level || 0);
  }

  setProfile(profile) {
    this.profile = Object.assign({}, this.profile, profile || {});
    const me = this.avatars.get("self");
    if (!me) return;
    const pos = me.avatar.group.position.clone();
    const ry = me.avatar.group.rotation.y;
    this.scene.remove(me.avatar.group);
    const av = new Avatar({ animal: this.profile.animal, gender: this.profile.gender });
    av.group.position.copy(pos);
    av.group.rotation.y = ry;
    av.setEquip(maskToEquip(this.outfitMask));
    av.setScore(this.haloScore);
    this.scene.add(av.group);
    me.avatar = av;
    this.self = av;
    me.tag = this.addTag(av, this.nick || "You", true);
  }

  removePeer(id) {
    this.peerData.delete(id);
    const p = this.avatars.get(id);
    if (!p || p.isSelf) return;
    this.scene.remove(p.avatar.group);
    this.avatars.delete(id);
  }

  pickVisiblePeers(now) {
    if (now - this.lastVisiblePick < 250) return;
    this.lastVisiblePick = now;
    const me = this.self ? this.self.group.position : { x: 0, z: 0 };
    const all = [];
    for (const [id, d] of this.peerData) all.push({ id, d, dist: Math.hypot(d.x - me.x, d.z - me.z) });
    all.sort((a, b) => a.dist - b.dist);
    const keep = new Set(all.slice(0, MAX_VISIBLE_PEERS).map((p) => p.id));
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      if (!keep.has(id)) { this.scene.remove(p.avatar.group); this.avatars.delete(id); }
    }
    for (const { id } of all.slice(0, MAX_VISIBLE_PEERS)) {
      if (this.avatars.has(id)) continue;
      const d = this.peerData.get(id);
      const av = new Avatar({ animal: d.animal, gender: d.gender });
      av.group.position.set(d.x, 0, d.z);
      av.group.rotation.y = d.ry || 0;
      if (typeof d.outfit === "number") av.setEquip(maskToEquip(d.outfit));
      this.scene.add(av.group);
      const tag = this.addTag(av, d.nick, false);
      av.setScore(d.halo || 0);
      av.setLevel(d.level || 0);
      this.avatars.set(id, {
        avatar: av, nick: d.nick, isSelf: false,
        profile: { animal: d.animal, gender: d.gender },
        outfitMask: d.outfit,
        halo: d.halo || 0,
        level: d.level || 0,
        target: { x: d.x, z: d.z, ry: d.ry || 0 },
        tag, bubble: null, bubbleUntil: 0
      });
    }
  }

  showBubble(id, text, seconds = 9) {
    if (!text) return;
    if (id === "self") { this.selfBubble = { text, until: this.time + seconds }; return; }
    const d = this.peerData.get(id);
    if (!d) return;
    d.bubbleText = text;
    d.bubbleUntil = this.time + seconds;
  }

  makeBubble(text) {
    const b = textSprite(wrap(text, 22).join("\n"), {
      size: 44, height: 0.58, color: "#1b1725", bg: "rgba(255,252,247,0.98)",
      stroke: "rgba(255,255,255,0.95)", weight: 600
    });
    b.material.depthTest = false;
    b.renderOrder = 60;
    return b;
  }

  updateBubbles() {
    const me = this.self ? this.self.group : null;
    if (!me) return;
    const myF = new THREE.Vector3(Math.sin(me.rotation.y), 0, Math.cos(me.rotation.y));
    const candidates = [];
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      const d = this.peerData.get(id);
      if (!d) continue;
      const fresh = d.bubbleText && d.bubbleUntil > this.time;
      if (!fresh) { if (p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; } continue; }
      const dx = p.avatar.group.position.x - me.position.x;
      const dz = p.avatar.group.position.z - me.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > BUBBLE_RANGE) { if (p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; } continue; }
      const toPeer = new THREE.Vector3(dx, 0, dz).normalize();
      const peerF = new THREE.Vector3(Math.sin(d.ry || 0), 0, Math.cos(d.ry || 0));
      const iSeeThem = myF.dot(toPeer) > 0.3;
      const theySeeMe = peerF.dot(toPeer.clone().negate()) > 0.25;
      if (!iSeeThem || !theySeeMe) { if (p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; } continue; }
      candidates.push({ p, dist, d });
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const chosen = candidates.slice(0, MAX_BUBBLES);
    const chosenSet = new Set(chosen.map((c) => c.p));
    for (const [, p] of this.avatars) {
      if (p.isSelf) continue;
      if (!chosenSet.has(p) && p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; }
    }
    for (const { p, d } of chosen) {
      if (!p.bubble || p.bubbleText !== d.bubbleText) {
        if (p.bubble) p.avatar.group.remove(p.bubble);
        p.bubble = this.makeBubble(d.bubbleText);
        p.bubble.position.set(0, 2.95, 0);
        p.avatar.group.add(p.bubble);
        p.bubbleText = d.bubbleText;
      }
      p.bubble.material.opacity = clamp((d.bubbleUntil - this.time) / 1.4, 0, 1);
    }
    const me2 = this.avatars.get("self");
    if (me2 && this.selfBubble && this.selfBubble.until > this.time && chosen.length) {
      if (!me2.bubble || me2.bubbleText !== this.selfBubble.text) {
        if (me2.bubble) this.self.group.remove(me2.bubble);
        me2.bubble = this.makeBubble(this.selfBubble.text);
        me2.bubble.position.set(0, 2.95, 0);
        this.self.group.add(me2.bubble);
        me2.bubbleText = this.selfBubble.text;
      }
      me2.bubble.material.opacity = clamp((this.selfBubble.until - this.time) / 1.4, 0, 1);
    } else if (me2 && me2.bubble) {
      this.self.group.remove(me2.bubble);
      me2.bubble = null;
    }
  }

  /* ---- input: tap to walk, drag to look ---- */
  /* the joystick, in the same camera frame as the keys: x to the right, y along
     the screen's down. Any deflection takes over from a tapped destination. */
  setStick(x, y) {
    this.stick.x = clamp(Number(x) || 0, -1, 1);
    this.stick.y = clamp(Number(y) || 0, -1, 1);
    const on = Math.hypot(this.stick.x, this.stick.y) > 0.14;
    this.stickOn = on;
    if (on) {
      if (this.moveTarget || this.moveQueue || this.mountTarget) {
        this.moveTarget = null;
        this.moveQueue = null;
        this.mountTarget = null;
        this.hideRing();
      }
      this.noteInput();
    }
    return on;
  }

  noteInput() {
    this.lastInput = performance.now() / 1000;
    if (this.selfSleeping) this.wake();
  }

  wake() {
    if (this.lying) {
      const bed = this.lying;
      this.lying = null;
      this.playerY = Math.max(0, bed.top);   // stand up on the bed, not in it
      if (this.self) this.self.baseY = this.playerY;
      this.lieCooldown = this.time + 2.2;
      const mine = this.avatars.get("self");
      if (mine && mine.tag) mine.tag.visible = true;
    }
    this.selfSleeping = false;
    if (this.self) this.self.setSleeping(false);
    this.lastInput = performance.now() / 1000;
  }

  sleepNow() {
    if (!this.self || this.selfSleeping) return false;
    this.selfSleeping = true;
    this.self.setSleeping(true);
    return true;
  }

  bindInput() {
    const c = this.canvas;
    window.addEventListener("pointerdown", () => this.noteInput(), { passive: true });
    window.addEventListener("keydown", () => this.noteInput(), { passive: true });
    c.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (!this.pointers) this.pointers = new Map();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: this.dist };
        this.moveTarget = null;
        this.hideRing();
      }
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.dragged = 0;
      this.downAt = performance.now();
    }, { passive: true });

    c.addEventListener("pointermove", (e) => {
      if (!this.pointers || !this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2 && this.pinch) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.dist = clamp(this.pinch.dist * (this.pinch.d / Math.max(1, d)), 7.5, 24);
        return;
      }
      if (!this.pointer || this.pointer.id !== e.pointerId) return;
      const dx = e.clientX - this.pointer.x, dy = e.clientY - this.pointer.y;
      this.pointer.x = e.clientX; this.pointer.y = e.clientY;
      this.dragged += Math.abs(dx) + Math.abs(dy);
      this.yaw -= dx * 0.0055;
      this.pitch = clamp(this.pitch + dy * 0.004, 0.12, 1.05);
    }, { passive: true });

    const end = (e) => {
      if (this.pointers) this.pointers.delete(e.pointerId);
      if (this.pointers && this.pointers.size < 2) this.pinch = null;
      if (this.pointer && this.pointer.id === e.pointerId) {
        const quick = performance.now() - this.downAt < 650;
        if (this.dragged < 10 && quick) this.tap(e.clientX, e.clientY);
        this.pointer = null;
      }
    };
    c.addEventListener("pointerup", end, { passive: true });
    c.addEventListener("pointercancel", end, { passive: true });

    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.dist = clamp(this.dist + e.deltaY * 0.012, 7.5, 24);
    }, { passive: false });

    this._keys = {
      down: (e) => {
        if (!this.active) return;
        const tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        const key = e.key.toLowerCase();
        if ("wasd".includes(key) || key.startsWith("arrow")) {
          this.input.keys.add(key);
          this.moveTarget = null;
          this.hideRing();
          if (key.startsWith("arrow")) e.preventDefault();
        }
        if (key === "e") this.talkToNearest();
      },
      up: (e) => this.input.keys.delete(e.key.toLowerCase()),
      blur: () => this.input.keys.clear()
    };
    window.addEventListener("keydown", this._keys.down);
    window.addEventListener("keyup", this._keys.up);
    window.addEventListener("blur", this._keys.blur);
  }

  ensureRing() {
    if (this.ring) return;
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.56, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffe2b8, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffd0a0, transparent: true, opacity: 0.22, depthWrite: false,
        blending: THREE.AdditiveBlending, fog: false
      }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.05;
    grp.add(disc);
    grp.visible = false;
    this.ring = grp;
    this.ringMesh = ring;
    this.ringDisc = disc;
    this.scene.add(grp);
  }

  hideRing() { if (this.ring) this.ring.visible = false; }

  /* the walk is over: if it was aimed at a table or a boulder, hop up */
  arrived() {
    if (this.mountTarget) {
      const s = this.mountTarget;
      this.mountTarget = null;
      this.mountSurface(s);
    }
  }

  walkTo(target) {
    if (!this.scene) return;
    this.ensureRing();
    const list = Array.isArray(target) ? target : [target];
    this.moveQueue = list.map((t) => new THREE.Vector3(t.x, 0, t.z));
    this.nextLeg();
  }

  nextLeg() {
    const t = this.moveQueue && this.moveQueue.shift();
    if (!t) { this.moveTarget = null; this.hideRing(); return; }
    if (this.world && this.world.clamp) this.world.clamp(t);
    this.moveTarget = t;
    this.ring.position.set(t.x, 0, t.z);
    this.ring.visible = true;
    this.ringT = 0;
    this.stuck = 0;
  }

  tap(clientX, clientY) {
    if (!this.scene) return;
    const wasLying = !!this.lying;
    this.noteInput();
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this._ray.setFromCamera(ndc, this.camera);

    // 0) another character: a friendly boop
    const peerGroups = [];
    for (const [id, p] of this.avatars) if (!p.isSelf) peerGroups.push(p.avatar.group);
    if (peerGroups.length) {
      const peerHits = this._ray.intersectObjects(peerGroups, true);
      if (peerHits.length) {
        let o = peerHits[0].object;
        while (o && ![...this.avatars.values()].some((p) => p.avatar.group === o)) o = o.parent;
        const found = [...this.avatars.entries()].find(([, p]) => p.avatar.group === o);
        if (found) { this.onPushed(found[0]); return; }
      }
    }

    // 1) a keeper: the shop
    const keeperHits = this._ray.intersectObjects(this.keepers.map((k) => k.group), true);
    if (keeperHits.length) {
      const k = keeperHits[0].object.userData.keeper || findOwner(keeperHits[0].object, "keeper");
      if (k) { this.onShop(k.building, k); return; }
    }
    // 1b) the warden of the cloud posts: travel, map, shop
    if (this.wardens.length) {
      const wHits = this._ray.intersectObjects(this.wardens.map((w) => w.group), true);
      if (wHits.length) {
        const w = wHits[0].object.userData.warden || findOwner(wHits[0].object, "warden");
        if (w) { this.onWarden(w); return; }
      }
    }
    // 1c) a ladder: climb it
    if (this.climbMeshes.length) {
      const cHits = this._ray.intersectObjects(this.climbMeshes, false);
      if (cHits.length) {
        const c = this.climbs.find((cc) => Math.hypot(cc.x - cHits[0].point.x, cc.z - cHits[0].point.z) < 1.6);
        if (c) { this.climbTo(c); return; }
      }
    }
    // 2) a guide: the place it names
    const guideHits = this._ray.intersectObjects(this.guides.map((g) => g.group), true);
    if (guideHits.length) {
      const g = guideHits[0].object.userData.guide || findOwner(guideHits[0].object, "guide");
      if (g) { this.onTalk(g.destId, "guide"); return; }
    }
    // 3) a pillar: travel
    const targets = [];
    for (const p of this.portals) targets.push(p.column, p.ringA, p.label);
    const hits = this._ray.intersectObjects(targets, false);
    if (hits.length) {
      const p = hits[0].object.userData.portal;
      if (p) { this.onTravel(p.destId); return; }
    }
    // 4) the ground: a bed to lie on, a rock or a table to climb, a place to walk
    const hit = new THREE.Vector3();
    if (!this._ray.ray.intersectPlane(this._plane, hit)) return;
    if (hit.distanceTo(this.camera.position) > 90) return;

    if (!wasLying) {
      const bed = this.bedAt(hit.x, hit.z, 0.6);
      if (bed) {
        // walk up to the bed, and stop beside it; she lies down when she settles
        const me = this.self.group.position;
        let dx = me.x - bed.x, dz = me.z - bed.z;
        const d = Math.hypot(dx, dz) || 1;
        const rr = Math.max(bed.hw, bed.hd) * 0.8;
        this.walkTo([{ x: bed.x + (dx / d) * rr, z: bed.z + (dz / d) * rr }]);
        return;
      }
      const surf = this.surfaceAt(hit.x, hit.z, 0.25);
      if (surf && surf.y > this.playerY + 0.45 && surf.y < this.playerY + 3.4) {
        // walk to the middle of the table or boulder, and hop up onto it
        this.mountTarget = surf;
        this.walkTo([{ x: hit.x, z: hit.z }]);
        return;
      }
    }
    this.mountTarget = null;
    this.walkTo(this.resolveWalkTarget(hit));
  }

  resolveWalkTarget(p) {
    const me = this.self ? this.self.group.position : { x: 0, z: 0 };
    const list = (this.world && this.world.buildings) || [];
    for (const b of list) {
      const insideBox = Math.abs(p.x - b.x) < b.hw - 0.3 && Math.abs(p.z - b.z) < b.hd - 0.3;
      if (!insideBox) continue;
      const meInside = Math.abs(me.x - b.x) < b.hw - 0.3 && Math.abs(me.z - b.z) < b.hd - 0.3;
      if (!meInside) {
        // walk to the doorway first, then on to the spot you tapped inside
        return [{ x: b.door.x, z: b.door.z + 0.8 }, { x: p.x, z: p.z }];
      }
      return [p];
    }
    return [p];
  }

  talkToNearest() {
    if (!this.self) return;
    const p = this.self.group.position;
    let best = null, bestD = 4.2, kind = null;
    for (const g of this.guides) {
      const d = Math.hypot(g.position.x - p.x, g.position.z - p.z);
      if (d < bestD) { bestD = d; best = g; kind = "guide"; }
    }
    for (const k of this.keepers) {
      const d = Math.hypot(k.position.x - p.x, k.position.z - p.z);
      if (d < bestD) { bestD = d; best = k; kind = "keeper"; }
    }
    if (!best) return;
    if (kind === "guide") this.onTalk(best.destId, "guide");
    else this.onShop(best.building, best);
  }

  /* ---- collision ---- */
  inCollider(x, z, pad = 0.5, forCamera = false) {
    const list = (this.world && this.world.colliders) || [];
    for (const c of list) {
      if (forCamera && c.cam === false) continue;        // rails and banners: no camera pull
      if (c.yMax != null && this.playerY > c.yMax) continue;   // a wall you are above
      if (c.yMin != null && this.playerY < c.yMin) continue;   // a rail up on a deck
      if (Math.abs(x - c.x) < c.hw + pad && Math.abs(z - c.z) < c.hd + pad) return true;
    }
    return false;
  }

  resolveCollisions(pos) {
    const list = (this.world && this.world.colliders) || [];
    const r = 0.45;
    for (const c of list) {
      if (c.yMax != null && this.playerY > c.yMax) continue;
      if (c.yMin != null && this.playerY < c.yMin) continue;
      const minX = c.x - c.hw - r, maxX = c.x + c.hw + r;
      const minZ = c.z - c.hd - r, maxZ = c.z + c.hd + r;
      if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
        const dxL = pos.x - minX, dxR = maxX - pos.x;
        const dzL = pos.z - minZ, dzR = maxZ - pos.z;
        const m = Math.min(dxL, dxR, dzL, dzR);
        if (m === dxL) pos.x = minX - 0.001;
        else if (m === dxR) pos.x = maxX + 0.001;
        else if (m === dzL) pos.z = minZ - 0.001;
        else pos.z = maxZ + 0.001;
      }
    }
  }

  /* ---- frame ---- */
  frame() {
    if (!this.scene) return;
    const dt = this.fixedDt != null ? this.fixedDt : Math.min(0.05, this.clock.getDelta());
    this.time += dt;
    this._fpsAcc += dt; this._fpsN += 1;
    if (this._fpsN >= 10) { this.fps = this._fpsN / this._fpsAcc; this._fpsAcc = 0; this._fpsN = 0; }
    const t = this.time;
    const now = performance.now() / 1000;

    // ---- where to go: keys first, then the tapped point ----
    let ix = 0, iz = 0;
    const k = this.input.keys;
    if (k.has("w") || k.has("arrowup")) iz -= 1;
    if (k.has("s") || k.has("arrowdown")) iz += 1;
    if (k.has("a") || k.has("arrowleft")) ix -= 1;
    if (k.has("d") || k.has("arrowright")) ix += 1;
    if (this.stickOn) { ix = this.stick.x; iz = this.stick.y; }
    const len = Math.hypot(ix, iz);
    const analog = this.stickOn ? Math.min(1, len) : 1;

    // five quiet seconds and the character lies down to sleep
    if (this.self && !this.selfSleeping) {
      const still = !this.moveTarget && !this.stickOn && (!this.self.speed || this.self.speed < 0.25) && !(this.pointers && this.pointers.size);
      if (still && now - (this.lastInput || 0) > (this.sleepAfter || 5)) this.sleepNow();
    }

    const forward = this._tmp.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const pos = this.self.group.position;
    let dir = new THREE.Vector3();
    let speed = 0;

    if (this.climbAnim) {
      /* up or down the ladder: the hands, the feet and the height all climb */
      const a = this.climbAnim;
      a.t += dt;
      const kk = Math.min(1, a.t / a.dur);
      const ease = kk < 0.5 ? 2 * kk * kk : 1 - Math.pow(-2 * kk + 2, 2) / 2;
      this.playerY = a.fromY + (a.toY - a.fromY) * ease;
      if (kk > 0.55) {
        const k2 = (kk - 0.55) / 0.45;
        pos.x = a.fromX + (a.toX - a.fromX) * k2;
        pos.z = a.fromZ + (a.toZ - a.fromZ) * k2;
      }
      this.vel.set(0, 0, 0);
      this.self.speed = 1.6;
      if (kk >= 1) {
        this.climbAnim = null;
        this.lastInput = performance.now() / 1000;
        if (a.toY > 3) this.dist = Math.min(this.dist, 10.5);   // a small deck wants a closer eye
      }
    } else if (this.lying) {
      /* lying down: no walking until a touch wakes her */
      this.vel.set(0, 0, 0);
      this.self.speed = 0;
      this.playerY = Math.max(0, this.lying.top - 0.34);
    } else {
      if (len > 0) {
        dir.addScaledVector(forward, -iz).addScaledVector(right, ix).normalize();
        speed = 8.0 * analog;
      } else if (this.moveTarget) {
        dir.set(this.moveTarget.x - pos.x, 0, this.moveTarget.z - pos.z);
        const d = dir.length();
        if (d < 0.28) {
          if (this.moveQueue && this.moveQueue.length) this.nextLeg();
          else { this.moveTarget = null; this.hideRing(); this.arrived(); }
        } else {
          dir.multiplyScalar(1 / d);
          speed = 7.2 * Math.min(1, d / 1.6 + 0.25);
        }
      }

      const targetVel = dir.multiplyScalar(speed);
      this.vel.lerp(targetVel, 1 - Math.exp(-dt * 9));
      if (this.vel.lengthSq() < 0.0004) this.vel.set(0, 0, 0);

      const before = { x: pos.x, z: pos.z };
      pos.x += this.vel.x * dt;
      pos.z += this.vel.z * dt;
      if (this.world && this.world.clamp) this.world.clamp(pos);
      this.resolveCollisions(pos);

      // if a walked-to point cannot be reached, give up instead of pushing a wall
      if (this.moveTarget) {
        const moved = Math.hypot(pos.x - before.x, pos.z - before.z);
        this.stuck = moved < 0.006 * (dt * 60) ? this.stuck + dt : 0;
        if (this.stuck > 0.55) { this.moveTarget = null; this.hideRing(); this.vel.set(0, 0, 0); this.mountTarget = null; }
      }

      // ---- the floor under the feet ----
      if (this.hopY != null) {
        const d = this.hopY - this.playerY;
        this.playerY += d * Math.min(1, dt * 7);
        if (Math.abs(d) < 0.04) { this.playerY = this.hopY; this.hopY = null; }
        if (this.moveTarget) { this.moveTarget = null; this.hideRing(); this.vel.set(0, 0, 0); }
      } else {
        const gy = this.groundY(pos.x, pos.z, this.playerY);
        const rise = gy - this.playerY;
        const rate = rise > 0 ? 14 : 9;
        this.playerY += rise * Math.min(1, dt * rate);
        if (Math.abs(gy - this.playerY) < 0.004) this.playerY = gy;
      }
      if (this.playerY < 0) this.playerY = 0;
    }
    this.self.baseY = this.playerY;

    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.self.speed = sp;
    if (sp > 0.15) {
      const targetRot = Math.atan2(this.vel.x, this.vel.z);
      let d = targetRot - this.self.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.self.group.rotation.y += d * Math.min(1, dt * 11);
    }
    this.self.update(dt, t);
    this.tickBeds(dt, now, pos);


    // the destination ring: a slow pulse
    if (this.ring && this.ring.visible) {
      this.ringT = (this.ringT || 0) + dt;
      const s = 1 + Math.sin(this.ringT * 4) * 0.1;
      this.ring.scale.set(s, 1, s);
      this.ringMesh.material.opacity = 0.6 + 0.3 * Math.sin(this.ringT * 4);
      this.ringMesh.rotation.z = this.ringT * 0.8;
    }

    // inside a building?
    let inside = false;
    for (const b of (this.world && this.world.buildings) || []) {
      if (Math.abs(pos.x - b.x) < b.hw - 0.5 && Math.abs(pos.z - b.z) < b.hd - 0.5) { inside = true; break; }
    }
    if (inside !== this.inside) { this.inside = inside; this.onInsideChange(inside); }

    // camera, pulled in when a wall is in the way; inside a room it comes closer,
    // so a bed or a table in the corner is still in view
    const camTarget = new THREE.Vector3(pos.x, this.playerY + 1.55, pos.z);
    const wantDist = this.inside ? Math.min(this.dist, 5.2) : this.dist;
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch) + 0.08,
      Math.cos(this.yaw) * Math.cos(this.pitch)
    ).multiplyScalar(wantDist);
    const want = camTarget.clone().add(offset);
    want.y = Math.max(1.4, want.y);
    let d2 = wantDist;
    for (let s = 1; s <= 16; s++) {
      const f = s / 16;
      const px = camTarget.x + offset.x * f, pz = camTarget.z + offset.z * f;
      if (this.inCollider(px, pz, 0.45, true)) { d2 = wantDist * Math.max(0.42, f - 0.08); break; }
    }
    if (d2 < wantDist) want.copy(camTarget).add(offset.clone().multiplyScalar(d2 / wantDist));
    this.camera.position.lerp(want, 1 - Math.exp(-dt * 7));
    this.camera.lookAt(camTarget);
    /* a name is a world-sized sign: standing right under it fills the screen */
    const mineTag = this.avatars.get("self");
    if (mineTag && mineTag.tag && !this.lying) {
      mineTag.tag.visible = this.camera.position.distanceTo(camTarget) > 6.5;
    }
    /* a crown the camera sits inside steps out of the way, so the view is not a
       wall of leaves */
    if (this.foliage && this.foliage.length && t - (this._foliageAt || 0) > 0.18) {
      this._foliageAt = t;
      const cp = this.camera.position;
      for (const f of this.foliage) {
        const v = this._folV || (this._folV = new THREE.Vector3());
        v.setFromMatrixPosition(f.matrixWorld);
        const lim = typeof f.userData.foliage === "number" ? f.userData.foliage : 11;
        const hide = v.distanceTo(cp) < lim;
        if (f.visible === hide) f.visible = !hide;
      }
    }

    // peers (nearest few only)
    this.pickVisiblePeers(now * 1000);
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      const a = p.avatar;
      const kk = 1 - Math.exp(-dt * 8);
      a.group.position.x += (p.target.x - a.group.position.x) * kk;
      a.group.position.z += (p.target.z - a.group.position.z) * kk;
      let d = p.target.ry - a.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      a.group.rotation.y += d * Math.min(1, dt * 8);
      const moved = Math.hypot(p.target.x - a.group.position.x, p.target.z - a.group.position.z);
      a.speed = clamp(moved * 12, 0, 8);
      a.update(dt, t + (id.charCodeAt(0) % 7));
    }
    this.updateBubbles();

    for (const p of this.portals) p.update(t, dt);
    for (const g of this.guides) g.update(t, dt, now, pos);
    for (const kp of this.keepers) kp.update(t, dt, now, pos);
    for (const w of this.wardens) w.update(t, dt, now, pos);
    this.checkProximity(now, pos);
    for (const u of this.updaters) u(t, dt, this);

    if (this.time > this.teleportLock) {
      for (const p of this.portals) {
        if (Math.hypot(pos.x - p.group.position.x, pos.z - p.group.position.z) < 2.4) {
          this.teleportLock = this.time + 2.5;
          this.moveTarget = null;
          this.onTravel(p.destId);
          break;
        }
      }
    }

    // shockwaves and the pushed character leaving
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      const k = 1 - (now - w.t0) / w.life;
      if (k <= 0) {
        this.scene.remove(w.m);
        if (w.m.material) w.m.material.dispose();
        if (w.m.geometry) w.m.geometry.dispose();
        this.waves.splice(i, 1);
        continue;
      }
      if (w.sprite) {
        w.m.position.y = (w.y0 || 0.9) + (1 - k) * 0.8;
        w.m.material.opacity = 0.9 * k;
      } else {
        const sc = 1 + (1 - k) * 5.5;
        w.m.scale.set(sc, sc, 1);
        w.m.material.opacity = 0.9 * k;
      }
    }
    for (let i = this.pushes.length - 1; i >= 0; i--) {
      const ps = this.pushes[i];
      const p = this.avatars.get(ps.id);
      if (p) p.avatar.group.rotation.y += dt * 12;
      if (now >= ps.at) {
        this.removePeer(ps.id);
        this.pushes.splice(i, 1);
      }
    }
    // who is close enough to boop?
    const near = this.nearestPeer(2.8);
    if (near !== this.nearPeer) { this.nearPeer = near; this.onNearPeer(near); }

    this.updateBeacons();
    if (!this.skipRender) this.renderer.render(this.scene, this.camera);
    this.onMove(pos.x, pos.z, this.self.group.rotation.y, this.selfSleeping);
  }

  /* a deterministic run of the simulation, for the checks: the same frames,
     without waiting on a slow software renderer */
  advance(seconds, dt = 1 / 30) {
    if (!this.scene) return 0;
    const n = Math.max(1, Math.round(seconds / dt));
    this.fixedDt = dt;
    this.skipRender = true;
    for (let i = 0; i < n; i++) this.frame();
    this.skipRender = false;
    this.fixedDt = null;
    this.resize();
    this.renderer.render(this.scene, this.camera);
    return n;
  }

  updateBeacons() {
    if (!this.beacons.length || !this.camera) return;
    const t = this.time;
    this.portals.forEach((p, i) => {
      const beacon = this.beacons[i];
      if (!beacon) return;
      const v = p.group.position.clone();
      v.y = 5;
      const dist = Math.hypot(this.self.group.position.x - p.group.position.x, this.self.group.position.z - p.group.position.z);
      const proj = v.project(this.camera);
      const onScreen = proj.z < 1 && Math.abs(proj.x) < 0.92 && Math.abs(proj.y) < 0.9;
      // bearing relative to the camera's forward
      const dx = p.group.position.x - this.self.group.position.x;
      const dz = p.group.position.z - this.self.group.position.z;
      const to = Math.atan2(dx, dz);
      const fwd = Math.atan2(-Math.sin(this.yaw), -Math.cos(this.yaw));
      let rel = to - fwd;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      beacon.el.classList.toggle("onscreen", onScreen);
      beacon.arrow.style.transform = `rotate(${(rel * 180 / Math.PI) + 180}deg)`;
      beacon.name.textContent = `${SPACE_META[p.destId].short} ${dist.toFixed(0)}m`;
      beacon.el.style.opacity = onScreen ? "0.38" : "1";
      beacon.el.classList.toggle("near", dist < 3);
      void t;
    });
  }

  /* Walk up to a guard and his menu opens by itself. It will not open again
     until you have stepped away and come back. */
  checkProximity(now, pos) {
    if (now - this.lastProx < 0.18) return;
    this.lastProx = now;
    if (!this.self) return;
    let best = null, bestD = 99, kind = null;
    for (const k of this.keepers) {
      const d = Math.hypot(pos.x - k.position.x, pos.z - k.position.z);
      if (d < bestD) { bestD = d; best = k; kind = "keeper"; }
    }
    for (const g of this.guides) {
      const d = Math.hypot(pos.x - g.position.x, pos.z - g.position.z);
      if (d < bestD) { bestD = d; best = g; kind = "guide"; }
    }
    for (const w of this.wardens) {
      const d = Math.hypot(pos.x - w.position.x, pos.z - w.position.z);
      if (d < bestD) { bestD = d; best = w; kind = "warden"; }
    }
    this.nearNpc = best ? { kind, name: kind === "keeper" ? best.building.name : kind === "warden" ? "cloud posts" : best.destId, d: +bestD.toFixed(2) } : null;
    if (!best) { this.npcArmed = true; return; }
    if (bestD > 3.5) { this.npcArmed = true; return; }
    if (bestD <= 2.4 && this.npcArmed && now > this.npcCooldown) {
      this.npcArmed = false;
      this.npcCooldown = now + 2.0;
      this.moveTarget = null;
      this.moveQueue = null;
      this.hideRing();
      this.vel.set(0, 0, 0);
      if (kind === "keeper") this.onShop(best.building, best);
      else if (kind === "warden") this.onWarden(best);
      else this.onTalk(best.destId, "guide");
    }
  }

  /* frame one pillar, a little way off, for a look or a screenshot */
  lookAtPortal(i = 0) {
    const p = this.portals[i];
    if (!p || !this.self) return null;
    const dir = new THREE.Vector3(-p.group.position.x, 0, -p.group.position.z).normalize();
    this.self.group.position.set(p.group.position.x + dir.x * 7.6, 0, p.group.position.z + dir.z * 7.6);
    this.self.group.rotation.y = Math.atan2(-dir.x, -dir.z);
    this.yaw = Math.atan2(dir.x, dir.z);
    this.pitch = 0.26;
    this.dist = 10.5;
    this.teleportLock = this.time + 60;
    this.moveTarget = null;
    this.hideRing();
    return p.destId;
  }

  travelTo(spaceId) {
    this.buildSpace(spaceId);
    this.teleportLock = this.time + 1.2;
    this.resize();
  }

  /* Is the room framed so the pillars and buildings can be seen? */
  framing() {
    if (!this.camera || !this.self) return null;
    const cam = this.camera;
    const seen = (v) => {
      const p = v.clone().project(cam);
      return p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1;
    };
    const portals = this.portals.map((p) => seen(new THREE.Vector3(p.group.position.x, 6, p.group.position.z)));
    const doors = ((this.world && this.world.buildings) || []).map((b) => seen(new THREE.Vector3(b.door.x, 2, b.door.z)));
    return {
      portals, doors,
      portalsSeen: portals.filter(Boolean).length,
      doorsSeen: doors.filter(Boolean).length
    };
  }

  debug() {
    const peers = [];
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      peers.push({
        id, nick: p.nick,
        x: +p.avatar.group.position.x.toFixed(2), z: +p.avatar.group.position.z.toFixed(2),
        bubble: !!p.bubble
      });
    }
    const info = this.renderer ? this.renderer.info.render : { triangles: 0, calls: 0 };
    return {
      space: this.spaceId,
      active: this.active,
      inside: this.inside,
      self: this.self ? {
        x: +this.self.group.position.x.toFixed(2),
        z: +this.self.group.position.z.toFixed(2),
        y: +this.playerY.toFixed(2),
        ry: +this.self.group.rotation.y.toFixed(2)
      } : null,
      lying: this.lying ? this.lying.name : null,
      beds: this.beds.map((b) => ({ name: b.name, x: +b.x.toFixed(1), z: +b.z.toFixed(1), top: +b.top.toFixed(2) })),
      surfaces: this.surfaces.length,
      surfaceList: this.surfaces.map((s) => ({ kind: s.kind, y: +s.y.toFixed(2), x: +s.x.toFixed(1), z: +s.z.toFixed(1) })),
      platforms: this.platforms.map((p) => ({ name: p.name, y: +p.y.toFixed(2), x: +p.x.toFixed(1), z: +p.z.toFixed(1) })),
      ramps: this.ramps.map((r) => ({ name: r.name, y0: r.y0, y1: r.y1 })),
      climbs: this.climbs.map((c) => ({ name: c.name, x: +c.x.toFixed(1), z: +c.z.toFixed(1), topY: c.topY })),
      wardens: this.wardens.map((w) => ({ x: +w.position.x.toFixed(1), z: +w.position.z.toFixed(1) })),
      dest: this.moveTarget ? { x: +this.moveTarget.x.toFixed(2), z: +this.moveTarget.z.toFixed(2), ring: !!(this.ring && this.ring.visible) } : null,
      peers, avatars: this.avatars.size, peerCount: this.peerData.size, maxVisible: MAX_VISIBLE_PEERS,
      peersAll: [...this.peerData.values()].map((d) => ({ id: d.id, nick: d.nick, x: +d.x.toFixed(1), z: +d.z.toFixed(1) })),
      portals: this.portals.map((p) => ({ dest: p.destId, x: +p.group.position.x.toFixed(1), z: +p.group.position.z.toFixed(1) })),
      portalFx: this.portals.map((p) => ({
        dest: p.destId, flames: p.flames.length, labelled: !!p.label,
        light: false, column: !!p.column
      })),
      guides: this.guides.map((g) => ({ dest: g.destId, x: +g.position.x.toFixed(1), z: +g.position.z.toFixed(1) })),
      keepers: this.keepers.map((k) => ({ shop: k.building.name, x: +k.position.x.toFixed(1), z: +k.position.z.toFixed(1) })),
      buildings: ((this.world && this.world.buildings) || []).map((b) => ({ name: b.name, x: b.x, z: b.z })),
      triangles: info.triangles, calls: info.calls,
      colliders: (this.world && this.world.colliders || []).length,
      boxes: (this.world && this.world.boxes || []).length,
      outfit: this.outfitMask,
      halo: this.haloScore,
      level: this.level,
      stage: this.self ? this.self.stage : 0,
      scale: this.self ? +this.self.group.scale.x.toFixed(2) : 1,
      nearPeer: this.nearPeer,
      waves: this.waves.length,
      nearNpc: this.nearNpc,
      selfHalo: this.self ? { score: this.self.score, ring: !!(this.self.haloRing && this.self.scoreGroup && this.self.scoreGroup.visible), label: this.self.scoreTextValue } : null,
      peerHalos: [...this.peerData.values()].map((d) => ({ id: d.id, halo: d.halo || 0 })),
      framing: this.framing()
    };
  }
}

function findOwner(obj, key) {
  let o = obj;
  while (o) {
    if (o.userData && o.userData[key]) return o.userData[key];
    o = o.parent;
  }
  return null;
}
