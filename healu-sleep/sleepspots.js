/* Healu Sleep — the places you can lie down in, and the places you can climb.
   Outdoor spots scattered across the wide plaza (a camp cot, a day bed, a
   hammock between two trees, a dome tent, a resting boulder, a treehouse you
   climb up to), a two-storey Sleep Loft beside the main hall, and the bed suite
   inside the hall: single, queen, and a linen-canopy bed under a glass skylight.
   Low-poly and shared, so ten pillars and all of this still run at a phone's
   frame rate.

   Every surface is tagged where it is built (userData.bed / .surface /
   .platform / .ramp / .climb / .collider) and space3d.js collects them once,
   in world space, when the room goes up. */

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

/* a mattress you can lie on: it is a bed, and its top is a floor you can stand
   on once you have woken up */
function tagBed(m, opts = {}) {
  const o = Object.assign({ dy: 0.17, name: "bed", alongZ: false }, opts);
  m.userData.bed = o;
  m.userData.surface = {
    dy: o.dy, hw: o.hw != null ? o.hw : 0.75, hd: o.hd != null ? o.hd : 1.1,
    kind: "bed", lie: true, name: o.name
  };
  return m;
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
  const mat = mesh(GEO.box, lam(0xe8dcc8), 0, 0.72, 0, 1.4, 0.12, 2.0);
  g.add(mat);
  tagBed(mat, { dy: 0.06, hw: 0.62, hd: 0.92, name: "camp cot", alongZ: true });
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
  const mat = mesh(GEO.box, lam(0xf0e8d8), 0, 0.56, 0, 2.3, 0.12, 1.42);
  g.add(mat);
  tagBed(mat, { dy: 0.06, hw: 1.0, hd: 0.62, name: "day bed" });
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
  for (const sx of [-3.1, 3.1]) {
    tree(g, sx, 0, { h: rand(7.4, 8.4), spread: 0.8, leaf: 0x2c4a34 });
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
    if (i === 3) tagBed(seg, { dy: 0.02, hw: 1.15, hd: 0.48, name: "hammock" });
    cloth.add(seg);
  }
  g.add(cloth);
  for (const sx of [-1, 1]) {
    const rope = mesh(GEO.cyl, lam(0x8a7a5a), sx * 2.6, 2.35, 0, 0.03, 1.2, 0.03);
    rope.rotation.z = sx * 1.35;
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
  const mat = mesh(GEO.box, lam(0xe4d8c2), 0, 0.24, 0.7, 2.0, 0.12, 1.9);
  g.add(mat);
  tagBed(mat, { dy: 0.06, hw: 0.86, hd: 0.84, name: "tent mattress", alongZ: true });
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

  // the little cabin up in the branches: four posts, an open front and back, so
  // you can step in from the deck and lie down under its roof
  const deckY = 6.45;
  const slab = mesh(GEO.box, lam(0x5a3f2c), 0, deckY - 0.15, 0, 5.0, 0.3, 4.4);
  g.add(slab);
  slab.userData.platform = { hw: 2.5, hd: 2.2, dy: 0.15, name: "treehouse deck" };
  const wallMat = lam(0x6a4a32);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(mesh(GEO.box, wallMat, sx * 2.06, deckY + 1.3, sz * 1.9, 0.16, 2.6, 0.16));
  }
  for (const sz of [-1, 1]) g.add(mesh(GEO.box, wallMat, 0, deckY + 2.55, sz * 1.9, 4.2, 0.16, 0.16));
  for (const sx of [-1, 1]) g.add(mesh(GEO.box, wallMat, sx * 2.06, deckY + 2.55, 0, 0.16, 0.16, 3.9));
  const roof = mesh(new THREE.ConeGeometry(3.4, 1.4, 4), D(0x3a2a20), 0, deckY + 3.1, -0.4);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  /* standing up on the deck, the roof and the leaf canopy step out of the way,
     so the camera can look into the little room */
  U.push((t, dt, ctx) => {
    const up = ctx && ctx.playerY > 3.6;
    roof.visible = !up;
    canopy.material.opacity = up ? 0 : 0.5;
  });
  const win = mesh(GEO.plane, glow(0xffc07a, 0.75), 2.11, deckY + 1.4, -0.4, 1.2, 0.9);
  win.rotation.y = Math.PI / 2;
  g.add(win);
  // a low rail around the deck, open where the ladder arrives
  const railMat2 = lam(0x5a4130);
  const railAt = (lx, lz, len, alongX) => {
    for (const h2 of [0.5, 0.95]) {
      g.add(mesh(GEO.box, railMat2, lx, deckY + h2, lz, alongX ? len : 0.1, 0.1, alongX ? 0.1 : len));
    }
    const c = new THREE.Group();
    c.position.set(lx, deckY, lz);
    c.userData.collider = { hw: alongX ? len / 2 : 0.15, hd: alongX ? 0.15 : len / 2, yMin: deckY - 0.4, cam: false };
    g.add(c);
  };
  railAt(0, -2.3, 5.0, true);
  railAt(-2.6, 0, 4.6, false);
  railAt(2.6, 0, 4.6, false);
  railAt(-0.55, 2.3, 3.9, true);   // the front rail stops where the ladder comes up

  // a mattress inside the cabin
  const bunk = mesh(GEO.box, lam(0xd9c7a8), 0, deckY + 0.2, -0.6, 2.4, 0.4, 2.4);
  g.add(bunk);
  tagBed(bunk, { dy: 0.2, hw: 1.0, hd: 1.0, name: "treehouse bed", alongZ: true });
  const quilt = mesh(GEO.box, lam(0x9a5a4a), 0.5, deckY + 0.42, -0.6, 1.2, 0.12, 2.2);
  g.add(quilt);

  // a ladder up the front of the deck, and the climb it carries
  const lx = 1.75, lz = 2.15;
  for (const sx of [-0.42, 0.42]) {
    g.add(mesh(GEO.cyl, lam(0x7a5a3c), lx + sx, 3.3, lz, 0.055, 6.6, 0.055));
  }
  for (let i = 0; i < 11; i++) {
    g.add(mesh(GEO.box, lam(0x8a6a48), lx, 0.45 + i * 0.6, lz, 0.84, 0.07, 0.07));
  }
  const climb = mesh(GEO.box, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false }), lx, 3.3, lz, 1.7, 6.8, 1.2);
  climb.userData.climb = { name: "treehouse ladder", topY: deckY, topDx: 0, topDz: -1.5 };
  g.add(climb);
  // a lantern at the foot of the ladder, so the way up is findable
  const lp = lantern(g, -1.9, 2.7, 0xffc078, 1.9, 3);
  U.push((t) => { lp.halo.material.opacity = 0.38 + 0.1 * Math.sin(t * 1.5); });

  // a nest of cushions at the foot, for sleeping under the tree
  shade(g, 0, 0.18, 1.9, 3.0, 2.4, 0x6a5a44);
  const nest = mesh(GEO.box, lam(0xe0d0b8), 0, 0.32, 1.9, 2.4, 0.2, 1.9);
  g.add(nest);
  tagBed(nest, { dy: 0.1, hw: 1.0, hd: 0.8, name: "cushion nest" });
  g.add(mesh(GEO.sphHi, lam(0xd8c8b0), 0, 0.5, 1.9, 0.8, 0.2, 0.6));
}

