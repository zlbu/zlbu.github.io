/* Healu Sleep — the places you can lie down in.
   Outdoor spots scattered across the wide plaza (a camp cot, a day bed, a
   hammock between two trees, a dome tent, a treehouse), plus the bed suite
   inside the main hall: single, queen, and a linen-canopy bed under a glass
   skylight. Low-poly and shared, so nineteen pillars and all of this still run
   at a phone's frame rate. */

import * as THREE from "./vendor/three.module.min.js";
import {
  GEO, lam, glow, mesh, glowTexture, cloudTexture, sprite, textSprite, rand,
  tree, pine, bench, lantern, TEX
} from "./props.js";

const D = (c, o) => lam(c, Object.assign({ side: THREE.DoubleSide }, o || {}));

/* one shared, softly lit linen */
const LINEN = 0xf3ead8;
const WOOD = 0x6a4f36;
const CANVAS = 0xd8cbb4;

function shade(g, x, y, z, w, d, color = CANVAS) {
  g.add(mesh(GEO.box, lam(color), x, y, z, w, 0.14, d));
}

/* ---------------------------------------------------------------- outdoors */

function campCot(g, U) {
  for (const sx of [-0.7, 0.7]) for (const sz of [-1.0, 1.0]) {
    g.add(mesh(GEO.cyl, lam(0x3a3a40), sx, 0.28, sz, 0.05, 0.56, 0.05));
  }
  g.add(mesh(GEO.box, lam(0x2e2e34), 0, 0.56, 0, 1.6, 0.10, 2.1));
  shade(g, 0, 0.66, 0, 1.5, 2.0, 0xcfd6de);
  const pillow = mesh(GEO.sphHi, lam(0xf4f0e6), 0, 0.78, -0.7, 0.5, 0.16, 0.36);
  g.add(pillow);
  const blanket = mesh(GEO.box, lam(0xe8dcc8), 0, 0.76, 0.45, 1.45, 0.13, 1.0);
  g.add(blanket);
  const lp = lantern(g, 1.1, 0.9, 0xffc078, 1.6, 3);
  U.push((t) => { lp.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.6); });
}

function dayBed(g, U) {
  g.add(mesh(GEO.box, lam(WOOD), 0, 0.34, 0, 2.6, 0.22, 1.7));
  for (const sx of [-1.15, 1.15]) for (const sz of [-0.7, 0.7]) {
    g.add(mesh(GEO.cyl, lam(0x4a3a2a), sx, 0.16, sz, 0.08, 0.32, 0.08));
  }
  shade(g, 0, 0.52, 0, 2.4, 1.5, 0xe8e0d0);
  for (const sx of [-0.75, 0.75]) {
    const cush = mesh(GEO.sphHi, lam(0xe8c8b0), sx, 0.66, -0.5, 0.34, 0.18, 0.3);
    g.add(cush);
  }
  // a parasol, so the day bed reads even from the far rim
  g.add(mesh(GEO.cyl, lam(0x4a3a2a), 1.5, 1.5, 0, 0.07, 3.0, 0.07));
  const top = mesh(new THREE.ConeGeometry(1.7, 0.6, 20), D(0xd8b0a0), 1.5, 3.1, 0);
  g.add(top);
  const lp = lantern(g, -1.6, 0.9, 0xffc890, 1.8, 3);
  U.push((t) => { lp.halo.material.opacity = 0.38 + 0.1 * Math.sin(t * 1.3); });
}

function hammock(g, U) {
  for (const sx of [-2.4, 2.4]) {
    tree(g, sx, 0, { h: rand(5.5, 6.5), r: 0.42 });
  }
  // the cloth: a shallow sag between the two trunks
  const cloth = new THREE.Group();
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const k = i / (steps - 1);
    const x = -2.0 + k * 4.0;
    const y = 2.3 - Math.sin(k * Math.PI) * 0.55;
    const seg = mesh(GEO.box, D(0xe0d6c2), x, y, 0, 0.62, 0.05, 1.0);
    seg.rotation.z = Math.cos(k * Math.PI) * 0.35;
    cloth.add(seg);
  }
  g.add(cloth);
  for (const sx of [-1, 1]) {
    const rope = mesh(GEO.cyl, lam(0x8a7a5a), sx * 2.15, 2.35, 0, 0.03, 0.7, 0.03);
    rope.rotation.z = sx * 1.2;
    g.add(rope);
  }
  const lp = lantern(g, 0, 1.6, 0xffd0a0, 1.4, 2.5);
  U.push((t) => { lp.halo.material.opacity = 0.34 + 0.1 * Math.sin(t * 1.8); });
}

