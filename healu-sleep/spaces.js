/* Healu Sleep — the twenty rooms.
   Each room is a small, walkable glade: three buildings you can step into (each
   with a keeper and a little shop), three cloud-and-fire pillars at the rim,
   and its own weather. The themes follow the places the long sleep videos keep
   returning to: a cabin with a fire, rain on a window, a firefly wood, an aurora
   over the snow, a bathhouse in the pines, a candlelit nave. */

import * as THREE from "./vendor/three.module.min.js";
import {
  GEO, lam, glow, mesh, glowTexture, cloudTexture, sprite, canvasTex,
  skyDome, stars, groundDisc, TEX, tree, pine, bamboo, cherry, rocks, mountains,
  waterDisc, reeds, bench, lantern, stringLights, campfire, torii, stoneLantern,
  swingSet, slide, fireflies, animateMotes, falling, animateFalling, rain, building,
  rand, clamp, aurora, steam, stall, tent, deck, meteorShower, windChime, lathe, landmark
} from "./props.js";

import { SPACE_ORDER, SPACE_META } from "./meta.js";
import { addLandmark } from "./landmarks.js";
import { addSleepSpots, furnishSleepHall } from "./sleepspots.js";
export { SPACE_ORDER, SPACE_META };

/* ------------------------------------------------------------ the shared plan */

export const ARENA = 52.0;              // how far you can walk from the middle
const SPAWN = new THREE.Vector3(0, 0, 10.0);
/* ten cloud-and-fire pillars stand in every room, drawn at random from the
   nineteen other places, on two rings out in the plaza (space3d.js owns the
   exact slots). Any two of them are at least eleven metres apart. */
export const PORTAL_MIN_GAP = 11;      // the check in tools/verify_web.py

/* three buildings, set loosely around the middle of a very wide plaza */
/* three halls, wide enough for several characters to lie down inside, set
   loosely apart so a walk between them is a walk */
const SLOTS = {
  main: { x: 0, z: -19.0, w: 11.0, d: 9.5, h: 6.8, doorW: 4.2, keeper: [4.2, -13.4], stall: [6.0, -13.2] },
  left: { x: -21.0, z: -6.0, w: 9.0, d: 8.0, h: 6.0, doorW: 3.6, keeper: [-19.4, -1.4], stall: [-18.0, -1.2] },
  right: { x: 21.0, z: -6.0, w: 9.0, d: 8.0, h: 6.0, doorW: 3.6, keeper: [19.4, -1.4], stall: [18.0, -1.2] }
};

function arena(opts) {
  const group = new THREE.Group();
  const updaters = [];
  group.add(skyDome(opts.sky[0], opts.sky[1], opts.sky[2]));
  if (opts.stars) group.add(stars(opts.stars, opts.starRadius || 300, opts.starColor || 0xdfe8ff, opts.starSize || 2.2));
  const floor = groundDisc(ARENA + 58, opts.tex, opts.groundColor, 2.6);
  group.add(floor);
  // a dark hedge around the plaza, then the far country beyond it
  const hedge = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 8.2, ARENA + 8.2, 2.6, 72, 1, true),
    new THREE.MeshLambertMaterial({ color: 0x1d2a1c, side: THREE.DoubleSide }));
  hedge.position.y = 1.3;
  group.add(hedge);
  // the paved band the pillars stand on, so the wide ground reads as a plaza
  const rim = new THREE.Mesh(new THREE.RingGeometry(28, ARENA, 80),
    new THREE.MeshLambertMaterial({ map: opts.tex, color: opts.pathColor || 0xa89e90, side: THREE.DoubleSide }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.045;
  group.add(rim);
  // a worn stone way through the middle, from door to door
  const pathMat = new THREE.MeshLambertMaterial({ map: opts.tex, color: opts.pathColor || 0xa89e90 });
  const hub = mesh(GEO.circle, pathMat, 0, 0.07, 0.6, 2.9, 1, 2.9);
  hub.rotation.x = -Math.PI / 2;
  group.add(hub);
  const strip = (x1, z1, x2, z2, w) => {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(GEO.plane, pathMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(dz, dx);
    m.position.set((x1 + x2) / 2, 0.065, (z1 + z2) / 2);
    m.scale.set(len, w, 1);
    group.add(m);
  };
  strip(0, 0.6, 0, -13.4, 3.0);
  strip(0, 0.6, -18.0, -1.6, 2.4);
  strip(0, 0.6, 18.0, -1.6, 2.4);
  // lamp posts in a wide ring: the plaza keeps its edges even at night
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = ARENA * 0.9;
    const lx = Math.cos(a) * r, lz = Math.sin(a) * r;
    group.add(mesh(GEO.cyl, lam(0x2a2418), lx, 2.0, lz, 0.12, 4.0, 0.12));
    const lamp = sprite(glowTexture(), 0xffc88a, 0.5, 1.9);
    lamp.position.set(lx, 4.2, lz);
    group.add(lamp);
    updaters.push((t) => { lamp.material.opacity = 0.34 + 0.12 * Math.sin(t * 1.3 + i); });
  }
  group.add(new THREE.HemisphereLight(opts.hemi[0], opts.hemi[1], opts.hemi[2]));
  const key = new THREE.DirectionalLight(opts.sun[0], opts.sun[1]);
  key.position.set(opts.sun[2], opts.sun[3], opts.sun[4]);
  group.add(key);
  return { group, updaters, fog: opts.sky[1] };
}

const circleClamp = (radius) => (v) => {
  const d = Math.hypot(v.x, v.z);
  if (d > radius) { v.x *= radius / d; v.z *= radius / d; }
};

/* ------------------------------------------------------------ little props used indoors */

function candle(g, x, y, z, color = 0xffd39a, scale = 0.1, light = false) {
  g.add(mesh(GEO.cyl, lam(0xf3e6cc), x, y, z, scale, scale * 4.2, scale));
  const fl = sprite(glowTexture(), color, 0.9, 0.62);
  fl.position.set(x, y + scale * 2.6, z);
  fl.userData.flame = true;
  fl.userData.seed = Math.random() * 9;
  g.add(fl);
  if (light) {
    const l = new THREE.PointLight(color, 4.5, 13, 2);
    l.position.set(x, y + scale * 3, z);
    g.add(l);
    fl.userData.light = l;
    fl.userData.base = 4.5;
  }
  return fl;
}

function flickerRoom(updaters, group) {
  const flames = [];
  group.traverse((o) => { if (o.userData && o.userData.flame) flames.push(o); });
  if (!flames.length) return;
  updaters.push((t) => {
    for (const f of flames) {
      const k = 0.75 + 0.25 * Math.sin(t * 5.1 + f.userData.seed) * Math.sin(t * 1.9 + f.userData.seed);
      f.material.opacity = 0.55 + k * 0.4;
      if (f.userData.light) f.userData.light.intensity = f.userData.base * (0.65 + k * 0.55);
    }
  });
}

function rug(g, x, z, w, d, color = 0x6a3040) {
  const m = mesh(GEO.plane, lam(color), x, 0.07, z, w, d);
  m.rotation.x = -Math.PI / 2;
  g.add(m);
}

function bedNook(g, s, color = 0x7a5a4a) {
  g.add(mesh(GEO.box, lam(color), s.w / 2 - 2.0, 0.55, -s.d / 2 + 2.4, 3.0, 0.9, 3.6));
  g.add(mesh(GEO.box, lam(0xe8e0d8), s.w / 2 - 2.0, 1.12, -s.d / 2 + 2.0, 2.6, 0.34, 1.8));
  g.add(mesh(GEO.box, lam(0xcbb8f0), s.w / 2 - 2.0, 1.16, -s.d / 2 + 3.0, 2.6, 0.3, 1.2));
}

function table(g, x, z, r = 1.1, h = 0.95, color = 0x6a4a30) {
  const top = mesh(GEO.cyl, lam(color), x, h, z, r, 0.12, r);
  g.add(top);
  /* the tabletop is somewhere to climb up on */
  top.userData.surface = { dy: 0.06, hw: r * 0.82, hd: r * 0.82, kind: "table" };
  g.add(mesh(GEO.cyl, lam(0x3a2a1e), x, h / 2, z, 0.16, h, 0.16));
}

function chairs(g, x, z, color = 0x4a3a2a) {
  for (const dx of [-1.5, 1.5]) {
    g.add(mesh(GEO.box, lam(color), x + dx, 0.55, z, 0.7, 0.14, 0.7));
    g.add(mesh(GEO.box, lam(color), x + dx, 1.0, z + (dx > 0 ? 0.32 : -0.32), 0.7, 0.9, 0.12));
  }
}

function shelves(g, s, books, side) {
  const shelfMat = new THREE.MeshLambertMaterial({ map: books });
  for (const sx of side || [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      g.add(mesh(GEO.box, shelfMat, sx * (s.w / 2 - 1.1), 1.2 + i * 1.3, -0.4, 0.5, 1.15, s.d - 2.4));
    }
  }
}

function hearth(g, s, color = 0xffa050) {
  g.add(mesh(GEO.box, lam(0x5a5a5a), -s.w / 2 + 1.6, 1.3, -s.d / 2 + 0.7, 2.4, 2.6, 0.7));
  g.add(mesh(GEO.box, lam(0x1a1410), -s.w / 2 + 1.6, 1.1, -s.d / 2 + 1.0, 1.5, 1.6, 0.3));
  const fire = sprite(glowTexture(), color, 0.9, 2.4);
  fire.position.set(-s.w / 2 + 1.6, 1.2, -s.d / 2 + 1.4);
  g.add(fire);
  fire.userData.flame = true;
  fire.userData.seed = Math.random() * 4;
  const light = new THREE.PointLight(color, 12, 16, 2);
  light.position.set(-s.w / 2 + 1.6, 1.8, -s.d / 2 + 2);
  g.add(light);
  fire.userData.light = light;
  fire.userData.base = 12;
  const log = mesh(GEO.cyl, lam(0x2e2016), -s.w / 2 + 1.6, 0.35, -s.d / 2 + 1.6, 0.28, 1.4, 0.28);
  log.rotation.z = Math.PI / 2;
  g.add(log);
}

function onsen(g, s) {
  const pool = mesh(GEO.circle, new THREE.MeshBasicMaterial({ color: 0x5fc4c0, transparent: true, opacity: 0.75 }), 0, 0.14, 1.0, 2.1, 1.5);
  pool.rotation.x = -Math.PI / 2;
  g.add(pool);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(mesh(GEO.sph, lam(0x6a6a62), Math.cos(a) * 2.3, 0.1, 1.0 + Math.sin(a) * 1.7, 0.4, 0.24, 0.4));
  }
  g.add(mesh(GEO.box, lam(0x4a3a28), -2.0, 0.4, -1.2, 1.6, 0.8, 0.7));
}

function telescope(g, x, z) {
  g.add(mesh(GEO.cyl, lam(0x2a2e36), x, 0.5, z, 0.9, 1.0, 0.9));
  const tube = mesh(GEO.cyl, lam(0x8890a0), x, 1.9, z, 0.34, 3.4, 0.34);
  tube.rotation.x = -0.7;
  g.add(tube);
  g.add(mesh(GEO.sph, lam(0xd0e0ff), x, 3.1, z + 1.2, 0.4, 0.4, 0.4));
}

