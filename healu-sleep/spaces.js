/* Healu Sleep — the twenty rooms.
   Every room is a wide walkable place with something to sit in or under, four
   cloud-pillar portals to its neighbours, and its own weather. */

import * as THREE from "./vendor/three.module.min.js";
import {
  GEO, lam, glow, mesh, canvasTex, glowTexture, cloudTexture, sprite, textSprite,
  skyDome, stars, groundDisc, groundRect, TEX, tree, pine, bamboo, cherry, rocks,
  mountains, waterDisc, reeds, bench, lantern, stringLights, campfire, pavilion,
  torii, stoneLantern, swingSet, slide, seesaw, fireflies, animateMotes, falling,
  animateFalling, rain, building, rand, clamp
} from "./props.js";

import { SPACE_ORDER, SPACE_META } from "./meta.js";
export { SPACE_ORDER, SPACE_META };

/* ------------------------------------------------------------ shared base */
function base(opts) {
  const group = new THREE.Group();
  const updaters = [];
  group.add(skyDome(opts.sky[0], opts.sky[1], opts.sky[2]));
  if (opts.stars) {
    group.add(stars(opts.stars, opts.starRadius || 320, opts.starColor || 0xdfe8ff, opts.starSize || 2.4));
  }
  const floor = opts.groundRect
    ? groundRect(opts.groundRect[0], opts.groundRect[1], opts.tex, opts.groundColor)
    : groundDisc(opts.radius + 18, opts.tex, opts.groundColor);
  group.add(floor);
  group.add(new THREE.HemisphereLight(opts.hemi[0], opts.hemi[1], opts.hemi[2]));
  const key = new THREE.DirectionalLight(opts.sun ? opts.sun[0] : 0xffffff, opts.sun ? opts.sun[1] : 0.45);
  key.position.set(opts.sun ? opts.sun[2] : 20, opts.sun ? opts.sun[3] : 50, opts.sun ? opts.sun[4] : -20);
  group.add(key);
  return { group, updaters, fog: opts.sky[1] };
}

const circleClamp = (radius) => (v) => {
  const d = Math.hypot(v.x, v.z);
  if (d > radius) { v.x *= radius / d; v.z *= radius / d; }
};

/* ------------------------------------------------------------ the rooms */

function buildMeditation() {
  const b = base({ radius: 60, sky: ["#0B0713", "#1d1208", "#08060c"], tex: TEX.wood(), groundColor: 0xb9a189,
    hemi: [0xffd9b0, 0x1a120c, 0.6], sun: [0xffbe86, 0.45, 8, 22, 10] });
  const g = b.group, updaters = b.updaters;
  const R = 60;

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = R - 5;
    g.add(mesh(GEO.cyl, lam(0x2a2118), Math.cos(a) * r, 6, Math.sin(a) * r, 1.1, 12, 1.1));
    const arch = mesh(new THREE.TorusGeometry(3.1, 0.3, 6, 14, Math.PI), lam(0x2a2118), Math.cos(a) * r, 12.2, Math.sin(a) * r);
    arch.rotation.y = -a;
    g.add(arch);
    const lamp = sprite(glowTexture(), 0xffc07a, 0.45, 2.4);
    lamp.position.set(Math.cos(a) * (r - 1), 10.4, Math.sin(a) * (r - 1));
    g.add(lamp);
  }
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 2, R + 2, 26, 40, 1, true), lam(0x14100c, { side: THREE.BackSide }));
  wall.position.y = 12;
  g.add(wall);

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, r = i === 0 ? 0 : 4.6;
    g.add(mesh(GEO.cyl, lam(0x8a5a3a), Math.cos(a) * r, 0.28, Math.sin(a) * r, 1.25, 0.5, 1.25));
  }
  const candles = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4, x = Math.cos(a) * 8.6, z = Math.sin(a) * 8.6;
    g.add(mesh(GEO.cyl, lam(0xf1e2c8), x, 0.35, z, 0.14, 0.7, 0.14));
    const flame = sprite(glowTexture(), 0xffd39a, 0.9, 0.8);
    flame.position.set(x, 0.95, z);
    g.add(flame);
    const light = new THREE.PointLight(0xffb066, 6, 20, 2);
    light.position.set(x, 1.4, z);
    g.add(light);
    candles.push({ flame, light, seed: Math.random() * 10 });
  }
  updaters.push((t) => {
    for (const c of candles) {
      const f = 0.75 + 0.25 * Math.sin(t * 6 + c.seed) * Math.sin(t * 2.3 + c.seed);
      c.light.intensity = 3.5 + f * 3.5;
      c.flame.material.opacity = 0.6 + f * 0.4;
    }
  });
  const motes = fireflies(120, 34, 12, 0xffd9a0, 0.18);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 34));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 7, spawn: new THREE.Vector3(0, 0, 8),
    clamp: circleClamp(R - 7) };
}

function buildDesert() {
  const b = base({ radius: 100, sky: ["#050A1A", "#12213d", "#2a3c58"], tex: TEX.sand(), groundColor: 0xd9b98b,
    stars: 600, hemi: [0x93b6e8, 0x3a2c1c, 0.75], sun: [0xc9d8ff, 0.55, -40, 60, -30] });
  const g = b.group, updaters = b.updaters;
  const R = 100;

  const moon = sprite(glowTexture(), 0xf6f0dd, 0.85, 30);
  moon.position.set(-95, 115, -180);
  g.add(moon);
  g.add(mesh(GEO.sph, new THREE.MeshBasicMaterial({ color: 0xfbf5e2, fog: false }), -95, 115, -180, 8, 8, 8));

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3, dist = rand(R + 20, R + 70);
    g.add(mesh(GEO.sph, lam(0x3d2f1e), Math.cos(a) * dist, -rand(3, 8), Math.sin(a) * dist, rand(28, 50), rand(6, 12), rand(20, 32)));
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.9;
    g.add(mesh(GEO.sph, lam(0x554027), Math.cos(a) * (R - 2), -2.5, Math.sin(a) * (R - 2), 26, 7, 18));
  }

  waterDisc(g, 0, -16, 13, 9);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.5;
    const x = Math.cos(a) * rand(16, 21), z = -16 + Math.sin(a) * rand(12, 16);
    const h = rand(8, 12);
    const trunk = mesh(new THREE.CylinderGeometry(0.26, 0.5, h, 6), lam(0x5a4128), x, h / 2, z);
    trunk.rotation.z = Math.sin(a) * 0.08;
    g.add(trunk);
    const crown = new THREE.Group();
    crown.position.set(x, h, z);
    for (let k = 0; k < 7; k++) {
      const frond = mesh(GEO.cone, lam(0x2f5b3a), 0, 0, 0, 0.45, 3.4, 0.13);
      frond.position.set(Math.cos((k / 7) * Math.PI * 2) * 1.5, -0.4, Math.sin((k / 7) * Math.PI * 2) * 1.5);
      frond.rotation.z = 1.1;
      frond.rotation.y = (k / 7) * Math.PI * 2;
      crown.add(frond);
    }
    g.add(crown);
    const c = crown;
    updaters.push((t) => { c.rotation.y = Math.sin(t * 0.3 + x) * 0.05; });
  }
  rocks(g, 16, R - 6);
  const fire = campfire(g, 14, 14);
  updaters.push((t) => {
    const f = 0.7 + 0.3 * Math.sin(t * 5.2) * Math.sin(t * 1.7);
    fire.light.intensity = 8 + f * 7;
    fire.fire.material.opacity = 0.5 + f * 0.35;
  });
  const motes = fireflies(110, 55, 9, 0xffe3b0, 0.2);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 55));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 8, spawn: new THREE.Vector3(0, 0, 12),
    clamp: circleClamp(R - 8) };
}

