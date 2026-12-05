/* Healu Sleep — the K-Pop Demon Hunters landmarks.
   Twenty Seoul nights, folded into the twenty rooms: one landmark per room,
   standing a little way outside the walkable glade with its name on a plate.
   Nothing here is a second room — each is scenery inside a healing space. */

import * as THREE from "./vendor/three.module.min.js";
import {
  GEO, lam, glow, mesh, glowTexture, cloudTexture, sprite, textSprite,
  rand, reeds, pavilion, tent, lantern, stoneLantern, pine, steam
} from "./props.js";
import { SPACE_META } from "./meta.js";

const D = (c, o) => lam(c, Object.assign({ side: THREE.DoubleSide }, o || {}));
const GLOW = (c, o) => glow(c, 0.55, o);

/* where each landmark stands, and how it faces the middle */
const SPOT = {
  meditation: { x: 52.0, z: 40.6, s: 1.6 },
  desert: { x: 18.2, z: 63.4, s: 1.6 },
  cathedral: { x: -22.6, z: 62.0, s: 1.6 },
  temple: { x: -54.7, z: 36.9, s: 1.6 },
  chapel: { x: -66.0, z: -2.3, s: 1.6 },
  ancient: { x: -52.0, z: -40.6, s: 1.6 },
  church: { x: -18.2, z: -63.4, s: 1.6 },
  forest: { x: 22.6, z: -62.0, s: 1.6 },
  playground: { x: 54.7, z: -36.9, s: 1.6 },
  meadow: { x: 66.0, z: 2.3, s: 1.6 },
  school: { x: 39.7, z: 58.9, s: 1.6 },
  library: { x: -2.5, z: 71.0, s: 1.6 },
  lake: { x: -43.7, z: 55.9, s: 1.6 },
  bamboo: { x: -68.2, z: 19.6, s: 1.6 },
  snow: { x: -66.7, z: -24.3, s: 1.6 },
  observatory: { x: -39.7, z: -58.9, s: 1.6 },
  cliff: { x: 2.5, z: -71.0, s: 1.6 },
  rooftop: { x: 43.7, z: -55.9, s: 1.6 },
  cherry: { x: 68.2, z: -19.6, s: 1.6 },
  cafe: { x: 66.7, z: 24.3, s: 1.6 },
};