/* a flat-topped boulder with moss on it: somewhere to stand, and to lie down */
function restBoulder(g, U) {
  const s = rand(1.5, 1.9);
  g.add(mesh(GEO.sph, lam(0x565149), 0, s * 0.3, 0, s * 1.3, s * 0.62, s));
  g.add(mesh(GEO.sph, lam(0x4a453e), 0.7, s * 0.18, 0.5, s * 0.6, s * 0.4, s * 0.5));
  const top = mesh(new THREE.CylinderGeometry(s * 0.72, s * 0.86, 0.18, 12), lam(0x6a655c), 0, s * 0.58, 0);
  g.add(top);
  top.userData.surface = { dy: 0.09, hw: s * 0.66, hd: s * 0.6, kind: "rock" };
  top.userData.bed = { dy: 0.09, hw: s * 0.6, hd: s * 0.55, name: "rest boulder", alongZ: false };
  const moss = mesh(GEO.circle, lam(0x496442), 0, s * 0.68, 0, s * 0.6, 1, s * 0.55);
  moss.rotation.x = -Math.PI / 2;
  g.add(moss);
  const lp = sprite(glowTexture(), 0xffd8a0, 0.22, 2.0);
  lp.position.set(0, 0.3, 0);
  g.add(lp);
  U.push((t) => { lp.material.opacity = 0.16 + 0.06 * Math.sin(t * 1.2); });
}