function domeTent(g, U) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    D(0x8a3a3a, { transparent: false }));
  dome.scale.set(1, 0.78, 1);
  g.add(dome);
  const door = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x1a1210, transparent: true, opacity: 0.72, side: THREE.DoubleSide, fog: false }));
  door.position.set(0, 0.02, 2.06);
  door.rotation.x = -0.1;
  g.add(door);
  shade(g, 0, 0.16, 0.6, 2.2, 2.0, 0xcfc4ae);
  const inner = sprite(glowTexture(), 0xffc07a, 0.5, 2.6);
  inner.position.set(0, 0.85, 0.6);
  g.add(inner);
  const l = new THREE.PointLight(0xffb070, 5, 9, 2);
  l.position.set(0, 0.9, 0.6);
  g.add(l);
  U.push((t) => { inner.material.opacity = 0.34 + 0.14 * Math.sin(t * 1.4); });
}

function treehouse(g, U) {
  // the trunk and two boughs
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.85, 7.6, 12), lam(0x4a3524), 0, 3.8, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const bough = mesh(GEO.cyl, lam(0x4a3524), Math.cos(a) * 1.5, 6.0 + i * 0.15, Math.sin(a) * 1.5, 0.18, 3.2, 0.18);
    bough.rotation.z = Math.cos(a) * 0.7;
    bough.rotation.x = -Math.sin(a) * 0.7;
    g.add(bough);
  }
  const canopy = sprite(cloudTexture(), 0x2a4a2a, 0.5, 9, false);
  canopy.position.y = 8.4;
  g.add(canopy);
  // the little cabin up in the branches
  g.add(mesh(GEO.box, lam(0x5a3f2c), 0, 6.3, 0, 5.0, 0.3, 4.4));
  g.add(mesh(GEO.box, lam(0x6a4a32), 0, 7.4, -0.4, 4.2, 2.0, 3.4));
  const roof = mesh(new THREE.ConeGeometry(3.4, 1.4, 4), D(0x3a2a20), 0, 8.9, -0.4);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  const win = mesh(GEO.plane, glow(0xffc07a, 0.75), 2.11, 7.5, -0.4, 1.2, 0.9);
  win.rotation.y = Math.PI / 2;
  g.add(win);
  // a ladder up the trunk
  for (let i = 0; i < 9; i++) {
    g.add(mesh(GEO.box, lam(0x7a5a3c), 0.9, 0.5 + i * 0.62, 0.9, 0.9, 0.08, 0.08));
    if (i === 0) for (const sx of [-1, 1]) {
      g.add(mesh(GEO.cyl, lam(0x7a5a3c), 0.9 + sx * 0.42, 3.0, 0.9, 0.05, 6.0, 0.05));
    }
  }
  // a nest of cushions at the foot, for sleeping under it
  shade(g, 0, 0.18, 1.9, 3.0, 2.4, 0x6a5a44);
  const cush = mesh(GEO.sphHi, lam(0xd8c8b0), 0, 0.36, 1.9, 0.8, 0.2, 0.6);
  g.add(cush);
  const lp = lantern(g, -1.4, 1.6, 0xffc078, 1.8, 3);
  U.push((t) => { lp.halo.material.opacity = 0.38 + 0.1 * Math.sin(t * 1.5); });
}

/* ---------------------------------------------------------------- indoors */

