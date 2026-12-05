/* Healu Sleep — the walkable rooms, the character, the guides and the portals. */

import * as THREE from "./vendor/three.module.min.js";
import { buildSpace, SPACE_ORDER, SPACE_META } from "./spaces.js";
import { GEO, lam, glow, mesh, glowTexture, cloudTexture, sprite, textSprite, rand, clamp } from "./props.js";
import { Avatar, maskToEquip } from "./avatar.js";

const SKINS = [0xF4DCC2, 0xEACBA8, 0xD9AE86, 0xC39372, 0xF7E7D4];
const MAX_VISIBLE_PEERS = 10;
const MAX_BUBBLES = 4;
const BUBBLE_RANGE = 9.5;
const COLORS = [0xf2a2a2, 0xf5c77e, 0x9fd8a6, 0x8fc2e8, 0xc3a6ea, 0xf0a6d2, 0xe8d39a, 0x9fe0d4];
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

/* ------------------------------------------------------------ portals */

class Portal {
  constructor(destId, position, onTravel) {
    this.destId = destId;
    this.onTravel = onTravel;
    this.group = new THREE.Group();
    this.group.position.copy(position);
    const [c1, c2] = PORTAL_COLORS[destId] || [0xffc27a, 0xffe6c4];
    this.c1 = c1;

    this.ringA = mesh(new THREE.TorusGeometry(2.05, 0.07, 6, 40), glow(c1, 0.85));
    this.ringA.rotation.x = -Math.PI / 2;
    this.ringA.position.y = 0.08;
    this.group.add(this.ringA);
    this.ringB = mesh(new THREE.TorusGeometry(1.5, 0.035, 6, 32), glow(c2, 0.6));
    this.ringB.rotation.x = -Math.PI / 2;
    this.ringB.position.y = 0.16;
    this.group.add(this.ringB);

    const colTex = canvasTexGradient();
    this.column = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.95, 15, 18, 1, true),
      new THREE.MeshBasicMaterial({
        map: colTex, color: c1, transparent: true, opacity: 0.28,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
      })
    );
    this.column.position.y = 7.5;
    this.group.add(this.column);

    this.puffs = [];
    for (let i = 0; i < 8; i++) {
      const p = sprite(cloudTexture(), c2, 0.14 + Math.random() * 0.14, rand(2.2, 4.0));
      p.position.set(rand(-1.0, 1.0), rand(1, 13), rand(-1.0, 1.0));
      p.userData.y0 = p.position.y;
      this.group.add(p);
      this.puffs.push(p);
    }

    this.sparkCount = 90;
    const pos = new Float32Array(this.sparkCount * 3);
    this.seed = new Float32Array(this.sparkCount);
    this.speed = new Float32Array(this.sparkCount);
    for (let i = 0; i < this.sparkCount; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 1.6;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = Math.sin(a) * r;
      this.seed[i] = Math.random() * 6.283;
      this.speed[i] = rand(0.5, 1.6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.sparks = new THREE.Points(geo, new THREE.PointsMaterial({
      color: c2, size: 0.16, map: glowTexture(), transparent: true, opacity: 0.95,
      depthWrite: false, blending: THREE.AdditiveBlending, fog: false
    }));
    this.group.add(this.sparks);

    const meta = SPACE_META[destId];
    this.label = textSprite(meta.name, { size: 46, height: 0.72, color: "#FFF6E8" });
    this.label.position.set(0, 15.6, 0);
    this.group.add(this.label);
    this.sub = textSprite(meta.hz + " · step in to travel", { size: 28, height: 0.34, color: "#E9DCC6", weight: 400 });
    this.sub.position.set(0, 14.6, 0);
    this.group.add(this.sub);

    const halo = sprite(glowTexture(), c1, 0.26, 9);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    this.group.add(halo);

    for (const h of [this.column, this.ringA, this.label, this.sub]) h.userData.portal = this;
  }

  update(t) {
    this.ringA.rotation.z = t * 0.25;
    this.ringB.rotation.z = -t * 0.45;
    const pulse = 0.55 + 0.45 * Math.sin(t * 0.9 + this.group.position.x * 0.1);
    this.column.material.opacity = 0.2 + 0.13 * pulse;
    this.label.material.opacity = 0.82 + 0.18 * pulse;
    for (const p of this.puffs) {
      p.position.y = 1 + ((p.userData.y0 + t * 0.5) % 13);
      p.material.opacity = 0.1 + 0.1 * Math.sin(t * 0.6 + p.userData.y0);
    }
    const arr = this.sparks.geometry.attributes.position;
    for (let i = 0; i < this.sparkCount; i++) {
      let y = arr.array[i * 3 + 1] + this.speed[i] * 0.035;
      if (y > 16) y = 0;
      arr.array[i * 3 + 1] = y;
      arr.array[i * 3] += Math.sin(t * 0.8 + this.seed[i]) * 0.004;
      arr.array[i * 3 + 2] += Math.cos(t * 0.7 + this.seed[i]) * 0.004;
    }
    arr.needsUpdate = true;
  }
}