function buildCathedral() {
  const b = base({ radius: 54, groundRect: [56, 116], sky: ["#0A0918", "#171130", "#08060f"],
    tex: TEX.stone("#2a2436", "rgba(10,8,16,0.9)"), groundColor: 0xb8aecb,
    hemi: [0x9f92d8, 0x0c0a14, 0.6], sun: [0xd9c9ff, 0.4, 10, 40, 30] });
  const g = b.group, updaters = b.updaters;
  const HX = 27, HZ = 56;
  const glass = TEX.glass();

  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      const z = i * 11, x = side * 16;
      g.add(mesh(new THREE.CylinderGeometry(1.0, 1.2, 24, 10), lam(0x4a4260), x, 12, z));
      g.add(mesh(GEO.cyl, lam(0x35304a), x, 0.6, z, 1.8, 1.2, 1.8));
      const arch = mesh(new THREE.TorusGeometry(5.4, 0.5, 6, 16, Math.PI), lam(0x4a4260), x, 24, z + 5.5);
      arch.rotation.y = Math.PI / 2;
      g.add(arch);
      const win = mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.8, fog: false, side: THREE.DoubleSide }),
        side * 25.5, 15, z + 5.5, 7, 18);
      win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(win);
      const pool = sprite(glowTexture(), 0xa894e0, 0.14, 9);
      pool.position.set(side * 13, 0.12, z + 5.5);
      pool.rotation.x = -Math.PI / 2;
      g.add(pool);
    }
    const wall = mesh(GEO.plane, lam(0x1b1728), side * (HX - 1), 16, 0, HZ * 2, 32);
    wall.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(wall);
  }
  const apse = mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.85, fog: false }), 0, 20, -HZ + 1.5, 26, 30);
  g.add(apse);
  const apseGlow = sprite(glowTexture(), 0xc7a6ff, 0.3, 44);
  apseGlow.position.set(0, 20, -HZ + 3);
  g.add(apseGlow);
  // a dark ceiling with shallow ribs, so the nave closes overhead
  const ceiling = mesh(GEO.plane, lam(0x14101f), 0, 27, 0, HX * 2, HZ * 2);
  ceiling.rotation.x = Math.PI / 2;
  g.add(ceiling);
  for (let i = -4; i <= 4; i++) {
    const rib = mesh(new THREE.TorusGeometry(HX, 0.28, 6, 20, Math.PI), lam(0x241d38), 0, 27, i * 11);
    rib.rotation.z = Math.PI;
    g.add(rib);
  }

  const candles = [];
  for (let i = 0; i < 10; i++) {
    const z = -44 + i * 9.5;
    for (const side of [-1, 1]) {
      const x = side * 11;
      g.add(mesh(GEO.cyl, lam(0xefe0c6), x, 1.5, z, 0.16, 3, 0.16));
      const flame = sprite(glowTexture(), 0xffd9a0, 0.9, 1.0);
      flame.position.set(x, 3.2, z);
      g.add(flame);
      const l = new THREE.PointLight(0xffbe86, 4, 18, 2);
      l.position.set(x, 3.4, z);
      g.add(l);
      candles.push({ flame, l, seed: Math.random() * 9 });
    }
  }
  updaters.push((t) => {
    for (const c of candles) {
      const f = 0.8 + 0.2 * Math.sin(t * 5 + c.seed);
      c.l.intensity = 2.5 + f * 2.5;
      c.flame.material.opacity = 0.65 + f * 0.3;
    }
  });
  const dust = fireflies(120, 18, 22, 0xfff0dd, 0.13);
  g.add(dust);
  updaters.push((t) => animateMotes(dust, t, 18));

  return { group: g, updaters, colliders: [], boxes: [], radius: 54, spawn: new THREE.Vector3(0, 0, 34),
    clamp: (v) => { v.x = clamp(v.x, -HX + 5, HX - 5); v.z = clamp(v.z, -HZ + 6, HZ - 6); } };
}

function buildTemple() {
  const b = base({ radius: 88, sky: ["#04100F", "#0c2224", "#050d10"], tex: TEX.gravel(), groundColor: 0x9aa89b,
    stars: 320, hemi: [0x9fd8c8, 0x0b1512, 0.55], sun: [0xb7e2d4, 0.4, 20, 50, -20] });
  const g = b.group, updaters = b.updaters;
  const R = 88;
  mountains(g, 10, R + 55, 70, 0x0d1b1c);

  const hall = building({ x: 0, z: -26, w: 20, d: 16, h: 9, wall: 0x5a4634, roof: "pagoda", roofColor: 0x241a12,
    doorW: 4, doorH: 5, floorColor: 0x3a2c1e, windows: 2, windowGlow: 0xffcf9a, innerColor: 0xffc07a, innerPower: 12,
    furnish: (grp, s) => {
      grp.add(mesh(GEO.box, lam(0x4a3524), 0, 1.2, -s.d / 2 + 2.4, 6, 1.6, 1.6));      // altar
      grp.add(mesh(GEO.sph, lam(0xc9a86a), 0, 3.4, -s.d / 2 + 2.6, 1.1, 1.3, 1.1));    // statue head
      grp.add(mesh(GEO.cyl, lam(0x8a6a4a), 0, 2.1, -s.d / 2 + 2.6, 0.9, 2.2, 0.9));    // statue body
      for (const sx of [-2.2, 2.2]) {
        grp.add(mesh(GEO.cyl, lam(0xf1e2c8), sx, 2.1, -s.d / 2 + 2.4, 0.12, 1.2, 0.12));
        const fl = sprite(glowTexture(), 0xffd39a, 0.9, 0.8);
        fl.position.set(sx, 2.9, -s.d / 2 + 2.4);
        grp.add(fl);
      }
      for (const sx of [-1, 1]) {
        grp.add(mesh(GEO.cyl, lam(0x8a5a3a), sx * 5, 0.25, 1, 1.1, 0.4, 1.1));        // cushions
      }
    } });
  g.add(hall.group);

  // a covered walkway and stone lanterns toward the hall
  for (let i = 0; i < 6; i++) {
    const z = 4 + i * 7;
    for (const side of [-1, 1]) {
      const l = stoneLantern(g, side * 9, z, 0xffc987);
      updaters.push((t) => { l.flame.material.opacity = 0.6 + 0.3 * Math.sin(t * 3 + z); });
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(30, R - 6);
    pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(8, 15));
  }
  const rainPts = rain(700, 60, 40);
  g.add(rainPts);
  updaters.push((t, dt) => animateFalling(rainPts, t, dt));
  const mist = [];
  for (let i = 0; i < 6; i++) {
    const m = sprite(cloudTexture(), 0xc8e0dc, 0.07, rand(40, 70));
    m.position.set(rand(-50, 50), rand(3, 8), rand(-70, 10));
    g.add(m); mist.push(m);
  }
  updaters.push((t, dt) => { for (const m of mist) { m.position.x += dt * 1.2; if (m.position.x > 70) m.position.x = -70; } });
  const motes = fireflies(70, 30, 10, 0xffe0b0, 0.15);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 30));

  return { group: g, updaters, colliders: hall.colliders, boxes: [hall.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 18),
    clamp: circleClamp(R - 8) };
}

