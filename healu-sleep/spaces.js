/* Healu Sleep — the twenty rooms.
   Each room is a small, walkable glade: three buildings you can step into (each
   with a keeper and a little shop), four cloud-and-fire pillars at the corners,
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
export { SPACE_ORDER, SPACE_META };

/* ------------------------------------------------------------ the shared plan */

export const ARENA = 11.0;              // how far you can walk from the middle
const SPAWN = new THREE.Vector3(0, 0, 3.0);
/* four pillars at the corners of the glade: on a portrait screen the camera
   holds the two in front of you and a building beside each */
export const PORTAL_SPOTS = [[-5.2, -5.6], [5.2, -5.6], [-5.2, 5.6], [5.2, 5.6]];

const SLOTS = {
  main: { x: 0, z: -7.6, w: 6.4, d: 5.6, h: 4.8, keeper: [1.9, -4.3], stall: [3.3, -4.1] },
  left: { x: -7.0, z: -1.0, w: 4.6, d: 4.2, h: 4.0, keeper: [-5.9, 1.9], stall: [-4.8, 2.1] },
  right: { x: 7.0, z: -1.0, w: 4.6, d: 4.2, h: 4.0, keeper: [5.9, 1.9], stall: [4.8, 2.1] }
};

function arena(opts) {
  const group = new THREE.Group();
  const updaters = [];
  group.add(skyDome(opts.sky[0], opts.sky[1], opts.sky[2]));
  if (opts.stars) group.add(stars(opts.stars, opts.starRadius || 300, opts.starColor || 0xdfe8ff, opts.starSize || 2.2));
  const floor = groundDisc(ARENA + 30, opts.tex, opts.groundColor);
  group.add(floor);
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
  strip(0, 0.6, 0, -4.9, 2.2);
  strip(0, 0.6, -4.9, 1.0, 1.8);
  strip(0, 0.6, 4.9, 1.0, 1.8);
  for (const [px, pz] of PORTAL_SPOTS) if (pz < 0) strip(0, 0.6, px * 0.8, pz * 0.8, 1.5);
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
  g.add(mesh(GEO.cyl, lam(color), x, h, z, r, 0.12, r));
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
    g.add(mesh(GEO.box, lam(0x8a6a4a), x, 0.72, z, 1.2, 0.1, 0.8));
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
      furnish: (grp, s) => { shelves(grp, s, TEX.books()); table(grp, 0, 0.6, 1.1); candle(grp, 0, 1.2, 0.6, 0xffe0b0, 0.09, true); } },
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
    const b = building(cfg);
    g.add(b.group);
    flickerRoom(updaters, b.group);
    out.push({
      key, name: def.name,
      x: slot.x, z: slot.z, hw: (cfg.w || slot.w) / 2, hd: (cfg.d || slot.d) / 2, h: cfg.h || slot.h,
      doorW: cfg.doorW || 2.4,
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

/* what stands on the horizon of each place — a hundred silhouettes, two or
   three to a room, all of them far enough out to cost almost nothing */
const SKYLINE_PLAN = {
  /* ---- the twenty quiet places ---- */
  meditation: [["taj", 30, -26, 0.85], ["bigben", -28, -30, 0.7], ["kinkakuji", 0, -36, 0.55]],
  desert: [["pyramids", 26, -30, 1.0], ["sphinx", 8, -34, 0.8], ["burj", -28, -32, 0.7]],
  cathedral: [["sagrada", 26, -30, 0.95], ["notreDame", -28, -28, 0.8], ["eiffel", 2, -38, 0.7]],
  temple: [["fujiTorii", 28, -28, 0.9], ["taj", -28, -30, 0.7], ["kinkakuji", 2, -38, 0.55]],
  chapel: [["pisa", 26, -28, 0.9], ["notreDame", -26, -30, 0.7], ["sagrada", 2, -38, 0.55]],
  ancient: [["parthenon", 28, -28, 0.85], ["colosseum", -28, -30, 0.8], ["taj", 2, -38, 0.55]],
  church: [["gothic", -26, -28, 0.9], ["bigben", 28, -30, 0.75], ["notreDame", 2, -40, 0.55]],
  forest: [["everland", 28, -30, 0.9], ["fujiTorii", -28, -26, 0.7], ["taj", 0, -38, 0.5]],
  playground: [["everland", -26, -28, 0.85], ["taipei101", 28, -32, 0.6]],
  meadow: [["everland", 30, -28, 0.85], ["greatWall", -28, -32, 0.7]],
  school: [["lotte", 26, -30, 0.75], ["empire", -26, -32, 0.65]],
  library: [["bigben", 26, -30, 0.8], ["notreDame", -28, -26, 0.7]],
  lake: [["opera", 26, -30, 0.9], ["marina", -28, -32, 0.65], ["goldenGate", 0, -40, 0.6]],
  bamboo: [["kinkakuji", 28, -28, 0.85], ["taj", -28, -30, 0.6]],
  snow: [["eiffel", -28, -28, 0.7], ["gothic", 26, -30, 0.75], ["kinkakuji", 2, -38, 0.5]],
  observatory: [["lotte", 28, -30, 0.8], ["taipei101", -26, -32, 0.6]],
  cliff: [["opera", -26, -30, 0.85], ["liberty", 28, -28, 0.7], ["goldenGate", 0, -42, 0.55]],
  rooftop: [["lotte", 26, -28, 0.85], ["petronas", -28, -30, 0.7], ["empire", 2, -40, 0.55]],
  cherry: [["everland", 28, -30, 0.8], ["kinkakuji", -26, -28, 0.6]],
  cafe: [["empire", 26, -30, 0.7], ["gothic", -28, -28, 0.65], ["lotte", 2, -38, 0.55]],

  /* ---- the twenty Seoul nights ---- */
  penthouse: [["lotte", 26, -30, 0.9], ["empire", -28, -28, 0.7], ["taipei101", 2, -40, 0.6]],
  nseoultower: [["namsanTower", -22, -30, 0.85], ["lotte", 26, -30, 0.85], ["empire", 2, -40, 0.6]],
  jamsil: [["lotte", 26, -30, 0.95], ["everland", -30, -28, 0.7], ["taipei101", 0, -42, 0.55]],
  myeongdong: [["lotte", 24, -30, 0.85], ["petronas", -28, -28, 0.65], ["empire", 0, -40, 0.55]],
  cheongdam: [["lotte", -26, -32, 0.85], ["goldenGate", 26, -30, 0.7], ["petronas", 0, -42, 0.55]],
  ttukseom: [["lotte", 26, -32, 0.9], ["incheonBridge", -28, -28, 0.75], ["opera", 0, -42, 0.5]],
  naksan: [["greatWall", -28, -30, 0.8], ["namsanTower", 26, -30, 0.75], ["lotte", 0, -42, 0.55]],
  bukchon: [["gyeongbokgung", -24, -30, 0.9], ["gwanghwamun", 24, -32, 0.8], ["sungnyemun", 0, -42, 0.6]],
  coex: [["lotte", 26, -30, 0.9], ["taipei101", -28, -30, 0.7], ["petronas", 0, -42, 0.55]],
  bathhouse: [["lotte", 28, -32, 0.65], ["gothic", -26, -28, 0.6]],
  herbal: [["taj", -26, -30, 0.65], ["kinkakuji", 26, -30, 0.55]],
  awards: [["sagrada", 26, -30, 0.9], ["notreDame", -28, -28, 0.75], ["eiffel", 0, -42, 0.6]],
  backstage: [["lotte", 28, -30, 0.7], ["empire", -28, -32, 0.6]],
  jet: [["burj", -28, -30, 0.75], ["taipei101", 26, -32, 0.65], ["lotte", 0, -44, 0.55]],
  honmoon: [["taj", 26, -30, 0.9], ["kinkakuji", -28, -28, 0.7], ["fujiTorii", 0, -42, 0.55]],
  gwima: [["burj", 28, -32, 0.7], ["sagrada", -26, -30, 0.65]],
  ramyeon: [["lotte", 26, -30, 0.75], ["sungnyemun", -26, -32, 0.6]],
  metro: [["lotte", 28, -32, 0.8], ["taipei101", -26, -30, 0.6]],
  museum: [["parthenon", 26, -30, 0.85], ["dabotap", -26, -28, 0.8], ["cheomseongdae", 0, -40, 0.7]],
  namsan: [["namsanTower", -24, -30, 0.95], ["lotte", 26, -32, 0.9], ["everland", 0, -44, 0.6]]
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
  built.portalSpots = PORTAL_SPOTS;
  for (const [kind, x, z, scale] of SKYLINE_PLAN[id] || []) {
    landmark(built.group, kind, x, z, { scale });
  }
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

/* ============================================================ K-Pop Demon Hunters
   Twenty Seoul nights. Same glade plan, different city: each one has its three
   buildings with a keeper, four cloud-and-fire pillars, and its own landmarks. */

function neonSkyline(g, count = 30, radius = 34, heights = [8, 26]) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
    const r = radius * rand(0.9, 1.3);
    const h = rand(heights[0], heights[1]);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    g.add(mesh(GEO.box, lam(0x10131c), x, h / 2 - 3, z, rand(3.2, 6.5), h, rand(3.2, 6.5)));
    for (let k = 0; k < 5; k++) {
      if (Math.random() > 0.55) continue;
      g.add(mesh(GEO.box, new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0xffd7a0 : 0x9fd8ff, fog: false }),
        x + rand(-1.2, 1.2), rand(1, Math.max(2, h - 4)), z + rand(-1.2, 1.2), 0.22, 0.22, 0.22));
    }
  }
}