/* a low stone pad under every landmark, so it sits in the scene */
function pad(g, r = 3.4, color = 0x2c2632) {
  g.add(mesh(GEO.cyl, lam(color), 0, 0.1, 0, r, 0.2, r));
  const ring = mesh(new THREE.RingGeometry(r * 0.92, r, 40),
    new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.21;
  g.add(ring);
}

function beam(g, color = 0xffd9a0, w = 1.6, h = 6, opacity = 0.16) {
  const b = mesh(new THREE.ConeGeometry(w, h, 18, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    0, h / 2 + 0.2, 0);
  b.rotation.x = Math.PI;
  g.add(b);
  return b;
}

/* ---------------------------------------------------------------- the twenty */
const BUILD = {
  /* 1 · meditation — a gate of gold light */
  meditation(g, U) {
    pad(g, 3.2, 0x241f30);
    for (const sx of [-1, 1]) {
      g.add(mesh(GEO.cyl, lam(0x3b3350), sx * 1.7, 2.6, 0, 0.2, 5.2, 0.2));
      g.add(mesh(GEO.cyl, lam(0x4a4066), sx * 1.7, 5.2, 0, 0.3, 0.2, 0.3));
    }
    g.add(mesh(GEO.box, lam(0x3b3350), 0, 5.15, 0, 4.1, 0.26, 0.34));
    const arch = mesh(new THREE.TorusGeometry(2.05, 0.15, 8, 30, Math.PI), lam(0x3b3350), 0, 5.15, 0);
    arch.rotation.z = 0;
    g.add(arch);
    const veil = mesh(GEO.plane, glow(0xffd48a, 0.24), 0, 2.7, 0, 3.2, 4.9);
    g.add(veil);
    for (let i = 0; i < 7; i++) {
      const line = mesh(GEO.box, glow(0xffe3a8, 0.5), -1.35 + i * 0.45, 2.7, 0, 0.035, 4.6, 0.035);
      g.add(line);
      U.push((t) => { line.material.opacity = 0.28 + 0.24 * Math.sin(t * 1.1 + i * 0.7); });
    }
    const halo = sprite(glowTexture(), 0xffd894, 0.5, 7.5);
    halo.position.set(0, 3.0, 0.3);
    g.add(halo);
    U.push((t) => { veil.material.opacity = 0.16 + 0.1 * Math.sin(t * 1.3); halo.material.opacity = 0.32 + 0.12 * Math.sin(t * 0.9); });
    const l = new THREE.PointLight(0xffd08a, 9, 26, 2); l.position.set(0, 3, 1.4); g.add(l);
  },

  /* 2 · desert — crimson crystal hall */
  desert(g, U) {
    pad(g, 3.6, 0x3a1c26);
    g.add(mesh(GEO.box, lam(0x2a1220), 0, 0.5, -0.4, 4.4, 1.0, 3.0));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const h = 2.2 + (i % 3) * 1.1;
      const c = mesh(new THREE.ConeGeometry(0.42, h, 6),
        new THREE.MeshLambertMaterial({ color: 0xd2306a, emissive: 0x5a0c26, transparent: true, opacity: 0.92 }),
        Math.cos(a) * 1.9, 1.2 + h * 0.35, -0.4 + Math.sin(a) * 1.5);
      c.rotation.z = Math.cos(a) * 0.16;
      c.rotation.x = -Math.sin(a) * 0.16;
      g.add(c);
    }
    for (let i = 0; i < 6; i++) {
      const haze = sprite(cloudTexture(), i % 2 ? 0x8a3ad0 : 0xd8306a, 0.1, rand(3, 5.5), false);
      haze.position.set(rand(-3, 3), rand(1.4, 4.2), rand(-2.6, 1.4));
      g.add(haze);
      U.push((t) => { haze.position.y = 1.6 + ((t * 0.22 + i) % 3.2); haze.material.opacity = 0.06 + 0.05 * Math.sin(t + i); });
    }
    const l = new THREE.PointLight(0xff5a7a, 10, 24, 2); l.position.set(0, 3, 1); g.add(l);
  },

  /* 3 · cathedral — the awards grand hall */
  cathedral(g, U) {
    pad(g, 3.6, 0x2a2028);
    const carpet = mesh(GEO.plane, lam(0x8a1a2e), 0, 0.22, 0.6, 2.2, 9);
    carpet.rotation.x = -Math.PI / 2;
    g.add(carpet);
    g.add(mesh(GEO.cyl, lam(0x3a3038), 0, 0.55, -1.6, 1.5, 0.9, 1.5));
    g.add(mesh(GEO.cyl, lam(0xe8c46a), 0, 1.05, -1.6, 1.2, 0.12, 1.2));
    const star = mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshLambertMaterial({ color: 0xffd884, emissive: 0x6a4a10 }), 0, 1.9, -1.6);
    g.add(star);
    U.push((t) => { star.rotation.y = t * 0.8; star.position.y = 1.9 + Math.sin(t * 1.6) * 0.08; });
    for (const sx of [-1, 1]) {
      g.add(mesh(GEO.box, lam(0x241c26), sx * 2.5, 0.4, 0.6, 0.5, 0.8, 8.4));
    }
    for (let i = 0; i < 2; i++) {
      const b = beam(g, 0xfff0c8, 1.1, 7, 0.1);
      b.position.set(i ? 1.9 : -1.9, 3.4, -0.4);
    }
    const glowS = sprite(glowTexture(), 0xffe0a0, 0.42, 5.5);
    glowS.position.set(0, 2.2, -1.6); g.add(glowS);
    const l = new THREE.PointLight(0xffd090, 8, 22, 2); l.position.set(0, 3, 0.4); g.add(l);
  },

  /* 4 · temple — a hanok courtyard in the rain */
  temple(g, U) {
    pad(g, 3.8, 0x2a241c);
    g.add(mesh(GEO.box, lam(0x4a3a2a), 0, 1.4, -1.2, 6.0, 2.8, 3.4));
    // paper doors
    for (let i = 0; i < 4; i++) {
      const door = mesh(GEO.plane, glow(0xffd8a0, 0.55), -2.1 + i * 1.4, 1.35, 0.52, 1.1, 2.2);
      g.add(door);
      U.push((t) => { door.material.opacity = 0.42 + 0.12 * Math.sin(t * 0.8 + i); });
    }
    // tiled roof with upturned eaves
    const roof = mesh(new THREE.ConeGeometry(4.6, 1.9, 4), lam(0x2a2a30), 0, 3.7, -1.2);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.35, 1, 1);
    g.add(roof);
    g.add(mesh(GEO.box, lam(0x1e1e24), 0, 4.55, -1.2, 6.8, 0.22, 4.2));
    for (const sx of [-1, 1]) {
      g.add(mesh(GEO.cyl, lam(0x5a4030), sx * 2.9, 1.5, 0.2, 0.14, 3.0, 0.14));
      const lamp = sprite(glowTexture(), 0xffc078, 0.5, 1.6);
      lamp.position.set(sx * 2.9, 2.6, 0.2); g.add(lamp);
    }
    g.add(mesh(GEO.box, lam(0x5a4030), 0, 0.35, 1.9, 2.4, 0.7, 1.0));
    const l = new THREE.PointLight(0xffc484, 7, 20, 2); l.position.set(0, 2.2, 1.6); g.add(l);
  },

  /* 5 · chapel — museum stone stairs */
  chapel(g, U) {
    pad(g, 3.6, 0x2a2a30);
    for (let i = 0; i < 7; i++) {
      g.add(mesh(GEO.box, lam(0x6a6458), 0, 0.2 + i * 0.34, 2.6 - i * 0.7, 5.4 - i * 0.18, 0.34, 0.7));
    }
    g.add(mesh(GEO.box, lam(0x4a463e), 0, 1.4, -2.6, 6.0, 2.8, 2.6));
    for (let i = 0; i < 4; i++) {
      g.add(mesh(GEO.cyl, lam(0x8a8478), -2.2 + i * 1.45, 1.3, 1.0, 0.24, 2.6, 0.24));
    }
    g.add(mesh(GEO.box, lam(0x5a564c), 0, 2.7, 1.0, 6.0, 0.3, 0.7));
    const door = mesh(GEO.plane, glow(0xffe0a8, 0.5), 0, 1.25, -1.28, 1.3, 2.1);
    g.add(door);
    U.push((t) => { door.material.opacity = 0.4 + 0.12 * Math.sin(t * 0.7); });
    const l = new THREE.PointLight(0xffd8a0, 6, 18, 2); l.position.set(0, 2, 0.4); g.add(l);
  },

  /* 6 · ancient — the fortress wall */
  ancient(g, U) {
    pad(g, 4.2, 0x2a2a26);
    for (let i = 0; i < 6; i++) {
      const z = 2.4 - i * 1.9;
      const y = 0.4 + i * 0.42;
      g.add(mesh(GEO.box, lam(0x6a6a5e), -2.6 + i * 0.9, y, z, 1.8, 1.4 + i * 0.2, 1.9));
      for (let c = 0; c < 3; c++) {
        g.add(mesh(GEO.box, lam(0x585848), -3.1 + i * 0.9 + c * 0.6, y + 1.0 + i * 0.1, z, 0.34, 0.36, 0.9));
      }
    }
    pine(g, 2.4, -1.0, rand(7, 9));
    pine(g, 3.2, 2.6, rand(5, 7));
    const lp = lantern(g, 1.0, 3.0, 0xffc078, 3.0, 5);
    U.push((t) => { lp.halo.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.4); });
  },

  /* 7 · church — Healer Han's herbal clinic in the side hall */
  church(g, U) {
    pad(g, 3.4, 0x2a241e);
    g.add(mesh(GEO.box, lam(0x4a3a2a), 0, 1.5, -1.0, 5.6, 3.0, 2.6));
    // the hundred little drawers
    const drawerMat = lam(0x8a6a44);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      g.add(mesh(GEO.box, drawerMat, -2.1 + c * 0.7, 0.7 + r * 0.62, 0.34, 0.6, 0.54, 0.1));
      g.add(mesh(GEO.sphHi, lam(0xd8c8a0), -2.1 + c * 0.7, 0.7 + r * 0.62, 0.42, 0.05, 0.05, 0.03));
    }
    // hanging herb bundles
    for (let i = 0; i < 5; i++) {
      g.add(mesh(new THREE.ConeGeometry(0.16, 0.6, 6), lam(0x6a7a3a), -1.6 + i * 0.8, 2.5, 0.6));
    }
    g.add(mesh(GEO.box, lam(0x5a4030), 0, 0.45, 1.5, 2.6, 0.9, 1.1));
    g.add(mesh(GEO.cyl, lam(0x8a8070), 0.7, 1.15, 1.5, 0.22, 0.28, 0.22));
    const st = steam(g, 0.7, 1.5, 7, 0.3, 2.6, 0xe8f0f4);
    U.push(st);
    const lp = lantern(g, -2.0, 1.8, 0xffc078, 2.6, 4);
    U.push((t) => { lp.halo.material.opacity = 0.4 + 0.1 * Math.sin(t); });
  },

  /* 8 · forest — Namsan finale arena */
  forest(g, U) {
    pad(g, 4.4, 0x262a22);
    g.add(mesh(GEO.cyl, lam(0x3a3a32), 0, 0.4, 0, 3.2, 0.8, 3.2));
    g.add(mesh(GEO.cyl, lam(0x4a4a40), 0, 0.85, 0, 2.6, 0.1, 2.6));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.add(mesh(GEO.box, lam(0x2e2a28), Math.cos(a) * 4.3, 0.5, Math.sin(a) * 4.3, 0.9, 0.5, 0.5));
    }
    for (let i = 0; i < 3; i++) {
      const a = -0.7 + i * 0.7;
      const b = beam(g, 0xbfe0ff, 0.9, 6.5, 0.1);
      b.position.set(Math.cos(a) * 2.4, 2.6, Math.sin(a) * 2.4);
    }
    const gl = sprite(glowTexture(), 0x9fd0ff, 0.4, 6);
    gl.position.set(0, 3.6, 0); g.add(gl);
    U.push((t) => { gl.material.opacity = 0.26 + 0.12 * Math.sin(t * 0.9); });
    const l = new THREE.PointLight(0x9fd0ff, 8, 24, 2); l.position.set(0, 3.4, 1); g.add(l);
  },

  /* 9 · playground — Jamsil stadium */
  playground(g, U) {
    pad(g, 4.6, 0x2a2830);
    g.add(mesh(GEO.cyl, lam(0x2e4a2e), 0, 0.22, 0, 3.4, 0.24, 3.4));
    for (let i = 0; i < 3; i++) {
      const r = 3.6 + i * 0.9;
      const tier = mesh(new THREE.CylinderGeometry(r, r + 0.2, 0.8 + i * 0.3, 28, 1, true), D(0x3a3446));
      tier.position.y = 0.5 + i * 0.35;
      tier.material.side = THREE.BackSide;
      g.add(tier);
      for (let s = 0; s < 16; s++) {
        const a = (s / 16) * Math.PI * 2 + i * 0.2;
        g.add(mesh(GEO.box, lam(0x4a4256), Math.cos(a) * r * 0.94, 0.7 + i * 0.35, Math.sin(a) * r * 0.94, 0.7, 0.4, 0.5));
      }
    }
    for (const sx of [-1, 1]) {
      g.add(mesh(GEO.cyl, lam(0x2a2a34), sx * 3.2, 2.6, -3.2, 0.16, 5.2, 0.16));
      const f = mesh(GEO.box, glow(0xfff0c0, 0.8), sx * 3.2, 5.3, -3.2, 1.5, 0.7, 0.16);
      g.add(f);
      const sweep = beam(g, 0xfff2c8, 1.2, 7, 0.09);
      sweep.position.set(sx * 3.2, 3.4, -3.0);
      U.push((t) => { sweep.material.opacity = 0.05 + 0.06 * (0.5 + 0.5 * Math.sin(t * 1.3 + sx)); });
    }
    const l = new THREE.PointLight(0xfff0c8, 9, 26, 2); l.position.set(0, 4.4, 0); g.add(l);
  },

  /* 10 · meadow — COEX wave screen */
  meadow(g, U) {
    pad(g, 4.0, 0x24242c);
    const wall = mesh(new THREE.CylinderGeometry(5.2, 5.2, 5.6, 30, 1, true, -0.95, 1.9),
      D(0x0c1420), 0, 2.9, -1.0);
    g.add(wall);
    const waveMat = new THREE.MeshBasicMaterial({ color: 0x4ab8ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (let i = 0; i < 7; i++) {
      const line = mesh(GEO.plane, waveMat.clone(), 0, 0.9 + i * 0.7, -1.0, 5.4, 0.1);
      line.rotation.y = 0;
      g.add(line);
      U.push((t) => { line.material.opacity = 0.12 + 0.3 * Math.max(0, Math.sin(t * 1.1 - i * 0.55)); line.position.z = -1.0 + Math.sin(t * 0.8 - i * 0.4) * 0.25; });
    }
    g.add(mesh(GEO.box, lam(0x2a2a34), 0, 0.3, 3.2, 6.4, 0.6, 2.0));
    const l = new THREE.PointLight(0x4ab8ff, 8, 22, 2); l.position.set(0, 2.6, 1.4); g.add(l);
  },

  /* 11 · school — Seoul metro platform */
  school(g, U) {
    pad(g, 3.6, 0x26282e);
    g.add(mesh(GEO.box, lam(0x3a3a44), 0, 0.35, 0, 6.2, 0.7, 3.0));
    for (const sx of [-1.6, 1.6]) {
      g.add(mesh(GEO.box, lam(0x8a8a96), sx, 1.9, -1.2, 0.7, 3.8, 0.7));
    }
    const strip = mesh(GEO.plane, glow(0x6fd8ff, 0.7), 0, 3.5, 0.4, 5.8, 0.16);
    g.add(strip);
    U.push((t) => { strip.material.opacity = 0.5 + 0.18 * Math.sin(t * 2.0); });
    g.add(mesh(GEO.box, lam(0x2a2a34), 0, 0.9, 0.5, 4.2, 0.16, 0.7));
    for (const sx of [-2.4, 2.4]) {
      g.add(mesh(GEO.cyl, lam(0x6a6a78), sx, 0.55, 0.9, 0.14, 0.9, 0.14));
      const sign = textSprite("Metro", { size: 30, height: 0.4, color: "#cfeeff", depth: true });
      sign.position.set(sx, 1.15, 0.9); g.add(sign);
    }
    const l = new THREE.PointLight(0x9fe0ff, 7, 20, 2); l.position.set(0, 3.2, 0.6); g.add(l);
  },

  /* 12 · library — backstage star lounge */
  library(g, U) {
    pad(g, 3.4, 0x2a2428);
    g.add(mesh(GEO.box, lam(0x3a3032), 0, 1.2, -1.0, 4.6, 2.4, 0.3));
    const mirror = mesh(GEO.plane, new THREE.MeshBasicMaterial({ color: 0xdfe8f2, fog: false }), 0, 1.55, -0.84, 2.2, 1.7);
    g.add(mirror);
    for (let i = 0; i < 9; i++) {
      const a = i / 8;
      const b = sprite(glowTexture(), 0xffe6b0, 0.85, 0.7);
      b.position.set(-1.25 + a * 2.5, i % 2 ? 2.5 : 0.72, -0.78);
      g.add(b);
      U.push((t) => { b.material.opacity = 0.6 + 0.25 * Math.sin(t * 2 + i); });
    }
    g.add(mesh(GEO.box, lam(0x5a4a3a), 0, 0.75, 0.2, 2.6, 0.16, 0.9));
    // costume rail
    const rail = mesh(GEO.cyl, lam(0x8a8a96), 1.9, 1.9, 1.2, 0.05, 3.8, 0.05);
    rail.rotation.z = Math.PI / 2;
    g.add(rail);
    for (let i = 0; i < 5; i++) {
      g.add(mesh(GEO.box, lam([0xf0c0d0, 0xc0d8f0, 0xe8e0c0, 0xd0c0f0, 0xf0d8c0][i]), 1.0 + i * 0.45, 1.35, 1.2, 0.12, 1.0, 0.34));
    }
    const l = new THREE.PointLight(0xffe0b0, 6, 16, 2); l.position.set(0, 2.2, 0.6); g.add(l);
  },

  /* 13 · lake — Cheongdam bridge train */
  lake(g, U) {
    pad(g, 4.0, 0x22262e);
    for (const sx of [-1, 1]) {
      g.add(mesh(GEO.box, lam(0x3a3e48), sx * 3.0, 1.6, 0, 0.8, 3.2, 1.0));
    }
    g.add(mesh(GEO.box, lam(0x4a4e58), 0, 3.2, 0, 6.8, 0.5, 1.6));
    for (let i = 0; i < 12; i++) {
      g.add(mesh(GEO.box, lam(0x5a5e68), -3.1 + i * 0.56, 3.7, 0.8, 0.1, 0.5, 0.1));
      g.add(mesh(GEO.box, lam(0x5a5e68), -3.1 + i * 0.56, 3.7, -0.8, 0.1, 0.5, 0.1));
    }
    const train = new THREE.Group();
    for (let c = 0; c < 3; c++) {
      train.add(mesh(GEO.box, lam(0xdfe4ec), 0, 0, c * 2.1, 1.1, 1.1, 1.9));
      for (let w = 0; w < 4; w++) {
        train.add(mesh(GEO.box, glow(0xffe0a8, 0.9), 0.58, 0.12, c * 2.1 - 0.6 + w * 0.4, 0.04, 0.3, 0.28));
      }
    }
    train.position.set(0, 4.15, 1.6);
    g.add(train);
    U.push((t) => { train.position.z = 3.4 - ((t * 3.2) % 12); });
    g.add(mesh(GEO.cyl, lam(0x2a3444), 0, 0.1, 0, 6.4, 0.2, 6.4));
    const l = new THREE.PointLight(0xbfd8ff, 7, 22, 2); l.position.set(0, 3.4, 1.4); g.add(l);
  },

  /* 14 · bamboo — a riverside pavilion */
  bamboo(g, U) {
    pad(g, 4.0, 0x262a26);
    pavilion(g, 0, -1.0, 6.0, 0x241a12, 0x4a3524);
    for (let i = 0; i < 4; i++) {
      const lamp = sprite(glowTexture(), 0xffc078, 0.55, 1.4);
      lamp.position.set(-2.6 + i * 1.7, 3.6, 1.6); g.add(lamp);
      U.push((t) => { lamp.material.opacity = 0.4 + 0.12 * Math.sin(t * 1.2 + i); });
    }
    reeds(g, 26, 0, 3.4, 3.4);
    const w = mesh(GEO.circle, new THREE.MeshLambertMaterial({ color: 0x1e3448, transparent: true, opacity: 0.9 }), 0, 0.14, 3.6, 4.6, 2.4);
    w.rotation.x = -Math.PI / 2;
    g.add(w);
    const l = new THREE.PointLight(0xffc078, 7, 20, 2); l.position.set(0, 3, 0.6); g.add(l);
  },

  /* 15 · snow — a midnight bathhouse */
  snow(g, U) {
    pad(g, 4.0, 0x2a2c30);
    g.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.6, 26), lam(0x8a9096), 0, 0.3, 0));
    const water = mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.1, 26),
      new THREE.MeshLambertMaterial({ color: 0x6fc8c8, transparent: true, opacity: 0.85 }), 0, 0.62, 0);
    g.add(water);
    U.push((t) => { water.position.y = 0.62 + Math.sin(t * 0.9) * 0.015; });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(mesh(GEO.box, lam(0x6a7076), Math.cos(a) * 2.5, 0.22, Math.sin(a) * 2.5, 0.6, 0.44, 0.6));
    }
    g.add(mesh(GEO.box, lam(0x5a4030), 0, 0.3, -2.9, 3.4, 0.5, 0.7));
    for (let i = 0; i < 3; i++) g.add(mesh(GEO.cyl, lam(0x8a8070), -1.2 + i * 1.2, 0.55, -2.9, 0.4, 0.1, 0.4));
    U.push(steam(g, 0, 0.4, 12, 1.9, 3.6, 0xe8f2f6));
    const l = new THREE.PointLight(0x9fe0d8, 7, 20, 2); l.position.set(0, 2.4, 1); g.add(l);
  },

  /* 16 · observatory — N Seoul Tower beacon */
  observatory(g, U) {
    pad(g, 3.6, 0x24262e);
    g.add(mesh(new THREE.CylinderGeometry(1.1, 1.9, 7.0, 18), lam(0x4a4e5a), 0, 3.6, 0));
    g.add(mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.9, 20), lam(0x5a5e6a), 0, 7.3, 0));
    g.add(mesh(new THREE.CylinderGeometry(1.5, 2.0, 0.6, 20), lam(0x5a5e6a), 0, 8.0, 0));
    const crown = sprite(glowTexture(), 0xbfd8ff, 0.6, 4.0);
    crown.position.set(0, 8.3, 0); g.add(crown);
    const sweep = mesh(new THREE.ConeGeometry(2.6, 9, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
      -4.4, 8.3, 0);
    sweep.rotation.z = -Math.PI / 2;
    sweep.rotation.y = 0.2;
    g.add(sweep);
    const arm = new THREE.Group();
    arm.position.set(0, 8.3, 0);
    arm.add(sweep);
    g.add(arm);
    U.push((t) => { arm.rotation.y = t * 0.55; });
    g.add(mesh(GEO.cyl, lam(0x6a707c), 0, 0.4, 2.2, 1.4, 0.8, 1.4));
    const l = new THREE.PointLight(0xbfd8ff, 9, 26, 2); l.position.set(0, 8, 1.2); g.add(l);
  },

  /* 17 · cliff — sky jet cabin over a floor of cloud */
  cliff(g, U) {
    pad(g, 3.6, 0x262a32);
    const jet = new THREE.Group();
    jet.position.set(0, 5.2, -0.6);
    jet.rotation.y = 0.35;
    const hull = mesh(new THREE.CapsuleGeometry(0.9, 4.0, 8, 20), lam(0xeef1f6), 0, 0, 0);
    hull.rotation.z = Math.PI / 2;
    jet.add(hull);
    const nose = mesh(new THREE.CapsuleGeometry(0.55, 1.1, 6, 16), lam(0xdfe4ec), 2.6, 0.1, 0);
    nose.rotation.z = Math.PI / 2;
    jet.add(nose);
    for (let i = 0; i < 6; i++) {
      jet.add(mesh(GEO.box, glow(0xffe8b8, 0.9), -1.5 + i * 0.62, 0.18, 0.9, 0.34, 0.24, 0.04));
    }
    for (const sz of [-1, 1]) {
      const wing = mesh(GEO.box, lam(0xd8dde6), -0.4, -0.25, sz * 1.6, 1.6, 0.12, 2.0);
      wing.rotation.x = sz * 0.12;
      jet.add(wing);
    }
    jet.add(mesh(GEO.box, lam(0xd8dde6), -2.6, 0.6, 0, 1.0, 0.16, 1.9));
    g.add(jet);
    U.push((t) => { jet.position.y = 5.2 + Math.sin(t * 0.8) * 0.18; jet.rotation.z = Math.sin(t * 0.6) * 0.02; });
    for (let i = 0; i < 9; i++) {
      const c = sprite(cloudTexture(), 0xdfe8f4, 0.22, rand(3, 6), false);
      c.position.set(rand(-5, 5), rand(0.6, 2.2), rand(-3, 3));
      g.add(c);
      U.push((t) => { c.position.x += Math.sin(t * 0.2 + i) * 0.002; });
    }
    const l = new THREE.PointLight(0xdfe8ff, 7, 22, 2); l.position.set(0, 4.6, 1.6); g.add(l);
  },

  /* 18 · rooftop — the HUNTR/X sky penthouse */
  rooftop(g, U) {
    pad(g, 4.0, 0x26242e);
    g.add(mesh(GEO.box, lam(0x2a2830), 0, 0.3, 0, 6.4, 0.6, 5.0));
    const glass = new THREE.MeshLambertMaterial({ color: 0x9fc4e8, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    for (const [x, z, w, d] of [[0, 2.4, 6.0, 0.08], [0, -2.4, 6.0, 0.08], [-3.0, 0, 0.08, 4.8], [3.0, 0, 0.08, 4.8]]) {
      const p = mesh(GEO.plane, glass, x, 2.0, z, w, 3.0);
      if (d < 0.1) p.rotation.y = Math.PI / 2;
      g.add(p);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      g.add(mesh(GEO.cyl, lam(0x3a3848), sx * 3.0, 2.0, sz * 2.4, 0.07, 3.4, 0.07));
    }
    g.add(mesh(GEO.box, lam(0x22202a), 0, 3.9, 0, 6.4, 0.22, 5.0));
    // warm interior
    g.add(mesh(GEO.box, lam(0x3a3244), 0, 0.85, -1.4, 4.4, 0.7, 1.4));
    g.add(mesh(GEO.box, lam(0x4a4258), 0, 1.35, -1.9, 4.4, 0.5, 0.3));
    const warm = sprite(glowTexture(), 0xffd7a0, 0.4, 5.0);
    warm.position.set(0, 1.8, 0); g.add(warm);
    U.push((t) => { warm.material.opacity = 0.3 + 0.08 * Math.sin(t * 1.1); });
    const l = new THREE.PointLight(0xffd0a0, 10, 22, 2); l.position.set(0, 2.6, 0); g.add(l);
  },

  /* 19 · cherry — Myeongdong soda pop plaza */
  cherry(g, U) {
    pad(g, 4.2, 0x2a2630);
    g.add(mesh(GEO.cyl, lam(0x4a4656), 0, 0.16, 0, 4.4, 0.2, 4.4));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.add(mesh(GEO.box, lam(0x5c5868), Math.cos(a) * 3.6, 0.19, Math.sin(a) * 3.6, 0.8, 0.02, 0.2));
    }
    // soda signs
    const soda = textSprite("SODA POP", { size: 44, height: 0.9, color: "#ffd7ea", depth: true });
    soda.position.set(-1.4, 4.4, -1.4); g.add(soda);
    const marquee = mesh(GEO.box, lam(0x2a2630), 1.6, 3.4, -2.0, 3.2, 2.4, 0.2);
    g.add(marquee);
    for (let i = 0; i < 12; i++) {
      const b = sprite(glowTexture(), [0xff8ac0, 0x9fd8ff, 0xffe8a0][i % 3], 0.8, 0.5);
      b.position.set(0.2 + (i % 4) * 0.9, 4.4 - Math.floor(i / 4) * 0.9, -1.88);
      g.add(b);
      U.push((t) => { b.material.opacity = 0.5 + 0.4 * ((Math.sin(t * 3 + i) > 0) ? 1 : 0.2); });
    }
    for (let i = 0; i < 4; i++) {
      g.add(mesh(GEO.cyl, lam(0x6a5a6a), -3.0 + i * 2.0, 0.6, 2.4, 0.5, 1.2, 0.5));
    }
    const l = new THREE.PointLight(0xff9ac8, 8, 22, 2); l.position.set(0, 3.4, 0.8); g.add(l);
  },

  /* 20 · cafe — the midnight ramyeon shop */
  cafe(g, U) {
    pad(g, 3.8, 0x2a2420);
    tent(g, 0, -1.0, 0xd85a3a, 5.0);
    g.add(mesh(GEO.box, lam(0x5a3f2c), 0, 0.55, 1.0, 4.2, 0.9, 0.7));
    for (let i = 0; i < 4; i++) {
      g.add(mesh(GEO.cyl, lam(0x8a6a4a), -1.5 + i * 1.0, 0.55, 1.9, 0.26, 0.85, 0.26));
      g.add(mesh(GEO.cyl, lam(0xd8b070), -1.5 + i * 1.0, 1.0, 1.9, 0.28, 0.09, 0.28));
    }
    for (let i = 0; i < 3; i++) {
      g.add(mesh(GEO.cyl, lam(0x8a8a96), -0.6 + i * 0.7, 1.25, 0.7, 0.16, 0.26, 0.16));
    }
    U.push(steam(g, 0, 0.7, 10, 0.7, 3.0, 0xf0f4f8));
    const lp = lantern(g, 2.0, 1.2, 0xff9a5a, 3.2, 5);
    U.push((t) => { lp.halo.material.opacity = 0.42 + 0.12 * Math.sin(t * 1.5); });
    const l = new THREE.PointLight(0xffb070, 7, 18, 2); l.position.set(0, 2.2, 1.2); g.add(l);
  }
};