function buildChapel() {
  const b = base({ radius: 26, groundRect: [30, 60], sky: ["#050510", "#0d0b1c", "#040409"],
    tex: TEX.stone("#231f2e", "rgba(8,7,12,0.9)"), groundColor: 0xa9a4c0,
    stars: 200, hemi: [0xa9b0ea, 0x0a0912, 0.55], sun: [0xc6ccff, 0.3, 10, 40, 10] });
  const g = b.group, updaters = b.updaters;
  const HX = 15, HZ = 30;
  const glass = TEX.glass();

  for (const side of [-1, 1]) {
    const wall = mesh(GEO.plane, lam(0x151221), side * (HX - 0.5), 10, 0, HZ * 2, 20);
    wall.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(wall);
    for (let i = -2; i <= 2; i++) {
      const win = mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.75, fog: false, side: THREE.DoubleSide }),
        side * (HX - 1), 8, i * 9, 4.2, 9);
      win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(win);
      const pool = sprite(glowTexture(), 0xa8a6ec, 0.1, 8);
      pool.position.set(side * (HX - 5), 0.1, i * 9);
      pool.rotation.x = -Math.PI / 2;
      g.add(pool);
    }
  }
  g.add(mesh(GEO.plane, lam(0x151221), 0, 10, -HZ + 0.5, HX * 2, 20));
  const rose = mesh(GEO.circle, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.9, fog: false }), 0, 12, -HZ + 1.2, 5.4, 5.4);
  g.add(rose);
  const roseGlow = sprite(glowTexture(), 0xc0b4ff, 0.35, 24);
  roseGlow.position.set(0, 12, -HZ + 2);
  g.add(roseGlow);

  for (let i = 0; i < 7; i++) {
    for (const side of [-1, 1]) {
      const z = 12 - i * 5;
      g.add(mesh(GEO.box, lam(0x3b2c1f), side * 7, 0.85, z, 6.4, 0.24, 1.1));
      g.add(mesh(GEO.box, lam(0x2b1f16), side * 7, 1.5, z - 0.45, 6.4, 1.4, 0.16));
    }
  }
  g.add(mesh(GEO.box, lam(0x4a3626), 0, 1, -HZ + 7, 7, 2, 1.6));
  const altarLight = new THREE.PointLight(0xffbe86, 9, 30, 2);
  altarLight.position.set(0, 3.2, -HZ + 7);
  g.add(altarLight);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const x = -2.4 + i * 1.2;
    g.add(mesh(GEO.cyl, lam(0xf3e6cc), x, 2.4, -HZ + 7, 0.12, 1.1, 0.12));
    const flame = sprite(glowTexture(), 0xffd9a8, 0.9, 0.9);
    flame.position.set(x, 3.1, -HZ + 7);
    g.add(flame); flames.push(flame);
  }
  updaters.push((t) => {
    const f = 0.8 + 0.2 * Math.sin(t * 4.2) * Math.sin(t * 1.3);
    altarLight.intensity = 6 + f * 4;
    for (const fl of flames) fl.material.opacity = 0.55 + f * 0.4;
  });

  const rings = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.05, 40),
      new THREE.MeshBasicMaterial({ color: 0xbfc6ff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.05, 4);
    g.add(ring); rings.push(ring);
  }
  updaters.push((t) => {
    rings.forEach((r, i) => {
      const ph = (t * 0.07 + i * 0.25) % 1;
      const s = 1 + ph * 24;
      r.scale.set(s, s, s);
      r.material.opacity = 0.14 * (1 - ph);
    });
  });
  const motes = fireflies(90, 13, 12, 0xdcdcff, 0.13);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 13));

  return { group: g, updaters, colliders: [], boxes: [], radius: 26, spawn: new THREE.Vector3(0, 0, 21),
    clamp: (v) => { v.x = clamp(v.x, -HX + 3, HX - 3); v.z = clamp(v.z, -HZ + 5, HZ - 4); } };
}

function buildAncient() {
  const b = base({ radius: 80, sky: ["#0a0712", "#1a1424", "#0a0810"], tex: TEX.stone("#2a2530", "rgba(12,10,16,0.9)"),
    groundColor: 0x9a95a8, stars: 380, hemi: [0xc2b8e0, 0x100c14, 0.55], sun: [0xd9c9ff, 0.3, 20, 45, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 80;

  // raked gravel court
  const court = mesh(GEO.circle, new THREE.MeshLambertMaterial({ map: TEX.gravel(), color: 0xb0aab8 }), 0, 0.05, 0, 18, 1, 18);
  court.rotation.x = -Math.PI / 2;
  g.add(court);

  const hall = building({ x: 0, z: -30, w: 26, d: 18, h: 11, wall: 0x6a6258, trim: 0x3a3630, roof: "pagoda", roofColor: 0x241f1a,
    doorW: 5, doorH: 6, floorColor: 0x3a3630, windows: 3, windowGlow: 0xffcf9a, innerColor: 0xffc07a, innerPower: 14,
    furnish: (grp, s) => {
      grp.add(mesh(GEO.box, lam(0x4a443c), 0, 1.1, -s.d / 2 + 3, 8, 1.8, 2));
      grp.add(mesh(GEO.cyl, lam(0xb8a070), 0, 3.2, -s.d / 2 + 3, 1.4, 2.6, 1.4));
      grp.add(mesh(GEO.sph, lam(0xcbb488), 0, 5.0, -s.d / 2 + 3, 0.8, 0.9, 0.8));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 6.5, z = Math.sin(a) * 6.5;
        grp.add(mesh(GEO.cyl, lam(0x8a6a4a), x, 3.2, z, 0.5, 6.4, 0.5));
        grp.add(mesh(GEO.box, lam(0x4a443c), x, 0.3, z, 1.3, 0.5, 1.3));
      }
    } });
  g.add(hall.group);

  torii(g, 0, 14, 0, 0x8a3a2a);
  torii(g, 0, 26, 0, 0x8a3a2a);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sl = stoneLantern(g, Math.cos(a) * 22, Math.sin(a) * 22, 0xffc987);
    updaters.push((t) => { sl.flame.material.opacity = 0.55 + 0.3 * Math.sin(t * 2.4 + a); });
  }
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(28, R - 6);
    if (Math.random() > 0.4) pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(9, 16));
    else tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a4232, h: rand(7, 11) });
  }
  const motes = fireflies(90, 40, 12, 0xffd9a0, 0.15);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 40));

  return { group: g, updaters, colliders: hall.colliders, boxes: [hall.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 30),
    clamp: circleClamp(R - 8) };
}