function counter(g, s, color = 0x4a3220) {
  g.add(mesh(GEO.box, lam(color), -0.6, 0.85, -s.d / 2 + 1.4, s.w - 2.6, 1.7, 1.2));
  g.add(mesh(GEO.box, lam(0x2a2a2a), -1.6, 1.95, -s.d / 2 + 1.4, 1.4, 0.7, 0.9));
  g.add(mesh(GEO.box, lam(0x6a4a30), 0.6, 2.0, -s.d / 2 + 1.4, 1.2, 0.35, 0.9));
  for (const sx of [-1, 1]) {
    g.add(mesh(GEO.cyl, lam(0xf3e6cc), sx * 1.4, 2.0, -s.d / 2 + 1.0, 0.16, 0.3, 0.16));
  }
}

function plants(g, s, n = 7, spread = 2.2) {
  for (let i = 0; i < n; i++) {
    const x = rand(-spread, spread), z = rand(-s.d / 2 + 0.9, s.d / 2 - 0.9);
    g.add(mesh(GEO.cyl, lam(0x8a5a3a), x, 0.32, z, 0.36, 0.65, 0.36));
    g.add(mesh(GEO.sph, lam(0x3f7a4e), x, 0.85, z, 0.62, 0.62, 0.62));
    g.add(mesh(GEO.cone, lam(0x4f8f58), x + 0.15, 1.35, z, 0.22, 0.8, 0.22));
  }
}

function benchesRows(g, s, color = 0x4a3a2a) {
  for (let i = 0; i < 6; i++) {
    const z = s.d / 2 - 1.6 - i * 0.95;
    for (const side of [-1, 1]) {
      g.add(mesh(GEO.box, lam(color), side * 1.35, 0.5, z, 2.2, 0.14, 0.5));
      g.add(mesh(GEO.box, lam(color), side * 1.35, 0.85, z - 0.24, 2.2, 0.7, 0.1));
    }
   }
}

function altar(g, s, color = 0x4a443c) {
  g.add(mesh(GEO.box, lam(color), 0, 0.85, -s.d / 2 + 1.5, 3.2, 1.4, 1.0));
  candle(g, -1.0, 1.7, -s.d / 2 + 1.5, 0xffd9a0, 0.09, true);
  candle(g, 1.0, 1.7, -s.d / 2 + 1.5, 0xffd9a0, 0.09, false);
  g.add(mesh(GEO.cyl, lam(0xc9a86a), 0, 2.4, -s.d / 2 + 1.5, 0.55, 1.1, 0.55));
  g.add(mesh(GEO.sph, lam(0xd8bb86), 0, 3.15, -s.d / 2 + 1.5, 0.34, 0.38, 0.34));
}

function cushions(g, s) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(mesh(GEO.cyl, lam(0x8a5a3a), Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.2 + 0.4, 0.62, 0.34, 0.62));
  }
  g.add(mesh(GEO.cyl, lam(0x7a4a30), 0, 0.2, 0.4, 0.75, 0.4, 0.75));
}

function desks(g, s) {
  g.add(mesh(GEO.plane, lam(0x1a2a22), 0, 3.0, -s.d / 2 + 0.32, 4.4, 1.9));
  g.add(mesh(GEO.box, lam(0x6a5a40), 0, 3.05, -s.d / 2 + 0.28, 4.7, 2.1, 0.1));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = -1.9 + c * 1.9, z = -0.9 + r * 1.5;
    const desk = mesh(GEO.box, lam(0x8a6a4a), x, 0.72, z, 1.2, 0.1, 0.8);
    g.add(desk);
    desk.userData.surface = { dy: 0.05, hw: 0.52, hd: 0.34, kind: "desk" };
    g.add(mesh(GEO.box, lam(0x3a3a36), x, 0.36, z, 0.1, 0.72, 0.7));
    g.add(mesh(GEO.box, lam(0x3a5a6a), x, 1.0, z + 0.5, 0.6, 0.5, 0.08));
  }
}

function kitchen(g, s) {
  counter(g, s);
  for (let i = 0; i < 5; i++) {
    g.add(mesh(GEO.cyl, lam(0xe8e0d0), -2.4 + i * 1.2, 1.9, -s.d / 2 + 1.0, 0.14, 0.2, 0.14));
  }
  table(g, -1.0, 1.2, 1.0);
  chairs(g, -1.0, 1.2);
}

/* one school desk you can stand on: a top, a pedestal, a chair */
function desk(g, x, z, rotY = 0) {
  const d = new THREE.Group();
  d.position.set(x, 0, z);
  d.rotation.y = rotY;
  const top = mesh(GEO.box, lam(0x8f6e4c), 0, 0.72, 0, 1.2, 0.1, 0.8);
  d.add(top);
  top.userData.surface = { dy: 0.05, hw: 0.52, hd: 0.34, kind: "desk" };
  d.add(mesh(GEO.box, lam(0x3a3a36), 0, 0.36, 0, 0.1, 0.72, 0.7));
  d.add(mesh(GEO.box, lam(0x3a5a6a), 0, 1.0, 0.5, 0.6, 0.5, 0.08));
  d.add(mesh(GEO.box, lam(0x6a5a40), 0, 0.45, 1.0, 0.7, 0.08, 0.7));
  d.add(mesh(GEO.box, lam(0x6a5a40), 0, 0.75, 1.3, 0.7, 0.6, 0.08));
  g.add(d);
}

/* ------------------------------------------------------------ weather & glow */

function weather(g, updaters, kind, opts = {}) {
  if (!kind) return;
  if (kind === "rain") {
    const p = rain(opts.count || 700, opts.spread || 26, opts.height || 26, opts.color || 0xbfe0dc, opts.opacity || 0.45);
    g.add(p);
    updaters.push((t, dt) => animateFalling(p, t, dt));
  } else if (kind === "snow") {
    const p = falling(opts.count || 900, opts.spread || 28, opts.height || 26, 0xffffff, 0.17, { speed: 2.8, opacity: 0.85, sway: 0.5, round: true });
    g.add(p);
    updaters.push((t, dt) => animateFalling(p, t, dt));
  } else if (kind === "petals") {
    const p = falling(opts.count || 420, 26, 22, opts.color || 0xf6c6d8, 0.22, { speed: 1.4, opacity: 0.9, sway: 1.6, round: true });
    g.add(p);
    updaters.push((t, dt) => animateFalling(p, t, dt));
  } else if (kind === "leaves") {
    const p = falling(opts.count || 300, 26, 20, opts.color || 0x8fb06a, 0.2, { speed: 1.2, sway: 1.4 });
    g.add(p);
    updaters.push((t, dt) => animateFalling(p, t, dt));
  } else if (kind === "motes") {
    const p = fireflies(opts.count || 110, opts.spread || 22, opts.height || 9, opts.color || 0xffd9a0, opts.size || 0.16);
    g.add(p);
    updaters.push((t) => animateMotes(p, t, opts.spread || 22));
  } else if (kind === "embers") {
    const p = fireflies(opts.count || 80, 14, 7, opts.color || 0xffa860, 0.13);
    g.add(p);
    updaters.push((t) => {
      animateMotes(p, t, 14);
      const arr = p.geometry.attributes.position;
      for (let i = 0; i < arr.count; i++) {
        arr.array[i * 3 + 1] = ((arr.array[i * 3 + 1] + 0.4) % 7);
      }
      arr.needsUpdate = true;
    });
  } else if (kind === "mist") {
    const mists = [];
    for (let i = 0; i < 6; i++) {
      const m = sprite(cloudTexture(), opts.color || 0xc8e0dc, 0.07, rand(16, 26), false);
      m.position.set(rand(-18, 18), rand(1.5, 5), rand(-18, 18));
      g.add(m); mists.push(m);
    }
    updaters.push((t, dt) => {
      for (const m of mists) {
        m.position.x += dt * 0.9;
        if (m.position.x > 24) m.position.x = -24;
      }
    });
  }
}

/* ------------------------------------------------------------ the rooms */

function buildMeditation() {
  const b = arena({ sky: ["#0B0713", "#1d1208", "#08060c"], tex: TEX.wood(), groundColor: 0xb9a189,
    hemi: [0xffd9b0, 0x1a120c, 0.65], sun: [0xffbe86, 0.45, 8, 22, 10] });
  const g = b.group, U = b.updaters;

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = 15.4;
    g.add(mesh(GEO.cyl, lam(0x2a2118), Math.cos(a) * r, 3.2, Math.sin(a) * r, 0.5, 6.4, 0.5));
    const lamp = sprite(glowTexture(), 0xffc07a, 0.5, 1.8);
    lamp.position.set(Math.cos(a) * (r - 0.6), 6.0, Math.sin(a) * (r - 0.6));
    g.add(lamp);
  }
  const floorRing = mesh(GEO.circle, lam(0x2a1d12), 0, 0.05, 0, 7.4, 1, 7.4);
  floorRing.rotation.x = -Math.PI / 2;
  g.add(floorRing);
  candlesAround(g, 10, 8.6);

  const B = placeSlots(g, U, {
    main: { name: "Candle Hall", wallStyle: "open", roof: "pagoda", roofColor: 0x241a12, wall: 0x5a4634,
      floorColor: 0x3a2c1e,
      furnish: (grp, s) => { cushions(grp, s); altar(grp, s, 0x4a3a28); candlesIn(grp, s, 4); } },
    left: { name: "Tea Nook", wall: 0x6a5238, roof: "gable", roofRise: 1.6, windows: 1, floorTex: TEX.wood(),
      floorColor: 0xc0a080, furnish: (grp, s) => { table(grp, -0.6, 0.4, 0.9); cushions(grp, s); teaSet(grp, -0.6, 1.35, 0.4); } },
    right: { name: "Linen Hut", wall: 0x7a6450, roof: "gable", roofRise: 1.5, windows: 1, floorColor: 0x4a382a,
      furnish: (grp, s) => { bedNook(grp, s, 0x6a4a34); rug(grp, 0, 0.8, 3, 2.4, 0x6a3040); candle(grp, 1.6, 0.6, 1.6, 0xffd39a, 0.1, true); } }
  });
  U.push((t) => { floorRing.rotation.z = t * 0.06; });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog,
    clamp: circleClamp(ARENA) };
}