function towerProp(g, x, z, h = 26) {
  g.add(mesh(GEO.cyl, lam(0x2a2e36), x, h * 0.35, z, 1.5, h * 0.7, 1.5));
  g.add(mesh(GEO.cyl, lam(0x3a3e48), x, h * 0.72, z, 2.3, 3.4, 2.3));
  g.add(mesh(GEO.cyl, lam(0x5a6070), x, h * 0.9, z, 0.28, h * 0.3, 0.28));
  const lamp = sprite(glowTexture(), 0xdff0ff, 0.8, 8);
  lamp.position.set(x, h * 0.74, z);
  g.add(lamp);
  return lamp;
}

function waveScreen(g, U, x, z, w = 16, h = 7) {
  const tex = canvasTex(256, 128, (c, cw, ch) => {
    const grd = c.createLinearGradient(0, 0, 0, ch);
    grd.addColorStop(0, "#0a2a6a");
    grd.addColorStop(0.5, "#1f8ad8");
    grd.addColorStop(1, "#7ae0ff");
    c.fillStyle = grd; c.fillRect(0, 0, cw, ch);
    c.strokeStyle = "rgba(255,255,255,0.35)";
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      for (let px = 0; px <= cw; px += 8) {
        const y = ch * (0.35 + i * 0.1) + Math.sin(px * 0.05 + i) * 8;
        if (px === 0) c.moveTo(px, y); else c.lineTo(px, y);
      }
      c.stroke();
    }
  }, [2, 1]);
  const scr = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.72, w * 0.72, h, 28, 1, true, -0.55, 1.1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }));
  scr.position.set(x, h * 0.62, z);
  g.add(scr);
  const glow = sprite(glowTexture(), 0x6fc8ff, 0.35, w * 1.1);
  glow.position.set(x, h * 0.62, z + 1.2);
  g.add(glow);
  U.push((t) => { tex.offset.x = (t * 0.02) % 1; glow.material.opacity = 0.25 + 0.12 * Math.sin(t * 0.8); });
  return scr;
}

function hanokRoof(g, x, y, z, w, d, color = 0x2a2a30) {
  const mat = lam(color);
  const roof = mesh(GEO.box, mat, x, y, z, w, 0.22, d);
  roof.rotation.x = 0.06;
  g.add(roof);
  for (const sx of [-1, 1]) {
    const eave = mesh(GEO.box, mat, x + sx * (w / 2 + 0.3), y - 0.18, z, 1.0, 0.18, d + 0.6);
    eave.rotation.z = sx * 0.28;
    g.add(eave);
  }
  for (let i = 0; i < 5; i++) {
    g.add(mesh(GEO.cyl, mat, x - w / 2 + (w / 4) * i, y + 0.16, z - d / 2, 0.06, 0.5, 0.06));
  }
}

function crystals(g, U, count = 12, color = 0xd8306a) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(3.5, 9);
    const h = rand(1.6, 4.4);
    const c = mesh(new THREE.ConeGeometry(rand(0.4, 0.9), h, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
      Math.cos(a) * r, h / 2, Math.sin(a) * r);
    c.rotation.z = rand(-0.2, 0.2);
    g.add(c);
    list.push({ m: c, ph: Math.random() * 6.28 });
  }
  U.push((t) => {
    for (const c of list) {
      c.m.material.opacity = 0.35 + 0.25 * Math.sin(t * 1.2 + c.ph);
      c.m.rotation.y = t * 0.15 + c.ph;
    }
  });
}

function streetTent(g, x, z, color = 0xd85a3a) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  for (const sx of [-1.2, 1.2]) grp.add(mesh(GEO.cyl, lam(0x3a3028), sx, 1.2, -0.5, 0.05, 2.4, 0.05));
  const top = mesh(GEO.plane, lam(color, { side: THREE.DoubleSide }), 0, 2.4, 0, 2.8, 2.0);
  top.rotation.x = -Math.PI / 2 + 0.25;
  grp.add(top);
  grp.add(mesh(GEO.box, lam(0x5a3f2c), 0, 0.5, 0, 1.8, 1.0, 0.6));
  const lamp = sprite(glowTexture(), 0xffc07a, 0.85, 1.6);
  lamp.position.set(0, 2.0, 0.2);
  grp.add(lamp);
  const light = new THREE.PointLight(0xffb070, 5, 9, 2);
  light.position.set(0, 2.2, 0.3);
  grp.add(light);
  g.add(grp);
  return { lamp, light };
}

function archGate(g, x, z, color = 0xffd27a, height = 5.4) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  for (const sx of [-1.5, 1.5]) grp.add(mesh(GEO.cyl, lam(0x8a7448), sx, height / 2, 0, 0.12, height, 0.12));
  const arch = mesh(new THREE.TorusGeometry(1.5, 0.11, 6, 24, Math.PI), new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, height, 0);
  grp.add(arch);
  const veil = mesh(GEO.plane, new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }), 0, height / 2, 0, 2.9, height);
  grp.add(veil);
  const glow = sprite(glowTexture(), color, 0.5, 6);
  glow.position.set(0, height * 0.6, 0);
  grp.add(glow);
  g.add(grp);
  return grp;
}

function seatRing(g, radius = 10, count = 22, color = 0x2a2430) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    const s = mesh(GEO.box, lam(color), x, 0.35, z, 1.6, 0.3, 0.7);
    s.rotation.y = -a;
    g.add(s);
  }
}