function buildChurch() {
  const b = base({ radius: 70, sky: ["#070812", "#141a30", "#0a0d16"], tex: TEX.grass(), groundColor: 0x8fa07a,
    stars: 260, hemi: [0xa9b6e0, 0x10140e, 0.6], sun: [0xcdd8ff, 0.4, -30, 50, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 70;
  const glass = TEX.glass();

  const churchB = building({ x: 0, z: -22, w: 18, d: 30, h: 10, wall: 0x8a7f70, trim: 0x5a5040, roof: "gable", roofColor: 0x33302c,
    roofRise: 4, doorW: 4.2, doorH: 5.4, floorTex: TEX.stone("#3a3440", "rgba(12,10,14,0.85)"), floorColor: 0xbfb4c0,
    windowTex: glass, windows: 4, innerColor: 0xffd0a0, innerPower: 14,
    furnish: (grp, s) => {
      for (let i = 0; i < 8; i++) {
        const z = s.d / 2 - 5 - i * 2.6;
        for (const side of [-1, 1]) {
          grp.add(mesh(GEO.box, lam(0x4a3a2a), side * 3.6, 0.55, z, 4.4, 0.16, 0.7));
          grp.add(mesh(GEO.box, lam(0x3a2c1e), side * 3.6, 1.05, z - 0.32, 4.4, 0.9, 0.14));
        }
      }
      grp.add(mesh(GEO.box, lam(0x6a5a4a), 0, 0.9, -s.d / 2 + 3, 6, 1.6, 1.4));   // altar
      grp.add(mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: glass, transparent: true, opacity: 0.9, fog: false }),
        0, 6.2, -s.d / 2 + 0.4, 6, 5));
      for (const sx of [-2, 2]) {
        grp.add(mesh(GEO.cyl, lam(0xf3e6cc), sx, 2.3, -s.d / 2 + 3, 0.12, 1.2, 0.12));
        const fl = sprite(glowTexture(), 0xffd9a8, 0.9, 0.9);
        fl.position.set(sx, 3.1, -s.d / 2 + 3);
        grp.add(fl);
      }
    } });
  g.add(churchB.group);

  // steeple
  const steeple = new THREE.Group();
  steeple.position.set(0, 14, -22 + 8);
  steeple.add(mesh(GEO.box, lam(0x8a7f70), 0, 0, 0, 5, 4, 5));
  steeple.add(mesh(new THREE.ConeGeometry(3.4, 6, 4), lam(0x33302c), 0, 5, 0));
  g.add(steeple);

  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(28, R - 8);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2c4a33, h: rand(6, 10) });
  }
  for (let i = 0; i < 6; i++) {
    const l = lantern(g, -10 + i * 4, 12, 0xffd0a0, 3.2, 4.5);
    updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 2 + i); });
  }
  bench(g, 8, 8, 0.4);
  bench(g, -8, 8, -0.4);

  const motes = fireflies(70, 30, 10, 0xffe3c0, 0.14);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 30));

  return { group: g, updaters, colliders: churchB.colliders, boxes: [churchB.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 16),
    clamp: circleClamp(R - 8) };
}

function buildForest() {
  const b = base({ radius: 88, sky: ["#061410", "#12301f", "#04100b"], tex: TEX.grass(), groundColor: 0x8fae86,
    stars: 180, hemi: [0xa8d8b0, 0x0d1a10, 0.6], sun: [0xd6f0c8, 0.4, 30, 60, 10] });
  const g = b.group, updaters = b.updaters;
  const R = 88;

  // the open lecture hall: a low stage and long curved benches under a wide roof
  const pav = pavilion(g, 0, -16, 13, 0x20301f, 0x4a3a28);
  g.add(mesh(GEO.box, lam(0x5a4630), 0, 1.35, -16, 10, 1.5, 6));           // stage
  g.add(mesh(GEO.box, lam(0x2a3a28), 0, 2.3, -19, 10, 0.3, 0.4));          // backdrop
  for (let i = 0; i < 6; i++) {
    const z = -10 + i * 4.2;
    g.add(mesh(GEO.box, lam(0x5a4630), 0, 0.65, z, 12 - i * 0.4, 0.3, 1.1));
    g.add(mesh(GEO.box, lam(0x4a3a28), 0, 0.3, z, 12 - i * 0.4, 0.7, 0.9));
  }
  const bulbs = stringLights(g, new THREE.Vector3(-9, 7, -8), new THREE.Vector3(9, 7, -8), 9, 0xffe0a8);
  const bulbs2 = stringLights(g, new THREE.Vector3(-9, 7, -8), new THREE.Vector3(-9, 6, 2), 6, 0xffe0a8);
  const bulbs3 = stringLights(g, new THREE.Vector3(9, 7, -8), new THREE.Vector3(9, 6, 2), 6, 0xffe0a8);
  const allBulbs = bulbs.concat(bulbs2, bulbs3);
  updaters.push((t) => {
    for (const b2 of allBulbs) b2.b.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(t * 1.4 + b2.ph));
  });

  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(26, R - 4);
    if (i % 3 === 0) pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(10, 18));
    else tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: i % 2 ? 0x2f5535 : 0x385f3a, h: rand(7, 13) });
  }
  const motes = fireflies(110, 40, 12, 0xd8ffb0, 0.16);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 40));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 8, spawn: new THREE.Vector3(0, 0, 16),
    clamp: circleClamp(R - 8) };
}

function buildPlayground() {
  const b = base({ radius: 72, sky: ["#0a0a1c", "#2a2040", "#1a1424"], tex: TEX.sand(), groundColor: 0xc0a482,
    stars: 220, hemi: [0xffc8a0, 0x241a20, 0.6], sun: [0xffb080, 0.4, -40, 30, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 72;

  swingSet(g, -10, -6, 0.3);
  slide(g, 8, -10, -0.4);
  seesaw(g, 0, 2, 0.2);
  // sandbox
  g.add(mesh(GEO.box, lam(0x8a6a4a), 4, 0.15, 8, 9, 0.3, 9));
  g.add(mesh(GEO.box, lam(0xd8c090), 4, 0.26, 8, 8.2, 0.2, 8.2));
  // benches and lamps around the edge
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    bench(g, Math.cos(a) * 20, Math.sin(a) * 20, -a);
    const l = lantern(g, Math.cos(a + 0.3) * 22, Math.sin(a + 0.3) * 22, 0xffc090, 3.6, 5);
    updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 1.6 + i); });
  }
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(30, R - 6);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a4a38, h: rand(6, 10) });
  }
  const motes = fireflies(80, 30, 9, 0xffe0a0, 0.16);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 30));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 8, spawn: new THREE.Vector3(0, 0, 16),
    clamp: circleClamp(R - 8) };
}

function buildMeadow() {
  const b = base({ radius: 96, sky: ["#07101a", "#1b2c40", "#0b141c"], tex: TEX.grass(), groundColor: 0x8aa87c,
    stars: 520, hemi: [0xa8c8e8, 0x101a12, 0.6], sun: [0xd0e0ff, 0.35, 30, 55, -20] });
  const g = b.group, updaters = b.updaters;
  const R = 96;

  tree(g, -12, -14, { leaf: 0x2f4a35, h: 12, spread: 1.4 });
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(30, R - 8);
    rocks(g, 1, 1, 0x4a4a44);
    g.add(mesh(GEO.sph, lam(0x4a4a44), Math.cos(a) * r, rand(0.3, 0.8), Math.sin(a) * r, rand(0.6, 1.6), rand(0.4, 0.9), rand(0.6, 1.6)));
  }
  // a few benches and a ring of small lights on the open lot
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.7;
    bench(g, Math.cos(a) * 18, Math.sin(a) * 18, -a);
  }
  const posts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = 30;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    g.add(mesh(GEO.cyl, lam(0x2a2622), x, 1.6, z, 0.1, 3.2, 0.1));
    posts.push(new THREE.Vector3(x, 3.2, z));
  }
  for (let i = 0; i < posts.length; i++) {
    stringLights(g, posts[i], posts[(i + 1) % posts.length], 6, 0xffd9a0);
  }
  // tall grass patches
  for (let i = 0; i < 220; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(8, R - 4);
    g.add(mesh(GEO.cone, lam(0x4a6a3a), Math.cos(a) * r, 0.4, Math.sin(a) * r, 0.08, 0.8, 0.08));
  }
  const motes = fireflies(140, 50, 10, 0xd8ffb8, 0.17);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 50));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 8, spawn: new THREE.Vector3(0, 0, 14),
    clamp: circleClamp(R - 8) };
}