function buildDesert() {
  const b = arena({ sky: ["#050A1A", "#12213d", "#2a3c58"], tex: TEX.sand(), groundColor: 0xd9b98b, stars: 520,
    hemi: [0x93b6e8, 0x3a2c1c, 0.8], sun: [0xc9d8ff, 0.5, -40, 60, -30] });
  const g = b.group, U = b.updaters;

  const moon = sprite(glowTexture(), 0xf6f0dd, 0.8, 18);
  moon.position.set(-52, 62, -96);
  g.add(moon);
  g.add(mesh(GEO.sph, new THREE.MeshBasicMaterial({ color: 0xfbf5e2, fog: false }), -52, 62, -96, 5, 5, 5));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, dist = rand(42, 68);
    g.add(mesh(GEO.sph, lam(0x3d2f1e), Math.cos(a) * dist, -rand(2, 6), Math.sin(a) * dist, rand(20, 34), rand(5, 9), rand(14, 24)));
  }
  waterDisc(g, -1.5, -1.0, 4.6, 2.8, 0x1d3a52, 0.9).position.y = 0.06;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    palm(g, -1.5 + Math.cos(a) * 6.2, -1.0 + Math.sin(a) * 4.6);
  }
  rocks(g, 10, 15);
  const fire = campfire(g, -6.2, -1.0);
  U.push((t) => {
    const f = 0.7 + 0.3 * Math.sin(t * 5.2) * Math.sin(t * 1.7);
    fire.light.intensity = 8 + f * 6;
    fire.fire.material.opacity = 0.5 + f * 0.35;
  });
  weather(g, U, "motes", { count: 90, spread: 20, height: 8, color: 0xffe3b0 });

  const B = placeSlots(g, U, {
    main: { name: "Star Tent", wallStyle: "open", roof: "none", wall: 0x8a6a48,
      furnish: (grp, s) => {
        tent(grp, 0, 0, 0xd8c6a8, s.d * 1.1);
        rug(grp, 0, 0.4, 4.6, 3.4, 0x7a3a3a);
        for (let i = 0; i < 4; i++) grp.add(mesh(GEO.cyl, lam(0x9a6a4a), -1.4 + i * 1.0, 0.2, 1.4, 0.55, 0.3, 0.55));
        candle(grp, 2.2, 0.5, 0.2, 0xffcf80, 0.12, true);
        lanternPost(grp, -2.4, -1.8);
      } },
    left: { name: "Palm Shelter", wallStyle: "open", roof: "none", wall: 0x7a5a3a,
      furnish: (grp, s) => { hammock(grp, -0.4, 0.2); rug(grp, 0.2, 1.6, 3.0, 2.0, 0x8a5a3a); } },
    right: { name: "Well House", wall: 0x9a7a58, roof: "gable", roofRise: 1.3, windows: 0, wallStyle: "open",
      roofColor: 0x4a3626, furnish: (grp) => { well(grp, 0, -0.8); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildCathedral() {
  const b = arena({ sky: ["#0A0918", "#171130", "#08060f"], tex: TEX.stone("#2a2436", "rgba(10,8,16,0.9)"),
    groundColor: 0xb8aecb, hemi: [0x9f92d8, 0x0c0a14, 0.62], sun: [0xd9c9ff, 0.4, 10, 40, 30] });
  const g = b.group, U = b.updaters;
  const glass = TEX.glass();

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(mesh(GEO.cyl, lam(0x4a4260), Math.cos(a) * 14.6, 2.4, Math.sin(a) * 14.6, 0.42, 4.8, 0.42));
    const pool = sprite(glowTexture(), 0xa894e0, 0.16, 5);
    pool.position.set(Math.cos(a) * 12.4, 0.14, Math.sin(a) * 12.4);
    pool.rotation.x = -Math.PI / 2;
    g.add(pool);
  }
  weather(g, U, "motes", { count: 150, spread: 20, height: 14, color: 0xfff0dd, size: 0.12 });

  const B = placeSlots(g, U, {
    main: { name: "Nave of Glass", w: 8.0, d: 7.0, h: 7.4, wall: 0x4a4260, frame: 0x2a2438, roof: "glass", roofRise: 2.6,
      glassTint: 0xc9b4ff, windows: 0, floorTex: TEX.stone("#3a3448", "rgba(12,10,18,0.85)"), floorColor: 0xd0c4e0,
      innerColor: 0xa98cff, innerPower: 16,
      furnish: (grp, s) => {
        benchesRows(grp, s, 0x3b3048);
        altar(grp, s, 0x4a3f5c);
        grp.add(mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.9, fog: false, side: THREE.DoubleSide }),
          0, 4.4, -s.d / 2 + 0.3, 4.4, 4.0));
        for (const sx of [-1.6, 1.6]) candle(grp, sx, 1.8, -s.d / 2 + 1.5, 0xffd9a0, 0.1, true);
      } },
    left: { name: "Vestry", wall: 0x4a4260, roof: "gable", roofRise: 1.8, windows: 1, windowTex: glass, floorColor: 0x3a3448,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x3a3048), -1.0, 0.7, -s.d / 2 + 1.4, 2.6, 1.2, 1.2));
        for (let i = 0; i < 3; i++) grp.add(mesh(GEO.cyl, lam(0x2a2438), -1.8 + i * 0.8, 1.5, -s.d / 2 + 1.4, 0.1, 1.5, 0.1));
        candle(grp, 1.4, 0.9, 0.6, 0xffe0b0, 0.1, true);
      } },
    right: { name: "Bell Tower", h: 7.6, wall: 0x4a4260, roof: "flat", roofColor: 0x2a2438, windows: 1, windowTex: glass,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.cyl, lam(0x6a5a3a), 0, 3.4, 0, 0.55, 1.4, 0.55));
        grp.add(mesh(GEO.sph, lam(0x8a7448), 0, 2.5, 0, 0.6, 0.5, 0.6));
        grp.add(mesh(GEO.cyl, lam(0x5a4a30), 0, 1.9, 1.8, 0.28, 2.2, 0.28));
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildTemple() {
  const b = arena({ sky: ["#04100F", "#0c2224", "#050d10"], tex: TEX.gravel(), groundColor: 0x9aa89b, stars: 300,
    hemi: [0x9fd8c8, 0x0b1512, 0.6], sun: [0xb7e2d4, 0.4, 20, 50, -20] });
  const g = b.group, U = b.updaters;
  mountains(g, 9, 76, 34, 0x0d1b1c);
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(14, 30);
    pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(7, 13));
  }
  for (let i = 0; i < 4; i++) {
    const sl = stoneLantern(g, -5 + i * 3.4, 7.6, 0xffc987);
    U.push((t) => { sl.flame.material.opacity = 0.55 + 0.25 * Math.sin(t * 2.6 + i); });
  }
  weather(g, U, "rain", { count: 620, spread: 24, height: 24 });
  weather(g, U, "mist", { color: 0xc8e0dc });

  const B = placeSlots(g, U, {
    main: { name: "Main Hall", w: 7.4, d: 6.2, h: 5.2, wall: 0x5a4634, roof: "pagoda", roofColor: 0x241a12,
      floorColor: 0x3a2c1e, windows: 2, windowGlow: 0xffcf9a, innerPower: 12,
      furnish: (grp, s) => {
        altar(grp, s, 0x4a3524);
        cushions(grp, s);
        for (const sx of [-2.0, 2.0]) candle(grp, sx, 1.7, -s.d / 2 + 1.4, 0xffd39a, 0.1, true);
        grp.add(mesh(GEO.cyl, lam(0x7a5a3a), 0, 1.3, 0.9, 0.5, 1.0, 0.5));
      } },
    left: { name: "Bell Pavilion", wallStyle: "open", roof: "pagoda", roofColor: 0x241a12, wall: 0x5a4634,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.cyl, lam(0x5a4a30), -1.4, 2.2, 0, 0.16, 4.4, 0.16));
        grp.add(mesh(GEO.cyl, lam(0x6a5a3a), 0, 3.4, 0, 0.6, 1.6, 0.6));
        grp.add(mesh(GEO.sph, lam(0x8a7448), 0, 2.4, 0, 0.7, 0.6, 0.7));
        grp.add(mesh(GEO.cyl, lam(0x4a3a28), 1.6, 1.4, 0, 0.1, 2.8, 0.1));
      } },
    right: { name: "Monks' Quarters", wall: 0x6a5540, roof: "gable", roofRise: 1.6, windows: 1, floorTex: TEX.wood(),
      floorColor: 0xb09a7a,
      furnish: (grp, s) => { bedNook(grp, s, 0x5a4430); rug(grp, 0, 0.7, 3.2, 2.2, 0x4a3a2a); candle(grp, 1.4, 0.5, 1.4, 0xffd39a, 0.1, true); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildChapel() {
  const b = arena({ sky: ["#050510", "#0d0b1c", "#040409"], tex: TEX.stone("#231f2e", "rgba(8,7,12,0.9)"),
    groundColor: 0xa9a4c0, stars: 260, hemi: [0xa9b0ea, 0x0a0912, 0.6], sun: [0xc6ccff, 0.3, 10, 40, 10] });
  const g = b.group, U = b.updaters;
  const glass = TEX.glass();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    g.add(mesh(GEO.cyl, lam(0x2a2438), Math.cos(a) * 15.0, 2.6, Math.sin(a) * 15.0, 0.4, 5.2, 0.4));
  }
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.05, 40),
      new THREE.MeshBasicMaterial({ color: 0xbfc6ff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.05, 1.4);
    g.add(ring); rings.push(ring);
  }
  U.push((t) => {
    rings.forEach((r, i) => {
      const ph = (t * 0.09 + i * 0.25) % 1;
      const s = 1 + ph * 18;
      r.scale.set(s, s, s);
      r.material.opacity = 0.16 * (1 - ph);
    });
  });
  weather(g, U, "motes", { count: 90, spread: 16, height: 11, color: 0xdcdcff, size: 0.12 });

  const B = placeSlots(g, U, {
    main: { name: "Quiet Chapel", w: 6.6, d: 6.6, h: 5.4, wall: 0x3a3448, roof: "gable", roofRise: 2.2, windows: 1,
      windowTex: glass, floorColor: 0x3a3448, innerColor: 0xffbe86, innerPower: 12,
      furnish: (grp, s) => {
        benchesRows(grp, s, 0x3b2c1f);
        altar(grp, s, 0x4a3626);
        grp.add(mesh(GEO.circle, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.9, fog: false }), 0, 4.2, -s.d / 2 + 0.28, 1.5, 1.5));
      } },
    left: { name: "Candle Alcove", wall: 0x34304a, roof: "flat", roofColor: 0x2a2438, floorColor: 0x3a3448,
      furnish: (grp, s) => {
        for (let i = 0; i < 12; i++) candle(grp, -2 + (i % 4) * 1.2, 0.8 + Math.floor(i / 4) * 0.5, -1.4 + Math.floor(i / 4) * 0.8, 0xffd9a0, 0.07, i % 4 === 0);
        grp.add(mesh(GEO.box, lam(0x2a2438), 0, 0.4, -1.8, 4.2, 0.8, 0.5));
      } },
    right: { name: "Garden Shed", wall: 0x4a4438, roof: "gable", roofRise: 1.2, windows: 1, FloorColor: 0x3a3428,
      furnish: (grp, s) => {
        for (let i = 0; i < 4; i++) grp.add(mesh(GEO.cyl, lam(0x8a5a3a), -1.6 + i * 1.0, 0.3, 0.6, 0.4, 0.6, 0.4));
        grp.add(mesh(GEO.box, lam(0x5a4a34), 0, 0.9, -s.d / 2 + 0.9, 3.4, 0.16, 0.6));
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildAncient() {
  const b = arena({ sky: ["#0a0712", "#1a1424", "#0a0810"], tex: TEX.stone("#2a2530", "rgba(12,10,16,0.9)"),
    groundColor: 0x9a95a8, stars: 340, hemi: [0xc2b8e0, 0x100c14, 0.58], sun: [0xd9c9ff, 0.3, 20, 45, 20] });
  const g = b.group, U = b.updaters;

  const court = mesh(GEO.circle, new THREE.MeshLambertMaterial({ map: TEX.gravel(), color: 0xb0aab8 }), 0, 0.05, 0, 6.4, 1, 6.4);
  court.rotation.x = -Math.PI / 2;
  g.add(court);
  torii(g, 0, 6.4, 0, 0x8a3a2a);
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(16, 28);
    if (Math.random() > 0.4) pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(8, 14));
    else tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a4232, h: rand(6, 10) });
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sl = stoneLantern(g, Math.cos(a) * 11.6, Math.sin(a) * 11.6, 0xffc987);
    U.push((t) => { sl.flame.material.opacity = 0.55 + 0.25 * Math.sin(t * 2.4 + a); });
  }
  weather(g, U, "motes", { count: 80, spread: 20, height: 10, color: 0xffd9a0 });

  const B = placeSlots(g, U, {
    main: { name: "Stone Hall", w: 7.6, d: 6.2, h: 5.4, wall: 0x6a6258, trim: 0x3a3630, roof: "pagoda", roofColor: 0x241f1a,
      floorColor: 0x3a3630, windows: 2, windowGlow: 0xffcf9a, innerPower: 14,
      furnish: (grp, s) => {
        altar(grp, s, 0x4a443c);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          grp.add(mesh(GEO.cyl, lam(0x8a6a4a), Math.cos(a) * 2.4, 1.9, Math.sin(a) * 2.0, 0.24, 3.8, 0.24));
        }
      } },
    left: { name: "Gate Pavilion", wallStyle: "open", roof: "pagoda", roofColor: 0x241f1a, wall: 0x6a6258,
      furnish: (grp) => { bench(grp, 0, 0.6, 0, 0x5a4a3a); stoneLantern(grp, 1.8, 1.4, 0xffc987); } },
    right: { name: "Keeper's Hut", wall: 0x7a7268, roof: "gable", roofRise: 1.4, windows: 1, floorColor: 0x3a3630,
      furnish: (grp, s) => { table(grp, -0.6, 0.4, 0.8); cushions(grp, s); candle(grp, 1.4, 0.5, 1.4, 0xffd39a, 0.1, true); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildChurch() {
  const b = arena({ sky: ["#070812", "#141a30", "#0a0d16"], tex: TEX.grass(), groundColor: 0x8fa07a, stars: 240,
    hemi: [0xa9b6e0, 0x10140e, 0.62], sun: [0xcdd8ff, 0.4, -30, 50, 20] });
  const g = b.group, U = b.updaters;
  const glass = TEX.glass();

  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 27);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2c4a33, h: rand(6, 10) });
  }
  for (let i = 0; i < 5; i++) {
    const l = lantern(g, -6 + i * 3.0, 8.0, 0xffd0a0, 3.0, 4.2);
    U.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 2 + i); });
  }
  weather(g, U, "motes", { count: 70, spread: 18, height: 8, color: 0xffe3c0 });

  const B = placeSlots(g, U, {
    main: { name: "Peaceful Church", w: 7.2, d: 6.6, h: 5.6, wall: 0x8a7f70, trim: 0x5a5040, roof: "gable", roofRise: 2.4,
      windowTex: glass, windows: 2, floorTex: TEX.stone("#3a3440", "rgba(12,10,14,0.85)"), floorColor: 0xbfb4c0,
      innerColor: 0xffd0a0, innerPower: 14,
      furnish: (grp, s) => {
        benchesRows(grp, s, 0x4a3a2a);
        altar(grp, s, 0x6a5a4a);
        grp.add(mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.9, fog: false }),
          0, 4.2, -s.d / 2 + 0.32, 3.0, 2.8));
      } },
    left: { name: "Rectory", wall: 0x8a8072, roof: "gable", roofRise: 1.6, windows: 1, floorTex: TEX.wood(), floorColor: 0xc0a080,
      furnish: (grp, s) => { bedNook(grp, s); table(grp, -1.2, 0.4, 0.8); candle(grp, -1.2, 1.2, 0.4, 0xffd9a0, 0.09, true); } },
    right: { name: "Bell Cote", h: 6.6, wall: 0x8a8072, trim: 0x5a5040, roof: "flat", roofColor: 0x33302c, windows: 0,
      furnish: (grp) => {
        grp.add(mesh(GEO.cyl, lam(0x5a4a30), 0, 2.6, 0, 0.14, 5.2, 0.14));
        grp.add(mesh(GEO.sph, lam(0x8a7448), 1.1, 4.4, 0, 0.55, 0.45, 0.55));
      } }
  });
  // a steeple over the nave
  const st = new THREE.Group();
  st.position.set(0, 5.6, -8.2);
  st.add(mesh(GEO.box, lam(0x8a7f70), 0, 1.2, 0, 2.2, 2.4, 2.2));
  st.add(mesh(new THREE.ConeGeometry(1.7, 3.4, 4), lam(0x33302c), 0, 3.6, 0));
  g.add(st);
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildForest() {
  const b = arena({ sky: ["#061410", "#12301f", "#04100b"], tex: TEX.grass(), groundColor: 0x8fae86, stars: 160,
    hemi: [0xa8d8b0, 0x0d1a10, 0.62], sun: [0xd6f0c8, 0.4, 30, 60, 10] });
  const g = b.group, U = b.updaters;

  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 28);
    if (i % 3 === 0) pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(9, 16));
    else tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: i % 2 ? 0x2f5535 : 0x385f3a, h: rand(7, 12) });
  }
  const bulbs = [
    ...stringLights(g, new THREE.Vector3(-6, 5.4, -3), new THREE.Vector3(6, 5.4, -3), 7, 0xffe0a8),
    ...stringLights(g, new THREE.Vector3(-6, 5.4, -3), new THREE.Vector3(-8, 4.6, 5), 5, 0xffe0a8),
    ...stringLights(g, new THREE.Vector3(6, 5.4, -3), new THREE.Vector3(8, 4.6, 5), 5, 0xffe0a8)
  ];
  U.push((t) => { for (const b2 of bulbs) b2.b.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(t * 1.3 + b2.ph)); });
  weather(g, U, "motes", { count: 120, spread: 22, height: 11, color: 0xd8ffb0 });
  weather(g, U, "leaves", { count: 160, color: 0x8fb06a });

  const B = placeSlots(g, U, {
    main: { name: "Open Stage", w: 7.4, d: 6.0, h: 4.6, wallStyle: "open", wall: 0x4a3a28, roof: "gable", roofRise: 1.8,
      roofColor: 0x20301f, floorColor: 0x4a3a28,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x5a4630), 0, 0.4, -1.6, 6.0, 0.8, 2.2));
        for (let i = 0; i < 4; i++) {
          const z = 0.4 + i * 1.2;
          grp.add(mesh(GEO.box, lam(0x5a4630), 0, 0.3, z, 6.2 - i * 0.3, 0.26, 0.8));
        }
      } },
    left: { name: "Treehouse", wall: 0x5a4630, roof: "gable", roofRise: 1.4, windows: 1, floorTex: TEX.wood(), floorColor: 0xc0a080,
      furnish: (grp, s) => { cushions(grp, s); candle(grp, 1.4, 0.5, 1.2, 0xffd39a, 0.1, true); rug(grp, 0, 0.6, 3, 2, 0x4a5a3a); } },
    right: { name: "Woodcutter's Hut", wall: 0x4a3a2a, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x3a2c1e,
      furnish: (grp, s) => {
        for (let i = 0; i < 6; i++) {
          const log = mesh(GEO.cyl, lam(0x5a4a34), -2 + (i % 3) * 0.7, 0.24 + Math.floor(i / 3) * 0.42, -1.6, 0.28, 2.4, 0.28);
          log.rotation.z = Math.PI / 2;
          grp.add(log);
        }
        table(grp, 0.8, 0.8, 0.8);
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildPlayground() {
  const b = arena({ sky: ["#0a0a1c", "#2a2040", "#1a1424"], tex: TEX.sand(), groundColor: 0xc0a482, stars: 200,
    hemi: [0xffc8a0, 0x241a20, 0.62], sun: [0xffb080, 0.4, -40, 30, 20] });
  const g = b.group, U = b.updaters;

  swingSet(g, -8.2, -2.6, 0.3);
  slide(g, 7.6, -6.0, -0.4);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    bench(g, Math.cos(a) * 10.4, Math.sin(a) * 10.4, -a);
    const l = lantern(g, Math.cos(a + 0.3) * 12.4, Math.sin(a + 0.3) * 12.4, 0xffc090, 3.2, 4.5);
    U.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 1.6 + i); });
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(16, 25);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a4a38, h: rand(6, 9) });
  }
  weather(g, U, "motes", { count: 80, spread: 18, height: 8, color: 0xffe0a0 });

  const B = placeSlots(g, U, {
    main: { name: "Night Kiosk", w: 6.2, d: 5.4, h: 4.4, wall: 0x7a5a4a, roof: "gable", roofRise: 1.4, windows: 1,
      floorColor: 0x5a4a3a, furnish: (grp, s) => { counter(grp, s, 0x6a4a30); chairs(grp, 0.4, 1.2); } },
    left: { name: "Sandbox Pavilion", wallStyle: "open", roof: "flat", roofColor: 0x4a3a2a, wall: 0x6a5a4a,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x8a6a4a), 0, 0.15, 0.6, s.w - 1.2, 0.3, s.d - 1.4));
        grp.add(mesh(GEO.box, lam(0xd8c090), 0, 0.26, 0.6, s.w - 2.0, 0.2, s.d - 2.2));
        grp.add(mesh(GEO.cone, lam(0x8a5a3a), 1.2, 0.6, 0.8, 0.28, 0.5, 0.28));
      } },
    right: { name: "Slide Tower", wallStyle: "open", roof: "none", wall: 0x6a5a4a,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x4a4a56), 0, 1.2, -1.0, 2.4, 2.4, 2.4));
        const chute = mesh(GEO.box, lam(0x8a5a6a), 0, 1.1, 1.4, 1.4, 0.14, 3.4);
        chute.rotation.x = 0.4;
        grp.add(chute);
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildMeadow() {
  const b = arena({ sky: ["#07101a", "#1b2c40", "#0b141c"], tex: TEX.grass(), groundColor: 0x8aa87c, stars: 420,
    hemi: [0xa8c8e8, 0x101a12, 0.62], sun: [0xd0e0ff, 0.35, 30, 55, -20] });
  const g = b.group, U = b.updaters;

  tree(g, -9.6, -1.4, { leaf: 0x2f4a35, h: 9, spread: 1.2 });
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(14, 26);
    g.add(mesh(GEO.cone, lam(0x4a6a3a), Math.cos(a) * r, 0.4, Math.sin(a) * r, 0.08, 0.8, 0.08));
  }
  const posts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = 13.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    g.add(mesh(GEO.cyl, lam(0x2a2622), x, 1.6, z, 0.1, 3.2, 0.1));
    posts.push(new THREE.Vector3(x, 3.2, z));
  }
  for (let i = 0; i < posts.length; i++) stringLights(g, posts[i], posts[(i + 1) % posts.length], 6, 0xffd9a0);
  weather(g, U, "motes", { count: 130, spread: 22, height: 9, color: 0xd8ffb8 });

  const B = placeSlots(g, U, {
    main: { name: "Old Barn", w: 7.6, d: 6.4, h: 5.4, wall: 0x6a4a3a, trim: 0x4a3020, roof: "gable", roofRise: 2.6,
      windows: 2, floorColor: 0x4a3a2a,
      furnish: (grp, s) => {
        for (let i = 0; i < 6; i++) grp.add(mesh(GEO.sph, lam(0xc9a86a), -2.0 + (i % 3) * 1.4, 0.6 + Math.floor(i / 3) * 0.9, -1.4, 0.9, 0.5, 0.7));
        grp.add(mesh(GEO.box, lam(0x5a4030), 0, 2.4, -s.d / 2 + 1.0, 6, 0.2, 0.3));
        table(grp, 1.2, 1.4, 1.0);
      } },
    left: { name: "Greenhouse", wallStyle: "glass", wall: 0x8a9a90, roof: "glass", roofRise: 1.8, frame: 0x4a5a50,
      glassTint: 0xd8f0e0, floorColor: 0x6a7a60, windows: 0,
      furnish: (grp, s) => { plants(grp, s, 9, 2.2); plants(grp, s, 5, 1.4); } },
    right: { name: "Hammock Stand", wallStyle: "open", roof: "none", wall: 0x7a6a4a,
      furnish: (grp) => { hammock(grp, 0, 0.4); bench(grp, 1.8, 1.6, -0.4, 0x5a4a34); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildSchool() {
  const b = arena({ sky: ["#080b14", "#182236", "#0a0e14"], tex: TEX.gravel(), groundColor: 0x9aa2a8, stars: 180,
    hemi: [0xb8c8e0, 0x10141a, 0.62], sun: [0xd0dcff, 0.35, 25, 50, 25] });
  const g = b.group, U = b.updaters;

  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 25);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x33543a, h: rand(6, 10) });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    bench(g, Math.cos(a) * 10.4, Math.sin(a) * 10.4, -a, 0x5a4a3a);
  }
  const l = lantern(g, 6.0, 7.0, 0xffe0b0, 4.0, 6);
  U.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8); });
  for (let i = 0; i < 4; i++) {
    const x = -4 + i * 2.6;
    g.add(mesh(GEO.cyl, lam(0xd8d8d0), x, 2.2, 9.4, 0.08, 4.4, 0.08));
  }
  weather(g, U, "motes", { count: 70, spread: 18, height: 9, color: 0xffe6c0 });

  const B = placeSlots(g, U, {
    main: { name: "Last Classroom", w: 7.8, d: 6.4, h: 5.0, wall: 0x8a8578, trim: 0x5a5648, roof: "flat", roofColor: 0x3a3a36,
      floorTex: TEX.plank(), floorColor: 0x9aa4ac, windows: 2, windowGlow: 0xffe0b0, innerColor: 0xfff0d0, innerPower: 14,
      furnish: (grp, s) => { desks(grp, s); grp.add(mesh(GEO.box, lam(0x6a5a40), 0, 0.85, 1.6, 2.2, 1.2, 1.0)); } },
    left: { name: "Library Annex", wall: 0x7a7468, roof: "flat", roofColor: 0x3a3a36, floorColor: 0x4a4a44,
      furnish: (grp, s) => {
        shelves(grp, s, TEX.books());
        table(grp, 0, -0.4, 1.1);
        candle(grp, 0, 0.2, -0.4, 0xffe0b0, 0.09, true);
        for (let i = 0; i < 3; i++) desk(grp, -1.7 + i * 1.7, 1.4, Math.PI);
      } },
    right: { name: "Gym Store", wall: 0x6a6a62, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x4a4a44,
      furnish: (grp, s) => {
        for (let i = 0; i < 5; i++) grp.add(mesh(GEO.sph, lam(i % 2 ? 0xc98a5a : 0x8aa4c8), -1.6 + i * 0.8, 0.45, -1.4, 0.4, 0.4, 0.4));
        grp.add(mesh(GEO.box, lam(0x5a4a3a), 0, 0.9, 1.4, 3.4, 0.5, 0.9));
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildLibrary() {
  const b = arena({ sky: ["#0a0709", "#1a1210", "#0a0808"], tex: TEX.stone("#2a2018", "rgba(10,8,6,0.9)"),
    groundColor: 0xb0a08a, hemi: [0xffd8b0, 0x120e0a, 0.6], sun: [0xffd0a0, 0.25, 20, 40, 20] });
  const g = b.group, U = b.updaters;
  const books = TEX.books();

  for (let i = 0; i < 9; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(14, 22);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a3a2a, h: rand(5, 8) });
  }
  for (let i = 0; i < 4; i++) {
    const l = lantern(g, -6 + i * 4.0, 7.6, 0xffc890, 3.0, 4);
    U.push((t) => { l.halo.material.opacity = 0.4 + 0.1 * Math.sin(t * 2 + i); });
  }
  weather(g, U, "motes", { count: 60, spread: 16, height: 8, color: 0xffe0b0 });

  const B = placeSlots(g, U, {
    main: { name: "Reading Hall", w: 8.0, d: 6.6, h: 5.2, wall: 0x5a4230, trim: 0x3a2a1e, roof: "flat", roofColor: 0x2a1e16,
      floorTex: TEX.wood(), floorColor: 0xc0a080, windows: 1, windowGlow: 0xffd8a0, innerColor: 0xffc890, innerPower: 15,
      furnish: (grp, s) => {
        shelves(grp, s, books);
        for (const [x, z] of [[-1.6, 1.0], [1.8, 1.0], [0, -1.2]]) {
          table(grp, x, z, 1.0, 0.95);
          grp.add(mesh(GEO.cyl, lam(0x2a3a2a), x, 1.3, z, 0.07, 0.5, 0.07));
          grp.add(mesh(new THREE.ConeGeometry(0.42, 0.42, 8), lam(0x2a6a3a), x, 1.6, z));
          const gl = new THREE.PointLight(0x9fe0a0, 4, 8, 2);
          gl.position.set(x, 1.5, z);
          grp.add(gl);
        }
      } },
    left: { name: "Map Room", wall: 0x5a4634, roof: "flat", roofColor: 0x2a1e16, floorColor: 0x4a3828,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x4a3020), 0, 0.9, 0.4, 3.6, 0.16, 2.4));
        grp.add(mesh(GEO.box, lam(0xe0d2b0), 0, 0.99, 0.4, 3.2, 0.04, 2.0));
        for (const sx of [-1.4, 1.4]) grp.add(mesh(GEO.sph, lam(0x7a9ab0), sx, 1.3, 0.4, 0.32, 0.32, 0.32));
        candle(grp, 1.6, 1.1, 1.6, 0xffd39a, 0.08, true);
      } },
    right: { name: "Keeper's Desk", wall: 0x4a3a2a, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x3a2c1e,
      furnish: (grp, s) => { counter(grp, s, 0x4a3020); for (let i = 0; i < 4; i++) grp.add(mesh(GEO.box, lam(0x7a3b2e), -1.4 + i * 0.4, 1.4, -s.d / 2 + 1.2, 0.3, 0.4, 0.24)); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildLake() {
  const b = arena({ sky: ["#060d18", "#132436", "#0a1420"], tex: TEX.grass(), groundColor: 0x7f9a80, stars: 520,
    hemi: [0xa8c8e8, 0x0e1a16, 0.62], sun: [0xcfe0ff, 0.35, -30, 45, 20] });
  const g = b.group, U = b.updaters;

  waterDisc(g, 0, -17, 40, 20, 0x122a3e, 0.95);
  const pierTex = TEX.plank();
  for (let i = 0; i < 8; i++) {
    const z = 4 - i * 2.4;
    g.add(mesh(GEO.box, new THREE.MeshLambertMaterial({ map: pierTex, color: 0xb0a08a }), -4.6, 0.3, z, 3.0, 0.16, 2.3));
  }
  const boat = new THREE.Group();
  boat.position.set(-4.6, 0.1, -12);
  boat.add(mesh(GEO.cyl, lam(0x5a4630), 0, 0.2, 0, 1.1, 0.6, 2.4));
  g.add(boat);
  U.push((t) => { boat.position.y = 0.1 + Math.sin(t * 0.8) * 0.08; boat.rotation.z = Math.sin(t * 0.6) * 0.04; });
  reeds(g, 60, -9, 1.0, 6);
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 25);
    if (Math.sin(a) > -0.3) tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2c4a38, h: rand(6, 10) });
  }
  weather(g, U, "motes", { count: 80, spread: 20, height: 8, color: 0xd0e8ff });

  const B = placeSlots(g, U, {
    main: { name: "Boathouse", w: 7.0, d: 6.0, h: 4.8, wall: 0x5a4a36, trim: 0x3a2c1e, roof: "gable", roofRise: 1.8,
      floorTex: pierTex, floorColor: 0xb0a08a, windows: 1, deckColor: 0x6a5540,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.cyl, lam(0x5a4630), -1.2, 0.5, 0.2, 0.9, 0.5, 2.2));
        for (const sx of [0.6, 1.0]) grp.add(mesh(GEO.cyl, lam(0x8a7050), sx, 1.3, -1.4, 0.07, 2.6, 0.07));
        grp.add(mesh(GEO.box, lam(0x4a3a28), 1.8, 0.7, 1.4, 1.6, 0.7, 1.0));
      } },
    left: { name: "Overwater Bungalow", wall: 0x8a7a5a, roof: "gable", roofRise: 1.6, windows: 2, floorTex: pierTex,
      floorColor: 0xc0ac90, deckColor: 0x6a5540,
      furnish: (grp, s) => { bedNook(grp, s, 0x7a6248); rug(grp, 0, 0.9, 3, 2, 0x4a5a6a); candle(grp, 1.6, 0.6, 1.4, 0xffcf80, 0.1, true); } },
    right: { name: "Tea Hut", wallStyle: "open", roof: "pagoda", roofColor: 0x241a12, wall: 0x5a4634,
      furnish: (grp, s) => { table(grp, 0, 0.4, 0.9); cushions(grp, s); teaSet(grp, 0, 1.35, 0.4); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildBamboo() {
  const b = arena({ sky: ["#04100a", "#0e2416", "#04100a"], tex: TEX.grass(), groundColor: 0x7a9a6a,
    hemi: [0xb8e0a8, 0x08140a, 0.65], sun: [0xd8f0c0, 0.35, 20, 55, 20] });
  const g = b.group, U = b.updaters;

  for (let i = 0; i < 110; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(13.4, 25);
    bamboo(g, Math.cos(a) * r, Math.sin(a) * r, rand(8, 14));
  }
  for (let i = 0; i < 12; i++) {
    g.add(mesh(GEO.cyl, lam(0x8a8a80), rand(-1.2, 1.2), 0.06, 8 - i * 1.4, rand(0.7, 1.0), 0.12, rand(0.7, 1.0)));
  }
  for (let i = 0; i < 4; i++) {
    const sl = stoneLantern(g, -4 + i * 2.6, 5.2, 0xffd8a0);
    U.push((t) => { sl.flame.material.opacity = 0.5 + 0.3 * Math.sin(t * 2.2 + i); });
  }
  weather(g, U, "motes", { count: 90, spread: 20, height: 10, color: 0xd8ffb0 });
  weather(g, U, "leaves", { count: 140, color: 0x8fb06a });

  const B = placeSlots(g, U, {
    main: { name: "Tea House", w: 7.0, d: 6.0, h: 4.6, wall: 0x5a4432, roof: "pagoda", roofColor: 0x241a12,
      floorTex: TEX.wood(), floorColor: 0xc0a080, windows: 1, windowGlow: 0xffe0b0,
      furnish: (grp, s) => {
        rug(grp, 0, 0.4, 5.2, 3.6, 0xc0b090);
        table(grp, 0, 0.4, 1.0, 0.7);
        teaSet(grp, 0, 1.1, 0.4);
        cushions(grp, s);
      } },
    left: { name: "Moss Shrine", w: 4.4, d: 4.2, h: 3.8, wall: 0x5a4432, roof: "pagoda", roofColor: 0x241a12,
      windows: 0, furnish: (grp, s) => { altar(grp, s, 0x4a3a28); } },
    right: { name: "Lantern Hut", wall: 0x6a5238, roof: "gable", roofRise: 1.2, windows: 0, floorColor: 0x3a2c1e,
      furnish: (grp) => {
        for (let i = 0; i < 5; i++) {
          grp.add(mesh(GEO.box, lam(0xe8d0a8), -1.6 + i * 0.8, 1.0 + (i % 2) * 0.9, -1.2, 0.5, 0.7, 0.5));
          const fl = sprite(glowTexture(), 0xffd9a0, 0.7, 1.2);
          fl.position.set(-1.6 + i * 0.8, 1.0 + (i % 2) * 0.9, -1.2);
          grp.add(fl);
        }
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildSnow() {
  const b = arena({ sky: ["#0a1220", "#1e2c44", "#16202e"], tex: TEX.snow(), groundColor: 0xdfe8f2, stars: 240,
    hemi: [0xc8d8f0, 0x1a2028, 0.8], sun: [0xdce8ff, 0.35, -20, 45, 20] });
  const g = b.group, U = b.updaters;

  mountains(g, 8, 70, 30, 0x243248);
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 28);
    pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(8, 15));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    const l = lantern(g, Math.cos(a) * 11.6, Math.sin(a) * 11.6, 0xffd0a0, 3.2, 5);
    U.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 1.8 + i); });
  }
  const st = steam(g, 0, 0, 14, 5.0, 4.0, 0xe8f2f8);
  U.push(st);
  weather(g, U, "snow", { count: 1100, spread: 26, height: 26 });

  const B = placeSlots(g, U, {
    main: { name: "Log Cabin", w: 7.2, d: 6.2, h: 5.0, wall: 0x6a4a34, trim: 0x4a3020, roof: "gable", roofRise: 2.4,
      roofColor: 0x9aa2aa, windows: 2, windowGlow: 0xffd0a0, floorTex: TEX.wood(), floorColor: 0xd0b090,
      innerColor: 0xffb070, innerPower: 15,
      furnish: (grp, s) => {
        hearth(grp, s);
        bedNook(grp, s, 0x7a5a4a);
        rug(grp, 0, 0.9, 3.4, 2.6, 0x6a3040);
        table(grp, 0.6, 1.6, 0.9, 0.55);
      } },
    left: { name: "Onsen Bathhouse", wall: 0x5a4a3a, roof: "gable", roofRise: 1.6, windows: 1, floorColor: 0x4a3a2a,
      deckTex: TEX.plank(),
      furnish: (grp, s) => { onsen(grp, s); candle(grp, 2.0, 0.5, -1.4, 0xffd9a0, 0.1, true); } },
    right: { name: "Wood Shed", wall: 0x5a4434, roof: "gable", roofRise: 1.0, windows: 0, floorColor: 0x3a2c1e,
      furnish: (grp) => {
        for (let i = 0; i < 6; i++) {
          const log = mesh(GEO.cyl, lam(0x5a4a34), -1.6 + (i % 3) * 0.6, 0.25 + Math.floor(i / 3) * 0.42, -1.2, 0.26, 2.2, 0.26);
          log.rotation.z = Math.PI / 2;
          grp.add(log);
        }
        grp.add(mesh(GEO.cone, lam(0x3a3028), 1.4, 0.6, 0.8, 0.24, 1.2, 0.24));
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildObservatory() {
  const b = arena({ sky: ["#02040c", "#0a1230", "#03060e"], tex: TEX.grass(), groundColor: 0x6a7a70, stars: 800,
    starRadius: 320, hemi: [0x8fa8e8, 0x080c14, 0.6], sun: [0xb8c8ff, 0.25, 20, 60, 30] });
  const g = b.group, U = b.updaters;

  g.add(mesh(GEO.cyl, lam(0x3a4438), 0, -2.2, 0, 16, 4.6, 16));
  const A = aurora(g, { colors: [0x5cf0c0, 0x7ab8ff, 0xc79bff], y: 34, z: -70 });
  U.push(A);
  U.push(meteorShower(g, { first: 4, everyMin: 7, everyMax: 16 }));
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 26);
    pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(6, 11));
  }
  for (let i = 0; i < 4; i++) {
    const sl = stoneLantern(g, -5 + i * 3.4, 6.6, 0xbcd0ff);
    U.push((t) => { sl.flame.material.opacity = 0.5 + 0.25 * Math.sin(t * 2); });
  }
  weather(g, U, "motes", { count: 140, spread: 22, height: 11, color: 0xc8d8ff });

  const B = placeSlots(g, U, {
    main: { name: "Star Dome", w: 7.2, d: 7.0, h: 4.4, wall: 0x5a6270, trim: 0x3a4048, roof: "dome", roofColor: 0x454e5c,
      windows: 0, floorColor: 0x3a4048, innerColor: 0x9fb8ff, innerPower: 9,
      furnish: (grp, s) => {
        telescope(grp, 0, -0.6);
        grp.add(mesh(GEO.box, lam(0x3a3028), -1.8, 0.55, 1.4, 3.0, 0.26, 1.0));
        for (let i = 0; i < 26; i++) {
          const st = sprite(glowTexture(), 0xbcd0ff, 0.8, 0.3);
          st.position.set(rand(-2.6, 2.6), 3.0 + rand(-0.6, 0.8), rand(-2.6, 2.6));
          grp.add(st);
        }
      } },
    left: { name: "Chart Room", wall: 0x4a5260, roof: "flat", roofColor: 0x3a4048, floorColor: 0x3a4048,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x3a3028), 0, 0.9, 0.4, 3.4, 0.16, 2.2));
        grp.add(mesh(GEO.box, lam(0x1a2438), 0, 0.99, 0.4, 3.0, 0.04, 1.9));
        for (let i = 0; i < 12; i++) grp.add(mesh(GEO.sph, new THREE.MeshBasicMaterial({ color: 0xcfe0ff }), rand(-1.4, 1.4), 1.01, rand(-0.7, 1.5), 0.03, 0.03, 0.03));
        candle(grp, 1.4, 1.1, 1.4, 0xbfd0ff, 0.09, true);
      } },
    right: { name: "Warm Hut", wall: 0x5a4a3a, roof: "gable", roofRise: 1.4, windows: 1, floorColor: 0x4a3a2a,
      furnish: (grp, s) => { hearth(grp, s, 0xffb070); table(grp, 1.2, 1.0, 0.8); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildCliff() {
  const b = arena({ sky: ["#061018", "#1a3048", "#0a1824"], tex: TEX.grass(), groundColor: 0x8aa888, stars: 340,
    hemi: [0xa8c8e8, 0x0e1a1a, 0.62], sun: [0xd0e0ff, 0.35, -40, 40, 20] });
  const g = b.group, U = b.updaters;

  waterDisc(g, 0, -26, 54, 26, 0x0c2438, 0.96);
  for (let i = 0; i < 18; i++) {
    const x = -26 + i * 3.2;
    const h = rand(1.4, 3.0);
    g.add(mesh(GEO.sph, lam(0x3a4038), x, -h * 0.1, 13.6 + rand(-1, 1), rand(2.2, 3.4), h, rand(2, 3.2)));
  }
  const path = mesh(GEO.plane, lam(0x8a8070), 0, 0.08, 12.4, 3.6, 6);
  path.rotation.x = -Math.PI / 2;
  g.add(path);
  for (let i = 0; i < 10; i++) {
    const a = rand(-1.8, 1.8), r = rand(15, 24);
    tree(g, Math.cos(a) * r, Math.sin(a) * r - 4, { leaf: 0x2c4a38, h: rand(5, 8) });
  }
  U.push((t) => { for (let i = 0; i < 6; i++) { /* sea shimmer */ } });
  const shimmer = sprite(glowTexture(), 0x8fd8e0, 0.2, 30);
  shimmer.position.set(0, 0.4, -20);
  shimmer.rotation.x = -Math.PI / 2;
  g.add(shimmer);
  U.push((t) => { shimmer.material.opacity = 0.1 + 0.1 * Math.sin(t * 0.7); });
  weather(g, U, "motes", { count: 70, spread: 20, height: 9, color: 0xd8e8ff });

  const B = placeSlots(g, U, {
    main: { name: "Lighthouse", h: 7.2, w: 5.6, d: 5.6, wall: 0xb0aca0, trim: 0x7a7668, roof: "flat", roofColor: 0x5a5648,
      windows: 0, floorColor: 0x4a4a44, innerColor: 0xfff0c0, innerPower: 10,
      furnish: (grp) => {
        grp.add(mesh(GEO.cyl, lam(0x2a2e30), 0, 1.4, -1.4, 0.9, 2.8, 0.9));
        grp.add(mesh(GEO.box, lam(0x3a3028), 1.2, 0.7, 1.2, 1.6, 1.4, 1.1));
      } },
    left: { name: "Fisher's Hut", wall: 0x7a7a6a, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x4a4a3a,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x6a5a3a), -1.2, 0.4, -1.2, 2.6, 0.8, 1.4));
        grp.add(mesh(GEO.plane, lam(0x9aa0a8), 1.4, 1.4, 0.0, 2.2, 1.8));
        table(grp, 0.6, 1.2, 0.8);
      } },
    right: { name: "Lookout", wallStyle: "open", roof: "none", wall: 0x8a8a7a,
      furnish: (grp) => { bench(grp, 0, 0.4, 0, 0x5a4a34); grp.add(mesh(GEO.cyl, lam(0x3a3028), -1.6, 1.8, -1.6, 0.1, 3.6, 0.1)); } }
  });
  // the lamp room above the lighthouse
  const tower = new THREE.Group();
  tower.position.set(0, 7.2, -8.2);
  tower.add(mesh(GEO.cyl, lam(0xb0aca0), 0, 1.4, 0, 1.5, 2.8, 1.5));
  const lamp = sprite(glowTexture(), 0xfff0b0, 0.95, 5);
  lamp.position.set(0, 2.0, 0);
  tower.add(lamp);
  tower.add(mesh(new THREE.ConeGeometry(1.8, 1.6, 8), lam(0x5a5648), 0, 3.4, 0));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3, 34, 10, 1, true), glow(0xfff0b0, 0.05));
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 2.0, 0);
  tower.add(beam);
  g.add(tower);
  U.push((t) => { beam.rotation.y = t * 0.5; lamp.material.opacity = 0.7 + 0.3 * Math.sin(t * 2.2); });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildRooftop() {
  const b = arena({ sky: ["#070910", "#1a1c2e", "#0a0a12"], tex: TEX.stone("#2a2a30", "rgba(10,10,12,0.9)"),
    groundColor: 0x9a9aa4, stars: 220, hemi: [0x9fa8d8, 0x12121a, 0.62], sun: [0xc0c8ff, 0.3, 20, 45, 20] });
  const g = b.group, U = b.updaters;

  for (const [x, z, w, d] of [[0, -ARENA, ARENA * 2, 0.5], [0, ARENA, ARENA * 2, 0.5], [-ARENA, 0, 0.5, ARENA * 2], [ARENA, 0, 0.5, ARENA * 2]]) {
    g.add(mesh(GEO.box, lam(0x4a4a52), x, 0.6, z, w, 1.2, d));
  }
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(16, 44);
    const h = rand(10, 30);
    g.add(mesh(GEO.box, lam(0x14161e), Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r, rand(4, 8), h, rand(4, 8)));
    if (Math.random() > 0.5) {
      for (let k = 0; k < 3; k++) {
        g.add(mesh(GEO.box, new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }), Math.cos(a) * r + rand(-2, 2), rand(2, h - 8), Math.sin(a) * r, 0.3, 0.3, 0.3));
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    bench(g, Math.cos(a) * 8.6, Math.sin(a) * 8.6, -a, 0x5a4a3a);
  }
  weather(g, U, "motes", { count: 50, spread: 16, height: 7, color: 0xffe0b0 });

  const B = placeSlots(g, U, {
    main: { name: "Pergola Lounge", wallStyle: "open", roof: "flat", roofColor: 0x3a2c20, wall: 0x4a4a3a,
      furnish: (grp, s) => {
        for (const [x, z] of [[-1.4, 0.6], [1.4, 0.6], [0, -1.6]]) {
          grp.add(mesh(GEO.box, lam(0x6a5a4a), x, 0.5, z, 2.2, 0.7, 1.4));
          grp.add(mesh(GEO.box, lam(0x8a7a6a), x, 1.0, z, 2.0, 0.22, 1.2));
        }
        plants(grp, s, 5, 2.4);
      } },
    left: { name: "Glasshouse", wallStyle: "glass", wall: 0x8a9a90, roof: "glass", roofRise: 1.6, frame: 0x4a5a50,
      glassTint: 0xd8f0e0, windows: 0, floorColor: 0x6a7a60,
      furnish: (grp, s) => { plants(grp, s, 8, 2.2); table(grp, 0.6, 1.2, 0.7); } },
    right: { name: "Potting Shed", wall: 0x5a5040, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x4a4030,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x5a4a34), 0, 0.85, -s.d / 2 + 1.0, 3.2, 0.16, 0.9));
        for (let i = 0; i < 5; i++) grp.add(mesh(GEO.cyl, lam(0x8a5a3a), -1.4 + i * 0.7, 1.0, -s.d / 2 + 1.0, 0.22, 0.4, 0.22));
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildCherry() {
  const b = arena({ sky: ["#0d0a18", "#2a2036", "#140f1c"], tex: TEX.grass(), groundColor: 0x9aa888, stars: 260,
    hemi: [0xffc8d8, 0x1a1420, 0.68], sun: [0xffd0e0, 0.35, -20, 45, 20] });
  const g = b.group, U = b.updaters;

  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(14, 24);
    cherry(g, Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 0xf3b8cd : 0xf7cfe0);
  }
  const path2 = mesh(GEO.plane, lam(0x5c5058), 0, 0.06, 8.0, 4.0, 10);
  path2.rotation.x = -Math.PI / 2;
  g.add(path2);
  bench(g, -4.6, 6.6, 0.2, 0x5a4234);
  bench(g, 4.6, 6.6, -0.2, 0x5a4234);
  for (let i = 0; i < 3; i++) {
    const x = -6 + i * 6;
    U.push(windChime(g, x, -1.0));
  }
  for (let i = 0; i < 5; i++) {
    const l = lantern(g, -6 + i * 3.0, 9.0, 0xffd0c0, 3.0, 4);
    U.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8 + i); });
  }
  weather(g, U, "petals", { count: 420 });
  weather(g, U, "motes", { count: 60, spread: 18, height: 8, color: 0xffe0e8 });

  const B = placeSlots(g, U, {
    main: { name: "Tea Pavilion", wallStyle: "open", roof: "pagoda", roofColor: 0x2a1a1e, wall: 0x5a3a34,
      furnish: (grp, s) => { table(grp, 0, 0.4, 1.0, 0.8); cushions(grp, s); teaSet(grp, 0, 1.2, 0.4); } },
    left: { name: "Bench Arbor", wallStyle: "open", roof: "flat", roofColor: 0x3a2430, wall: 0x5a3a34,
      furnish: (grp) => { bench(grp, -0.8, 0.4, 0, 0x5a4234); bench(grp, 1.3, 0.4, 0, 0x5a4234); } },
    right: { name: "Blossom Stand", wallStyle: "half", wall: 0x5a3a34, roof: "gable", roofRise: 1.2, windows: 1,
      floorColor: 0x4a3028,
      furnish: (grp, s) => { counter(grp, s, 0x5a3a30); for (let i = 0; i < 5; i++) grp.add(mesh(GEO.sph, lam(0xf7cfe0), -1.4 + i * 0.6, 1.4, -s.d / 2 + 1.2, 0.2, 0.2, 0.2)); } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildCafe() {
  const b = arena({ sky: ["#0a0a12", "#1c2230", "#0e1218"], tex: TEX.stone("#2a2a30", "rgba(10,10,12,0.9)"),
    groundColor: 0x9a9aa0, hemi: [0xffd8b0, 0x121014, 0.6], sun: [0xffd0a0, 0.25, 20, 40, 20] });
  const g = b.group, U = b.updaters;

  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(15, 24);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a3a30, h: rand(5, 9) });
  }
  for (const x of [-4.2, 4.2]) {
    g.add(mesh(GEO.cyl, lam(0x3a3028), x, 2.4, 6.6, 0.09, 4.8, 0.09));
    table(g, x, 6.6, 1.0);
    chairs(g, x, 6.6);
    const l = lantern(g, x + 1.8, 7.4, 0xffc890, 3.0, 4);
    U.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8 + x); });
  }
  weather(g, U, "rain", { count: 800, spread: 26, height: 24, color: 0xbfd0e0, opacity: 0.42 });
  weather(g, U, "motes", { count: 50, spread: 16, height: 7, color: 0xffe0c0 });

  const B = placeSlots(g, U, {
    main: { name: "Rainy Cafe", w: 7.6, d: 6.4, h: 4.8, wall: 0x5a4436, trim: 0x3a2a1e, roof: "flat", roofColor: 0x2a2018,
      floorTex: TEX.wood(), floorColor: 0xc0a080, windows: 2, windowGlow: 0xffcf90, innerColor: 0xffb070, innerPower: 16,
      furnish: (grp, s) => {
        counter(grp, s);
        for (const [x, z] of [[-1.6, 1.6], [1.6, 1.6]]) { table(grp, x, z, 0.9); chairs(grp, x, z); }
        for (const x of [-1.8, 1.8]) {
          grp.add(mesh(GEO.cyl, lam(0x2a2a2a), x, s.h - 1.0, 0, 0.03, 1.8, 0.03));
          grp.add(mesh(new THREE.ConeGeometry(0.5, 0.45, 8), lam(0x8a5a3a), x, s.h - 1.9, 0));
          const gl = new THREE.PointLight(0xffc890, 5, 10, 2);
          gl.position.set(x, s.h - 2.0, 0);
          grp.add(gl);
        }
      } },
    left: { name: "Roastery", wall: 0x4a3a30, roof: "gable", roofRise: 1.3, windows: 1, floorColor: 0x3a2c22,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.cyl, lam(0x2a2a2a), -0.8, 1.0, -1.0, 0.9, 1.6, 0.9));
        grp.add(mesh(GEO.sph, lam(0x5a3a28), -0.8, 1.9, -1.0, 0.8, 0.5, 0.8));
        for (let i = 0; i < 4; i++) grp.add(mesh(GEO.box, lam(0x9a7a5a), 0.8 + (i % 2) * 0.6, 0.35, 0.6 + Math.floor(i / 2) * 0.7, 0.5, 0.7, 0.5));
      } },
    right: { name: "Reading Nook", wall: 0x4a3a2a, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a2c1e,
      furnish: (grp, s) => {
        grp.add(mesh(GEO.box, lam(0x6a4a3a), -1.0, 0.45, -0.6, 1.8, 0.9, 1.8));
        grp.add(mesh(GEO.box, lam(0x7a5a48), -1.0, 1.2, -1.2, 1.8, 1.0, 0.3));
        shelves(grp, s, TEX.books(), [1]);
        candle(grp, 1.4, 1.0, 1.4, 0xffd9a0, 0.09, true);
      } }
  });
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