/* ---------------------------------------------------------------- indoors */

function bed(g, x, z, w, d, color, linenColor, name = "hall bed") {
  g.add(mesh(GEO.box, lam(0x3a2a1e), x, 0.28, z, w + 0.3, 0.5, d + 0.3));
  const mat = mesh(GEO.box, lam(color || LINEN), x, 0.62, z, w, 0.34, d);
  g.add(mat);
  tagBed(mat, { dy: 0.17, hw: w * 0.44, hd: d * 0.44, name, alongZ: d > w });
  const pillow = mesh(GEO.sphHi, lam(linenColor || 0xfffaf0), x - w * 0.28, 0.86, z, w * 0.2, 0.14, d * 0.34);
  g.add(pillow);
  const quilt = mesh(GEO.box, lam(0xe6d8c2), x + w * 0.16, 0.80, z, w * 0.6, 0.14, d * 0.92);
  g.add(quilt);
  return mat;
}

function canopyBed(g, x, z) {
  const w = 2.6, d = 3.4;
  bed(g, x, z, w - 0.4, d - 0.4, 0xf6efe0, 0xfffdf6, "canopy bed");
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
  bed(g, -w * 0.30, d * 0.10, 1.7, 3.2, 0xf0e6d2, 0xfffaf0, "single bed");
  bed(g, w * 0.28, d * 0.10, 2.5, 3.2, 0xeee4d8, 0xfffaf0, "queen bed");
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

/* ---------------------------------------------------------------- the loft
   A two-storey annex beside the main hall: a warm room below, an open deck
   above with two beds under the sky, and a stair on its east side, so the
   character's own height climbs with it. */

export const LOFT = { x: -13.5, z: -19.0, w: 7.2, d: 8.0, h: 2.9, deck: 3.2 };

function buildLoft(group, U) {
  const g = new THREE.Group();
  g.position.set(LOFT.x, 0, LOFT.z);
  group.add(g);
  const { w, d, h, deck } = LOFT;
  const hw = w / 2, hd = d / 2;
  const wallMat = lam(0x6a5642);
  const trimMat = lam(0x3c2c20);
  const floorMat = new THREE.MeshLambertMaterial({ map: TEX.wood(), color: 0xcbb08e });

  // the floor and the walls of the room below
  const floor = mesh(GEO.plane, floorMat, 0, 0.06, 0, w, d);
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  g.add(mesh(GEO.box, wallMat, 0, h / 2, -hd, w, h, 0.22));
  g.add(mesh(GEO.box, wallMat, -hw, h / 2, 0, 0.22, h, d));
  g.add(mesh(GEO.box, wallMat, hw, h / 2, 0, 0.22, h, d));
  const doorW = 2.6, seg = (w - doorW) / 2;
  g.add(mesh(GEO.box, wallMat, -(doorW / 2 + seg / 2), h / 2, hd, seg, h, 0.22));
  g.add(mesh(GEO.box, wallMat, (doorW / 2 + seg / 2), h / 2, hd, seg, h, 0.22));
  g.add(mesh(GEO.box, wallMat, 0, h - 0.35, hd, doorW, 0.7, 0.22));
  g.add(mesh(GEO.box, trimMat, -doorW / 2 - 0.08, 1.1, hd + 0.02, 0.16, 2.2, 0.3));
  g.add(mesh(GEO.box, trimMat, doorW / 2 + 0.08, 1.1, hd + 0.02, 0.16, 2.2, 0.3));
  /* the walls stop you on the ground floor only: up on the deck you walk above them */
  const addCol = (x, z, chw, chd, yMax = 2.7) => {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.userData.collider = { hw: chw, hd: chd, yMax };
    g.add(c);
  };
  addCol(0, -hd, hw + 0.11, 0.11);
  addCol(-hw, 0, 0.11, hd);
  addCol(hw, 0, 0.11, hd);
  addCol(-(doorW / 2 + seg / 2), hd, seg / 2, 0.11);
  addCol(doorW / 2 + seg / 2, hd, seg / 2, 0.11);
  // a lamp over the door, and a warm light inside
  const lampS = sprite(glowTexture(), 0xffc07a, 0.8, 2.2);
  lampS.position.set(0, h + 0.15, hd + 0.4);
  g.add(lampS);
  const inner = new THREE.PointLight(0xffb070, 11, 16, 2);
  inner.position.set(0, 1.9, -0.4);
  g.add(inner);
  U.push((t) => { lampS.material.opacity = 0.55 + 0.2 * Math.sin(t * 1.7); });

  // the room below: a double bed, a rug, a bedside table
  bed(g, -1.5, 0.4, 2.4, 3.0, 0xf0e6d4, 0xfffaf0, "loft room bed");
  const rug = mesh(GEO.plane, lam(0x6a4a52), 1.0, 0.07, 0.6, 3.4, 3.0);
  rug.rotation.x = -Math.PI / 2;
  g.add(rug);
  const side = mesh(GEO.cyl, lam(0x4a3a28), 0.3, 0.5, -0.9, 0.45, 0.9, 0.45);
  g.add(side);
  /* the bedside table is a table, so it takes a surface like any other */
  side.userData.surface = { dy: 0.45, hw: 0.34, hd: 0.34, kind: "table" };
  const fl = sprite(glowTexture(), 0xffd39a, 0.85, 0.7);
  fl.position.set(0.3, 1.06, -0.9);
  g.add(fl);

  // the deck floor: the roof of the room below
  const slab = mesh(GEO.box, trimMat, 0, h + 0.15, 0, w + 0.5, 0.3, d + 0.5);
  g.add(slab);
  slab.userData.platform = { hw: (w + 0.5) / 2, hd: (d + 0.5) / 2, dy: 0.15, name: "loft deck" };
  const deckFloor = mesh(GEO.plane, floorMat, 0, deck + 0.012, 0, w + 0.4, d + 0.4);
  deckFloor.rotation.x = -Math.PI / 2;
  g.add(deckFloor);

  // the rail around the deck, with a gap on the east side for the stair
  const railY = deck + 0.55, railY2 = deck + 1.0;
  const railMat = lam(0x5a4130);
  const rail = (x, z, len, alongX, y = railY) => {
    const m = mesh(GEO.box, railMat, x, y, z, alongX ? len : 0.1, 0.1, alongX ? 0.1 : len);
    g.add(m);
    return m;
  };
  const RX = hw + 0.22, RZ = hd + 0.22;
  for (const y of [railY, railY2]) {
    rail(0, -RZ, w + 0.44, true, y);
    rail(0, RZ, w + 0.44, true, y);
    rail(-RX, 0, d + 0.44, false, y);
    rail(RX, 1.36, 5.72, false, y);   // the east rail stops where the landing begins
    rail(4.3, -4.9, 3.4, true, y);    // and around the landing the stair arrives at
    rail(6.0, -3.4, 3.0, false, y);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(mesh(GEO.box, railMat, sx * RX, deck + 0.5, sz * RZ, 0.12, 1.0, 0.12));
  }
  /* the rail is a collider, but only up on the deck */
  for (const [x, z, len, alongX] of [
    [0, -RZ, w + 0.44, true], [0, RZ, w + 0.44, true], [-RX, 0, d + 0.44, false],
    [4.3, -4.9, 3.4, true], [6.0, -3.4, 3.0, false]
  ]) {
    const c = new THREE.Group();
    c.position.set(x, deck, z);
    c.userData.collider = {
      hw: alongX ? len / 2 : 0.15, hd: alongX ? 0.15 : len / 2, yMin: deck - 0.4, cam: false
    };
    g.add(c);
  }

  // two beds on the deck, under the sky
  const deckBed = (x, z, name) => {
    g.add(mesh(GEO.box, lam(0x4a3524), x, deck + 0.12, z, 2.5, 0.24, 3.1));
    const mat = mesh(GEO.box, lam(0xf2e8d6), x, deck + 0.42, z, 2.3, 0.36, 2.9);
    g.add(mat);
    tagBed(mat, { dy: 0.18, hw: 1.0, hd: 1.25, name, alongZ: true });
    const pil = mesh(GEO.sphHi, lam(0xfffaf0), x - 0.75, deck + 0.66, z, 0.42, 0.16, 0.9);
    g.add(pil);
    const q = mesh(GEO.box, lam(0xe4d4bc), x + 0.4, deck + 0.62, z, 1.3, 0.12, 2.7);
    g.add(q);
  };
  deckBed(-1.55, -1.4, "loft deck bed");
  deckBed(1.55, -1.4, "loft deck bed");
  const dl = lantern(g, 0, -3.4, 0xffc890, 1.6, 3);
  U.push((t) => { dl.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.9); });

  // ---- the stair: a run up the east side, from the plaza to the deck ----
  const sx = hw + 1.35;                 // just outside the east wall
  const zBottom = hd + 2.2, zTop = -hd + 1.2;
  const run = zBottom - zTop;           // 9.0 m, a gentle 20°
  const midZ = (zBottom + zTop) / 2;
  const halfW = 1.15;
  const sl = Math.hypot(run, deck);
  const slabStep = mesh(GEO.box, lam(0x6a4a34), sx, deck / 2 - 0.06, midZ, halfW * 2, 0.24, sl);
  slabStep.rotation.x = Math.atan2(deck, run);
  g.add(slabStep);
  // treads, so the run reads as a stair
  const steps = 13;
  for (let i = 0; i < steps; i++) {
    const k = (i + 0.5) / steps;
    const z = zBottom - run * k;
    const y = deck * k;
    g.add(mesh(GEO.box, lam(0x8a6a48), sx, y + 0.02, z, halfW * 2, 0.12, run / steps + 0.06));
  }
  const ramp = new THREE.Group();
  ramp.position.set(sx, deck / 2, midZ);
  ramp.userData.ramp = { hw: halfW, hd: run / 2, y0: 0, y1: deck, axis: "z", dir: -1, name: "loft stair" };
  g.add(ramp);
  // the landing at the top, joined to the deck
  const land = mesh(GEO.box, lam(0x5a4130), 4.3, deck - 0.15, zTop - 0.6, 3.4, 0.3, 3.0);
  g.add(land);
  land.userData.platform = { hw: 1.7, hd: 1.5, dy: 0.15, name: "stair landing" };
  // handrails
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 3; i++) {
      const k = i / 3;
      const z = zBottom - run * k;
      const y = deck * k;
      g.add(mesh(GEO.cyl, lam(0x4a3524), sx + side * halfW, y + 0.55, z, 0.06, 1.1, 0.06));
    }
    const bar = mesh(GEO.box, lam(0x5a4130), sx + side * halfW, deck / 2 + 0.55, midZ, 0.09, 0.09, sl);
    bar.rotation.x = Math.atan2(deck, run);
    g.add(bar);
  }
  return g;
}