function buildSchool() {
  const b = base({ radius: 74, sky: ["#080b14", "#182236", "#0a0e14"], tex: TEX.gravel(), groundColor: 0x9aa2a8,
    stars: 200, hemi: [0xb8c8e0, 0x10141a, 0.6], sun: [0xd0dcff, 0.35, 25, 50, 25] });
  const g = b.group, updaters = b.updaters;
  const R = 74;

  const schoolB = building({ x: 0, z: -24, w: 34, d: 22, h: 10, wall: 0x8a8578, trim: 0x5a5648, roof: "flat", roofColor: 0x3a3a36,
    doorW: 5, doorH: 5.4, floorTex: TEX.plank(), floorColor: 0x9aa4ac, windows: 5, windowGlow: 0xffe0b0,
    innerColor: 0xfff0d0, innerPower: 14,
    furnish: (grp, s) => {
      // blackboard
      grp.add(mesh(GEO.plane, lam(0x1a2a22), 0, 4.2, -s.d / 2 + 0.35, 14, 4));
      grp.add(mesh(GEO.box, lam(0x6a5a40), 0, 4.3, -s.d / 2 + 0.32, 14.6, 4.4, 0.12));
      grp.add(mesh(GEO.box, lam(0x6a5a40), 0, 6.6, -s.d / 2 + 0.35, 14.6, 0.3, 0.3));
      // desks in rows
      for (let r2 = 0; r2 < 4; r2++) for (let c2 = 0; c2 < 5; c2++) {
        const x = -8 + c2 * 4, z = -3 + r2 * 4;
        grp.add(mesh(GEO.box, lam(0x8a6a4a), x, 1.1, z, 2, 0.12, 1.2));
        grp.add(mesh(GEO.box, lam(0x3a3a36), x, 0.55, z, 0.16, 1.1, 1.0));
        grp.add(mesh(GEO.box, lam(0x3a5a6a), x, 1.6, z + 0.8, 0.9, 0.8, 0.1));
      }
      // teacher's desk
      grp.add(mesh(GEO.box, lam(0x6a5a40), 0, 1.1, -s.d / 2 + 3.4, 5, 1.3, 1.6));
    } });
  g.add(schoolB.group);

  // a courtyard with trees and a clock post
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(28, R - 8);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x33543a, h: rand(7, 11) });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    bench(g, Math.cos(a) * 20, Math.sin(a) * 20, -a, 0x5a4a3a);
  }
  const l = lantern(g, 14, 8, 0xffe0b0, 4.2, 6);
  updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8); });

  const motes = fireflies(70, 34, 10, 0xffe6c0, 0.13);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 34));

  return { group: g, updaters, colliders: schoolB.colliders, boxes: [schoolB.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 14),
    clamp: circleClamp(R - 8) };
}

function buildLibrary() {
  const b = base({ radius: 58, sky: ["#0a0709", "#1a1210", "#0a0808"], tex: TEX.stone("#2a2018", "rgba(10,8,6,0.9)"),
    groundColor: 0xb0a08a, hemi: [0xffd8b0, 0x120e0a, 0.55], sun: [0xffd0a0, 0.25, 20, 40, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 58;
  const books = TEX.books();

  const lib = building({ x: 0, z: -18, w: 26, d: 20, h: 9, wall: 0x5a4230, trim: 0x3a2a1e, roof: "flat", roofColor: 0x2a1e16,
    doorW: 4, doorH: 4.6, floorTex: TEX.wood(), floorColor: 0xc0a080, windows: 2, windowGlow: 0xffd8a0,
    innerColor: 0xffc890, innerPower: 16,
    furnish: (grp, s) => {
      // shelves along three walls
      const shelfMat = new THREE.MeshLambertMaterial({ map: books });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const shelf = mesh(GEO.box, shelfMat, side * (s.w / 2 - 1.2), 1.6 + i * 2.0, -2, 0.5, 1.7, s.d - 6);
          grp.add(shelf);
        }
      }
      for (let i = 0; i < 3; i++) {
        grp.add(mesh(GEO.box, shelfMat, 0, 1.6 + i * 2.0, -s.d / 2 + 1.0, s.w - 6, 1.7, 0.5));
      }
      // reading tables with green lamps
      for (const [x, z] of [[-5, 4], [5, 4], [0, -2]]) {
        grp.add(mesh(GEO.box, lam(0x4a3020), x, 1.0, z, 4.4, 0.16, 2.2));
        grp.add(mesh(GEO.box, lam(0x3a2418), x, 0.5, z, 0.3, 1.0, 1.8));
        grp.add(mesh(GEO.cyl, lam(0x2a3a2a), x, 1.35, z, 0.08, 0.7, 0.08));
        const shade = mesh(new THREE.ConeGeometry(0.5, 0.5, 8), lam(0x2a5a3a), x, 1.75, z);
        grp.add(shade);
        const l2 = new THREE.PointLight(0x9fe0a0, 5, 9, 2);
        l2.position.set(x, 1.6, z);
        grp.add(l2);
      }
      grp.add(mesh(GEO.plane, lam(0x5a3020), 0, 0.06, 0, s.w - 6, s.d - 6)).rotation.x = -Math.PI / 2;
    } });
  g.add(lib.group);

  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(24, R - 8);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a3a2a, h: rand(6, 9) });
  }
  for (let i = 0; i < 4; i++) {
    const l = lantern(g, -12 + i * 8, 10, 0xffc890, 3.2, 4);
    updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.1 * Math.sin(t * 2 + i); });
  }
  const motes = fireflies(60, 24, 8, 0xffe0b0, 0.12);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 24));

  return { group: g, updaters, colliders: lib.colliders, boxes: [lib.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 16),
    clamp: circleClamp(R - 8) };
}

function buildLake() {
  const b = base({ radius: 90, sky: ["#060d18", "#132436", "#0a1420"], tex: TEX.grass(), groundColor: 0x7f9a80,
    stars: 560, hemi: [0xa8c8e8, 0x0e1a16, 0.6], sun: [0xcfe0ff, 0.35, -30, 45, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 90;

  // the lake itself
  waterDisc(g, 0, -34, 62, 40, 0x122a3e, 0.95);

  // pier
  const pierTex = TEX.plank();
  for (let i = 0; i < 12; i++) {
    const z = 6 - i * 3;
    g.add(mesh(GEO.box, new THREE.MeshLambertMaterial({ map: pierTex, color: 0xb0a08a }), 0, 0.35, z, 6, 0.18, 2.9));
    for (const sx of [-2.6, 2.6]) g.add(mesh(GEO.cyl, lam(0x4a3a28), sx, 0.1, z, 0.18, 2.2, 0.18));
  }
  // moored rowboat
  const boat = new THREE.Group();
  boat.position.set(6, 0.1, -12);
  boat.add(mesh(GEO.cyl, lam(0x5a4630), 0, 0.2, 0, 1.4, 0.7, 3.2));
  boat.add(mesh(GEO.box, lam(0x4a3626), 0, 0.4, 0, 2.4, 0.12, 1.2));
  g.add(boat);
  updaters.push((t) => { boat.position.y = 0.1 + Math.sin(t * 0.8) * 0.08; boat.rotation.z = Math.sin(t * 0.6) * 0.03; });

  for (let i = 0; i < 8; i++) {
    const l = lantern(g, -3 + i * 1.0, -6 - i * 3, 0xffcf9a, 2.2, 3.5);
    updaters.push((t) => { l.halo.material.opacity = 0.45 + 0.15 * Math.sin(t * 2 + i); });
  }
  reeds(g, 90, 0, -2, 14);
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(30, R - 8);
    if (Math.sin(a) > -0.2) tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2c4a38, h: rand(7, 12) });
  }
  bench(g, -10, 4, 1.2, 0x5a4a34);
  bench(g, 10, 4, -1.2, 0x5a4a34);
  const motes = fireflies(80, 40, 9, 0xd0e8ff, 0.14);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 40));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 8, spawn: new THREE.Vector3(0, 0, 12),
    clamp: circleClamp(R - 8) };
}