/* the landmark's name on a small plate above it */
function plate(g, text, y) {
  const sp = textSprite(text, { size: 40, height: 0.52, color: "#FFE9C2", bg: "rgba(24,18,30,0.62)", stroke: "rgba(255,214,150,0.5)", depth: true });
  sp.position.set(0, y, 0);
  g.add(sp);
  return sp;
}

const TOP = { meditation: 7.4, desert: 5.6, cathedral: 6.2, temple: 6.4, chapel: 6.0, ancient: 6.4,
  church: 5.4, forest: 6.0, playground: 7.4, meadow: 6.6, school: 5.4, library: 4.6, lake: 6.0,
  bamboo: 9.8, snow: 5.2, observatory: 10.4, cliff: 8.2, rooftop: 6.2, cherry: 6.2, cafe: 6.0 };

export function addLandmark(scene, spaceId, updaters) {
  const spot = SPOT[spaceId];
  const build = BUILD[spaceId];
  const meta = SPACE_META[spaceId];
  if (!spot || !build || !meta || !meta.place) return null;
  const grp = new THREE.Group();
  grp.position.set(spot.x, 0, spot.z);
  grp.rotation.y = Math.atan2(-spot.x, -spot.z);      // face the middle of the glade
  grp.scale.setScalar(spot.s || 1);
  build(grp, updaters || []);
  plate(grp, meta.place, TOP[spaceId] || 6.4);
  scene.add(grp);
  return grp;
}