/* ---- furniture for the Seoul rooms ---- */
const KF = {
  lounge(grp, s) {
    grp.add(mesh(GEO.box, lam(0x3a3244), 0, 0.4, -0.6, 4.6, 0.7, 1.6));
    grp.add(mesh(GEO.box, lam(0x4a4256), 0, 0.9, -1.2, 4.6, 0.7, 0.4));
    table(grp, 0, 1.2, 1.0, 0.5, 0x2a2432);
    for (let i = 0; i < 3; i++) candle(grp, -1.2 + i * 1.2, 0.6, 1.2, 0xffd39a, 0.08, i === 1);
    const scr = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: 0x2a4a7a, fog: false }), 0, 2.4, -s.d / 2 + 0.35, 3.4, 1.8);
    grp.add(scr);
  },
  hanok(grp, s) {
    rug(grp, 0, 0.5, 4.4, 3.4, 0x8a7a5a);
    table(grp, 0, 0.5, 0.9, 0.45, 0x5a4028);
    cushions(grp, s);
    teaSet(grp, 0, 0.85, 0.5);
    grp.add(mesh(GEO.plane, lam(0xe8dcc0), -s.w / 2 + 0.5, 1.6, 0, 0.1, 2.4, s.d - 1.4));
    candle(grp, 1.4, 0.5, -1.2, 0xffd39a, 0.1, true);
  },
  bath(grp, s) {
    grp.add(mesh(GEO.circle, new THREE.MeshBasicMaterial({ color: 0x6fc8c8, transparent: true, opacity: 0.8 }), 0, 0.14, 0.4, 2.4, 1.7));
    grp.add(mesh(GEO.circle, new THREE.MeshBasicMaterial({ color: 0x6fc8c8, transparent: true, opacity: 0.8 }), -2.2, 0.14, -1.4, 1.2, 1.0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      grp.add(mesh(GEO.box, lam(0x5a6a70), Math.cos(a) * 2.6, 0.12, 0.4 + Math.sin(a) * 1.9, 0.5, 0.24, 0.5));
    }
    grp.add(mesh(GEO.box, lam(0x5a4028), 0, 0.3, -s.d / 2 + 0.8, 3.0, 0.5, 0.6));
    for (let i = 0; i < 4; i++) grp.add(mesh(GEO.cyl, lam(0x8a8070), 0, 0.5, -s.d / 2 + 0.6 + i * 2.6, 0.44, 0.1, 0.44));
  },
  clinic(grp, s) {
    const drawer = new THREE.MeshLambertMaterial({ map: TEX.books(), color: 0xa08a70 });
    grp.add(mesh(GEO.box, drawer, 0, 1.4, -s.d / 2 + 0.6, s.w - 1.8, 2.6, 0.6));
    table(grp, 0, 0.8, 0.9, 0.9, 0x5a4028);
    for (let i = 0; i < 5; i++) grp.add(mesh(GEO.cyl, lam(0xd8c8a0), -1.4 + i * 0.7, 1.2, 0.8, 0.14, 0.3, 0.14));
    candle(grp, 1.6, 0.6, 1.4, 0xffd9a0, 0.1, true);
  },
  dressing(grp, s) {
    grp.add(mesh(GEO.box, lam(0x3a3030), 0, 1.2, -s.d / 2 + 0.6, s.w - 1.6, 2.4, 0.4));
    const mirror = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: 0xd8e4f0, fog: false }), 0, 1.6, -s.d / 2 + 0.82, s.w - 2.4, 1.9);
    grp.add(mirror);
    for (let i = 0; i < 8; i++) {
      const x = -1.9 + i * 0.55;
      const b = sprite(glowTexture(), 0xffe6b0, 0.9, 0.42);
      b.position.set(x, 2.5, -s.d / 2 + 0.9);
      grp.add(b);
    }
    grp.add(mesh(GEO.box, lam(0x5a4a3a), 0, 0.75, 0.2, 2.6, 0.16, 0.9));
    for (let i = 0; i < 5; i++) {
      grp.add(mesh(GEO.box, lam([0xf0c0d0, 0xc0d8f0, 0xe8e0c0, 0xd0c0f0, 0xf0d8c0][i]), 2.2, 1.5, -1.2 + i * 0.42, 0.1, 1.0, 0.34));
    }
  },
  cabin(grp, s) {
    for (const sx of [-1, 1]) {
      grp.add(mesh(GEO.box, lam(0x3a3444), sx * 1.7, 0.55, 0, 1.4, 1.0, 2.6));
      grp.add(mesh(GEO.box, lam(0x4a4454), sx * 1.9, 1.0, 0, 0.3, 0.9, 2.6));
    }
    table(grp, 0, 0.4, 0.7, 0.5, 0x2a2630);
    const win = mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.2, 16, 1, true, -0.6, 1.2),
      new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, fog: false }), 0, 1.7, -s.d / 2 + 1.2);
    win.rotation.x = Math.PI / 2;
    grp.add(win);
  },
  shrine(grp, s) {
    altar(grp, s, 0x6a5430);
    for (const sx of [-1.6, 1.6]) {
      grp.add(mesh(GEO.cyl, lam(0xc9a86a), sx, 2.0, -s.d / 2 + 1.4, 0.1, 4.0, 0.1));
      const lightBeam = sprite(glowTexture(), 0xffe0a0, 0.4, 2.0);
      lightBeam.position.set(sx, 2.2, -s.d / 2 + 1.6);
      grp.add(lightBeam);
    }
    rug(grp, 0, 0.6, 4.0, 3.0, 0x4a3a22);
  },
  crystal(grp, s) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      grp.add(mesh(new THREE.ConeGeometry(0.28, 1.8, 6),
        new THREE.MeshBasicMaterial({ color: 0xd8306a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
        Math.cos(a) * 2.2, 0.9, Math.sin(a) * 2.0));
    }
    grp.add(mesh(GEO.box, lam(0x2a1420), 0, 0.5, 0, 3.4, 1.0, 2.4));
  },
  ramyeon(grp, s) {
    counter(grp, s, 0x5a3f2c);
    for (let i = 0; i < 4; i++) {
      grp.add(mesh(GEO.cyl, lam(0x8a6a4a), -1.4 + i * 1.0, 0.55, 0.6, 0.28, 0.9, 0.28));
      grp.add(mesh(GEO.cyl, lam(0xd8b070), -1.4 + i * 1.0, 1.02, 0.6, 0.3, 0.1, 0.3));
    }
    for (let i = 0; i < 3; i++) {
      grp.add(mesh(GEO.cyl, lam(0x8a6a4a), -0.6 + i * 0.7, 1.15, -s.d / 2 + 1.0, 0.16, 0.3, 0.16));
      const st = sprite(cloudTexture(), 0xf0f4f8, 0.14, 1.0, false);
      st.position.set(-0.6 + i * 0.7, 1.5, -s.d / 2 + 1.0);
      grp.add(st);
    }
  },
  metro(grp, s) {
    for (const sx of [-1.4, 1.4]) {
      grp.add(mesh(GEO.box, lam(0x3a3a42), sx, 1.3, 0, 0.5, 2.6, 0.5));
      grp.add(mesh(GEO.cyl, lam(0x4a4a54), sx * 2.0, 1.4, -s.d / 2 + 1.0, 0.24, 2.8, 0.24));
    }
    grp.add(mesh(GEO.box, lam(0x2a2a32), 0, 0.55, 1.2, 4.2, 0.16, 0.7));
    grp.add(mesh(GEO.box, lam(0x2a2a32), 0, 0.85, 1.4, 4.2, 0.5, 0.12));
    const strip = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: 0x6fd8ff, fog: false }), 0, 2.4, -s.d / 2 + 0.4, 3.4, 0.16);
    grp.add(strip);
  },
  museum(grp, s) {
    for (const sx of [-1.8, 1.8]) {
      grp.add(mesh(GEO.cyl, lam(0x8a8478), sx, 1.5, -1.0, 0.3, 3.0, 0.3));
      grp.add(mesh(GEO.box, lam(0x8a8478), sx, 3.05, -1.0, 0.9, 0.2, 0.9));
    }
    grp.add(mesh(GEO.box, lam(0x5a5448), 0, 0.6, 0.4, 1.4, 1.2, 1.0));
    grp.add(mesh(GEO.sphHi, lam(0xb8a888), 0, 1.4, 0.4, 0.4, 0.5, 0.4));
  },
  stage(grp, s) {
    grp.add(mesh(GEO.cyl, lam(0x2a2436), 0, 0.35, -0.6, 2.6, 0.7, 2.2));
    for (const sx of [-2.0, 2.0]) grp.add(mesh(GEO.box, lam(0x1a1820), sx, 1.1, -1.4, 0.7, 2.2, 0.7));
    for (let i = 0; i < 3; i++) {
      const sp = sprite(glowTexture(), [0xffb0d0, 0x9fd8ff, 0xffe0a0][i], 0.5, 2.2);
      sp.position.set(-1.6 + i * 1.6, 3.0, -2.0);
      grp.add(sp);
    }
  },
  train(grp, s) {
    for (let r = 0; r < 3; r++) for (const sx of [-1.2, 1.2]) {
      grp.add(mesh(GEO.box, lam(0x3a5a7a), sx, 0.55, -1.6 + r * 1.5, 2.0, 0.16, 0.6));
      grp.add(mesh(GEO.box, lam(0x2a4058), sx, 0.95, -1.9 + r * 1.5, 2.0, 0.7, 0.14));
    }
    for (const sx of [-1, 1]) {
      const w = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.35, fog: false, side: THREE.DoubleSide }),
        sx * (s.w / 2 - 0.35), 1.7, 0, s.d - 1.2, 1.4);
      w.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      grp.add(w);
    }
  }
};