function buildBamboo() {
  const b = base({ radius: 80, sky: ["#04100a", "#0e2416", "#04100a"], tex: TEX.grass(), groundColor: 0x7a9a6a,
    hemi: [0xb8e0a8, 0x08140a, 0.6], sun: [0xd8f0c0, 0.35, 20, 55, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 80;

  for (let i = 0; i < 150; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(10, R - 4);
    bamboo(g, Math.cos(a) * r, Math.sin(a) * r, rand(9, 16));
  }
  // stone path to a small shrine
  for (let i = 0; i < 14; i++) {
    g.add(mesh(GEO.cyl, lam(0x8a8a80), rand(-0.4, 0.4), 0.06, 10 - i * 2.6, rand(0.7, 1.1), 0.12, rand(0.7, 1.1)));
  }
  const shrine = building({ x: 0, z: -22, w: 8, d: 8, h: 5, wall: 0x5a4432, trim: 0x3a2a1e, roof: "pagoda", roofColor: 0x241a12,
    doorW: 3, doorH: 3.4, floorColor: 0x3a2c1e, windows: 0, innerColor: 0xffc07a, innerPower: 8,
    furnish: (grp, s) => {
      grp.add(mesh(GEO.box, lam(0x4a3a28), 0, 0.9, -s.d / 2 + 2, 3, 1.2, 1.2));
      grp.add(mesh(GEO.cyl, lam(0xc0a878), 0, 2.2, -s.d / 2 + 2, 0.7, 1.6, 0.7));
    } });
  g.add(shrine.group);
  for (let i = 0; i < 4; i++) {
    const sl = stoneLantern(g, -3 + i * 2, -14, 0xffd8a0);
    updaters.push((t) => { sl.flame.material.opacity = 0.5 + 0.3 * Math.sin(t * 2.2 + i); });
  }
  const motes = fireflies(90, 34, 12, 0xd8ffb0, 0.15);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 34));
  const leaves = falling(220, 45, 22, 0x8fb06a, 0.22, { speed: 1.2, sway: 1.4 });
  g.add(leaves);
  updaters.push((t, dt) => animateFalling(leaves, t, dt));

  return { group: g, updaters, colliders: shrine.colliders, boxes: [shrine.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 14),
    clamp: circleClamp(R - 8) };
}

function buildSnow() {
  const b = base({ radius: 88, sky: ["#0a1220", "#1e2c44", "#16202e"], tex: TEX.snow(), groundColor: 0xdfe8f2,
    stars: 300, hemi: [0xc8d8f0, 0x1a2028, 0.75], sun: [0xdce8ff, 0.35, -20, 45, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 88;
  mountains(g, 9, R + 40, 60, 0x2a3648);

  const cabin = building({ x: 2, z: -24, w: 16, d: 14, h: 7.5, wall: 0x6a4a34, trim: 0x4a3020, roof: "gable", roofColor: 0x8a9098,
    roofRise: 3.4, doorW: 3.4, doorH: 4.2, floorTex: TEX.wood(), floorColor: 0xd0b090, windows: 2, windowGlow: 0xffd0a0,
    innerColor: 0xffb070, innerPower: 16,
    furnish: (grp, s) => {
      // fireplace on the back wall
      grp.add(mesh(GEO.box, lam(0x5a5a5a), -s.w / 2 + 3.4, 1.8, -s.d / 2 + 0.7, 3.4, 3.4, 0.8));
      grp.add(mesh(GEO.box, lam(0x1a1410), -s.w / 2 + 3.4, 1.5, -s.d / 2 + 1.0, 2.2, 2.0, 0.3));
      const fire = sprite(glowTexture(), 0xffa050, 0.9, 3);
      fire.position.set(-s.w / 2 + 3.4, 1.6, -s.d / 2 + 1.4);
      grp.add(fire);
      const fl = new THREE.PointLight(0xff9a50, 14, 20, 2);
      fl.position.set(-s.w / 2 + 3.4, 2.2, -s.d / 2 + 2);
      grp.add(fl);
      grp.userData.fire = { fire, fl };
      // bed and rug
      grp.add(mesh(GEO.box, lam(0x7a5a4a), s.w / 2 - 3.2, 0.7, -s.d / 2 + 3, 4.4, 1.0, 5));
      grp.add(mesh(GEO.box, lam(0xe8e0d8), s.w / 2 - 3.2, 1.3, -s.d / 2 + 2, 3.4, 0.4, 2));
      grp.add(mesh(GEO.plane, lam(0x6a3040), 0, 0.07, 1, 7, 5)).rotation.x = -Math.PI / 2;
      grp.add(mesh(GEO.box, lam(0x4a3020), 0, 0.6, 2, 3.4, 0.5, 2.4));  // low table
    } });
  g.add(cabin.group);
  const fireNode = cabin.group.userData && cabin.group.userData.fire;

  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(24, R - 4);
    pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(8, 16));
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    const l = lantern(g, Math.cos(a) * 18, Math.sin(a) * 18, 0xffd0a0, 3.4, 5);
    updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 1.8 + i); });
  }
  const snowPts = falling(1400, 70, 34, 0xffffff, 0.18, { speed: 3.2, opacity: 0.85, sway: 0.5 });
  g.add(snowPts);
  updaters.push((t, dt) => animateFalling(snowPts, t, dt));
  if (fireNode) {
    updaters.push((t) => {
      const f = 0.75 + 0.25 * Math.sin(t * 4.6) * Math.sin(t * 1.9);
      fireNode.fl.intensity = 10 + f * 6;
      fireNode.fire.material.opacity = 0.6 + f * 0.35;
    });
  }

  return { group: g, updaters, colliders: cabin.colliders, boxes: [cabin.box], radius: R - 8, spawn: new THREE.Vector3(2, 0, 12),
    clamp: circleClamp(R - 8) };
}

