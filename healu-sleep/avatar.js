/* Healu Sleep — the little animal you walk around as.
   Built from smooth lathed volumes that overlap into one another, so there are
   no seams where a limb meets a body: one colour, one silhouette, a big soft
   head and a face with real highlights. Six animals, three moods, twelve things
   to wear. */

import * as THREE from "./vendor/three.module.min.js";
import { GEO, lam, mesh, glowTexture, sprite, textSprite, clamp } from "./props.js";

/* the twelve animals of the zodiac, in their order */
export const ANIMALS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake",
  "horse", "sheep", "monkey", "rooster", "dog", "pig"];
export const ANIMAL_LABEL = {
  rat: "Rat", ox: "Ox", tiger: "Tiger", rabbit: "Rabbit", dragon: "Dragon", snake: "Snake",
  horse: "Horse", sheep: "Sheep", monkey: "Monkey", rooster: "Rooster", dog: "Dog", pig: "Pig"
};
export const GENDERS = ["girl", "boy", "neutral"];

const PALETTE = {
  girl: { body: 0xF9CBDC, accent: 0xE79BB8, inner: 0xFBE0EA, cream: 0xFFF4F0 },
  boy: { body: 0xAFCDF2, accent: 0x7FA9D8, inner: 0xD8E7F9, cream: 0xF4F7FF },
  neutral: { body: 0xDCCCF3, accent: 0xB49FE2, inner: 0xE9DFF9, cream: 0xFAF5FF }
};

const TINT = {
  rat: 0x8a8494, ox: 0x4a4038, tiger: 0xD98A2A, rabbit: 0x000000, dragon: 0x8A4AD8,
  snake: 0x5A8A4A, horse: 0x7A4A2A, sheep: 0xF0EAE0, monkey: 0x8A5A34,
  rooster: 0xD8563A, dog: 0x8a5a30, pig: 0xE79BB8
};
const TINT_K = {
  rat: 0.14, ox: 0.3, tiger: 0.16, rabbit: 0.03, dragon: 0.22, snake: 0.2,
  horse: 0.26, sheep: 0.06, monkey: 0.22, rooster: 0.18, dog: 0.2, pig: 0.14
};

/* ------------------------------------------------------------ shared geometry */
const CACHE = {};
export const AVATAR_GEOMETRIES = [];
function G(name, make) {
  if (!CACHE[name]) { CACHE[name] = make(); AVATAR_GEOMETRIES.push(CACHE[name]); }
  return CACHE[name];
}
function latheGeo(name, pts, seg = 24) {
  return G(name, () => new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg
  ));
}

const BODY_PTS = [[0.02, 0.30], [0.18, 0.32], [0.28, 0.40], [0.33, 0.54], [0.34, 0.72],
  [0.31, 0.90], [0.24, 1.04], [0.13, 1.14], [0.02, 1.18]];
const HEAD_PTS = [[0.02, -0.44], [0.19, -0.38], [0.31, -0.26], [0.40, -0.08], [0.43, 0.10],
  [0.39, 0.26], [0.28, 0.38], [0.13, 0.44], [0.02, 0.46]];
const ARM_PTS = [[0.02, 0.0], [0.075, 0.02], [0.095, 0.09], [0.095, 0.26], [0.07, 0.34], [0.02, 0.36]];

/* a glossy eye, drawn once and reused */
let _eyeTex = null;
function eyeTexture() {
  if (_eyeTex) return _eyeTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 58, 6, 64, 64, 62);
  grd.addColorStop(0, "#453a5c");
  grd.addColorStop(0.55, "#251d33");
  grd.addColorStop(1, "#120d1c");
  g.fillStyle = grd;
  g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  // a warm rim of light along the bottom
  g.strokeStyle = "rgba(190,168,220,0.5)";
  g.lineWidth = 6;
  g.beginPath(); g.arc(64, 64, 56, 0.55, 2.5); g.stroke();
  // the big highlight
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath(); g.arc(46, 40, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.beginPath(); g.arc(82, 84, 9, 0, Math.PI * 2); g.fill();
  _eyeTex = new THREE.CanvasTexture(c);
  _eyeTex.colorSpace = THREE.SRGBColorSpace;
  return _eyeTex;
}

const MATS = new Map();
function mat(color, opts) {
  const key = color + "|" + (opts ? JSON.stringify(opts) : "");
  if (!MATS.has(key)) MATS.set(key, lam(color, opts || {}));
  return MATS.get(key);
}

function mixHex(a, b, k) {
  return new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
}

/* ------------------------------------------------------------ the character */