function kpopRoom(cfg) {
  const b = arena({
    sky: cfg.sky, tex: cfg.tex, groundColor: cfg.ground, pathColor: cfg.pathColor,
    stars: cfg.stars || 0, hemi: cfg.hemi, sun: cfg.sun
  });
  const g = b.group, U = b.updaters;
  if (cfg.scene) cfg.scene(g, U);
  const B = placeSlots(g, U, cfg.buildings);
  return { group: g, updaters: U, buildings: B, radius: ARENA, spawn: SPAWN, fog: b.fog, clamp: circleClamp(ARENA) };
}

function buildPenthouse() {
  return kpopRoom({
    sky: ["#05070f", "#0e1730", "#0a0d18"], tex: TEX.stone("#22242e", "rgba(8,9,14,0.9)"), groundColor: 0xa8acbc,
    stars: 260, hemi: [0x9fb0e0, 0x0a0c14, 0.62], sun: [0xcdd8ff, 0.35, 20, 50, 30],
    scene: (g, U) => {
      neonSkyline(g, 34, 30, [10, 34]);
      const moon = sprite(glowTexture(), 0xdfe8ff, 0.7, 14);
      moon.position.set(-30, 26, -40);
      g.add(moon);
      for (let i = 0; i < 5; i++) {
        const l = lantern(g, -6 + i * 3, 7.6, 0xbfd4ff, 2.6, 3.4);
        U.push((t) => { l.halo.material.opacity = 0.35 + 0.12 * Math.sin(t * 1.6 + i); });
      }
      weather(g, U, "motes", { count: 60, spread: 16, height: 8, color: 0xcfe0ff });
    },
    buildings: {
      main: { name: "Sky Lounge", wallStyle: "glass", wall: 0x5a6270, roof: "flat", roofColor: 0x2a2e38, glassTint: 0x9fc4e8,
        windows: 0, floorColor: 0x3a3e48, innerColor: 0x9fb8e8, innerPower: 12, furnish: KF.lounge },
      left: { name: "Mix Room", wall: 0x3a3e4a, roof: "flat", roofColor: 0x22262e, windows: 1, floorColor: 0x2e323c,
        furnish: (grp, s) => { counter(grp, s, 0x2a2e38); KF.dressing(grp, s); } },
      right: { name: "Glass Atrium", wallStyle: "glass", wall: 0x5a6270, roof: "glass", roofRise: 1.6, frame: 0x3a4048,
        glassTint: 0xbfe0ff, windows: 0, floorColor: 0x3a3e48, furnish: KF.lounge }
    }
  });
}

function buildNSeoulTower() {
  return kpopRoom({
    sky: ["#060a16", "#14203a", "#0a1020"], tex: TEX.grass(), groundColor: 0x8a9a86, stars: 320,
    hemi: [0xa8c0e8, 0x0c1218, 0.6], sun: [0xd0e0ff, 0.32, -20, 50, 20],
    scene: (g, U) => {
      towerProp(g, -2, -20, 30);
      neonSkyline(g, 22, 40, [8, 26]);
      for (let i = 0; i < 20; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(14, 26);
        pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(7, 13));
      }
      seatRing(g, 8.4, 14, 0x3a3a34);
      weather(g, U, "motes", { count: 70, spread: 18, height: 9, color: 0xcfe0ff });
    },
    buildings: {
      main: { name: "Octagonal Pavilion", wallStyle: "open", wall: 0x6a4a34, roof: "pagoda", roofColor: 0x2a2118,
        floorColor: 0x4a3828, furnish: (grp, s) => { cushions(grp, s); table(grp, 0, 0.5, 0.9, 0.7); teaSet(grp, 0, 1.1, 0.48); } },
      left: { name: "Beacon Room", wall: 0x4a4e58, roof: "flat", roofColor: 0x2a2e36, windows: 1, floorColor: 0x3a3e46,
        furnish: (grp, s) => { counter(grp, s, 0x3a3e46); KF.museum(grp, s); } },
      right: { name: "Cable Hut", wall: 0x5a4a3a, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x3a2c1e,
        furnish: (grp, s) => { table(grp, 0.4, 0.6, 0.9); chairs(grp, 0.4, 0.6); candle(grp, -1.4, 0.6, 1.2, 0xffd9a0, 0.1, true); } }
    }
  });
}

function buildJamsil() {
  return kpopRoom({
    sky: ["#05060f", "#101a34", "#080a14"], tex: TEX.gravel(), groundColor: 0x8a9098, stars: 200,
    hemi: [0x9fb0e0, 0x0a0c14, 0.55], sun: [0xcdd8ff, 0.3, -30, 40, 20],
    scene: (g, U) => {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(13 + i * 2.4, 0.5, 6, 40, Math.PI * 1.2),
          lam(0x2a2e38));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 2 + i * 1.6;
        ring.rotation.z = 0.4;
        g.add(ring);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const x = Math.cos(a) * 12.4, z = Math.sin(a) * 12.4;
        g.add(mesh(GEO.cyl, lam(0x3a3e48), x, 4.4, z, 0.3, 8.8, 0.3));
        const lamp = sprite(glowTexture(), 0xdce8ff, 0.55, 5);
        lamp.position.set(x, 9, z);
        g.add(lamp);
        const l = new THREE.PointLight(0xcfe0ff, 6, 20, 2);
        l.position.set(x, 8.6, z);
        g.add(l);
      }
      seatRing(g, 9.6, 24, 0x3a3a44);
      weather(g, U, "motes", { count: 90, spread: 20, height: 12, color: 0xffe0c0 });
    },
    buildings: {
      main: { name: "Center Stage", wallStyle: "open", roof: "flat", roofColor: 0x2a2436, wall: 0x4a4458,
        floorColor: 0x3a3444, furnish: KF.stage },
      left: { name: "Sound Booth", wall: 0x2e323c, roof: "flat", roofColor: 0x1e2028, windows: 1, floorColor: 0x2a2e38,
        furnish: (grp, s) => { counter(grp, s, 0x2a2e38); KF.stage(grp, s); } },
      right: { name: "Vendor Stand", wall: 0x5a4a3a, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a2c1e,
        furnish: (grp, s) => { counter(grp, s, 0x6a4a30); chairs(grp, 0.6, 1.2); } }
    }
  });
}

function buildMyeongdong() {
  return kpopRoom({
    sky: ["#0a0712", "#241832", "#0e0a18"], tex: TEX.stone("#2e2a34", "rgba(10,8,14,0.9)"), groundColor: 0xb0a8b8,
    hemi: [0xffb0d8, 0x120c16, 0.65], sun: [0xffc8e0, 0.3, 20, 45, 20],
    scene: (g, U) => {
      const tiles = canvasTex(256, 256, (c, w, h) => {
        c.fillStyle = "#d8d0c0"; c.fillRect(0, 0, w, h);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          if ((x + y) % 2 === 0) { c.fillStyle = "#b8a898"; c.fillRect(x * 32, y * 32, 32, 32); }
        }
      }, [8, 8]);
      const plaza = new THREE.Mesh(GEO.circle, new THREE.MeshLambertMaterial({ map: tiles, color: 0xc8bcc8 }));
      plaza.scale.set(9.6, 9.6, 1);
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.y = 0.06;
      g.add(plaza);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const x = Math.cos(a) * 11.6, z = Math.sin(a) * 11.6;
        g.add(mesh(GEO.box, new THREE.MeshBasicMaterial({ color: [0xff5fa0, 0x5fd8ff, 0xffd05f][i % 3], fog: false }),
          x, 3.4, z, 1.6, 0.18, 0.18));
        const gl = sprite(glowTexture(), [0xff5fa0, 0x5fd8ff, 0xffd05f][i % 3], 0.4, 2.6);
        gl.position.set(x, 3.4, z);
        g.add(gl);
      }
      weather(g, U, "motes", { count: 80, spread: 18, height: 9, color: 0xffd8f0 });
    },
    buildings: {
      main: { name: "Soda Pop Theatre", wall: 0x4a3a52, trim: 0x2a2030, roof: "flat", roofColor: 0x2a2030, windows: 2,
        windowGlow: 0xff9fc8, floorColor: 0x3a2c3a, innerColor: 0xffb0d8, innerPower: 12, furnish: KF.stage },
      left: { name: "Soda Bar", wall: 0x5a3a4a, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x3a2430,
        furnish: (grp, s) => { counter(grp, s, 0x5a3a4a); chairs(grp, 0, 1.2); } },
      right: { name: "Ticket Booth", wall: 0x4a4a5a, roof: "flat", roofColor: 0x2a2a36, windows: 1, floorColor: 0x3a3a46,
        furnish: (grp, s) => { counter(grp, s, 0x4a4a5a); KF.dressing(grp, s); } }
    }
  });
}