/* ------------------------------------------------------------ small pieces used above */

function candlesAround(g, count, r) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2;
    candle(g, Math.cos(a) * r, 0.3, Math.sin(a) * r, 0xffd39a, 0.14, i % 3 === 0);
  }
}

function candlesIn(g, s, n) {
  for (let i = 0; i < n; i++) {
    candle(g, -s.w / 2 + 1.2 + i * (s.w - 2.4) / Math.max(1, n - 1), 1.1, -s.d / 2 + 0.6, 0xffd39a, 0.09, i === 0);
  }
}

function lanternPost(g, x, z) {
  g.add(mesh(GEO.cyl, lam(0x3a2c1e), x, 1.1, z, 0.08, 2.2, 0.08));
  const fl = sprite(glowTexture(), 0xffc07a, 0.8, 1.4);
  fl.position.set(x, 2.3, z);
  g.add(fl);
  const l = new THREE.PointLight(0xffc07a, 5, 10, 2);
  l.position.set(x, 2.4, z);
  g.add(l);
}

function teaSet(g, x, y, z) {
  g.add(mesh(GEO.cyl, lam(0xe8e0d0), x, y, z, 0.18, 0.22, 0.18));
  g.add(mesh(GEO.cyl, lam(0xe8e0d0), x + 0.4, y - 0.05, z + 0.2, 0.1, 0.12, 0.1));
  g.add(mesh(GEO.cyl, lam(0xe8e0d0), x - 0.36, y - 0.05, z + 0.24, 0.1, 0.12, 0.1));
}