/* ---------------------------------------------------------------- placement */

/* every room gets the same outdoor spots, turned with the room, at radii that
   stay clear of both pillar rings (38 and 56) and inside the 52 m plaza */
const SPOTS = [
  { kind: "cot", r: 17, a: 62 },
  { kind: "daybed", r: 26, a: 128 },
  { kind: "hammock", r: 32, a: 200 },
  { kind: "boulder", r: 21, a: 96 },
  { kind: "boulder", r: 37, a: 168 },
  { kind: "tent", r: 45, a: 256 },
  { kind: "treehouse", r: 46, a: 320 }
];

const BUILD = { cot: campCot, daybed: dayBed, hammock: hammock, boulder: restBoulder, tent: domeTent, treehouse: treehouse };

export function addSleepSpots(group, updaters, roomIndex = 0, avoid = []) {
  const turn = (roomIndex * 137.5 * Math.PI) / 180;   // a different scatter each room
  const made = [];
  /* nothing may land in a hall, in the loft, on the warden's post or on another
     spot, so each one turns a little further along its ring until it is clear */
  const boxes = avoid
    .map((b) => ({ x: b.x, z: b.z, hw: b.hw + 2.6, hd: b.hd + 2.6 }))
    .concat([
      { x: LOFT.x, z: LOFT.z, hw: LOFT.w / 2 + 3.0, hd: LOFT.d / 2 + 4.0 },
      { x: 2.2, z: 34.0, hw: 4.0, hd: 4.0 }
    ]);
  for (const spot of SPOTS) {
    let a = (spot.a * Math.PI) / 180 + turn;
    let x = 0, z = 0;
    for (let tries = 0; tries < 48; tries++) {
      x = Math.cos(a) * spot.r; z = Math.sin(a) * spot.r;
      const bad = boxes.some((b) => Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd);
      if (!bad) break;
      a += 0.17;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z);
    BUILD[spot.kind](g, updaters);
    group.add(g);
    made.push({ kind: spot.kind, x, z, g });
    boxes.push({ x, z, hw: 3.2, hd: 3.2 });
  }
  // the two-storey annex beside the main hall
  buildLoft(group, updaters);
  return made;
}