export class Avatar {
  constructor(opts = {}) {
    const animal = ANIMALS.includes(opts.animal) ? opts.animal : "rabbit";
    const gender = GENDERS.includes(opts.gender) ? opts.gender : "neutral";
    const pal = PALETTE[gender];
    const base = opts.color != null ? opts.color : pal.body;

    this.animal = animal;
    this.gender = gender;
    this.palette = pal;
    this.furColor = mixHex(base, TINT[animal], TINT_K[animal] || 0.12);
    this.creamColor = mixHex(pal.cream, base, 0.18);

    this.group = new THREE.Group();
    this.walkPhase = 0;
    this.speed = 0;
    this.outfitName = "none";
    this.headName = "none";
    this.hasBlanket = false;
    this.hasPillow = false;
    this.outfitGroup = null;
    this.headGroup = null;
    this.extras = {};

    const skin = mat(this.furColor);
    this.furMat = skin;
    this.creamMat = mat(this.creamColor);
    const inner = mat(mixHex(pal.inner, base, 0.35));
    this.innerMat = inner;
    const dark = new THREE.MeshBasicMaterial({ color: 0x241d33 });

    const girth = animal === "ox" ? 1.14 : animal === "pig" ? 1.1 : animal === "tiger" ? 1.06
      : animal === "horse" ? 1.08 : animal === "dragon" ? 1.06 : 1;

    // ---- body: one pear, slightly squashed front to back ----
    this.body = mesh(latheGeo("body", BODY_PTS), skin, 0, 0, 0);
    this.body.scale.set(girth, 1, girth * 0.94);
    this.baseBodyScale = this.body.scale.clone();
    this.group.add(this.body);

    // a lighter chest patch, sunk into the front so only a soft shape shows
    this.belly = mesh(GEO.sphHi, this.creamMat, 0, 0.68, 0.12 * girth, 0.235 * girth, 0.3, 0.24);
    this.group.add(this.belly);

    // a soft rump, so the back reads as a body rather than an egg
    this.rump = mesh(GEO.sphHi, skin, 0, 0.47, -0.1, 0.27 * girth, 0.2, 0.24);
    this.group.add(this.rump);

    // ---- head ----
    const head = new THREE.Group();
    head.position.y = 1.44;
    this.headGroup = head;
    this.group.add(head);
    this.head = head;
    const skull = mesh(latheGeo("head", HEAD_PTS), skin, 0, 0, 0, 1, 1, 0.98);
    head.add(skull);
    this.skull = skull;

    // muzzle: a soft snout that blends into the skull
    const muzzleSize = animal === "ox" || animal === "horse" ? [0.21, 0.15, 0.19]
      : animal === "pig" ? [0.2, 0.16, 0.16]
      : animal === "snake" ? [0.17, 0.1, 0.2]
      : animal === "monkey" ? [0.19, 0.15, 0.16]
      : animal === "rat" ? [0.16, 0.11, 0.19]
      : animal === "tiger" ? [0.19, 0.14, 0.16] : [0.17, 0.13, 0.15];
    const muzzle = mesh(GEO.sphHi, this.creamMat, 0, -0.12, 0.30, muzzleSize[0], muzzleSize[1], muzzleSize[2]);
    head.add(muzzle);
    this.muzzle = muzzle;

    // nose
    const nose = mesh(GEO.sphHi, dark, 0, -0.05, 0.40, 0.052, 0.04, 0.04);
    if (animal === "tiger" || animal === "rat") nose.scale.set(0.045, 0.032, 0.036);
    head.add(nose);
    this.nose = nose;

    // mouth: a small smile
    const mouth = mesh(new THREE.TorusGeometry(0.055, 0.012, 5, 12, Math.PI), dark, 0, -0.165, 0.375);
    mouth.rotation.z = Math.PI;
    head.add(mouth);
    this.mouth = mouth;

    // ---- eyes: big, glossy discs that catch the room's light ----
    this.eyes = [];
    this.eyeGlow = [];
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.115, 22),
        new THREE.MeshBasicMaterial({ map: eyeTexture(), transparent: true, depthWrite: false }));
      eye.position.set(sx * 0.148, 0.055, 0.392);
      eye.rotation.y = sx * 0.34;
      eye.scale.set(1, 1.12, 1);
      head.add(eye);
      this.eyes.push(eye);
      // brow-lash: a tiny soft line above the eye, so the face reads as gentle
      const lash = mesh(GEO.sphHi, mat(mixHex(this.furColor, 0x000000, 0.55)),
        sx * 0.152, 0.19, 0.375, 0.075, 0.016, 0.014);
      lash.rotation.z = sx * -0.16;
      head.add(lash);
    }

    // blush
    this.blush = [];
    for (const sx of [-1, 1]) {
      const b = sprite(glowTexture(), 0xffa9c4, 0.4, 0.3);
      b.position.set(sx * 0.255, -0.03, 0.33);
      b.material.blending = THREE.NormalBlending;
      head.add(b);
      this.blush.push(b);
    }

    // ---- ears, tail, extras of each animal ----
    this.tails = [];
    this.ears = [];
    this.buildAnimal(animal, skin, inner, dark);

    // ---- arms and feet ----
    this.arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 0.33 * girth, 0.94, 0.03);
      arm.rotation.z = sx * 0.42;
      arm.add(mesh(latheGeo("arm", ARM_PTS), skin, 0, -0.32, 0));
      arm.add(mesh(GEO.sphHi, this.creamMat, 0, -0.34, 0.02, 0.072, 0.062, 0.072));
      this.group.add(arm);
      this.arms.push(arm);
    }
    this.feet = [];
    for (const sx of [-1, 1]) {
      const f = mesh(GEO.sphHi, this.creamMat, sx * 0.145, 0.085, 0.045, 0.125, 0.088, 0.155);
      this.group.add(f);
      this.feet.push(f);
    }

    this.aura = sprite(glowTexture(), 0xffe2b8, 0.26, 2.3);
    this.aura.position.y = 0.04;
    this.group.add(this.aura);

    this.score = 0;
    this.scoreGroup = null;
    this.scorePop = 0;
    this.level = 0;
    this.stage = 0;
    this.sizeTier = 0;
    this.evo = null;
    this.sparkGroup = null;
    this.celebrateT = 0;
    this.burst = [];

    this.setEquip((opts.equip) || {});
  }

  /* ---- the animal's own shapes ---- */
  buildAnimal(animal, skin, inner, dark) {
    const head = this.headGroup;
    const g = this.group;
    const addEar = (obj) => { head.add(obj); this.ears.push(obj); return obj; };
    const horn = (mat, x, y, z, r, h, rz = 0, rx = 0) => {
      const m = mesh(new THREE.ConeGeometry(r, h, 8), mat, x, y, z);
      m.rotation.z = rz; m.rotation.x = rx;
      head.add(m);
      return m;
    };

    if (animal === "rat") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.28, 0.28, -0.02);
        ear.add(mesh(GEO.sphHi, skin, 0, 0.03, 0, 0.15, 0.15, 0.06));
        ear.add(mesh(GEO.sphHi, inner, 0, 0.03, 0.045, 0.09, 0.09, 0.03));
        addEar(ear);
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0.62, -0.3);
      tail.rotation.x = 0.5;
      for (let i = 0; i < 7; i++) {
        tail.add(mesh(GEO.sphHi, mat(0xe8b8b8), Math.sin(i * 0.9) * 0.16, -0.06 * i, -0.1 * i, 0.045, 0.045, 0.045));
      }
      g.add(tail); this.tails.push({ m: tail, wag: 1.0, base: 0.5 });
    } else if (animal === "ox") {
      for (const sx of [-1, 1]) {
        addEar(mesh(GEO.sphHi, skin, sx * 0.3, 0.2, 0, 0.12, 0.09, 0.06));
        const h = horn(mat(0xE8DCC0), sx * 0.22, 0.34, 0.02, 0.07, 0.3, sx * 0.9);
        void h;
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0.68, -0.3);
      tail.rotation.x = 0.4;
      tail.add(mesh(GEO.cyl, skin, 0, -0.2, 0, 0.035, 0.5, 0.035));
      tail.add(mesh(GEO.sphHi, mat(0x3a2a1e), 0, -0.46, 0, 0.06, 0.1, 0.06));
      g.add(tail); this.tails.push({ m: tail, wag: 0.5, base: 0.4 });
    } else if (animal === "tiger") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.28, 0.28, 0.0);
        ear.add(mesh(GEO.sphHi, skin, 0, 0.02, 0, 0.13, 0.12, 0.07));
        ear.add(mesh(GEO.sphHi, inner, 0, 0.02, 0.05, 0.07, 0.07, 0.03));
        addEar(ear);
      }
      const stripe = mat(0x2a1a10);
      for (let i = 0; i < 3; i++) {
        head.add(mesh(GEO.box, stripe, -0.30 + i * 0.3, 0.3, 0.16, 0.05, 0.14, 0.02));
      }
      for (const sx of [-1, 1]) head.add(mesh(GEO.box, stripe, sx * 0.22, 0.02, 0.34, 0.1, 0.03, 0.02));
      const tail = new THREE.Group();
      tail.position.set(0, 0.7, -0.3);
      tail.rotation.x = 0.5;
      for (let i = 0; i < 5; i++) tail.add(mesh(GEO.sphHi, i % 2 ? mat(0x2a1a10) : skin, Math.sin(i * 0.7) * 0.12, -0.1 * i, -0.08 * i, 0.06, 0.07, 0.06));
      g.add(tail); this.tails.push({ m: tail, wag: 1.2, base: 0.5 });
    } else if (animal === "rabbit") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.2, 0.26, -0.02);
        ear.rotation.z = sx * 0.26;
        const outer = mesh(latheGeo("earBunny", [[0.01, -0.06], [0.07, -0.02], [0.105, 0.12], [0.1, 0.34], [0.07, 0.46], [0.01, 0.5]]), skin, -sx * 0.03, 0, 0);
        outer.scale.set(1, 1, 0.62);
        ear.add(outer);
        const inn = mesh(latheGeo("earBunnyIn", [[0.01, 0.0], [0.055, 0.04], [0.075, 0.16], [0.06, 0.36], [0.01, 0.42]]), inner, -sx * 0.03, 0, 0.035);
        inn.scale.set(1, 1, 0.35);
        ear.add(inn);
        addEar(ear);
      }
      const tail = mesh(GEO.sphHi, mat(0xfff8f4), 0, 0.72, -0.33, 0.14, 0.14, 0.13);
      g.add(tail); this.tails.push({ m: tail, wag: 0.8, base: 0 });
    } else if (animal === "dragon") {
      for (const sx of [-1, 1]) {
        horn(mat(0xE8DCC0), sx * 0.15, 0.42, -0.02, 0.05, 0.26, sx * 0.35, -0.2);
        addEar(mesh(GEO.sphHi, skin, sx * 0.3, 0.16, -0.04, 0.1, 0.07, 0.05));
      }
      // a crest of little spines down the back of the head
      for (let i = 0; i < 4; i++) {
        head.add(mesh(new THREE.ConeGeometry(0.05, 0.16, 6), mat(0xc9a6ff), 0, 0.34 - i * 0.12, -0.28 - i * 0.03));
      }
      for (let i = 0; i < 4; i++) {
        g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 6), mat(0xc9a6ff), 0, 1.1 - i * 0.16, -0.3));
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0.62, -0.3);
      tail.rotation.x = 0.5;
      for (let i = 0; i < 6; i++) tail.add(mesh(GEO.sphHi, skin, Math.sin(i * 0.8) * 0.18, -0.08 * i, -0.1 * i, 0.075 - i * 0.006, 0.08, 0.07));
      g.add(tail); this.tails.push({ m: tail, wag: 0.9, base: 0.5 });
      // whiskers
      for (const sx of [-1, 1]) {
        const w = mesh(GEO.cyl, mat(0xf3ece2), sx * 0.3, -0.06, 0.3, 0.004, 0.3, 0.004);
        w.rotation.z = Math.PI / 2 + sx * 0.2;
        head.add(w);
      }
    } else if (animal === "snake") {
      // a smooth head, no ears, a flickering tongue
      head.add(mesh(GEO.sphHi, inner, 0, -0.1, 0.33, 0.14, 0.09, 0.14));
      const tongue = mesh(GEO.box, mat(0xd85a6a), 0, -0.14, 0.42, 0.02, 0.01, 0.13);
      head.add(tongue);
      this.tongue = tongue;
      const coil = new THREE.Group();
      coil.position.set(0, 0.42, -0.18);
      for (let i = 0; i < 14; i++) {
        const a = i * 0.62;
        coil.add(mesh(GEO.sphHi, i % 4 === 0 ? mat(0x9ac47a) : skin,
          Math.cos(a) * (0.34 - i * 0.016), 0.02 + i * 0.012, Math.sin(a) * (0.3 - i * 0.014),
          0.1 - i * 0.004, 0.09 - i * 0.003, 0.1 - i * 0.004));
      }
      g.add(coil); this.tails.push({ m: coil, wag: 0.3, base: 0 });
    } else if (animal === "horse") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.2, 0.34, 0.0);
        ear.rotation.z = sx * 0.2;
        ear.add(mesh(new THREE.ConeGeometry(0.09, 0.22, 8), skin, 0, 0.08, 0));
        addEar(ear);
      }
      // a mane over the brow and down the neck
      for (let i = 0; i < 5; i++) {
        head.add(mesh(GEO.box, mat(0x3a2418), 0, 0.4 - i * 0.09, -0.24 + i * 0.02, 0.16, 0.1, 0.16));
      }
      for (let i = 0; i < 4; i++) {
        g.add(mesh(GEO.box, mat(0x3a2418), 0, 1.12 - i * 0.16, -0.3, 0.2, 0.14, 0.14));
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0.7, -0.3);
      tail.rotation.x = 0.7;
      tail.add(mesh(GEO.cyl, mat(0x3a2418), 0, -0.24, 0, 0.07, 0.5, 0.07));
      g.add(tail); this.tails.push({ m: tail, wag: 0.8, base: 0.7 });
    } else if (animal === "sheep") {
      // wool
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        head.add(mesh(GEO.sphHi, mat(0xfffaf2), Math.cos(a) * 0.33, 0.22 + Math.sin(a) * 0.2, -0.06, 0.13, 0.13, 0.12));
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.add(mesh(GEO.sphHi, mat(0xfffaf2), Math.cos(a) * 0.32, 0.62 + Math.sin(a) * 0.2, -0.06, 0.14, 0.13, 0.13));
      }
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.3, 0.18, 0.02);
        ear.rotation.z = sx * 0.5;
        ear.add(mesh(GEO.sphHi, skin, 0, 0, 0, 0.11, 0.06, 0.07));
        addEar(ear);
        // curled horn
        const h = mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 14, Math.PI * 1.4), mat(0xE8DCC0), sx * 0.26, 0.3, 0.02);
        h.rotation.y = Math.PI / 2;
        head.add(h);
      }
      const tail = mesh(GEO.sphHi, mat(0xfffaf2), 0, 0.66, -0.32, 0.1, 0.1, 0.09);
      g.add(tail); this.tails.push({ m: tail, wag: 0.6, base: 0 });
    } else if (animal === "monkey") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.32, 0.08, 0.0);
        ear.add(mesh(GEO.sphHi, skin, 0, 0, 0, 0.1, 0.12, 0.05));
        ear.add(mesh(GEO.sphHi, inner, 0, 0, 0.035, 0.06, 0.07, 0.03));
        addEar(ear);
      }
      // a pale face patch
      head.add(mesh(GEO.sphHi, mat(0xE8C9A0), 0, -0.04, 0.3, 0.24, 0.22, 0.1));
      const tail = new THREE.Group();
      tail.position.set(0, 0.66, -0.3);
      tail.rotation.x = 0.4;
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        tail.add(mesh(GEO.sphHi, skin, Math.cos(a) * 0.2, -0.04 * i, -0.06 * i + Math.sin(a) * 0.05, 0.05, 0.05, 0.05));
      }
      g.add(tail); this.tails.push({ m: tail, wag: 1.4, base: 0.4 });
    } else if (animal === "rooster") {
      // comb, beak, wattle, tail feathers
      for (let i = 0; i < 4; i++) {
        head.add(mesh(GEO.sphHi, mat(0xd8304a), -0.09 + i * 0.06, 0.4 + (i === 1 || i === 2 ? 0.05 : 0), 0.12, 0.05, 0.07, 0.04));
      }
      head.add(mesh(new THREE.ConeGeometry(0.06, 0.14, 6), mat(0xf0b040), 0, -0.06, 0.42));
      head.add(mesh(GEO.sphHi, mat(0xd8304a), 0, -0.14, 0.4, 0.03, 0.06, 0.03));
      const tail = new THREE.Group();
      tail.position.set(0, 0.78, -0.26);
      for (let i = 0; i < 3; i++) {
        const f = mesh(new THREE.ConeGeometry(0.06, 0.5, 6), mat([0xd8304a, 0x2a8a5a, 0xe8a03a][i]), 0, 0.24, -0.1 - i * 0.06);
        f.rotation.x = -0.5 - i * 0.2;
        tail.add(f);
      }
      g.add(tail); this.tails.push({ m: tail, wag: 0.7, base: 0 });
    } else if (animal === "dog") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.32, 0.2, 0.0);
        ear.rotation.z = sx * 0.5;
        const flap = mesh(latheGeo("earPup", [[0.01, -0.02], [0.08, 0.0], [0.115, 0.16], [0.1, 0.34], [0.05, 0.42], [0.01, 0.44]]), skin, 0, -0.2, 0);
        flap.scale.set(1, 1, 0.5);
        ear.add(flap);
        addEar(ear);
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0.68, -0.3);
      tail.rotation.x = 0.6;
      tail.add(mesh(latheGeo("tailPup", [[0.02, 0], [0.07, 0.04], [0.09, 0.2], [0.05, 0.4], [0.01, 0.46]]), skin, 0, -0.2, 0));
      g.add(tail); this.tails.push({ m: tail, wag: 1.6, base: 0.6 });
    } else if (animal === "pig") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.26, 0.32, 0.02);
        ear.rotation.z = sx * 0.4;
        ear.add(mesh(new THREE.ConeGeometry(0.11, 0.14, 6), skin, 0, 0.04, 0));
        ear.add(mesh(new THREE.ConeGeometry(0.07, 0.09, 6), inner, 0, 0.03, 0.03));
        addEar(ear);
      }
      // the snout
      head.add(mesh(GEO.cyl, mat(0xF0B8C0), 0, -0.1, 0.42, 0.1, 0.06, 0.08)).rotation.x = Math.PI / 2;
      head.add(mesh(GEO.sphHi, dark, -0.035, -0.1, 0.46, 0.016, 0.02, 0.016));
      head.add(mesh(GEO.sphHi, dark, 0.035, -0.1, 0.46, 0.016, 0.02, 0.016));
      const tail = new THREE.Group();
      tail.position.set(0, 0.72, -0.3);
      const curl = mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 16, Math.PI * 1.6), skin, 0, 0.02, -0.02);
      curl.rotation.y = Math.PI / 2;
      tail.add(curl);
      g.add(tail); this.tails.push({ m: tail, wag: 1.1, base: 0 });
    }

    // a small gender accent
    if (this.gender === "girl") {
      const bow = new THREE.Group();
      bow.position.set(0.24, 0.34, 0.12);
      bow.rotation.z = -0.3;
      bow.add(mesh(GEO.sphHi, mat(0xff9ec4), -0.07, 0, 0, 0.075, 0.055, 0.04));
      bow.add(mesh(GEO.sphHi, mat(0xff9ec4), 0.07, 0, 0, 0.075, 0.055, 0.04));
      bow.add(mesh(GEO.sphHi, mat(0xffd6e6), 0, 0, 0.02, 0.032, 0.032, 0.032));
      this.headGroup.add(bow);
      this.bow = bow;
    } else if (this.gender === "boy") {
      const cap = new THREE.Group();
      cap.position.set(0, 0.34, 0.02);
      cap.add(mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8fb8e8), 0, 0, 0));
      cap.add(mesh(GEO.box, mat(0x7aa6da), 0, 0.02, 0.28, 0.34, 0.05, 0.22));
      this.headGroup.add(cap);
      this.cap = cap;
    } else {
      const scarf = mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 20), mat(mixHex(this.palette.accent, 0xffffff, 0.3)), 0, 1.0, 0);
      scarf.rotation.x = Math.PI / 2;
      this.group.add(scarf);
      this.scarf = scarf;
    }
  }

  /* ---- what you are wearing ---- */
  setEquip(eq) {
    const outfit = (eq && eq.outfit) || "none";
    const head = (eq && eq.head) || "none";
    const blanket = !!(eq && eq.blanket);
    const pillow = !!(eq && eq.pillow);

    if (outfit !== this.outfitName) { this.clearOutfit(); this.applyOutfit(outfit); this.outfitName = outfit; }
    if (head !== this.headName) { this.clearHead(); this.applyHead(head); this.headName = head; }
    if (blanket !== this.hasBlanket) { if (blanket) this.addBlanket(); else this.removeBlanket(); this.hasBlanket = blanket; }
    if (pillow !== this.hasPillow) { if (pillow) this.addPillow(); else this.removePillow(); this.hasPillow = pillow; }
    this.equip = { outfit, head, blanket, pillow };
  }

  clearOutfit() {
    if (this.outfitGroup) { this.group.remove(this.outfitGroup); this.outfitGroup = null; }
    this.body.material = this.furMat;
    this.belly.material = this.creamMat;
    this.belly.visible = true;
    this.body.scale.set(this.body.scale.x, 1, this.body.scale.z);
    for (const a of this.arms) a.children[0].material = this.furMat;
  }

  applyOutfit(name) {
    const grp = new THREE.Group();
    this.outfitGroup = grp;
    this.group.add(grp);

    if (name === "pajamas") {
      const m = new THREE.MeshLambertMaterial({ map: pajamaTexture(), color: 0xe2e9ff });
      this.body.material = m;
      this.belly.material = new THREE.MeshLambertMaterial({ map: pajamaTexture(), color: 0xf7faff });
      for (const a of this.arms) a.children[0].material = m;
    } else if (name === "silk") {
      const m = new THREE.MeshPhongMaterial({ color: 0xEAD4B4, shininess: 80, specular: 0x6a5a48 });
      this.body.material = m;
      this.belly.material = new THREE.MeshPhongMaterial({ color: 0xF8EAD8, shininess: 70, specular: 0x6a5a48 });
      for (const a of this.arms) a.children[0].material = m;
      const sash = mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 22), new THREE.MeshPhongMaterial({ color: 0xC9A878, shininess: 100 }), 0, 0.62, 0);
      sash.rotation.x = Math.PI / 2;
      sash.scale.set(1, 1, 0.94);
      grp.add(sash);
    } else if (name === "priest" || name === "monk" || name === "suit") {
      const cloth = name === "priest" ? 0x241f2e : name === "monk" ? 0x63635a : 0x2a3550;
      const robeMat = lam(cloth, { side: THREE.DoubleSide });
      const robe = mesh(new THREE.CylinderGeometry(0.3, 0.46, 0.86, 20, 1, true), robeMat, 0, 0.68, 0);
      robe.scale.set(1, 1, 0.94);
      grp.add(robe);
      this.belly.visible = false;
      if (name === "priest") {
        const collar = mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 18), lam(0xf2f0ea), 0, 1.06, 0);
        collar.rotation.x = Math.PI / 2;
        grp.add(collar);
        grp.add(mesh(GEO.box, lam(0xd8b060), 0, 0.86, 0.3, 0.045, 0.24, 0.02));
        grp.add(mesh(GEO.box, lam(0xd8b060), 0, 0.92, 0.3, 0.14, 0.045, 0.02));
      } else if (name === "monk") {
        const sash = mesh(GEO.box, lam(0x8a4a38), 0.04, 0.82, 0.28, 0.72, 0.12, 0.05);
        sash.rotation.z = 0.42;
        grp.add(sash);
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 9) * Math.PI;
          grp.add(mesh(GEO.sphHi, lam(0x7a5a3a), Math.cos(a) * 0.24, 0.98 + Math.sin(a) * 0.14, 0.16, 0.03, 0.03, 0.03));
        }
      } else {
        grp.add(mesh(GEO.box, lam(0xf2f2f4), 0, 0.92, 0.3, 0.2, 0.42, 0.03));
        grp.add(mesh(GEO.box, lam(0x8a2a3a), 0, 0.9, 0.32, 0.06, 0.34, 0.02));
        for (const sx of [-1, 1]) {
          const lapel = mesh(GEO.box, lam(0x1c2438), sx * 0.15, 0.92, 0.29, 0.14, 0.44, 0.03);
          lapel.rotation.z = sx * 0.2;
          grp.add(lapel);
        }
      }
    } else if (name === "sheer") {
      this.belly.visible = false;
      for (let i = 0; i < 3; i++) {
        const layer = mesh(new THREE.ConeGeometry(0.5 + i * 0.1, 0.98 - i * 0.08, 20, 1, true),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xf3ecff : i === 1 ? 0xe8dcff : 0xffeaf6,
            transparent: true, opacity: 0.24 - i * 0.05, side: THREE.DoubleSide,
            depthWrite: false, blending: THREE.AdditiveBlending
          }), 0, 0.72 + i * 0.03, 0);
        layer.scale.set(1, 1, 0.92);
        grp.add(layer);
      }
      const sparkle = sprite(glowTexture(), 0xfff0ff, 0.45, 1.4);
      sparkle.position.set(0, 0.9, 0.22);
      grp.add(sparkle);
      this.sparkle = sparkle;
    }
  }

  clearHead() {
    if (this.headwear) { this.headGroup.remove(this.headwear); this.headwear = null; }
  }

  applyHead(name) {
    if (name === "none" || !name) return;
    const grp = new THREE.Group();
    this.headwear = grp;
    this.headGroup.add(grp);
    if (name === "headband") {
      const ring = mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 20), lam(0xf7dcea), 0, 0.24, 0);
      ring.rotation.x = Math.PI / 2 - 0.12;
      grp.add(ring);
      for (const sx of [-1, 1]) {
        const ear = mesh(GEO.sphHi, lam(0xfff0f6), sx * 0.28, 0.55, -0.05, 0.13, 0.17, 0.09);
        ear.rotation.z = sx * 0.34;
        grp.add(ear);
        grp.add(mesh(GEO.sphHi, lam(0xf7cfe0), sx * 0.28, 0.53, 0.01, 0.06, 0.085, 0.035));
      }
    } else if (name === "mask") {
      const band = mesh(new THREE.TorusGeometry(0.37, 0.04, 6, 20), lam(0xe9d8ea), 0, 0.06, 0);
      band.rotation.x = Math.PI / 2;
      grp.add(band);
      const pad = mesh(GEO.sphHi, new THREE.MeshPhongMaterial({ color: 0xf6dcea, shininess: 60 }), 0, 0.06, 0.35, 0.24, 0.11, 0.06);
      grp.add(pad);
      grp.add(mesh(GEO.sphHi, lam(0xfdf1f6), 0, 0.06, 0.39, 0.14, 0.06, 0.03));
    } else if (name === "earplugs") {
      for (const sx of [-1, 1]) {
        grp.add(mesh(GEO.sphHi, lam(0xf7d6e2), sx * 0.335, 0.02, 0.02, 0.06, 0.085, 0.06));
        grp.add(mesh(GEO.sphHi, lam(0xfff2f7), sx * 0.335, 0.02, 0.06, 0.032, 0.04, 0.02));
      }
    } else if (name === "headset") {
      const band = mesh(new THREE.TorusGeometry(0.36, 0.04, 6, 22, Math.PI), lam(0x50506a), 0, 0.1, 0);
      grp.add(band);
      for (const sx of [-1, 1]) {
        const cup = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), lam(0x3a3a4e), sx * 0.37, 0.03, 0.02);
        cup.rotation.z = Math.PI / 2;
        grp.add(cup);
        const cupOuter = mesh(GEO.cyl, lam(0x8a8ab0), sx * 0.41, 0.03, 0.02, 0.05, 0.03, 0.05);
        cupOuter.rotation.z = Math.PI / 2;
        grp.add(cupOuter);
      }
      const mic = mesh(GEO.cyl, lam(0x3a3a4e), 0.3, -0.12, 0.22, 0.016, 0.26, 0.016);
      mic.rotation.x = 0.6;
      grp.add(mic);
    }
  }

  addBlanket() {
    const cape = new THREE.Group();
    const cloth = mesh(new THREE.ConeGeometry(0.56, 0.94, 18, 1, true), lam(0xdfe7f6, { side: THREE.DoubleSide }), 0, 0.82, -0.04);
    cloth.scale.set(1, 1, 0.9);
    cape.add(cloth);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      cape.add(mesh(GEO.sphHi, lam(0xeef3ff), Math.cos(a) * 0.25, 1.24, Math.sin(a) * 0.26 - 0.03, 0.085, 0.07, 0.085));
    }
    this.group.add(cape);
    this.blanketGroup = cape;
  }
  removeBlanket() {
    if (this.blanketGroup) { this.group.remove(this.blanketGroup); this.blanketGroup = null; }
  }
  addPillow() {
    const p = new THREE.Group();
    p.add(mesh(GEO.sphHi, lam(0xfdf6ec), 0, 0.9, 0.44, 0.3, 0.14, 0.22));
    p.add(mesh(GEO.sphHi, lam(0xf3e6d6), 0, 0.92, 0.42, 0.21, 0.09, 0.16));
    p.add(mesh(GEO.sphHi, lam(0xffe9a8), 0.09, 0.96, 0.53, 0.05, 0.05, 0.02));
    this.group.add(p);
    this.pillowGroup = p;
  }
  removePillow() {
    if (this.pillowGroup) { this.group.remove(this.pillowGroup); this.pillowGroup = null; }
  }

  /* ---- the golden ring and the number over the head ---- */
  setScore(n) {
    const value = Math.max(0, Math.min(999, Math.round(Number(n) || 0)));
    if (value === this.score && this.scoreGroup) return;
    const grew = value > this.score;
    this.score = value;
    if (value <= 0) {
      if (this.scoreGroup) this.scoreGroup.visible = false;
      return;
    }
    if (!this.scoreGroup) this.buildScore();
    this.scoreGroup.visible = true;
    if (grew) this.scorePop = 1;
    if (this.scoreTextValue !== value) {
      if (this.scoreLabel) this.scoreGroup.remove(this.scoreLabel);
      this.scoreLabel = textSprite(String(value), {
        size: 64, height: 0.26, color: "#FFF2C4", weight: 700
      });
      this.scoreLabel.position.set(0, 2.24, 0);
      this.scoreGroup.add(this.scoreLabel);
      this.scoreTextValue = value;
    }
  }

  buildScore() {
    const g = new THREE.Group();
    // the ring
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.022, 8, 44),
      new THREE.MeshBasicMaterial({
        color: 0xffd98a, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      })
    );
    this.haloRing.rotation.x = Math.PI / 2 - 0.12;
    this.haloRing.position.y = 2.02;
    g.add(this.haloRing);
    // a soft glow behind the ring
    this.haloGlow = sprite(glowTexture(), 0xffd27a, 0.24, 0.86);
    this.haloGlow.position.y = 2.02;
    g.add(this.haloGlow);
    // and the number
    this.scorePop = 1;
    this.group.add(g);
    this.scoreGroup = g;
    this.scoreTextValue = null;
  }

  /* ---- the long climb: every level sparkles, every ten changes the body,
     every hundred changes the size of the whole character ---- */
  setLevel(level) {
    const lv = Math.max(0, Math.round(Number(level) || 0));
    const stage = Math.min(3, Math.floor(lv / 10));
    const tier = Math.min(3, Math.floor(lv / 100));
    if (lv === this.level && stage === this.stage && tier === this.sizeTier && this.evo) return;
    const grewStage = stage !== this.stage;
    this.level = lv;
    this.stage = stage;
    this.sizeTier = tier;
    this.group.scale.setScalar([1, 1.32, 1.55, 1.75][tier]);
    this.applyStage(stage);
    this.applyLevelSparks(lv);
    if (grewStage && lv > 0) this.celebrate(1.6);
  }

  applyStage(stage) {
    if (this.evo) { this.group.remove(this.evo); this.evo = null; }
    if (this.crown) { this.headGroup.remove(this.crown); this.crown = null; }
    const w = [1, 1.08, 1.16, 1.22][stage];
    this.body.scale.set(this.baseBodyScale.x * w, 1, this.baseBodyScale.z * w);
    this.belly.scale.x = 0.235 * w;
    this.arms.forEach((a, i) => {
      a.position.x = (i === 0 ? -1 : 1) * 0.285 * w * (this.animal === "capybara" ? 1.1 : 1);
    });
    // the face sharpens with each moult
    const sharp = [1.12, 1.02, 0.94, 0.9][stage];
    for (const e of this.eyes) e.scale.y = sharp;
    if (this.brows) { for (const b of this.brows) this.headGroup.remove(b); this.brows = null; }
    if (stage >= 1) {
      this.brows = [];
      for (const sx of [-1, 1]) {
        const brow = mesh(GEO.box, mat(0x2a2130), sx * 0.15, 0.2, 0.40, 0.1, 0.022, 0.02);
        brow.rotation.z = sx * (0.16 + stage * 0.1);
        this.headGroup.add(brow);
        this.brows.push(brow);
      }
    }
    if (stage < 1) return;

    const grp = new THREE.Group();
    this.group.add(grp);
    this.evo = grp;
    const gold = new THREE.MeshPhongMaterial({ color: 0xe8c060, shininess: 90, specular: 0xfff2c0 });
    const pearl = new THREE.MeshPhongMaterial({ color: 0xf4ecff, shininess: 120, specular: 0xffffff });
    const silk = lam(stage >= 3 ? 0xf6dfa8 : stage >= 2 ? 0xcfc0f0 : 0xf7dce8, { side: THREE.DoubleSide });

    // a chest plate and shoulder caps
    if (stage >= 2) {
      const chest = mesh(latheGeo("chestPlate", [[0.02, 0], [0.2, 0.02], [0.27, 0.12], [0.22, 0.3], [0.02, 0.34]]),
        stage >= 3 ? gold : pearl, 0, 0.82, 0.06, 1, 1, 0.6);
      grp.add(chest);
      for (const sx of [-1, 1]) {
        grp.add(mesh(GEO.sphHi, stage >= 3 ? gold : pearl, sx * 0.33 * w, 1.02, 0, 0.13, 0.1, 0.13));
      }
      // a short cape at the back
      const cape = mesh(new THREE.ConeGeometry(0.4 * w, 0.7, 16, 1, true), silk, 0, 0.92, -0.16);
      cape.scale.set(1, 1, 0.7);
      grp.add(cape);
    }
    // wings: buds, then a spread, then wings of light
    const wingMat = stage >= 3
      ? new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      : stage >= 2 ? new THREE.MeshPhongMaterial({ color: 0xf6f0ff, shininess: 60, specular: 0xffffff, side: THREE.DoubleSide })
      : lam(0xffffff, { side: THREE.DoubleSide });
    this.wings = [];
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.22 * w, 1.02, -0.18);
      const feathers = stage >= 3 ? 6 : stage >= 2 ? 5 : 2;
      for (let i = 0; i < feathers; i++) {
        const len = (stage >= 3 ? 0.72 : stage >= 2 ? 0.52 : 0.26) * (1 - i * 0.08);
        const f = mesh(new THREE.ConeGeometry(0.12, len, 8), wingMat, 0, len * 0.4, -i * 0.05);
        f.rotation.z = sx * (0.5 + i * 0.14);
        f.rotation.x = -0.4 - i * 0.06;
        wing.add(f);
      }
      grp.add(wing);
      this.wings.push(wing);
    }
    // the crown and the great ring
    if (stage >= 3) {
      const crown = new THREE.Group();
      crown.position.y = 0.34;
      crown.add(mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 24), gold, 0, 0, 0));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        crown.add(mesh(new THREE.ConeGeometry(0.05, 0.16, 6), gold, Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24));
      }
      this.headGroup.add(crown);
      this.crown = crown;
      const bigRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      bigRing.rotation.x = Math.PI / 2 - 0.1;
      bigRing.position.y = 2.1;
      grp.add(bigRing);
      this.greatRing = bigRing;
      const glow = sprite(glowTexture(), 0xffe0a0, 0.2, 1.5);
      glow.position.set(0, 0.9, -0.55);
      grp.add(glow);
    }
    // a floor ring that marks a hundred-level guardian
    if (this.sizeTier >= 1) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 40),
        new THREE.MeshBasicMaterial({ color: this.sizeTier >= 2 ? 0xc9a6ff : 0xffd27a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      grp.add(ring);
      this.floorRing = ring;
    }
  }

  applyLevelSparks(level) {
    if (this.sparkGroup) { this.group.remove(this.sparkGroup); this.sparkGroup = null; }
    if (level <= 0) return;
    const count = Math.min(30, 8 + (level % 10) * 3 + Math.min(8, level * 0.08));
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.5 + Math.random() * 0.55;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.2 + Math.random() * 1.9;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i] = Math.random() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: level % 10 >= 7 ? 0xfff0b0 : 0xdfe8ff, size: 0.075,
      map: glowTexture(), transparent: true, opacity: 0.9, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false
    }));
    pts.userData.seed = seed;
    pts.userData.base = pos.slice();
    this.group.add(pts);
    this.sparkGroup = pts;

    // a mini lightning aura, one thread that flickers
    const boltMat = new THREE.LineBasicMaterial({ color: 0xdcefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const bolt = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.3, 0.55), new THREE.Vector3(0, 1.0, 0.55)]),
      boltMat);
    bolt.frustumCulled = false;
    this.group.add(bolt);
    this.miniBolt = bolt;
    this.nextMiniBolt = 2 + Math.random() * 3;
  }

  celebrate(seconds = 1.4) {
    this.celebrateT = seconds;
    this.celebrateUntil = performance.now() + seconds * 1000;
    if (!this.burstGroup) {
      this.burstGroup = new THREE.Group();
      this.group.add(this.burstGroup);
    }
    this.burst = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const sp = sprite(glowTexture(), i % 3 ? 0xfff0c0 : 0xc9e0ff, 0.95, 0.4);
      sp.position.set(0, 1.0, 0);
      sp.userData = { a, r0: 0.4, delay: i * 0.01 };
      this.burstGroup.add(sp);
      this.burst.push(sp);
    }
  }

  updateLevelFx(dt, t) {
    if (this.sparkGroup) {
      const arr = this.sparkGroup.geometry.attributes.position;
      const seed = this.sparkGroup.userData.seed;
      for (let i = 0; i < arr.count; i++) {
        const a = t * 0.6 + seed[i];
        arr.array[i * 3] = Math.cos(a) * (0.55 + Math.sin(t * 1.3 + seed[i]) * 0.12);
        arr.array[i * 3 + 1] = 0.25 + ((seed[i] + t * 0.25) % 1.9);
        arr.array[i * 3 + 2] = Math.sin(a) * (0.55 + Math.cos(t * 1.1 + seed[i]) * 0.12);
      }
      arr.needsUpdate = true;
      this.sparkGroup.material.opacity = 0.38 + 0.22 * Math.sin(t * 2.6);
    }
    // the little lightning
    if (this.miniBolt) {
      if (t > (this.nextMiniBolt || 0)) {
        this.nextMiniBolt = t + 2.4 + Math.random() * 3.2;
        const pts = [];
        let a = Math.random() * Math.PI * 2, y = 0.3, r = 0.55;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
        for (let i = 0; i < 5; i++) {
          a += (Math.random() - 0.5) * 1.1;
          r = clamp(r + (Math.random() - 0.5) * 0.3, 0.35, 0.85);
          y += 0.3 + Math.random() * 0.22;
          pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
        }
        this.miniBolt.geometry.dispose();
        this.miniBolt.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        this.miniBolt.userData.flash = 1;
      }
      const f = this.miniBolt.userData.flash || 0;
      this.miniBolt.material.opacity = f > 0 ? Math.max(0, f) * 0.85 : 0;
      this.miniBolt.userData.flash = Math.max(0, f - dt * 3.4);
    }
    // the celebration burst
    if (this.celebrateUntil) this.celebrateT = Math.max(0, (this.celebrateUntil - performance.now()) / 1000);
    if (this.celebrateT > 0) {
      const k = 1 - this.celebrateT / 1.4;
      for (const sp of this.burst) {
        const d = sp.userData;
        const rr = 0.4 + k * 1.9;
        sp.position.set(Math.cos(d.a) * rr, 1.0 + k * 0.9 + Math.sin(d.a * 3) * 0.2, Math.sin(d.a) * rr);
        sp.material.opacity = Math.max(0, 0.95 - k);
        sp.scale.setScalar(0.4 + k * 0.5);
      }
      if (this.greatRing) this.greatRing.scale.setScalar(1 + k * 0.25);
      const pop = 1 + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.14;
      this.group.scale.setScalar([1, 1.32, 1.55, 1.75][this.sizeTier] * pop);
    } else if (this.group.scale.x !== [1, 1.32, 1.55, 1.75][this.sizeTier]) {
      this.group.scale.setScalar([1, 1.32, 1.55, 1.75][this.sizeTier]);
    }
    if (this.greatRing) this.greatRing.rotation.z = t * 0.6;
    if (this.floorRing) this.floorRing.rotation.z = -t * 0.35;
    if (this.wings) {
      for (let i = 0; i < this.wings.length; i++) {
        const sx = i === 0 ? -1 : 1;
        this.wings[i].rotation.z = sx * (0.06 + Math.sin(t * 1.1 + i) * 0.05);
      }
    }
  }

  updateHalo(dt, t) {
    if (!this.scoreGroup || !this.scoreGroup.visible) return;
    const ring = this.haloRing;
    ring.rotation.z = t * 0.9;
    ring.position.y = 2.02 + Math.sin(t * 1.4) * 0.02;
    const pop = this.scorePop;
    if (pop > 0) this.scorePop = Math.max(0, pop - dt * 2.2);
    const k = 1 + pop * 0.35;
    this.scoreGroup.scale.setScalar(k);
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    this.haloGlow.material.opacity = (0.18 + pop * 0.3) * pulse;
    ring.material.opacity = 0.75 + 0.25 * pulse;
    if (this.scoreLabel) {
      this.scoreLabel.position.y = 2.22 + Math.sin(t * 1.4) * 0.02 + pop * 0.1;
      this.scoreLabel.material.opacity = 0.9 + 0.1 * pulse;
    }
  }

  /* ---- life ---- */
  update(dt, t) {
    const moving = this.speed > 0.15;
    if (moving) this.walkPhase += dt * (4.0 + this.speed * 0.8);
    const sw = moving ? Math.sin(this.walkPhase) : Math.sin(t * 1.3) * 0.12;

    this.group.position.y = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.06 : Math.sin(t * 1.3) * 0.012;

    this.feet[0].position.z = 0.045 + sw * 0.13;
    this.feet[1].position.z = 0.045 - sw * 0.13;
    this.feet[0].position.y = 0.085 + Math.max(0, sw) * 0.05;
    this.feet[1].position.y = 0.085 + Math.max(0, -sw) * 0.05;

    this.arms[0].rotation.x = -sw * 0.55;
    this.arms[1].rotation.x = sw * 0.55;
    this.arms[0].rotation.z = 0.42 + Math.sin(t * 1.1) * 0.03;
    this.arms[1].rotation.z = -0.42 - Math.sin(t * 1.1) * 0.03;

    // head: breathing bob, a slow curious turn, a tilt with the step
    const breathe = 1 + Math.sin(t * 1.15) * 0.014;
    this.headGroup.position.y = 1.44 + Math.sin(t * 1.15) * 0.012 + (moving ? Math.abs(Math.sin(this.walkPhase)) * 0.02 : 0);
    this.headGroup.rotation.z = sw * 0.05 + Math.sin(t * 0.5) * 0.015;
    this.headGroup.rotation.y = moving ? Math.sin(this.walkPhase * 0.5) * 0.05 : Math.sin(t * 0.35) * 0.09;
    this.body.scale.y = breathe;

    // blink
    const blink = (t % 4.6) > 4.42 ? 0.12 : 1;
    for (const e of this.eyes) e.scale.y = 1.12 * blink;

    // tail
    for (const tail of this.tails) {
      if (!tail.wag) continue;
      tail.m.rotation.z = Math.sin(t * tail.wag + this.walkPhase * 0.4) * 0.18;
      tail.m.rotation.x = (tail.base || 0) + Math.sin(t * tail.wag * 0.6) * 0.06;
    }
    // ears sway
    for (const ear of this.ears) {
      ear.rotation.x = Math.sin(t * 0.7 + ear.position.x * 8) * 0.035;
    }
    this.aura.material.opacity = 0.2 + (moving ? 0.08 : 0.04) * Math.sin(t * 2);
    this.updateHalo(dt, t);
    this.updateLevelFx(dt, t);
    if (this.tongue) this.tongue.scale.z = 0.7 + 0.5 * Math.abs(Math.sin(t * 2.2));
    if (this.sparkle) this.sparkle.material.opacity = 0.3 + 0.2 * Math.sin(t * 1.6);
  }
}

let _pajama = null;
function pajamaTexture() {
  if (_pajama) return _pajama;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#e2e9ff"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,255,0.75)";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.beginPath(); g.arc(x * 16 + (y % 2 ? 8 : 0), y * 16, 3, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(200,170,225,0.35)";
  for (let i = 0; i < 14; i++) {
    g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1.6, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  _pajama = t;
  return t;
}

export const OUTFITS = ["none", "priest", "monk", "suit", "pajamas", "silk", "sheer"];
export const HEADS = ["none", "headband", "mask", "earplugs", "headset"];

export function equipToMask(eq) {
  const oi = Math.max(0, OUTFITS.indexOf((eq && eq.outfit) || "none"));
  const hi = Math.max(0, HEADS.indexOf((eq && eq.head) || "none"));
  return (oi & 7) | ((hi & 7) << 3) | (eq && eq.blanket ? 64 : 0) | (eq && eq.pillow ? 128 : 0);
}
export function maskToEquip(m) {
  const n = Number(m) || 0;
  return {
    outfit: OUTFITS[n & 7] || "none",
    head: HEADS[(n >> 3) & 7] || "none",
    blanket: !!(n & 64),
    pillow: !!(n & 128)
  };
}