function palm(g, x, z) {
  const h = rand(6, 9);
  const trunk = mesh(new THREE.CylinderGeometry(0.2, 0.4, h, 6), lam(0x5a4128), x, h / 2, z);
  trunk.rotation.z = 0.06;
  g.add(trunk);
  const crown = new THREE.Group();
  crown.position.set(x, h, z);
  for (let k = 0; k < 7; k++) {
    const frond = mesh(GEO.cone, lam(0x2f5b3a), 0, 0, 0, 0.4, 2.6, 0.12);
    frond.position.set(Math.cos((k / 7) * Math.PI * 2) * 1.2, -0.3, Math.sin((k / 7) * Math.PI * 2) * 1.2);
    frond.rotation.z = 1.1;
    frond.rotation.y = (k / 7) * Math.PI * 2;
    crown.add(frond);
  }
  g.add(crown);
}

function hammock(g, x, z) {
  for (const sx of [-1.8, 1.8]) g.add(mesh(GEO.cyl, lam(0x4a3a28), x + sx, 1.4, z, 0.1, 2.8, 0.1));
  const cloth = mesh(GEO.cyl, lam(0xe8dcc8), x, 1.1, z, 0.5, 3.4, 0.5);
  cloth.rotation.z = Math.PI / 2;
  cloth.scale.set(0.42, 1, 1.6);
  g.add(cloth);
}

