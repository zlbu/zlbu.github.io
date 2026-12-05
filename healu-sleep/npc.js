/* Healu Sleep — the staff of the rooms.
   Not animals like you: a royal guard on duty, in the crimson tunic and white
   belt of a changing-of-the-guard ceremony, under a tall black bearskin with a
   gold chinstrap. One stands by every pillar, one by every door. */

import * as THREE from "./vendor/three.module.min.js";
import { GEO, lam, mesh, glowTexture, sprite } from "./props.js";

const CACHE = new Map();
export const NPC_GEOMETRIES = [];

function geo(name, make) {
  if (!CACHE.has(name)) { const g = make(); CACHE.set(name, g); NPC_GEOMETRIES.push(g); }
  return CACHE.get(name);
}

const MAT = new Map();
function mat(key, color, opts) {
  if (!MAT.has(key)) MAT.set(key, new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {})));
  return MAT.get(key);
}

const CRIMSON = 0xA31C24;
const TUNIC_DARK = 0x7A121A;
const GOLD = 0xE8C060;
const BLACK = 0x141216;

let _gilt = null;
function giltTexture() {
  if (_gilt) return _gilt;
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(12, 10, 1, 16, 16, 16);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.5, "rgba(255,240,200,0.85)");
  grd.addColorStop(1, "rgba(255,210,140,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  _gilt = new THREE.CanvasTexture(c);
  _gilt.colorSpace = THREE.SRGBColorSpace;
  return _gilt;
}