function buildObservatory() {
  const b = base({ radius: 76, sky: ["#02040c", "#0a1230", "#03060e"], tex: TEX.grass(), groundColor: 0x6a7a70,
    stars: 900, starRadius: 360, hemi: [0x8fa8e8, 0x080c14, 0.55], sun: [0xb8c8ff, 0.25, 20, 60, 30] });
  const g = b.group, updaters = b.updaters;
  const R = 76;

  // hilltop
  g.add(mesh(GEO.cyl, lam(0x3a4438), 0, -3, 0, 34, 6.4, 34));

  const dome = building({ x: 0, z: -14, w: 16, d: 16, h: 6, wall: 0x5a6270, trim: 0x3a4048, roof: "dome", roofColor: 0x454e5c,
    doorW: 3.6, doorH: 4.2, floorColor: 0x3a4048, windows: 0, innerColor: 0x9fb8ff, innerPower: 8,
    furnish: (grp, s) => {
      // telescope
      grp.add(mesh(GEO.cyl, lam(0x2a2e36), 0, 0.6, 0, 1.4, 1.2, 1.4));
      const tube = mesh(GEO.cyl, lam(0x8890a0), 0, 2.4, 0, 0.5, 5.2, 0.5);
      tube.rotation.x = -0.7;
      grp.add(tube);
      grp.add(mesh(GEO.sph, lam(0xd0e0ff), 0, 4.4, 1.6, 0.55, 0.55, 0.55));
      // star map on the ceiling
      const map = fireflies(90, 6, 5.4, 0xbcd0ff, 0.1);
      grp.add(map);
      // a bench and a chart table
      grp.add(mesh(GEO.box, lam(0x3a3028), -4, 0.6, 3, 4, 0.3, 1.2));
      grp.add(mesh(GEO.box, lam(0x5a4a3a), 4.4, 1.0, 2.4, 2.4, 0.2, 1.6));
    } });
  g.add(dome.group);
  // open the dome: a slit of sky above
  const slit = new THREE.Mesh(new THREE.RingGeometry(0, 2.4, 24, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x0a1230, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  slit.rotation.x = -Math.PI / 2;
  slit.position.set(0, 6.2, -14);
  g.add(slit);

  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(26, R - 8);
    pine(g, Math.cos(a) * r, Math.sin(a) * r, rand(7, 12));
  }
  for (let i = 0; i < 4; i++) {
    const sl = stoneLantern(g, -8 + i * 5, 8, 0xbcd0ff);
    updaters.push((t) => { sl.flame.material.opacity = 0.5 + 0.25 * Math.sin(t * 2); });
  }
  const motes = fireflies(150, 40, 12, 0xc8d8ff, 0.15);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 40));
  // a slow shooting star every so often
  const meteor = sprite(glowTexture(), 0xffffff, 0, 8);
  g.add(meteor);
  let nextMeteor = 8;
  updaters.push((t) => {
    if (t > nextMeteor) { nextMeteor = t + rand(12, 26); meteor.userData.t0 = t; }
    if (meteor.userData.t0) {
      const k = t - meteor.userData.t0;
      if (k < 2.2) {
        meteor.position.set(-120 + k * 90, 130 - k * 26, -180);
        meteor.material.opacity = Math.max(0, 0.8 - k * 0.36);
      } else meteor.material.opacity = 0;
    }
  });

  return { group: g, updaters, colliders: dome.colliders, boxes: [dome.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 12),
    clamp: circleClamp(R - 8) };
}

function buildCliff() {
  const b = base({ radius: 82, sky: ["#061018", "#1a3048", "#0a1824"], tex: TEX.grass(), groundColor: 0x8aa888,
    stars: 380, hemi: [0xa8c8e8, 0x0e1a1a, 0.6], sun: [0xd0e0ff, 0.35, -40, 40, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 82;

  // the sea, far below and out
  waterDisc(g, 0, -90, 170, 90, 0x0c2438, 0.96);
  // cliff edge: a long low wall of rock with a gap for the path
  for (let i = 0; i < 26; i++) {
    const x = -76 + i * 6.2;
    const h = rand(2.4, 5.6);
    g.add(mesh(GEO.sph, lam(0x3a4038), x, -h * 0.1, 44 + rand(-2, 2), rand(3.4, 5.2), h, rand(3, 5)));
  }
  const path = mesh(GEO.plane, lam(0x8a8070), 0, 0.08, 40, 6, 26);
  path.rotation.x = -Math.PI / 2;
  g.add(path);

  // lighthouse with an open base you can stand in
  const lh = building({ x: 26, z: 12, w: 9, d: 9, h: 7, wall: 0xb0aca0, trim: 0x7a7668, roof: "flat", roofColor: 0x5a5648,
    doorW: 3, doorH: 3.6, floorColor: 0x4a4a44, windows: 0, innerColor: 0xfff0c0, innerPower: 10,
    furnish: (grp) => {
      grp.add(mesh(GEO.cyl, lam(0x2a2e30), 0, 1.2, -2.6, 1.2, 2.4, 1.2));
      grp.add(mesh(GEO.box, lam(0x3a3028), 2.4, 0.9, 1.6, 2, 1.8, 1.4));
    } });
  g.add(lh.group);
  const tower = new THREE.Group();
  tower.position.set(26, 7, 12);
  tower.add(mesh(GEO.cyl, lam(0xb0aca0), 0, 2.2, 0, 1.9, 4.4, 1.9));
  const lamp = sprite(glowTexture(), 0xfff0b0, 0.95, 6);
  lamp.position.set(0, 4.8, 0);
  tower.add(lamp);
  tower.add(mesh(new THREE.ConeGeometry(2.4, 2, 8), lam(0x5a5648), 0, 6, 0));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 40, 10, 1, true), glow(0xfff0b0, 0.05));
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 4.8, 0);
  tower.add(beam);
  g.add(tower);
  updaters.push((t) => { beam.rotation.y = t * 0.5; lamp.material.opacity = 0.7 + 0.3 * Math.sin(t * 2.2); });

  for (let i = 0; i < 14; i++) {
    const a = rand(-1.6, 1.6), r = rand(30, R - 10);
    tree(g, Math.cos(a) * r, Math.sin(a) * r - 4, { leaf: 0x2c4a38, h: rand(6, 9) });
  }
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(6, 34);
    g.add(mesh(GEO.cone, lam(0x4a6a3a), Math.cos(a) * r, 0.4, Math.sin(a) * r + 6, 0.08, 0.7, 0.08));
  }
  bench(g, -8, 26, 0.2, 0x5a4a34);
  const motes = fireflies(70, 40, 10, 0xd8e8ff, 0.14);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 40));

  return { group: g, updaters, colliders: lh.colliders, boxes: [lh.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 22),
    clamp: (v) => {
      const d = Math.hypot(v.x, v.z);
      const m = R - 8;
      if (d > m) { v.x *= m / d; v.z *= m / d; }
      v.z = Math.min(v.z, 40);
    } };
}

function buildRooftop() {
  const b = base({ radius: 46, groundRect: [44, 44], sky: ["#070910", "#1a1c2e", "#0a0a12"],
    tex: TEX.stone("#2a2a30", "rgba(10,10,12,0.9)"), groundColor: 0x9a9aa4,
    stars: 260, hemi: [0x9fa8d8, 0x12121a, 0.6], sun: [0xc0c8ff, 0.3, 20, 45, 20] });
  const g = b.group, updaters = b.updaters;
  const HX = 21, HZ = 21;

  // parapet
  for (const [x, z, w, d] of [[0, -HZ, 44, 0.6], [0, HZ, 44, 0.6], [-HX, 0, 0.6, 44], [HX, 0, 0.6, 44]]) {
    g.add(mesh(GEO.box, lam(0x4a4a52), x, 0.6, z, w, 1.2, d));
  }
  // the city beyond
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(45, 130);
    const h = rand(12, 60);
    g.add(mesh(GEO.box, lam(0x14161e), Math.cos(a) * r, h / 2 - 8, Math.sin(a) * r, rand(6, 14), h, rand(6, 14)));
  }
  // planters and a pergola
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * 13, z = Math.sin(a) * 13;
    g.add(mesh(GEO.box, lam(0x4a4a3a), x, 0.6, z, 3.4, 1.2, 3.4));
    g.add(mesh(GEO.sph, lam(0x3a6a44), x, 1.7, z, 1.6, 1.0, 1.6));
    g.add(mesh(GEO.cone, lam(0x4a7a4e), x + 0.4, 2.4, z - 0.2, 0.3, 1.2, 0.3));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    g.add(mesh(GEO.cyl, lam(0x4a3a2a), Math.cos(a) * 6.5, 2.4, Math.sin(a) * 6.5, 0.16, 4.8, 0.16));
  }
  g.add(mesh(GEO.box, lam(0x3a2c20), 0, 4.9, 0, 14, 0.24, 14));
  const bulbs = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    bulbs.push(...stringLights(g, new THREE.Vector3(Math.cos(a) * 6.5, 4.4, Math.sin(a) * 6.5),
      new THREE.Vector3(Math.cos(a + 1.57) * 6.5, 4.4, Math.sin(a + 1.57) * 6.5), 5, 0xffd9a0));
  }
  updaters.push((t) => { for (const b2 of bulbs) b2.b.material.opacity = 0.6 + 0.35 * Math.abs(Math.sin(t * 1.2 + b2.ph)); });
  bench(g, -14, 8, 0.6, 0x5a4a3a);
  bench(g, 14, -8, -2.4, 0x5a4a3a);
  const motes = fireflies(50, 18, 8, 0xffe0b0, 0.12);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 18));

  return { group: g, updaters, colliders: [], boxes: [], radius: 20, spawn: new THREE.Vector3(0, 0, 14),
    clamp: (v) => { v.x = clamp(v.x, -HX + 3, HX - 3); v.z = clamp(v.z, -HZ + 3, HZ - 3); } };
}