function buildCheongdam() {
  return kpopRoom({
    sky: ["#050a16", "#102036", "#0a1020"], tex: TEX.plank(), groundColor: 0x8a9aa8, stars: 280,
    hemi: [0x9fc0e8, 0x0a1218, 0.6], sun: [0xcfe0ff, 0.3, -30, 45, 20],
    scene: (g, U) => {
      waterDisc(g, 0, -22, 40, 16, 0x0e2236, 0.95);
      for (let i = 0; i < 10; i++) {
        g.add(mesh(GEO.box, lam(0x2a3040), 0, 0.35, -14 + i * 2.6, 12, 0.4, 2.2));
      }
      for (const sx of [-6, 6]) g.add(mesh(GEO.cyl, lam(0x3a4050), sx, 1.6, -2, 0.18, 3.2, 0.18));
      // a last train, held on the rails
      const train = new THREE.Group();
      train.position.set(-9, 0.2, -12);
      train.add(mesh(GEO.box, lam(0x8a95a5), 0, 1.4, 0, 4.0, 2.4, 14));
      for (let i = 0; i < 5; i++) {
        const w = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: 0xffe0b0, fog: false }), -2.02, 1.7, -5.2 + i * 2.6, 1.8, 0.9);
        w.rotation.y = -Math.PI / 2;
        train.add(w);
      }
      g.add(train);
      U.push((t) => { train.position.z = -12 + Math.sin(t * 0.25) * 1.2; });
      neonSkyline(g, 24, 38, [8, 24]);
      weather(g, U, "motes", { count: 70, spread: 20, height: 9, color: 0xdce8ff });
    },
    buildings: {
      main: { name: "Bridge Deck", wallStyle: "open", wall: 0x4a5262, roof: "flat", roofColor: 0x2a303c,
        floorColor: 0x3a4250, furnish: (grp, s) => { KF.train(grp, s); } },
      left: { name: "Line 7 Car", wall: 0x5a6474, roof: "flat", roofColor: 0x2a303c, windows: 2, windowGlow: 0xffe0b0,
        floorColor: 0x3a4250, furnish: KF.train },
      right: { name: "River Kiosk", wall: 0x4a4a42, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a3a32,
        furnish: (grp, s) => { counter(grp, s, 0x4a4a42); chairs(grp, 0.4, 1.2); } }
    }
  });
}

function buildTtukseom() {
  return kpopRoom({
    sky: ["#060d18", "#122438", "#0a1420"], tex: TEX.grass(), groundColor: 0x8aa080, stars: 320,
    hemi: [0xa8c8e8, 0x0e1a16, 0.62], sun: [0xcfe0ff, 0.3, -30, 45, 20],
    scene: (g, U) => {
      waterDisc(g, 0, -20, 46, 20, 0x122a3e, 0.95);
      reeds(g, 70, -8, -2, 6);
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(14, 26);
        if (Math.sin(a) > -0.3) tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2c4a38, h: rand(6, 10) });
      }
      neonSkyline(g, 18, 40, [6, 18]);
      bench(g, -5, 6, 0.2, 0x5a4a34);
      bench(g, 5, 6, -0.2, 0x5a4a34);
      weather(g, U, "motes", { count: 70, spread: 20, height: 8, color: 0xd0e8ff });
    },
    buildings: {
      main: { name: "Riverside Pavilion", wallStyle: "open", wall: 0x5a4634, roof: "pagoda", roofColor: 0x241a12,
        floorColor: 0x4a3828, furnish: (grp, s) => { cushions(grp, s); table(grp, 0, 0.5, 0.9, 0.7); teaSet(grp, 0, 1.1, 0.48); } },
      left: { name: "Bike Hut", wall: 0x4a4a42, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a3a32,
        furnish: (grp) => { for (let i = 0; i < 3; i++) grp.add(mesh(GEO.cyl, lam(0x2a2a2a), -1.2 + i * 1.2, 0.5, 0, 0.5, 0.1, 0.5)); } },
      right: { name: "Snack Kiosk", wall: 0x5a4a3a, roof: "flat", roofColor: 0x2a2018, windows: 1, floorColor: 0x3a2c1e,
        furnish: (grp, s) => { counter(grp, s, 0x5a4a3a); KF.ramyeon(grp, s); } }
    }
  });
}

function buildNaksan() {
  return kpopRoom({
    sky: ["#060a14", "#141e30", "#0a0e18"], tex: TEX.stone("#2a2c30", "rgba(10,10,12,0.9)"), groundColor: 0x9a9c96, stars: 300,
    hemi: [0xa8b8e0, 0x0c1014, 0.6], sun: [0xcdd8ff, 0.3, -20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 9; i++) {
        const a = -1.2 + i * 0.3;
        const x = Math.cos(a) * 13.6, z = Math.sin(a) * 13.6;
        g.add(mesh(GEO.box, lam(0x4a4a48), x, 1.4, z, 3.4, 2.8, 1.2));
        g.add(mesh(GEO.box, lam(0x3a3a38), x, 2.9, z, 3.8, 0.3, 1.6));
      }
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(15, 26);
        pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(7, 12));
      }
      neonSkyline(g, 20, 40, [6, 20]);
      weather(g, U, "motes", { count: 70, spread: 18, height: 9, color: 0xffe0c0 });
    },
    buildings: {
      main: { name: "Lookout", wallStyle: "open", wall: 0x6a6a62, roof: "pagoda", roofColor: 0x241f1a,
        floorColor: 0x4a4a44, furnish: (grp) => { bench(grp, -1.2, 0.4, 0, 0x5a4a34); bench(grp, 1.2, 0.4, 0, 0x5a4a34); } },
      left: { name: "Wall Guard Post", wall: 0x5a5a54, roof: "flat", roofColor: 0x2a2a28, windows: 1, floorColor: 0x3a3a36,
        furnish: (grp, s) => { counter(grp, s, 0x4a4a44); KF.museum(grp, s); } },
      right: { name: "Tea Shed", wall: 0x5a4634, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a2c1e,
        furnish: KF.hanok }
    }
  });
}

function buildBukchon() {
  return kpopRoom({
    sky: ["#080a12", "#181a2a", "#0c0d16"], tex: TEX.stone("#2e2a28", "rgba(10,9,8,0.9)"), groundColor: 0xb0a494, stars: 240,
    hemi: [0xffd8b0, 0x120e0a, 0.62], sun: [0xffd0a0, 0.28, 20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(14, 24);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        g.add(mesh(GEO.box, lam(0x4a3a2a), x, 1.6, z, rand(3, 5), 3.2, rand(3, 5)));
        hanokRoof(g, x, 3.5, z, 5, 5, 0x2a2a30);
      }
      for (let i = 0; i < 8; i++) {
        const l = lantern(g, -5 + i * 1.5, 5.4, 0xffc890, 2.6, 3);
        U.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 1.8 + i); });
      }
      weather(g, U, "motes", { count: 60, spread: 16, height: 8, color: 0xffe0c0 });
    },
    buildings: {
      main: { name: "Hanok Daecheong", wallStyle: "open", wall: 0x6a5238, roof: "pagoda", roofColor: 0x2a2a30,
        floorColor: 0x6a5238, furnish: KF.hanok },
      left: { name: "Paper Room", wall: 0x7a6248, roof: "gable", roofRise: 1.2, windows: 1, windowGlow: 0xffd8a0,
        floorColor: 0x5a4630, furnish: (grp, s) => { KF.hanok(grp, s); rug(grp, 0, 0.6, 3.4, 2.2, 0x8a7a5a); } },
      right: { name: "Moon Gate", wallStyle: "open", wall: 0x5a4634, roof: "flat", roofColor: 0x2a2a30,
        floorColor: 0x4a3828, furnish: (grp) => { grp.add(mesh(new THREE.TorusGeometry(1.1, 0.14, 6, 20), lam(0x8a8a80), 0, 1.4, -1.2)); } }
    }
  });
}