function well(g, x, z) {
  g.add(mesh(GEO.cyl, lam(0x6a6a62), x, 0.4, z, 1.1, 0.8, 1.1));
  g.add(mesh(GEO.cyl, lam(0x2a3a48), x, 0.82, z, 0.9, 0.1, 0.9));
  for (const sx of [-0.9, 0.9]) g.add(mesh(GEO.cyl, lam(0x5a4432), x + sx, 1.2, z, 0.08, 2.4, 0.08));
  g.add(mesh(GEO.box, lam(0x5a4432), x, 2.4, z, 2.2, 0.14, 0.2));
  g.add(mesh(GEO.cyl, lam(0x3a2c1e), x, 2.0, z, 0.06, 1.0, 0.06));
}

/* ------------------------------------------------------------ assembly */

/* Places the three buildings of a room and returns their shop anchors. */
function placeSlots(g, updaters, defs) {
  const out = [];
  for (const key of ["main", "left", "right"]) {
    const def = defs[key];
    if (!def) continue;
    const slot = SLOTS[key];
    const cfg = Object.assign({}, slot, def, { name: def.name });
    // the main hall opens its roof to the sky: a glass skylight over the beds
    if (key === "main" && cfg.skylight !== false) {
      cfg.roof = "glass";
      cfg.roofRise = cfg.roofRise || 2.1;
      cfg.wallStyle = "half";
      // the beds take the hall, so the room's own furniture moves to the side huts
      cfg.furnish = null;
    }
    const b = building(cfg);
    if (key === "main") furnishSleepHall(b.group, cfg);
    g.add(b.group);
    flickerRoom(updaters, b.group);
    out.push({
      key, name: def.name,
      x: slot.x, z: slot.z, hw: (cfg.w || slot.w) / 2, hd: (cfg.d || slot.d) / 2, h: cfg.h || slot.h,
      doorW: cfg.doorW || slot.doorW || 2.4,
      door: { x: slot.x, z: slot.z + (cfg.d || slot.d) / 2 },
      keeper: { x: slot.keeper[0], z: slot.keeper[1] },
      stall: { x: slot.stall[0], z: slot.stall[1], rot: 0 }
    });
    if (key === "main") {
      const st = stall(g, slot.stall[0], slot.stall[1], 0, 0xffc79a);
      updaters.push((t) => { st.light.intensity = 4 + 1.6 * Math.sin(t * 1.7 + slot.x); });
    } else {
      // the side huts carry a small signboard instead of a full stall
      const sign = g.children[g.children.length - 1];
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.44), lam(0xf6e6cc, { side: THREE.DoubleSide }));
      board.position.set(slot.x + (key === "left" ? 1.5 : -1.5), 2.3, slot.z + slot.d / 2 + 0.4);
      g.add(board);
      void sign;
    }
  }
  return out;
}