function buildCherry() {
  const b = base({ radius: 84, sky: ["#0d0a18", "#2a2036", "#140f1c"], tex: TEX.grass(), groundColor: 0x9aa888,
    stars: 300, hemi: [0xffc8d8, 0x1a1420, 0.65], sun: [0xffd0e0, 0.35, -20, 45, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 84;

  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(12, R - 8);
    cherry(g, Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 0xf3b8cd : 0xf7cfe0);
  }
  // a stone path and benches
  const path = mesh(GEO.plane, lam(0x5c5058), 0, 0.06, 10, 6, 40);
  path.rotation.x = -Math.PI / 2;
  g.add(path);
  bench(g, -6, 12, 0.1, 0x5a4234);
  bench(g, 7, 0, 3.1, 0x5a4234);
  for (let i = 0; i < 3; i++) {
    const x = -13 + i * 13;
    g.add(mesh(GEO.cyl, lam(0x3a3028), x, 1.8, -16, 0.1, 3.6, 0.1));
    const chime = mesh(GEO.cyl, lam(0xd8c8a0), x, 3.4, -16, 0.28, 0.5, 0.28);
    g.add(chime);
    const c = chime;
    updaters.push((t) => { c.rotation.z = Math.sin(t * 1.6 + x) * 0.14; });
  }
  for (let i = 0; i < 5; i++) {
    const l = lantern(g, -12 + i * 6, 20, 0xffd0c0, 3.0, 4);
    updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8 + i); });
  }
  const petals = falling(500, 46, 26, 0xf6c6d8, 0.24, { speed: 1.5, opacity: 0.85, sway: 1.8, round: true });
  g.add(petals);
  updaters.push((t, dt) => animateFalling(petals, t, dt));
  const motes = fireflies(80, 40, 10, 0xffe0e8, 0.14);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 40));

  return { group: g, updaters, colliders: [], boxes: [], radius: R - 8, spawn: new THREE.Vector3(0, 0, 18),
    clamp: circleClamp(R - 8) };
}

function buildCafe() {
  const b = base({ radius: 66, sky: ["#0a0a12", "#1c2230", "#0e1218"], tex: TEX.stone("#2a2a30", "rgba(10,10,12,0.9)"),
    groundColor: 0x9a9aa0, hemi: [0xffd8b0, 0x121014, 0.55], sun: [0xffd0a0, 0.25, 20, 40, 20] });
  const g = b.group, updaters = b.updaters;
  const R = 66;

  const cafe = building({ x: 0, z: -20, w: 24, d: 18, h: 8, wall: 0x5a4436, trim: 0x3a2a1e, roof: "flat", roofColor: 0x2a2018,
    doorW: 5, doorH: 4.6, floorTex: TEX.wood(), floorColor: 0xc0a080, windows: 3, windowGlow: 0xffcf90,
    innerColor: 0xffb070, innerPower: 16,
    furnish: (grp, s) => {
      // counter
      grp.add(mesh(GEO.box, lam(0x4a3220), -4, 0.9, -s.d / 2 + 3.2, 12, 1.8, 1.4));
      grp.add(mesh(GEO.box, lam(0x2a2a2a), -6, 2.0, -s.d / 2 + 3.2, 2.2, 0.8, 1.0));  // espresso machine
      grp.add(mesh(GEO.box, lam(0x6a4a30), -1, 2.1, -s.d / 2 + 3.2, 1.6, 0.4, 1.0));
      // tables
      for (const [x, z] of [[-6, 2], [0, 4], [6, 2], [6, -3], [-6, -3]]) {
        grp.add(mesh(GEO.cyl, lam(0x6a4a30), x, 1.0, z, 1.5, 0.14, 1.5));
        grp.add(mesh(GEO.cyl, lam(0x3a2a1e), x, 0.5, z, 0.2, 1.0, 0.2));
        for (const dx of [-1.6, 1.6]) {
          const chair = mesh(GEO.box, lam(0x4a3a2a), x + dx, 0.6, z, 0.8, 0.16, 0.8);
          grp.add(chair);
          grp.add(mesh(GEO.box, lam(0x4a3a2a), x + dx, 1.1, z + (dx > 0 ? 0.34 : -0.34), 0.8, 1.0, 0.12));
        }
      }
      // hanging lamps
      for (const x of [-7, 0, 7]) {
        grp.add(mesh(GEO.cyl, lam(0x2a2a2a), x, s.h - 1.2, 0, 0.03, 2.2, 0.03));
        grp.add(mesh(new THREE.ConeGeometry(0.7, 0.6, 8), lam(0x8a5a3a), x, s.h - 2.4, 0));
        const l3 = new THREE.PointLight(0xffc890, 6, 12, 2);
        l3.position.set(x, s.h - 2.6, 0);
        grp.add(l3);
      }
    } });
  g.add(cafe.group);

  // outdoor tables under an awning
  const awning = mesh(GEO.plane, lam(0x7a3a3a), 0, 4.2, -4, 22, 8);
  awning.rotation.x = -Math.PI / 2 + 0.14;
  g.add(awning);
  for (const x of [-7, 7]) {
    g.add(mesh(GEO.cyl, lam(0x3a3028), x, 2.1, 2, 0.1, 4.2, 0.1));
    g.add(mesh(GEO.cyl, lam(0x6a4a30), x, 0.9, 2, 1.4, 0.12, 1.4));
    for (const dx of [-1.4, 1.4]) g.add(mesh(GEO.box, lam(0x4a3a2a), x + dx, 0.55, 2, 0.7, 0.14, 0.7));
  }
  // rain outside
  const rainPts = rain(900, 50, 30, 0xbfd0e0, 0.45);
  g.add(rainPts);
  updaters.push((t, dt) => animateFalling(rainPts, t, dt));
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(26, R - 8);
    tree(g, Math.cos(a) * r, Math.sin(a) * r, { leaf: 0x2a3a30, h: rand(6, 9) });
  }
  for (let i = 0; i < 4; i++) {
    const l = lantern(g, -9 + i * 6, 12, 0xffc890, 3.2, 4.5);
    updaters.push((t) => { l.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.8 + i); });
  }
  const motes = fireflies(50, 20, 7, 0xffe0c0, 0.11);
  g.add(motes);
  updaters.push((t) => animateMotes(motes, t, 20));

  return { group: g, updaters, colliders: cafe.colliders, boxes: [cafe.box], radius: R - 8, spawn: new THREE.Vector3(0, 0, 14),
    clamp: circleClamp(R - 8) };
}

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
  return built;
}