export class Guard {
  constructor(opts = {}) {
    this.kind = opts.kind || "guide";      // "guide" by a pillar, "keeper" by a door
    this.accent = opts.accent != null ? opts.accent : 0xffc79a;
    this.group = new THREE.Group();
    this.phase = Math.random() * 6.28;
    this.salute = 0;
    this.time = 0;

    const skin = mat("skin", opts.skin || 0xF1D2B4);
    const crimson = mat("crimson", opts.tunic || CRIMSON);
    const crimsonDark = mat("crimsonDark", TUNIC_DARK);
    const gold = new THREE.MeshPhongMaterial({ color: GOLD, shininess: 90, specular: 0xfff0c0 });
    const black = mat("black", BLACK);
    const white = mat("white", 0xF6F1E6);
    const dark = new THREE.MeshBasicMaterial({ color: 0x241d33 });

    // ---- boots and trousers ----
    for (const sx of [-1, 1]) {
      this.group.add(mesh(GEO.box, black, sx * 0.115, 0.05, 0.03, 0.17, 0.1, 0.3));
      this.group.add(mesh(GEO.cyl, black, sx * 0.115, 0.32, 0, 0.075, 0.5, 0.075));
    }
    // a black trouser block, so the legs read as one dark mass
    this.group.add(mesh(GEO.cyl, black, 0, 0.55, 0, 0.235, 0.24, 0.2));

    // ---- the tunic ----
    const tunic = mesh(new THREE.CylinderGeometry(0.245, 0.3, 0.74, 18), crimson, 0, 1.02, 0);
    this.group.add(tunic);
    // a darker back panel, so it turns in the light
    const back = mesh(new THREE.CylinderGeometry(0.246, 0.301, 0.74, 18, 1, true, Math.PI * 0.55, Math.PI * 0.9), crimsonDark);
    back.position.y = 1.02;
    this.group.add(back);
    // white collar
    const collar = mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 18), white, 0, 1.39, 0);
    collar.rotation.x = Math.PI / 2;
    this.group.add(collar);
    // gold buttons down the front
    for (let i = 0; i < 5; i++) {
      const b = mesh(GEO.sphHi, gold, 0, 1.28 - i * 0.12, 0.285 - i * 0.008, 0.026, 0.026, 0.022);
      this.group.add(b);
    }
    // white belt and gold buckle
    this.group.add(mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.09, 18), white, 0, 0.86, 0));
    this.group.add(mesh(GEO.box, gold, 0, 0.86, 0.29, 0.1, 0.08, 0.03));
    // epaulettes
    for (const sx of [-1, 1]) {
      this.group.add(mesh(GEO.box, gold, sx * 0.26, 1.36, 0, 0.14, 0.05, 0.16));
    }

    // ---- arms ----
    this.arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 0.28, 1.3, 0);
      arm.add(mesh(GEO.cyl, crimson, 0, -0.2, 0, 0.075, 0.42, 0.075));
      arm.add(mesh(GEO.cyl, white, 0, -0.42, 0, 0.08, 0.07, 0.08));   // cuff
      arm.add(mesh(GEO.sphHi, black, 0, -0.47, 0.01, 0.062, 0.07, 0.062)); // glove
      this.group.add(arm);
      this.arms.push(arm);
    }

    // ---- head ----
    const head = new THREE.Group();
    head.position.y = 1.62;
    this.group.add(head);
    this.head = head;
    head.add(mesh(GEO.sphHi, skin, 0, 0, 0, 0.17, 0.19, 0.17));
    // eyes
    for (const sx of [-1, 1]) {
      head.add(mesh(GEO.sphHi, dark, sx * 0.065, 0.02, 0.155, 0.024, 0.032, 0.014));
      head.add(mesh(GEO.sphHi, mat("spark", 0xffffff), sx * 0.072, 0.035, 0.168, 0.008, 0.01, 0.006));
    }
    // a small nose and a moustache, so the face reads as a guard
    head.add(mesh(GEO.sphHi, mat("nose", 0xE0B494), 0, -0.03, 0.165, 0.022, 0.02, 0.02));
    head.add(mesh(GEO.box, mat("tash", 0x3A2A22), 0, -0.07, 0.168, 0.09, 0.022, 0.02));
    // ears
    for (const sx of [-1, 1]) head.add(mesh(GEO.sphHi, skin, sx * 0.16, 0.0, 0, 0.03, 0.045, 0.03));

    // ---- the bearskin ----
    this.bearskin = new THREE.Group();
    this.bearskin.position.y = 0.16;
    head.add(this.bearskin);
    const fur = new THREE.MeshLambertMaterial({ color: 0x1A171C });
    this.bearskin.add(mesh(new THREE.CylinderGeometry(0.225, 0.205, 0.56, 16), fur, 0, 0.33, 0));
    this.bearskin.add(mesh(GEO.sphHi, fur, 0, 0.6, 0, 0.225, 0.11, 0.225));
    // a soft fur bumpiness
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.bearskin.add(mesh(GEO.sphHi, fur, Math.cos(a) * 0.2, 0.18 + (i % 3) * 0.16, Math.sin(a) * 0.2, 0.07, 0.09, 0.07));
    }
    // the gold chinstrap, curved under the jaw
    const strap = mesh(new THREE.TorusGeometry(0.175, 0.012, 5, 18, Math.PI * 1.05), gold, 0, 0.02, 0.02);
    strap.rotation.z = Math.PI;
    strap.rotation.x = 0.1;
    head.add(strap);
    // the white hackle on the side
    const hackle = mesh(new THREE.ConeGeometry(0.05, 0.3, 8), mat("hackle", 0xF3EDE0), 0.19, 0.36, 0.04);
    hackle.rotation.z = -0.2;
    this.bearskin.add(hackle);

    // ---- a small badge on the tunic: shop or guide ----
    const badge = sprite(giltTexture(), this.accent, 0.95, 0.26);
    badge.position.set(0.16, 1.2, 0.26);
    this.group.add(badge);
    this.badge = badge;

    // a warm lamp at his feet, so he is findable in a dark room
    this.glow = sprite(glowTexture(), this.accent, 0.3, 2.4);
    this.glow.rotation.x = -Math.PI / 2;
    this.glow.position.y = 0.02;
    this.group.add(this.glow);

    this.group.traverse((o) => { o.userData.npc = this; });
  }

  get position() { return this.group.position; }

  update(dt, t, playerPos) {
    this.time = t;
    // a patient, ceremonial stillness with a slow breath
    const breathe = Math.sin(t * 1.1 + this.phase) * 0.012;
    this.group.position.y = breathe;
    this.head.rotation.y = Math.sin(t * 0.3 + this.phase) * 0.12;
    this.head.rotation.z = Math.sin(t * 0.22 + this.phase) * 0.02;
    this.badge.material.opacity = 0.75 + 0.25 * Math.sin(t * 2.1 + this.phase);
    this.glow.material.opacity = 0.24 + 0.08 * Math.sin(t * 1.7 + this.phase);

    // he turns to you when you come close, and salutes
    if (playerPos) {
      const dx = playerPos.x - this.group.position.x;
      const dz = playerPos.z - this.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 4.2) {
        const want = Math.atan2(dx, dz) - this.group.rotation.y;
        const turn = Math.atan2(Math.sin(want), Math.cos(want));
        this.head.rotation.y += turn * Math.min(1, dt * 3) * 0.6;
        this.salute = Math.min(1, this.salute + dt * 2.4);
      } else {
        this.salute = Math.max(0, this.salute - dt * 1.6);
      }
      // the right arm comes up to the brow, then down again
      const lift = Math.sin(Math.min(1, this.salute) * Math.PI * 0.5);
      this.arms[1].rotation.x = -lift * 2.0;
      this.arms[1].rotation.z = -lift * 0.55;
    }
  }
}