function bed(g, x, z, w, d, color, linenColor) {
  g.add(mesh(GEO.box, lam(0x3a2a1e), x, 0.28, z, w + 0.3, 0.5, d + 0.3));
  g.add(mesh(GEO.box, lam(color || LINEN), x, 0.62, z, w, 0.34, d));
  const pillow = mesh(GEO.sphHi, lam(linenColor || 0xfffaf0), x - w * 0.28, 0.86, z, w * 0.2, 0.14, d * 0.34);
  g.add(pillow);
  const quilt = mesh(GEO.box, lam(0xe6d8c2), x + w * 0.16, 0.80, z, w * 0.6, 0.14, d * 0.92);
  g.add(quilt);
  return pillow;
}

function canopyBed(g, x, z) {
  const w = 2.6, d = 3.4;
  bed(g, x, z, w - 0.4, d - 0.4, 0xf6efe0, 0xfffdf6);
  const post = 2.9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(mesh(GEO.cyl, lam(WOOD), x + sx * (w / 2), post / 2, z + sz * (d / 2), 0.07, post, 0.07));
  }
  g.add(mesh(GEO.box, lam(WOOD), x, post, z, w + 0.2, 0.1, d + 0.2));
  // cream linen, hanging in soft sheaves from the frame
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xf6efe0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false
  });
  for (const sx of [-1, 1]) {
    const panel = mesh(GEO.plane, linenMat, x + sx * (w / 2), post * 0.55, z, d - 0.2, post * 0.82);
    panel.rotation.y = Math.PI / 2;
    g.add(panel);
  }
  const drape = mesh(GEO.plane, linenMat, x, post * 0.55, z + d / 2, w, post * 0.82);
  g.add(drape);
  // gathered sheaves at the corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cone = mesh(new THREE.ConeGeometry(0.22, 2.3, 10, 1, true), linenMat, x + sx * (w / 2 - 0.1), post * 0.55, z + sz * (d / 2 - 0.1));
    g.add(cone);
  }
  const glowS = sprite(glowTexture(), 0xffe6c0, 0.3, 3.2);
  glowS.position.set(x, 1.7, z);
  g.add(glowS);
}

/* called from placeSlots on the main hall: three beds, and a sky above them */
export function furnishSleepHall(g, cfg) {
  const w = cfg.w || 11, d = cfg.d || 9.5;
  // single, to the left; queen to the right; the linen canopy at the back
  bed(g, -w * 0.30, d * 0.10, 1.7, 3.2, 0xf0e6d2);
  bed(g, w * 0.28, d * 0.10, 2.5, 3.2, 0xeee4d8);
  canopyBed(g, 0, -d * 0.22);
  // a rug and two night lamps, so it reads as a dormitory rather than props
  const rugMat = lam(0x6a4a52);
  const rug = mesh(GEO.plane, rugMat, 0, 0.06, d * 0.05, w * 0.8, d * 0.6);
  rug.rotation.x = -Math.PI / 2;
  g.add(rug);
  for (const sx of [-1, 1]) {
    const lp = lantern(g, sx * (w * 0.42), d * 0.42, 0xffc090, 1.9, 3);
    void lp;
  }
}

/* ---------------------------------------------------------------- placement */

/* every room gets the same five outdoor spots, turned with the room, at
   radii that stay clear of both portal rings (38 and 56) */
const SPOTS = [
  { kind: "cot", r: 17, a: 62, s: 1.0 },
  { kind: "daybed", r: 26, a: 128, s: 1.0 },
  { kind: "hammock", r: 32, a: 200, s: 1.0 },
  { kind: "tent", r: 46, a: 256, s: 1.0 },
  { kind: "treehouse", r: 52, a: 320, s: 1.0 }
];

const BUILD = { cot: campCot, daybed: dayBed, hammock: hammock, tent: domeTent, treehouse: treehouse };

export function addSleepSpots(group, updaters, roomIndex = 0) {
  const turn = (roomIndex * 137.5 * Math.PI) / 180;   // a different scatter each room
  const made = [];
  for (const spot of SPOTS) {
    const a = (spot.a * Math.PI) / 180 + turn;
    const x = Math.cos(a) * spot.r, z = Math.sin(a) * spot.r;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z);
    BUILD[spot.kind](g, updaters);
    group.add(g);
    made.push({ kind: spot.kind, x, z, g });
  }
  return made;
}