function buildCoex() {
  return kpopRoom({
    sky: ["#05070f", "#101a30", "#080b14"], tex: TEX.stone("#26262e", "rgba(9,9,12,0.9)"), groundColor: 0x9aa0ac, stars: 200,
    hemi: [0x9fc8e8, 0x0a0c14, 0.6], sun: [0xcdd8ff, 0.3, -20, 45, 20],
    scene: (g, U) => {
      waveScreen(g, U, 0, -13, 18, 7);
      neonSkyline(g, 26, 32, [10, 30]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.add(mesh(GEO.box, lam(0x2a2e36), Math.cos(a) * 10.8, 0.4, Math.sin(a) * 10.8, 1.4, 0.8, 1.4));
      }
      weather(g, U, "motes", { count: 70, spread: 18, height: 9, color: 0xa8d8ff });
    },
    buildings: {
      main: { name: "Wave Hall", wallStyle: "glass", wall: 0x4a5260, roof: "flat", roofColor: 0x2a2e38, glassTint: 0x8fc8f0,
        windows: 0, floorColor: 0x3a3e48, furnish: KF.lounge },
      left: { name: "Media Kiosk", wall: 0x3a3e48, roof: "flat", roofColor: 0x22262e, windows: 1, floorColor: 0x2e323c,
        furnish: (grp, s) => { counter(grp, s, 0x3a3e48); KF.metro(grp, s); } },
      right: { name: "Fan Stage", wallStyle: "open", wall: 0x4a4458, roof: "none", roofColor: 0x2a2436, floorColor: 0x3a3444,
        furnish: KF.stage }
    }
  });
}

function buildBathhouse() {
  return kpopRoom({
    sky: ["#0a0c12", "#1a2030", "#0e1218"], tex: TEX.stone("#2a3038", "rgba(8,10,12,0.9)"), groundColor: 0xa8b0b8,
    hemi: [0xffd8b0, 0x0e1214, 0.6], sun: [0xffd0a0, 0.24, 20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(mesh(GEO.cyl, lam(0x5a6068), Math.cos(a) * 12.6, 0.5, Math.sin(a) * 12.6, 1.6, 1.0, 1.6));
      }
      const st = steam(g, 0, 0, 20, 5.4, 4.4, 0xe8f2f8);
      U.push(st);
      weather(g, U, "motes", { count: 50, spread: 16, height: 7, color: 0xe8f4ff });
    },
    buildings: {
      main: { name: "Hot Pool", wall: 0x5a6068, roof: "flat", roofColor: 0x2a3038, windows: 1, windowGlow: 0xffe0b0,
        floorColor: 0x4a5058, furnish: KF.bath },
      left: { name: "Sweat Room", wall: 0x4a4038, roof: "flat", roofColor: 0x2a2420, windows: 0, floorColor: 0x3a3228,
        furnish: (grp, s) => { grp.add(mesh(GEO.box, lam(0x5a4a3a), 0, 0.35, 0, s.w - 1.6, 0.7, s.d - 1.6)); for (let i = 0; i < 4; i++) grp.add(mesh(GEO.box, lam(0x8a7a6a), -1.4 + i * 1.0, 0.5, 1.2, 0.4, 0.2, 0.4)); } },
      right: { name: "Cold Tub", wall: 0x5a6470, roof: "flat", roofColor: 0x2a3038, windows: 1, floorColor: 0x4a5058,
        furnish: KF.bath }
    }
  });
}

function buildHerbal() {
  return kpopRoom({
    sky: ["#0a0806", "#1c1610", "#0c0a08"], tex: TEX.wood(), groundColor: 0xb0a088,
    hemi: [0xffd8b0, 0x120e0a, 0.6], sun: [0xffd0a0, 0.24, 20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 8; i++) {
        const x = -6 + i * 1.7;
        g.add(mesh(GEO.cyl, lam(0x3a3028), x, 2.0, 9.4, 0.06, 4.0, 0.06));
        for (let k = 0; k < 3; k++) {
          const b = mesh(GEO.cone, lam([0x6a7a4a, 0x8a6a3a, 0x5a6a4a][k]), x, 3.4 - k * 0.4, 9.4, 0.16, 0.5, 0.16);
          g.add(b);
        }
      }
      for (let i = 0; i < 5; i++) {
        const l = lantern(g, -5 + i * 2.6, 6.2, 0xffc890, 2.6, 3);
        U.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8 + i); });
      }
      weather(g, U, "motes", { count: 50, spread: 14, height: 7, color: 0xffe0b0 });
    },
    buildings: {
      main: { name: "Herbal Hall", wall: 0x6a5238, roof: "gable", roofRise: 1.4, windows: 2, windowGlow: 0xffd8a0,
        floorTex: TEX.wood(), floorColor: 0xc0a080, furnish: KF.clinic },
      left: { name: "Drawer Wall", wall: 0x5a4630, roof: "flat", roofColor: 0x2a1e16, windows: 0, floorColor: 0x3a2c1e,
        furnish: KF.clinic },
      right: { name: "Kettle Room", wall: 0x5a4a34, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a2c1e,
        furnish: (grp, s) => { counter(grp, s, 0x5a4028); table(grp, 0.4, 1.2, 0.7); } }
    }
  });
}

function buildAwards() {
  return kpopRoom({
    sky: ["#08060c", "#1a1224", "#0a080e"], tex: TEX.stone("#2e2430", "rgba(10,8,12,0.9)"), groundColor: 0xb8a8b8,
    hemi: [0xffc8d8, 0x120c14, 0.62], sun: [0xffd0e0, 0.28, 20, 45, 20],
    scene: (g, U) => {
      const carpet = mesh(GEO.plane, lam(0x7a1a28), 0, 0.07, 4.0, 3.0, 16);
      carpet.rotation.x = -Math.PI / 2;
      g.add(carpet);
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 0.15 + (i / 9) * Math.PI * 0.7;
        g.add(mesh(GEO.box, lam(0x3a2430), Math.cos(a) * 12.4, 0.7, Math.sin(a) * 12.4, 2.2, 1.2, 0.8));
      }
      for (let i = 0; i < 6; i++) {
        const sp = sprite(glowTexture(), 0xffe0b0, 0.4, 3.4);
        sp.position.set(-6 + i * 2.4, 6.6, -6);
        g.add(sp);
        const l = new THREE.PointLight(0xffd8a0, 6, 16, 2);
        l.position.set(-6 + i * 2.4, 6.0, -6);
        g.add(l);
      }
      weather(g, U, "motes", { count: 60, spread: 16, height: 9, color: 0xffe8c0 });
    },
    buildings: {
      main: { name: "Grand Hall", w: 7.0, d: 6.0, h: 5.6, wall: 0x4a3240, trim: 0x2a1c26, roof: "gable", roofRise: 2.2,
        windows: 2, windowGlow: 0xffd8a0, floorColor: 0x3a2430, innerColor: 0xffc8a0, innerPower: 14, furnish: KF.stage },
      left: { name: "Podium Room", wall: 0x4a3450, roof: "flat", roofColor: 0x2a1c26, windows: 1, floorColor: 0x3a2430,
        furnish: (grp, s) => { grp.add(mesh(GEO.cyl, lam(0x8a7448), 0, 0.7, -0.4, 0.5, 1.4, 0.5)); KF.stage(grp, s); } },
      right: { name: "Press Lounge", wall: 0x3a3244, roof: "flat", roofColor: 0x221c2a, windows: 1, floorColor: 0x2e2836,
        furnish: KF.lounge }
    }
  });
}