/* what stands on the horizon of each place — a hundred silhouettes, five to a
   room, all of them far enough out to cost almost nothing. The K-Pop Demon
   Hunters landmarks (landmarks.js) stand a little closer, one per room. */
const SKYLINE_PLAN = {
  meditation: [["taj", 100, -100, 0.8], ["kinkakuji", -100, -106, 0.55], ["pisa", 106, -20, 0.5], ["dabotap", -106, -27, 0.6], ["fujiTorii", 0, -140, 0.5]],
  desert: [["pyramids", 93, -106, 1.0], ["sphinx", 33, -120, 0.8], ["burj", -100, -113, 0.7], ["petronas", -100, -27, 0.6], ["colosseum", 100, -33, 0.6]],
  cathedral: [["sagrada", 93, -106, 0.95], ["notreDame", -100, -100, 0.8], ["eiffel", 6, -133, 0.7], ["gothic", -100, -27, 0.6], ["liberty", 100, -40, 0.5]],
  temple: [["fujiTorii", 100, -100, 0.85], ["taj", -100, -106, 0.7], ["kinkakuji", 6, -133, 0.55], ["greatWall", -100, -27, 0.7], ["gyeongbokgung", 100, -33, 0.55]],
  chapel: [["pisa", 93, -100, 0.9], ["notreDame", -93, -106, 0.7], ["sagrada", 6, -133, 0.55], ["parthenon", -100, -27, 0.6], ["bigben", 100, -33, 0.55]],
  ancient: [["parthenon", 100, -100, 0.85], ["colosseum", -100, -106, 0.8], ["taj", 6, -133, 0.55], ["greatWall", -100, -27, 0.65], ["angkor", 100, -33, 0.55]],
  church: [["gothic", -93, -100, 0.9], ["bigben", 100, -106, 0.75], ["notreDame", 6, -140, 0.55], ["sagrada", 100, -27, 0.5], ["pisa", -100, -33, 0.5]],
  forest: [["everland", 100, -106, 0.85], ["fujiTorii", -100, -93, 0.7], ["taj", 0, -133, 0.5], ["kinkakuji", -100, -27, 0.55], ["greatWall", 100, -27, 0.55]],
  playground: [["everland", -93, -100, 0.85], ["taipei101", 100, -113, 0.6], ["lotte", 0, -140, 0.6], ["marina", 100, -33, 0.5], ["pisa", -100, -27, 0.45]],
  meadow: [["everland", 106, -100, 0.85], ["greatWall", -100, -113, 0.7], ["taj", 0, -140, 0.5], ["angkor", -100, -27, 0.55], ["namsanTower", 100, -33, 0.55]],
  school: [["lotte", 93, -106, 0.75], ["empire", -93, -113, 0.65], ["taipei101", 0, -140, 0.5], ["sungnyemun", -100, -27, 0.6], ["gwanghwamun", 100, -33, 0.55]],
  library: [["bigben", 93, -106, 0.8], ["notreDame", -100, -93, 0.7], ["empire", 0, -140, 0.5], ["pisa", -100, -27, 0.5], ["gothic", 100, -33, 0.5]],
  lake: [["opera", 93, -106, 0.9], ["marina", -100, -113, 0.65], ["goldenGate", 0, -140, 0.6], ["incheonBridge", 100, -33, 0.6], ["liberty", -100, -27, 0.5]],
  bamboo: [["kinkakuji", 100, -100, 0.85], ["taj", -100, -106, 0.6], ["fujiTorii", 0, -140, 0.55], ["dabotap", -100, -27, 0.5], ["gyeongbokgung", 100, -33, 0.5]],
  snow: [["eiffel", -100, -100, 0.7], ["gothic", 93, -106, 0.75], ["kinkakuji", 6, -133, 0.5], ["pisa", 100, -27, 0.45], ["notreDame", -100, -27, 0.45]],
  observatory: [["lotte", 100, -106, 0.8], ["taipei101", -93, -113, 0.6], ["namsanTower", 0, -140, 0.7], ["empire", -100, -27, 0.6], ["burj", 100, -33, 0.5]],
  cliff: [["opera", -93, -106, 0.85], ["liberty", 100, -100, 0.7], ["goldenGate", 0, -146, 0.55], ["marina", 100, -33, 0.5], ["incheonBridge", -100, -27, 0.55]],
  rooftop: [["lotte", 93, -100, 0.85], ["petronas", -100, -106, 0.7], ["empire", 6, -140, 0.55], ["taipei101", -100, -27, 0.55], ["burj", 100, -33, 0.6]],
  cherry: [["everland", 100, -106, 0.8], ["kinkakuji", -93, -100, 0.6], ["taj", 0, -140, 0.5], ["gyeongbokgung", -100, -27, 0.5], ["gwanghwamun", 100, -33, 0.5]],
  cafe: [["empire", 93, -106, 0.7], ["gothic", -100, -100, 0.65], ["lotte", 6, -133, 0.55], ["bigben", 100, -33, 0.5], ["sungnyemun", -100, -27, 0.55]]
};