let _colTex = null;
function canvasTexGradient() {
  if (_colTex) return _colTex;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, "rgba(255,255,255,0.9)");
  grd.addColorStop(0.3, "rgba(255,255,255,0.38)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
  _colTex = new THREE.CanvasTexture(c);
  _colTex.colorSpace = THREE.SRGBColorSpace;
  return _colTex;
}

/* ------------------------------------------------------------ guide NPC */

class Guide {
  constructor(destId, position, portal, spaceId) {
    this.destId = destId;
    this.portal = portal;
    this.id = "guide-" + destId;
    const color = (PORTAL_COLORS[destId] || [0xffc27a])[0];
    const av = new Avatar(new THREE.Color(color).multiplyScalar(0.85).getHex(), 0xf0d6b8);
    av.group.scale.setScalar(0.92);
    av.group.position.copy(position);
    this.avatar = av;
    this.group = av.group;
    this.baseY = position.y;
    this.group.lookAt(portal.group.position.x, 0, portal.group.position.z);

    // a little hat, so the guides read as staff of the place
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.ConeGeometry(0.42, 0.42, 10), lam(new THREE.Color(color).multiplyScalar(0.7).getHex()), 0, 0.32, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 12), lam(new THREE.Color(color).multiplyScalar(0.6).getHex()), 0, 0.14, 0));
    hat.position.y = 1.72;
    this.group.add(hat);
    this.hat = hat;

    const meta = SPACE_META[destId];
    this.label = textSprite("→ " + meta.name, { size: 42, height: 0.5, color: "#FFF3E2" });
    this.label.position.set(0, 2.72, 0);
    this.group.add(this.label);
    this.sub = textSprite(meta.hz + " · " + meta.eyebrow.toLowerCase(), { size: 28, height: 0.32, color: "#E7DAC6", weight: 400 });
    this.sub.position.set(0, 2.3, 0);
    this.group.add(this.sub);

    this.bubble = null;
    this.bubbleUntil = 0;
    this.lastHint = -99;
    for (const c of this.group.children) c.userData.guide = this;
  }

  get position() { return this.group.position; }

  showBubble(text, seconds, now) {
    if (this.bubble) this.group.remove(this.bubble);
    const lines = wrap(text, 30);
    const b = textSprite(lines.join("\n"), {
      size: 36, height: 0.38, color: "#241f2b", bg: "rgba(255,249,238,0.95)", stroke: "rgba(255,255,255,0.7)"
    });
    b.position.set(0, 3.3, 0);
    this.group.add(b);
    this.bubble = b;
    this.bubbleUntil = now + seconds;
  }

  update(t, dt, now, playerPos) {
    this.avatar.speed = 0;
    this.avatar.update(dt, t * 0.6);
    this.hat.rotation.y = Math.sin(t * 0.4) * 0.05;
    const d = Math.hypot(playerPos.x - this.group.position.x, playerPos.z - this.group.position.z);
    if (d < 5.2 && now - this.lastHint > 22) {
      this.lastHint = now;
      const meta = SPACE_META[this.destId];
      this.showBubble(`${meta.name}. ${meta.line}`, 8, now);
    }
    if (this.bubble) {
      if (now > this.bubbleUntil) { this.group.remove(this.bubble); this.bubble = null; }
      else this.bubble.material.opacity = clamp((this.bubbleUntil - now) / 1.2, 0, 1);
    }
    this.label.material.opacity = d < 16 ? 1 : 0.75;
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
    this.stickEl = opts.stickEl;
    this.container = opts.container;
    this.onTravel = opts.onTravel || (() => {});
    this.onMove = opts.onMove || (() => {});
    this.onTalk = opts.onTalk || (() => {});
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
    this.avatars = new Map();
    this.peerData = new Map();
    this.lastVisiblePick = 0;
    this.updaters = [];
    this.input = { keys: new Set(), stick: { x: 0, y: 0 } };
    this.yaw = 0; this.pitch = 0.2; this.dist = 9.5;
    this.vel = new THREE.Vector3();
    this.raf = null;
    this.time = 0;
    this.pointer = null;
    this.pointers = null;
    this.pinch = null;
    this.dragged = 0;
    this.self = null;
    this.nick = "";
    this.outfitMask = 0;
    this.profile = Object.assign({ animal: "bunny", gender: "neutral" }, opts.profile || {});
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._tmp = new THREE.Vector3();
    this._ray = new THREE.Raycaster();
    this.inside = false;
    this.selfBubble = null;
    this.fps = 0;
    this._fpsAcc = 0;
    this._fpsN = 0;
    this.teleportLock = 0;
  }

  ensureRenderer() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: false, alpha: false,
      powerPreference: "high-performance", preserveDrawingBuffer: false
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // r160 defaults to physical light units, which leaves these soft rooms black
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 900);
    this.bindInput();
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

    const built = buildSpace(spaceId);
    this.world = built;
    // three r160 reads light intensity in physical units; these rooms are built
    // around the older, gentler numbers, so lift them to match.
    built.group.traverse((o) => {
      if (!o.isLight) return;
      if (o.isHemisphereLight) o.intensity *= 4.2;
      else if (o.isDirectionalLight) o.intensity *= 4.4;
      else if (o.isPointLight) o.intensity *= 16;
    });
    scene.fog = new THREE.FogExp2(new THREE.Color(built.fog || "#0a0812").getHex(), 0.0075);
    scene.add(new THREE.AmbientLight(0xb9a8c8, 0.34));
    scene.add(built.group);

    // four portals to the neighbouring rooms in the ring
    const idx = SPACE_ORDER.indexOf(spaceId);
    const n = SPACE_ORDER.length;
    const neighbours = [-2, -1, 1, 2].map((d) => SPACE_ORDER[(idx + d + n) % n]);
    const radius = Math.max(26, Math.min(52, (built.radius || 60) * 0.62));
    const start = Math.PI * 0.25;
    neighbours.forEach((dest, i) => {
      const angle = start + (i / 4) * Math.PI * 2;
      let px = Math.cos(angle) * radius, pz = Math.sin(angle) * radius;
      // keep the portal out of the walls of a building
      for (let k = 0; k < 5; k++) {
        if (!this.inCollider(px, pz, 3.5)) break;
        px *= 0.82; pz *= 0.82;
      }
      const p = new Portal(dest, new THREE.Vector3(px, 0, pz), this.onTravel);
      scene.add(p.group);
      this.portals.push(p);

      // the guide stands between the cloud and the middle of the room
      const gx = px * 0.86, gz = pz * 0.86;
      const guide = new Guide(dest, new THREE.Vector3(gx, 0, gz), p, spaceId);
      scene.add(guide.group);
      this.guides.push(guide);
    });

    const self = new Avatar({ animal: this.profile.animal, gender: this.profile.gender });
    self.setEquip(maskToEquip(this.outfitMask));
    scene.add(self.group);
    this.self = self;
    const spawn = built.spawn;
    self.group.position.set(spawn.x, 0, spawn.z);
    this.yaw = 0;
    self.group.rotation.y = Math.PI;
    this.camera.position.set(spawn.x, 7, spawn.z + 10);
    this.vel.set(0, 0, 0);
    this.teleportLock = this.time + 1.2;

    this.avatars.clear();
    this.peerData.clear();
    this.avatars.set("self", { avatar: self, isSelf: true, target: { x: spawn.x, z: spawn.z, ry: 0 }, tag: null, bubble: null, bubbleUntil: 0 });
    this.addTag(self, this.nick || "You", true);
  }

  disposeScene() {
    const shared = new Set(Object.values(GEO));
    this.scene.traverse((node) => {
      if (node.geometry && !shared.has(node.geometry)) node.geometry.dispose();
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (!m || typeof m.dispose !== "function") continue;
          if (m.map && m.map.isCanvasTexture) m.map.dispose();
          m.dispose();
        }
      }
    });
    this.scene.clear();
    this.scene = null;
    this.world = null;
  }

  addTag(avatar, text, isSelf) {
    const tag = textSprite(text, { size: 40, height: 0.4, color: isSelf ? "#FFEFD6" : "#E9ECFF" });
    tag.position.set(0, 2.18, 0);
    avatar.group.add(tag);
    return tag;
  }

  setNickname(nick) {
    this.nick = nick;
    const me = this.avatars.get("self");
    if (me) {
      if (me.tag) me.avatar.group.remove(me.tag);
      me.tag = this.addTag(me.avatar, nick, true);
    }
  }

  setEquip(mask) {
    this.outfitMask = mask;
    if (this.self) this.self.setEquip(maskToEquip(mask));
    // peers whose outfit we know follow the same mask
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      if (p.outfitMask !== undefined) p.avatar.setEquip(maskToEquip(p.outfitMask));
    }
  }

  addPeer(id, nick, pose, profile) {
    const existing = this.peerData.get(id);
    this.peerData.set(id, Object.assign({
      id, nick: nick || "Someone",
      x: pose.x || 0, z: pose.z || 0, ry: pose.ry || 0,
      animal: (profile && profile.animal) || "bunny",
      gender: (profile && profile.gender) || "neutral",
      outfit: undefined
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
    this.scene.children; // no-op keeps linters quiet about unused reads
    const old = p.avatar.group.children.find((c) => c.userData.isTag);
    if (old) p.avatar.group.remove(old);
    p.tag = this.addTag(p.avatar, nick, false);
  }

  movePeer(id, x, z, ry, nick, outfit, profile) {
    let d = this.peerData.get(id);
    if (!d) {
      this.addPeer(id, nick || "Someone", { x, z, ry }, profile);
      d = this.peerData.get(id);
    }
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

  /* Only the nearest few people are drawn: a room can hold hundreds. */
  pickVisiblePeers(now) {
    if (now - this.lastVisiblePick < 250) return;
    this.lastVisiblePick = now;
    const me = this.self ? this.self.group.position : { x: 0, z: 0 };
    const all = [];
    for (const [id, d] of this.peerData) {
      all.push({ id, d, dist: Math.hypot(d.x - me.x, d.z - me.z) });
    }
    all.sort((a, b) => a.dist - b.dist);
    const keep = new Set(all.slice(0, MAX_VISIBLE_PEERS).map((p) => p.id));
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      if (!keep.has(id)) {
        this.scene.remove(p.avatar.group);
        this.avatars.delete(id);
      }
    }
    for (const { id } of all.slice(0, MAX_VISIBLE_PEERS)) {
      if (this.avatars.has(id)) continue;
      const d = this.peerData.get(id);
      const av = new Avatar({ animal: d.animal, gender: d.gender });
      av.group.position.set(d.x, 0, d.z);
      av.group.rotation.y = d.ry || 0;
      if (typeof d.outfit === "number") av.setEquip(maskToEquip(d.outfit));
      this.scene.add(av.group);
      this.addTag(av, d.nick, false);
      this.avatars.set(id, {
        avatar: av, nick: d.nick, isSelf: false,
        profile: { animal: d.animal, gender: d.gender },
        outfitMask: d.outfit,
        target: { x: d.x, z: d.z, ry: d.ry || 0 },
        tag: null, bubble: null, bubbleUntil: 0
      });
    }
  }

  showBubble(id, text, seconds = 9) {
    if (!text) return;
    if (id === "self") {
      this.selfBubble = { text, until: this.time + seconds };
      return;
    }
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

  /* Bubbles belong to a conversation: only someone close, facing you, gets one
     on screen, and never more than four at once. The chat log keeps everything. */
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
      if (!fresh) {
        if (p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; }
        continue;
      }
      const dx = p.avatar.group.position.x - me.position.x;
      const dz = p.avatar.group.position.z - me.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > BUBBLE_RANGE) {
        if (p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; }
        continue;
      }
      const toPeer = new THREE.Vector3(dx, 0, dz).normalize();
      const peerF = new THREE.Vector3(Math.sin(d.ry || 0), 0, Math.cos(d.ry || 0));
      const iSeeThem = myF.dot(toPeer) > 0.3;
      const theySeeMe = peerF.dot(toPeer.clone().negate()) > 0.25;
      if (!iSeeThem || !theySeeMe) {
        if (p.bubble) { p.avatar.group.remove(p.bubble); p.bubble = null; }
        continue;
      }
      candidates.push({ p, dist, d });
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const chosen = candidates.slice(0, MAX_BUBBLES);
    const chosenSet = new Set(chosen.map((c) => c.p));
    for (const [id, p] of this.avatars) {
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
      const left = d.bubbleUntil - this.time;
      p.bubble.material.opacity = clamp(left / 1.4, 0, 1);
      p.bubble.position.y = 2.95 + Math.sin(this.time * 2) * 0.03;
    }

    // my own bubble is shown when someone close is facing me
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

  /* ---- input ---- */
  bindInput() {
    const c = this.canvas;
    c.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (!this.pointers) this.pointers = new Map();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: this.dist };
      }
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.dragged = 0;
    }, { passive: true });

    c.addEventListener("pointermove", (e) => {
      if (!this.pointers || !this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2 && this.pinch) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.dist = clamp(this.pinch.dist * (this.pinch.d / Math.max(1, d)), 4.5, 18);
        return;
      }
      if (!this.pointer || this.pointer.id !== e.pointerId) return;
      const dx = e.clientX - this.pointer.x, dy = e.clientY - this.pointer.y;
      this.pointer.x = e.clientX; this.pointer.y = e.clientY;
      this.dragged += Math.abs(dx) + Math.abs(dy);
      this.yaw -= dx * 0.0055;
      this.pitch = clamp(this.pitch + dy * 0.004, -0.1, 0.95);
    }, { passive: true });

    const end = (e) => {
      if (this.pointers) this.pointers.delete(e.pointerId);
      if (this.pointers && this.pointers.size < 2) this.pinch = null;
      if (this.pointer && this.pointer.id === e.pointerId) {
        if (this.dragged < 9) this.tap(e.clientX, e.clientY);
        this.pointer = null;
      }
    };
    c.addEventListener("pointerup", end, { passive: true });
    c.addEventListener("pointercancel", end, { passive: true });

    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.dist = clamp(this.dist + e.deltaY * 0.01, 4.5, 18);
    }, { passive: false });

    if (this.stickEl) {
      const knob = this.stickEl.querySelector(".stick-knob");
      let sid = null;
      const move = (e) => {
        if (sid !== e.pointerId) return;
        const r = this.stickEl.getBoundingClientRect();
        let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        const len = Math.hypot(dx, dy);
        if (len > 1) { dx /= len; dy /= len; }
        this.input.stick.x = dx;
        this.input.stick.y = dy;
        if (knob) knob.style.transform = `translate(${dx * 18}px, ${dy * 18}px)`;
      };
      const up = (e) => {
        if (sid !== e.pointerId) return;
        sid = null;
        this.input.stick.x = 0; this.input.stick.y = 0;
        if (knob) knob.style.transform = "translate(0,0)";
      };
      this.stickEl.addEventListener("pointerdown", (e) => {
        sid = e.pointerId;
        try { this.stickEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        move(e);
      }, { passive: true });
      this.stickEl.addEventListener("pointermove", move, { passive: true });
      this.stickEl.addEventListener("pointerup", up, { passive: true });
      this.stickEl.addEventListener("pointercancel", up, { passive: true });
    }

    this._keys = {
      down: (e) => {
        if (!this.active) return;
        const tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        const key = e.key.toLowerCase();
        if ("wasd".includes(key) || key.startsWith("arrow")) {
          this.input.keys.add(key);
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

  tap(clientX, clientY) {
    if (!this.scene) return;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this._ray.setFromCamera(ndc, this.camera);

    const guides = [];
    for (const g of this.guides) guides.push(g.group);
    const gHits = this._ray.intersectObjects(guides, true);
    if (gHits.length) {
      const g = gHits[0].object.userData.guide || (gHits[0].object.parent && gHits[0].object.parent.userData.guide);
      const guide = g || this.guides.find((x) => x.group === gHits[0].object.parent);
      if (guide) { this.onTalk(guide.destId, "guide"); return; }
    }

    const targets = [];
    for (const p of this.portals) targets.push(p.column, p.ringA, p.label, p.sub);
    const hits = this._ray.intersectObjects(targets, false);
    if (hits.length && hits[0].object.userData.portal) {
      this.onTravel(hits[0].object.userData.portal.destId);
    }
  }

  talkToNearest() {
    if (!this.self) return;
    const p = this.self.group.position;
    let best = null, bestD = 7;
    for (const g of this.guides) {
      const d = Math.hypot(g.position.x - p.x, g.position.z - p.z);
      if (d < bestD) { bestD = d; best = g; }
    }
    if (best) this.onTalk(best.destId, "guide");
  }

  /* ---- collision ---- */
  inCollider(x, z, pad = 0.5) {
    const list = (this.world && this.world.colliders) || [];
    for (const c of list) {
      if (Math.abs(x - c.x) < c.hw + pad && Math.abs(z - c.z) < c.hd + pad) return true;
    }
    return false;
  }

  resolveCollisions(pos) {
    const list = (this.world && this.world.colliders) || [];
    const r = 0.55;
    for (const c of list) {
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
    const dt = Math.min(0.05, this.clock.getDelta());
    this.time += dt;
    this._fpsAcc += dt; this._fpsN += 1;
    if (this._fpsN >= 10) { this.fps = this._fpsN / this._fpsAcc; this._fpsAcc = 0; this._fpsN = 0; }
    const t = this.time;
    const now = performance.now() / 1000;

    let ix = 0, iz = 0;
    const k = this.input.keys;
    if (k.has("w") || k.has("arrowup")) iz -= 1;
    if (k.has("s") || k.has("arrowdown")) iz += 1;
    if (k.has("a") || k.has("arrowleft")) ix -= 1;
    if (k.has("d") || k.has("arrowright")) ix += 1;
    ix += this.input.stick.x;
    iz += this.input.stick.y;
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }

    // the camera sits behind the character; "forward" is into the screen
    const forward = this._tmp.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const dir = new THREE.Vector3().addScaledVector(forward, -iz).addScaledVector(right, ix);
    if (dir.lengthSq() > 0) dir.normalize();

    const speed = 8.4;
    const targetVel = dir.multiplyScalar(speed * Math.min(1, len));
    this.vel.lerp(targetVel, 1 - Math.exp(-dt * 9));
    if (this.vel.lengthSq() < 0.0004) this.vel.set(0, 0, 0);

    const pos = this.self.group.position;
    pos.x += this.vel.x * dt;
    pos.z += this.vel.z * dt;
    if (this.world && this.world.clamp) this.world.clamp(pos);
    this.resolveCollisions(pos);

    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.self.speed = sp;
    if (sp > 0.15) {
      const targetRot = Math.atan2(this.vel.x, this.vel.z);
      let d = targetRot - this.self.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.self.group.rotation.y += d * Math.min(1, dt * 10);
    }
    this.self.update(dt, t);

    // inside a building?
    let inside = false;
    const boxes = this.world && this.world.boxes;
    if (boxes) {
      for (const b of boxes) {
        if (Math.abs(pos.x - b.x) < b.hw - 0.6 && Math.abs(pos.z - b.z) < b.hd - 0.6) { inside = true; break; }
      }
    }
    if (inside !== this.inside) { this.inside = inside; this.onInsideChange(inside); }

    // camera, pulled in when a wall is in the way
    const camTarget = new THREE.Vector3(pos.x, 1.75, pos.z);
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch) + 0.22,
      Math.cos(this.yaw) * Math.cos(this.pitch)
    ).multiplyScalar(this.dist);
    const want = camTarget.clone().add(offset);
    want.y = Math.max(1.0, want.y);
    let d2 = this.dist;
    for (let s = 1; s <= 6; s++) {
      const f = s / 6;
      const px = camTarget.x + offset.x * f, pz = camTarget.z + offset.z * f;
      if (this.inCollider(px, pz, 0.3)) { d2 = this.dist * Math.max(0.25, f - 0.12); break; }
    }
    if (d2 < this.dist) {
      want.copy(camTarget).add(offset.clone().multiplyScalar(d2 / this.dist));
    }
    this.camera.position.lerp(want, 1 - Math.exp(-dt * 7));
    this.camera.lookAt(camTarget);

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

    for (const p of this.portals) p.update(t);
    for (const g of this.guides) g.update(t, dt, now, pos);
    for (const u of this.updaters) u(t, dt);

    if (this.time > this.teleportLock) {
      for (const p of this.portals) {
        if (Math.hypot(pos.x - p.group.position.x, pos.z - p.group.position.z) < 1.75) {
          this.teleportLock = this.time + 2.5;
          this.onTravel(p.destId);
          break;
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.onMove(pos.x, pos.z, this.self.group.rotation.y);
  }

  travelTo(spaceId) {
    this.buildSpace(spaceId);
    this.teleportLock = this.time + 1.5;
    this.resize();
  }

  debug() {
    const peers = [];
    for (const [id, p] of this.avatars) {
      if (p.isSelf) continue;
      peers.push({
        id, nick: p.nick,
        x: +p.avatar.group.position.x.toFixed(2), z: +p.avatar.group.position.z.toFixed(2),
        bubble: p.bubble ? true : false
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
        ry: +this.self.group.rotation.y.toFixed(2)
      } : null,
      peers, avatars: this.avatars.size, peerCount: this.peerData.size, maxVisible: MAX_VISIBLE_PEERS,
      peersAll: [...this.peerData.values()].map((d) => ({ id: d.id, nick: d.nick, x: +d.x.toFixed(1), z: +d.z.toFixed(1) })),
      portals: this.portals.map((p) => ({ dest: p.destId, x: +p.group.position.x.toFixed(1), z: +p.group.position.z.toFixed(1) })),
      guides: this.guides.map((g) => ({ dest: g.destId, x: +g.position.x.toFixed(1), z: +g.position.z.toFixed(1) })),
      triangles: info.triangles, calls: info.calls,
      colliders: (this.world && this.world.colliders || []).length,
      boxes: (this.world && this.world.boxes || []).length,
      outfit: this.outfitMask
    };
  }
}