function buildBackstage() {
  return kpopRoom({
    sky: ["#0a080e", "#221824", "#100c14"], tex: TEX.wood(), groundColor: 0xb0a090,
    hemi: [0xffd8b0, 0x120e12, 0.62], sun: [0xffd0a0, 0.24, 20, 40, 20],
    scene: (g, U) => {
      for (let i = 0; i < 6; i++) {
        const x = -6 + i * 2.4;
        const b = sprite(glowTexture(), 0xffe6b0, 0.8, 0.5);
        b.position.set(x, 2.2, 10.4);
        g.add(b);
      }
      for (let i = 0; i < 4; i++) {
        g.add(mesh(GEO.box, lam(0x4a3a3a), -6 + i * 4, 0.6, 10.0, 1.6, 1.2, 0.6));
      }
      weather(g, U, "motes", { count: 40, spread: 12, height: 6, color: 0xffe6c0 });
    },
    buildings: {
      main: { name: "Star Dressing Room", wall: 0x5a4048, roof: "flat", roofColor: 0x2a2026, windows: 1, windowGlow: 0xffd8a0,
        floorTex: TEX.wood(), floorColor: 0xc0a080, innerColor: 0xffd0b0, innerPower: 14, furnish: KF.dressing },
      left: { name: "Costume Rail", wall: 0x4a3a44, roof: "flat", roofColor: 0x2a2026, windows: 0, floorColor: 0x3a2c34,
        furnish: (grp, s) => { KF.dressing(grp, s); for (let i = 0; i < 6; i++) grp.add(mesh(GEO.box, lam([0xf0c0d0, 0xc0d8f0, 0xe8e0c0][i % 3]), -1.8 + i * 0.6, 1.6, 1.6, 0.2, 1.2, 0.1)); } },
      right: { name: "Make-up Table", wall: 0x5a4a4a, roof: "flat", roofColor: 0x2a2026, windows: 1, floorColor: 0x3a3030,
        furnish: KF.dressing }
    }
  });
}

function buildJet() {
  return kpopRoom({
    sky: ["#070c1a", "#16284a", "#0a1424"], tex: TEX.plank(), groundColor: 0x9aa8b8, stars: 400,
    hemi: [0xbfd4f0, 0x0a1018, 0.7], sun: [0xdce8ff, 0.35, -20, 50, 20],
    scene: (g, U) => {
      const clouds = [];
      for (let i = 0; i < 14; i++) {
        const c = sprite(cloudTexture(), 0xeaf2ff, 0.2, rand(8, 16), false);
        c.position.set(rand(-30, 30), rand(-6, 2), rand(-30, 10));
        g.add(c); clouds.push(c);
      }
      U.push((t, dt) => { for (const c of clouds) { c.position.x += dt * 0.6; if (c.position.x > 34) c.position.x = -34; } });
      const moon = sprite(glowTexture(), 0xdfe8ff, 0.6, 12);
      moon.position.set(16, 18, -28);
      g.add(moon);
      weather(g, U, "motes", { count: 50, spread: 16, height: 8, color: 0xdce8ff });
    },
    buildings: {
      main: { name: "Cabin Lounge", wall: 0x5a6272, roof: "flat", roofColor: 0x2a303c, windows: 2, windowGlow: 0xbfd8ff,
        floorColor: 0x3a4050, innerColor: 0xbfd4ff, innerPower: 12, furnish: KF.cabin },
      left: { name: "Galley", wall: 0x4a5262, roof: "flat", roofColor: 0x2a303c, windows: 1, floorColor: 0x3a4050,
        furnish: (grp, s) => { counter(grp, s, 0x4a5262); table(grp, 0.4, 1.2, 0.6); } },
      right: { name: "Sky Window", wallStyle: "glass", wall: 0x5a6272, roof: "glass", roofRise: 1.2, frame: 0x3a4048,
        glassTint: 0xbfe0ff, windows: 0, floorColor: 0x3a4050, furnish: KF.cabin }
    }
  });
}

function buildHonmoon() {
  return kpopRoom({
    sky: ["#0a0812", "#1e1830", "#100c18"], tex: TEX.stone("#2e2838", "rgba(10,8,14,0.9)"), groundColor: 0xc0b0c0, stars: 300,
    hemi: [0xffd8a0, 0x100c14, 0.65], sun: [0xffe0b0, 0.3, 20, 45, 20],
    scene: (g, U) => {
      archGate(g, 0, -3.4, 0xffd27a, 5.6);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sl = stoneLantern(g, Math.cos(a) * 10.6, Math.sin(a) * 10.6, 0xffd8a0);
        U.push((t) => { sl.flame.material.opacity = 0.5 + 0.3 * Math.sin(t * 2 + i); });
      }
      weather(g, U, "petals", { count: 260, color: 0xffe0a0 });
      weather(g, U, "motes", { count: 80, spread: 18, height: 10, color: 0xffe8b0 });
    },
    buildings: {
      main: { name: "Shrine Hall", w: 6.4, d: 5.6, h: 5.0, wallStyle: "open", wall: 0x6a5430, roof: "pagoda", roofColor: 0x2a2418,
        floorColor: 0x4a3a22, innerColor: 0xffe0a0, innerPower: 14, furnish: KF.shrine },
      left: { name: "Light Chamber", wall: 0x5a4a2a, roof: "flat", roofColor: 0x2a2418, windows: 1, floorColor: 0x3a2c18,
        furnish: KF.shrine },
      right: { name: "Keeper's Alcove", wall: 0x6a5a38, roof: "gable", roofRise: 1.2, windows: 1, floorColor: 0x4a3a22,
        furnish: KF.hanok }
    }
  });
}

function buildGwima() {
  return kpopRoom({
    sky: ["#0a0410", "#2a0a24", "#12040e"], tex: TEX.stone("#2a1a26", "rgba(12,6,10,0.9)"), groundColor: 0xa07080,
    hemi: [0xd860a0, 0x14040e, 0.6], sun: [0xff7ab0, 0.25, -20, 40, 20],
    scene: (g, U) => {
      crystals(g, U, 16, 0xd8306a);
      crystals(g, U, 8, 0x8a4ad8);
      const fog2 = [];
      for (let i = 0; i < 8; i++) {
        const m = sprite(cloudTexture(), 0x8a2a5a, 0.12, rand(10, 18), false);
        m.position.set(rand(-16, 16), rand(0.5, 4), rand(-16, 16));
        g.add(m); fog2.push(m);
      }
      U.push((t, dt) => { for (const m of fog2) { m.position.x += dt * 0.4; if (m.position.x > 20) m.position.x = -20; } });
      weather(g, U, "embers", { count: 70, color: 0xff6a9a });
    },
    buildings: {
      main: { name: "Crimson Hall", w: 6.8, d: 5.8, h: 5.2, wall: 0x3a1a2a, trim: 0x220e18, roof: "pagoda", roofColor: 0x1a0812,
        windows: 2, windowGlow: 0xff6a9a, floorColor: 0x2a0e1a, innerColor: 0xff5a90, innerPower: 14, furnish: KF.crystal },
      left: { name: "Crystal Vault", wall: 0x2e1422, roof: "flat", roofColor: 0x1a0812, windows: 1, floorColor: 0x240c16,
        furnish: KF.crystal },
      right: { name: "Ember Gate", wallStyle: "open", wall: 0x3a1a2a, roof: "none", roofColor: 0x1a0812, floorColor: 0x2a0e1a,
        furnish: (grp, s) => { KF.crystal(grp, s); } }
    }
  });
}