const BUILDERS = {
  meditation: buildMeditation, desert: buildDesert, cathedral: buildCathedral,
  temple: buildTemple, chapel: buildChapel, ancient: buildAncient, church: buildChurch,
  forest: buildForest, playground: buildPlayground, meadow: buildMeadow, school: buildSchool,
  library: buildLibrary, lake: buildLake, bamboo: buildBamboo, snow: buildSnow,
  observatory: buildObservatory, cliff: buildCliff, rooftop: buildRooftop,
  cherry: buildCherry, cafe: buildCafe
};

export function buildSpace(id) {
  const fn = BUILDERS[id] || BUILDERS.meditation;
  const built = fn();
  built.id = id;
  for (const [kind, x, z, scale] of SKYLINE_PLAN[id] || []) {
    landmark(built.group, kind, x, z, { scale });
  }
  // the K-Pop Demon Hunters place that lives in this room
  built.landmark = addLandmark(built.group, id, built.updaters);
  // camp cot, day bed, hammock, tent, boulders and treehouse, scattered across the plaza
  built.sleepSpots = addSleepSpots(built.group, built.updaters, Math.max(0, SPACE_ORDER.indexOf(id)), built.buildings || []);
  built.colliders = built.colliders || [];
  // gather the colliders of every building
  built.boxes = (built.buildings || []).map((b) => ({ x: b.x, z: b.z, hw: b.hw, hd: b.hd }));
  for (const b of built.buildings || []) {
    const dw2 = (b.doorW || 2.4) / 2;
    const segW = Math.max(0.05, b.hw - dw2);
    built.colliders.push(
      { x: b.x, z: b.z - b.hd, hw: b.hw, hd: 0.3 },
      { x: b.x - b.hw, z: b.z, hw: 0.3, hd: b.hd },
      { x: b.x + b.hw, z: b.z, hw: 0.3, hd: b.hd },
      { x: b.x - (dw2 + segW / 2), z: b.z + b.hd, hw: segW / 2, hd: 0.3 },
      { x: b.x + (dw2 + segW / 2), z: b.z + b.hd, hw: segW / 2, hd: 0.3 }
    );
  }
  return built;
}