function buildRamyeon() {
  return kpopRoom({
    sky: ["#0a0810", "#1e1828", "#0e0c14"], tex: TEX.stone("#2a2622", "rgba(10,9,8,0.9)"), groundColor: 0xa89a88,
    hemi: [0xffd8b0, 0x120e0a, 0.62], sun: [0xffd0a0, 0.24, 20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 4; i++) {
        const t2 = streetTent(g, -7.2 + i * 4.8, 9.6, i % 2 ? 0xd85a3a : 0xd8a03a);
        U.push((t) => { t2.light.intensity = 4 + 1.4 * Math.sin(t * 2 + i); });
      }
      neonSkyline(g, 22, 36, [8, 24]);
      const st = steam(g, 0, 6, 12, 6.0, 3.0, 0xe8eef4);
      U.push(st);
      weather(g, U, "motes", { count: 60, spread: 16, height: 8, color: 0xffe0b0 });
    },
    buildings: {
      main: { name: "Ramyeon Tent", wallStyle: "open", wall: 0x5a3f2c, roof: "flat", roofColor: 0x8a3a2a,
        floorColor: 0x4a3222, innerColor: 0xffb070, innerPower: 13, furnish: KF.ramyeon },
      left: { name: "Skewer Stand", wall: 0x4a3a2a, roof: "gable", roofRise: 1.1, windows: 1, floorColor: 0x3a2c1e,
        furnish: (grp, s) => { KF.ramyeon(grp, s); } },
      right: { name: "Soda Fridge", wall: 0x5a4a4a, roof: "flat", roofColor: 0x2a2222, windows: 1, floorColor: 0x3a3030,
        furnish: (grp, s) => { counter(grp, s, 0x5a4a4a); for (let i = 0; i < 3; i++) grp.add(mesh(GEO.box, lam(0x8ac8e8), -1.2 + i * 0.8, 1.5, -s.d / 2 + 1.2, 0.4, 0.9, 0.3)); } }
    }
  });
}

function buildMetro() {
  return kpopRoom({
    sky: ["#05070e", "#101a2a", "#080c14"], tex: TEX.stone("#242832", "rgba(8,9,12,0.9)"), groundColor: 0x9aa2b0,
    hemi: [0x9fd0f0, 0x0a0c12, 0.6], sun: [0xcdd8ff, 0.3, -20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 8; i++) {
        const x = -8 + i * 2.3;
        g.add(mesh(GEO.cyl, lam(0x4a5058), x, 2.0, 9.0, 0.5, 4.0, 0.5));
        g.add(mesh(GEO.box, new THREE.MeshBasicMaterial({ color: 0x6fd8ff, fog: false }), x, 3.9, 9.0, 1.4, 0.1, 0.1));
      }
      g.add(mesh(GEO.box, lam(0x3a3030), 0, 0.3, 10.4, 20, 0.6, 0.6));
      for (let i = 0; i < 5; i++) {
        const sign = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: [0xff5f7a, 0x5fd8ff, 0xffd05f][i % 3], fog: false }), -6 + i * 3, 3.2, 9.9, 1.6, 0.4);
        g.add(sign);
      }
      weather(g, U, "motes", { count: 50, spread: 14, height: 7, color: 0xa8d8ff });
    },
    buildings: {
      main: { name: "Platform Hall", wall: 0x4a5058, roof: "flat", roofColor: 0x2a2e36, windows: 1, windowGlow: 0x9fd8ff,
        floorColor: 0x3a4048, innerColor: 0x9fd8ff, innerPower: 12, furnish: KF.metro },
      left: { name: "Fare Gate", wall: 0x3a4048, roof: "flat", roofColor: 0x22262e, windows: 0, floorColor: 0x2e323a,
        furnish: KF.metro },
      right: { name: "Convenience Store", wall: 0x4a4a52, roof: "flat", roofColor: 0x2a2a32, windows: 1, floorColor: 0x3a3a42,
        furnish: (grp, s) => { counter(grp, s, 0x4a4a52); for (let i = 0; i < 4; i++) grp.add(mesh(GEO.box, lam(0xd8d8d0), -1.6 + i * 1.0, 1.4, -s.d / 2 + 1.0, 0.7, 1.4, 0.3)); } }
    }
  });
}

function buildMuseum() {
  return kpopRoom({
    sky: ["#080a12", "#182034", "#0a0e18"], tex: TEX.stone("#2a2c34", "rgba(10,10,12,0.9)"), groundColor: 0xa8a89c, stars: 260,
    hemi: [0xffd8b0, 0x0e1014, 0.6], sun: [0xffd8b0, 0.28, 20, 45, 20],
    scene: (g, U) => {
      for (let i = 0; i < 6; i++) {
        g.add(mesh(GEO.box, lam(0x8a8478), 0, 0.2 + i * 0.28, 8.4 + i * 0.9, 8 - i * 0.4, 0.28, 0.9));
      }
      for (let i = 0; i < 8; i++) {
        const x = -8 + i * 2.3;
        g.add(mesh(GEO.cyl, lam(0x8a8478), x, 2.4, -1.0, 0.4, 4.8, 0.4));
        g.add(mesh(GEO.box, lam(0x8a8478), x, 4.85, -1.0, 1.1, 0.2, 1.1));
      }
      neonSkyline(g, 20, 40, [6, 22]);
      weather(g, U, "motes", { count: 60, spread: 16, height: 9, color: 0xffe8c8 });
    },
    buildings: {
      main: { name: "Stone Gallery", w: 6.8, d: 5.8, h: 5.2, wall: 0x8a8478, trim: 0x5a5448, roof: "flat", roofColor: 0x3a3630,
        windows: 1, floorColor: 0x5a5448, innerColor: 0xffd8b0, innerPower: 12, furnish: KF.museum },
      left: { name: "Column Hall", wallStyle: "open", wall: 0x8a8478, roof: "flat", roofColor: 0x3a3630, floorColor: 0x5a5448,
        furnish: KF.museum },
      right: { name: "Museum Shop", wall: 0x6a6458, roof: "flat", roofColor: 0x3a3630, windows: 1, floorColor: 0x4a4438,
        furnish: (grp, s) => { counter(grp, s, 0x6a6458); KF.museum(grp, s); } }
    }
  });
}

function buildNamsan() {
  return kpopRoom({
    sky: ["#05070f", "#131c30", "#0a0e18"], tex: TEX.grass(), groundColor: 0x8a9a86, stars: 420,
    hemi: [0xa8c0e8, 0x0a0e12, 0.62], sun: [0xcdd8ff, 0.3, -20, 45, 20],
    scene: (g, U) => {
      seatRing(g, 11.4, 26, 0x2a2430);
      g.add(mesh(GEO.cyl, lam(0x2a2436), 0, 0.25, -4.0, 4.4, 0.5, 3.4));
      for (let i = 0; i < 5; i++) {
        const sp = sprite(glowTexture(), [0xffb0d0, 0x9fd8ff, 0xffe0a0][i % 3], 0.45, 3.0);
        sp.position.set(-5 + i * 2.5, 5.4, -8.0);
        g.add(sp);
      }
      neonSkyline(g, 26, 38, [6, 20]);
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(15, 26);
        pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(6, 11));
      }
      weather(g, U, "motes", { count: 90, spread: 20, height: 10, color: 0xffe8c8 });
    },
    buildings: {
      main: { name: "Finale Stage", w: 7.2, d: 6.0, h: 5.0, wallStyle: "open", wall: 0x4a3a52, roof: "pagoda", roofColor: 0x2a1c26,
        floorColor: 0x3a2c3a, innerColor: 0xffc8e0, innerPower: 14, furnish: KF.stage },
      left: { name: "Backstage Tent", wall: 0x5a3a44, roof: "gable", roofRise: 1.4, windows: 1, floorColor: 0x3a2430,
        furnish: KF.dressing },
      right: { name: "Booth Row", wall: 0x4a4a52, roof: "flat", roofColor: 0x2a2a32, windows: 1, floorColor: 0x3a3a42,
        furnish: (grp, s) => { counter(grp, s, 0x4a4a52); chairs(grp, 0.4, 1.2); } }
    }
  });
}

const KPOP_BUILDERS = {
  penthouse: buildPenthouse, nseoultower: buildNSeoulTower, jamsil: buildJamsil,
  myeongdong: buildMyeongdong, cheongdam: buildCheongdam, ttukseom: buildTtukseom,
  naksan: buildNaksan, bukchon: buildBukchon, coex: buildCoex, bathhouse: buildBathhouse,
  herbal: buildHerbal, awards: buildAwards, backstage: buildBackstage, jet: buildJet,
  honmoon: buildHonmoon, gwima: buildGwima, ramyeon: buildRamyeon, metro: buildMetro,
  museum: buildMuseum, namsan: buildNamsan
};

Object.assign(BUILDERS, KPOP_BUILDERS);
