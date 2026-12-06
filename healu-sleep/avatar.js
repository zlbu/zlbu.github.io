/* Healu Sleep — the little animal you walk around as.
   A soft vinyl-figure build: one smooth, high-segment skin, a big chibi head,
   glossy eyes with two highlights, a blush on each cheek, and twelve bodies that
   are unmistakably twelve different animals. After five quiet seconds the
   character lies down on the ground and sleeps, breathing slowly. */

import * as THREE from "./vendor/three.module.min.js";
import { glowTexture, sprite, textSprite, clamp } from "./props.js";

export const ANIMALS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake",
  "horse", "sheep", "monkey", "rooster", "dog", "pig"];
export const ANIMAL_LABEL = {
  rat: "Rat", ox: "Ox", tiger: "Tiger", rabbit: "Rabbit", dragon: "Dragon", snake: "Snake",
  horse: "Horse", sheep: "Sheep", monkey: "Monkey", rooster: "Rooster", dog: "Dog", pig: "Pig"
};
export const GENDERS = ["girl", "boy", "neutral"];

/* species first, mood only as a tint — so twelve animals never look alike */
const SPECIES = {
  rat: { fur: 0xb9b3c2, belly: 0xf3efe6, inner: 0xf2b6c2, accent: 0xe8a8b8, girth: 0.96 },
  ox: { fur: 0x6b4a34, belly: 0xd8c3a6, inner: 0xc9a06a, accent: 0xe8c46a, girth: 1.1 },
  tiger: { fur: 0xe8822e, belly: 0xfff0dc, inner: 0xf2c79a, accent: 0x2a1a10, girth: 1.05 },
  rabbit: { fur: 0xfbf3e6, belly: 0xfffaf2, inner: 0xf2b4c4, accent: 0xf6a8bc, girth: 0.98 },
  dragon: { fur: 0x3fae8c, belly: 0xd6f2e2, inner: 0x9fe0c8, accent: 0xf0cf7a, girth: 1.02 },
  snake: { fur: 0x5f9b52, belly: 0xdceec4, inner: 0xb8d89a, accent: 0xd8404a, girth: 0.94 },
  horse: { fur: 0x8a5433, belly: 0xdcb894, inner: 0xc79a70, accent: 0x2e1c12, girth: 1.05 },
  sheep: { fur: 0xfbf7ef, belly: 0xf2e8d8, inner: 0xe8d2c0, accent: 0x8a6a4a, girth: 1.06 },
  monkey: { fur: 0x8a5c3a, belly: 0xe8cfae, inner: 0xe8b8a0, accent: 0x5a3a22, girth: 1.0 },
  rooster: { fur: 0xf7f1e6, belly: 0xffffff, inner: 0xf0d8a0, accent: 0xd8303a, girth: 1.0 },
  dog: { fur: 0xd9a05c, belly: 0xf6e2c4, inner: 0xe8b8a0, accent: 0x2a1c14, girth: 1.02 },
  pig: { fur: 0xf3b8c4, belly: 0xffdde4, inner: 0xe89aaa, accent: 0xe07a92, girth: 1.1 }
};

const PALETTE = {
  girl: { accent: 0xff9ec4, soft: 0xffd6e6 },
  boy: { accent: 0x8fb8e8, soft: 0xd8e7f9 },
  neutral: { accent: 0xc9a6e8, soft: 0xeadff9 }
};

/* ------------------------------------------------------------ shared geometry */
const CACHE = {};
export const AVATAR_GEOMETRIES = [];
function G(name, make) {
  if (!CACHE[name]) { CACHE[name] = make(); AVATAR_GEOMETRIES.push(CACHE[name]); }
  return CACHE[name];
}
const SPH32 = () => G("s32", () => new THREE.SphereGeometry(1, 32, 24));
const SPH24 = () => G("s24", () => new THREE.SphereGeometry(1, 24, 18));
const SPH16 = () => G("s16", () => new THREE.SphereGeometry(1, 18, 14));
function lathe(name, pts, seg = 32) {
  return G(name, () => new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg
  ));
}

/* a soft round blush, drawn once */
let _blushTex = null;
function blushTexture() {
  if (_blushTex) return _blushTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, "rgba(255,140,175,0.85)");
  grd.addColorStop(0.45, "rgba(255,150,180,0.5)");
  grd.addColorStop(1, "rgba(255,150,180,0)");
  g.fillStyle = grd;
  g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  _blushTex = new THREE.CanvasTexture(c);
  _blushTex.colorSpace = THREE.SRGBColorSpace;
  return _blushTex;
}

let _shadowTex = null;
function shadowTexture() {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, "rgba(0,0,0,0.85)");
  grd.addColorStop(0.55, "rgba(0,0,0,0.35)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
}

/* a curve helper: a tube through points, smooth and round */
function tube(points, radius, material, radial = 10, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed);
  const geo = new THREE.TubeGeometry(curve, Math.max(8, points.length * 6), radius, radial, closed);
  AVATAR_GEOMETRIES.push(geo);
  return new THREE.Mesh(geo, material);
}

function capsule(radius, length, material) {
  const geo = new THREE.CapsuleGeometry(radius, length, 10, 20);
  return new THREE.Mesh(geo, material);
}

/* ------------------------------------------------------------ the character */

export class Avatar {
  constructor(opts = {}) {
    const animal = ANIMALS.includes(opts.animal) ? opts.animal : "rabbit";
    const gender = GENDERS.includes(opts.gender) ? opts.gender : "neutral";
    const sp = SPECIES[animal];
    const pal = PALETTE[gender];

    this.animal = animal;
    this.gender = gender;
    this.palette = pal;
    this.species = sp;

    /* materials, made for this character only (they are freed with its scene) */
    const mood = (hex, k = 0.1) => new THREE.Color(hex).lerp(new THREE.Color(pal.accent), k).getHex();
    const mk = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign(
      { color, roughness: 0.55, metalness: 0.04 }, o));
    this.furMat = mk(mood(sp.fur, gender === "neutral" ? 0.02 : 0.09));
    this.bellyMat = mk(sp.belly, { roughness: 0.62 });
    this.innerMat = mk(sp.inner, { roughness: 0.5 });
    this.darkMat = mk(0x241c2e, { roughness: 0.42 });
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0x151020, roughness: 0.1, metalness: 0.0, emissive: 0x0a0712, emissiveIntensity: 1
    });
    this.glossMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.blushMat = new THREE.MeshBasicMaterial({
      map: blushTexture(), transparent: true, opacity: 0.75, depthWrite: false
    });

    this.group = new THREE.Group();
    this.speed = 0;
    this.walkPhase = 0;
    this.outfitName = "none";
    this.headName = "none";
    this.outfitGroup = null;
    this.headwear = null;
    this.tails = [];
    this.ears = [];
    this.eyes = [];
    this.sleepEyes = [];
    this.sleepBlend = 0;
    this.sleeping = false;
    this.idleT = 0;
    /* the floor the character stands on: 0 for the plaza, a raised surface
       (a bed, a table, a boulder, a loft deck) for anything above it */
    this.baseY = 0;

    const girth = sp.girth;

    /* ---- body: two soft volumes that read as one pear ---- */
    this.body = new THREE.Mesh(SPH32(), this.furMat);
    this.body.scale.set(0.40 * girth, 0.30, 0.37 * girth);
    this.body.position.y = 0.70;
    this.group.add(this.body);

    const hip = new THREE.Mesh(SPH32(), this.furMat);
    hip.scale.set(0.50 * girth, 0.40, 0.45 * girth);
    hip.position.y = 0.42;
    this.group.add(hip);
    this.hip = hip;

    /* belly patch */
    this.belly = new THREE.Mesh(SPH32(), this.bellyMat);
    this.belly.scale.set(0.29 * girth, 0.27, 0.17);
    this.belly.position.set(0, 0.50, 0.31);
    this.group.add(this.belly);

    /* a low chest fur tuft, so the front reads soft */
    const tuft = new THREE.Mesh(SPH24(), this.bellyMat);
    tuft.scale.set(0.13, 0.09, 0.07);
    tuft.position.set(0, 0.80, 0.28);
    this.group.add(tuft);

    /* ---- neck: a short column that sinks both ways ---- */
    const neck = new THREE.Mesh(SPH24(), this.furMat);
    neck.scale.set(0.24, 0.16, 0.22);
    neck.position.y = 0.90;
    this.group.add(neck);

    /* ---- head: the big chibi skull ---- */
    const head = new THREE.Group();
    head.position.y = 1.26;
    this.headGroup = head;
    this.group.add(head);
    this.head = head;

    const skull = new THREE.Mesh(SPH32(), this.furMat);
    skull.scale.set(0.55, 0.52, 0.52);
    head.add(skull);
    this.skull = skull;

    /* cheeks: two soft volumes that fatten the lower face */
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(SPH32(), this.furMat);
      cheek.scale.set(0.23, 0.19, 0.21);
      cheek.position.set(sx * 0.25, -0.15, 0.29);
      head.add(cheek);
    }

    /* ---- face: muzzle, nose, mouth ---- */
    const muzzle = new THREE.Mesh(SPH24(), this.bellyMat);
    muzzle.position.set(0, -0.12, 0.36);
    muzzle.scale.set(0.23, 0.16, 0.17);
    head.add(muzzle);
    this.muzzle = muzzle;

    /* every species wears its own snout: nothing is shared but the shape of the head */
    if (animal === "rabbit" || animal === "sheep") muzzle.scale.set(0.19, 0.13, 0.15);
    if (animal === "rat") muzzle.scale.set(0.13, 0.10, 0.12);
    if (animal === "tiger") muzzle.scale.set(0.25, 0.15, 0.16);
    if (animal === "dog") muzzle.scale.set(0.26, 0.17, 0.20);
    if (animal === "monkey") muzzle.scale.set(0.18, 0.12, 0.14);
    if (animal === "dragon") muzzle.scale.set(0.22, 0.13, 0.20);
    if (animal === "rooster") { muzzle.visible = false; }
    if (animal === "pig") { muzzle.visible = false; }
    if (animal === "snake") muzzle.material = this.furMat;

    this.faceY = { eye: 0.06, nose: -0.05, mouth: -0.17 };

    /* ---- eyes: glossy, with two highlights ---- */
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(SPH24(), this.eyeMat);
      eye.scale.set(0.098, 0.118, 0.070);
      eye.position.set(sx * 0.198, 0.055, 0.442);
      eye.rotation.y = sx * 0.30;
      head.add(eye);
      this.eyes.push(eye);

      const g1 = new THREE.Mesh(SPH16(), this.glossMat);
      g1.scale.setScalar(0.032);
      g1.position.set(sx * 0.166, 0.095, 0.492);
      head.add(g1);
      const g2 = new THREE.Mesh(SPH16(), this.glossMat);
      g2.scale.setScalar(0.017);
      g2.position.set(sx * 0.235, 0.018, 0.488);
      head.add(g2);
      eye.userData.glints = [g1, g2];

      /* the sleeping lid: one soft curved line */
      const lid = new THREE.Mesh(
        G("lid", () => new THREE.TorusGeometry(0.072, 0.016, 8, 18, Math.PI)),
        this.darkMat
      );
      lid.position.set(sx * 0.198, 0.055, 0.462);
      lid.rotation.z = Math.PI;
      lid.rotation.y = sx * 0.30;
      lid.visible = false;
      head.add(lid);
      this.sleepEyes.push(lid);
    }

    /* ---- blush: a soft pink patch on each cheek ---- */
    this.blush = [];
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(SPH24(), this.blushMat);
      b.scale.set(0.115, 0.07, 0.05);
      b.position.set(sx * 0.305, -0.085, 0.365);
      b.rotation.y = sx * 0.55;
      head.add(b);
      this.blush.push(b);
    }

    /* ---- brows: two soft dashes, only for a grown guardian ---- */
    this.brows = null;

    /* ---- the animal's own shapes ---- */
    this.buildAnimal(head, sp);

    /* ---- arms and feet ---- */
    this.arms = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 0.42 * girth, 0.74, 0.20);
      arm.rotation.z = sx * 0.72;
      const limb = capsule(0.085, 0.20, this.furMat);
      limb.position.y = -0.14;
      arm.add(limb);
      const paw = new THREE.Mesh(SPH24(), this.bellyMat);
      paw.scale.set(0.085, 0.075, 0.085);
      paw.position.y = -0.27;
      arm.add(paw);
      this.group.add(arm);
      this.arms.push(arm);
    }

    this.feet = [];
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(SPH24(), this.furMat);
      f.scale.set(0.14, 0.085, 0.19);
      if (this.bigFeet) f.scale.set(0.16, 0.10, 0.24);
      f.position.set(sx * 0.19, 0.07, 0.30);
      this.group.add(f);
      this.feet.push(f);
    }

    /* ---- a private warm light, so the figure keeps its shading ---- */
    if (opts.lit !== false) {
      const warm = new THREE.PointLight(0xffe6cc, 6.5, 5.2, 2);
      warm.position.set(0.55, 1.55, 1.15);
      this.group.add(warm);
      this.lamp = warm;
      const rim = new THREE.PointLight(0xb9c8ff, 2.4, 4.6, 2);
      rim.position.set(-0.9, 1.35, -0.9);
      this.group.add(rim);
      this.rimLight = rim;
    }

    const shadow = new THREE.Mesh(G("shadowDisc", () => new THREE.CircleGeometry(0.62, 28)),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity: 0.42, depthWrite: false, color: 0x1a1420 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    this.group.add(shadow);
    this.shadow = shadow;

    this.aura = sprite(glowTexture(), 0xffe2b8, 0.22, 2.6);
    this.aura.position.y = 0.05;
    this.group.add(this.aura);

    /* ---- score / level state ---- */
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

    this.setEquip(opts.equip || {});
  }

  /* ---------------------------------------------------------------- species */
  buildAnimal(head, sp) {
    const a = this.animal;
    const fur = this.furMat, inner = this.innerMat, belly = this.bellyMat, dark = this.darkMat;
    const acc = new THREE.MeshStandardMaterial({ color: sp.accent, roughness: 0.5, metalness: 0.05 });
    this.accentMat = acc;
    const add = (m) => { this.group.add(m); return m; };
    const toHead = (m) => { head.add(m); return m; };

    const nose = (x, y, z, sx, sy, sz, mat = dark) => {
      const n = new THREE.Mesh(SPH24(), mat);
      n.position.set(x, y, z); n.scale.set(sx, sy, sz);
      head.add(n);
      return n;
    };
    /* the little mouth: two soft arcs under the nose */
    const smile = (y, z, w = 0.055, flip = 1) => {
      for (const sx of [-1, 1]) {
        const m = new THREE.Mesh(G("mouthArc", () => new THREE.TorusGeometry(0.045, 0.011, 6, 14, Math.PI)), dark);
        m.position.set(sx * w, y, z);
        m.rotation.z = sx > 0 ? Math.PI : Math.PI;
        m.rotation.y = sx * 0.2;
        head.add(m);
      }
    };

    /* ears in the twelve styles */
    const roundEar = (sx, x, y, z, rx, ry, rz, innerScale = 0.58) => {
      const ear = new THREE.Group();
      ear.position.set(x, y, z);
      ear.rotation.set(rx, ry, rz);
      const outer = new THREE.Mesh(SPH24(), fur);
      outer.scale.set(sx * 0.17, 0.18, 0.075);
      ear.add(outer);
      const inn = new THREE.Mesh(SPH24(), inner);
      inn.scale.set(sx * 0.11, 0.115, 0.045);
      inn.position.z = 0.05;
      ear.add(inn);
      head.add(ear);
      this.ears.push(ear);
      return ear;
    };

    if (a === "rat") {
      for (const sx of [-1, 1]) roundEar(sx, sx * 0.40, 0.36, -0.02, 0, sx * 0.35, sx * 0.18);
      /* pointed snout */
      this.muzzle.scale.set(0.15, 0.11, 0.13);
      this.muzzle.position.set(0, -0.14, 0.40);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 24), belly);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.14, 0.60);
      toHead(snout);
      nose(0, -0.14, 0.77, 0.045, 0.04, 0.03, acc);
      smile(-0.20, 0.62, 0.05);
      /* whiskers */
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
        const w = tube([sx * 0.07, -0.13 + i * 0.045, 0.66, sx * 0.36, -0.08 + i * 0.06, 0.50],
          0.005, belly, 4);
        toHead(w);
      }
      /* a long bare tail */
      const tail = tube([[0, 0.5, -0.36], [0.12, 0.72, -0.52], [0.34, 0.74, -0.5], [0.5, 0.55, -0.34], [0.56, 0.36, -0.22]], 0.045, inner);
      add(tail);
      this.tails.push({ m: tail, wag: 0.8, base: 0 });
      this.hideFeet = false;
    } else if (a === "ox") {
      for (const sx of [-1, 1]) roundEar(sx, sx * 0.42, 0.24, 0.0, 0, sx * 1.1, sx * 0.4, 0.5);
      /* wide muzzle and a gold nose ring */
      this.muzzle.scale.set(0.30, 0.19, 0.20);
      this.muzzle.position.set(0, -0.15, 0.42);
      nose(0, -0.10, 0.60, 0.06, 0.045, 0.035, dark);
      smile(-0.22, 0.56, 0.085);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 20), acc);
      ring.position.set(0, -0.17, 0.585);
      ring.rotation.y = 0.1;
      toHead(ring);
      /* broad, widely swept horns */
      for (const sx of [-1, 1]) {
        const horn = tube([[sx * 0.28, 0.30, 0.02], [sx * 0.56, 0.46, 0.0], [sx * 0.80, 0.62, 0.02], [sx * 0.86, 0.82, 0.08]], 0.062, belly, 9);
        toHead(horn);
        const tip = new THREE.Mesh(SPH16(), belly);
        tip.scale.setScalar(0.055); tip.position.set(sx * 0.86, 0.82, 0.08);
        toHead(tip);
      }
      const tail = tube([[0, 0.5, -0.36], [0, 0.32, -0.5], [0.04, 0.16, -0.56]], 0.022, fur, 6);
      add(tail);
      const tassel = new THREE.Mesh(SPH16(), acc);
      tassel.scale.set(0.05, 0.09, 0.05); tassel.position.set(0.04, 0.12, -0.56);
      add(tassel);
      this.tails.push({ m: tail, wag: 0.4, base: 0 });
    } else if (a === "tiger") {
      for (const sx of [-1, 1]) roundEar(sx, sx * 0.38, 0.35, -0.03, 0, sx * 0.3, sx * 0.15, 0.5);
      /* stripes across the head */
      /* the 王 mark on the brow, the way a tiger wears it */
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(i === 1 ? 0.20 : 0.15, 0.022, 0.02), acc);
        bar.position.set(0, 0.30 - i * 0.07, 0.44 + i * 0.012);
        toHead(bar);
      }
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const s = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.022, 6, 18, Math.PI * 0.26), acc);
          s.position.set(sx * 0.06, 0.14 - i * 0.16, 0.10);
          s.rotation.set(Math.PI / 2, 0, sx * (1.9 + i * 0.3));
          toHead(s);
        }
        /* dark ear tips */
        const tip = new THREE.Mesh(SPH16(), acc);
        tip.scale.set(0.075, 0.075, 0.05);
        tip.position.set(sx * 0.38, 0.52, -0.02);
        toHead(tip);
      }
      this.muzzle.scale.set(0.24, 0.17, 0.18);
      nose(0, -0.06, 0.55, 0.055, 0.04, 0.03, dark);
      smile(-0.19, 0.51, 0.055);
      /* body stripes */
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.024, 6, 26, Math.PI * 0.55), acc);
        s.position.set(0, 0.42 + i * 0.16, 0.02);
        s.rotation.set(Math.PI / 2, 0, 1.2 + i * 0.4);
        s.scale.set(1, 0.93, 1);
        add(s);
      }
      const tail = tube([[0, 0.5, -0.36], [0.1, 0.62, -0.58], [0.3, 0.6, -0.66], [0.46, 0.66, -0.54]], 0.05, fur, 8);
      add(tail);
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 6, 12), acc);
        r.position.set(0.1 + i * 0.13, 0.61, -0.59 + i * 0.03);
        r.rotation.x = Math.PI / 2;
        add(r);
      }
      this.tails.push({ m: tail, wag: 1.1, base: 0 });
    } else if (a === "rabbit") {
      /* long soft ears, a little droopy at the tip, exactly like the icon */
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.20, 0.34, -0.02);
        ear.rotation.set(-0.12, 0, sx * 0.20);
        const outer = new THREE.Mesh(lathe("earBunny", [
          [0.01, -0.02], [0.09, 0.02], [0.125, 0.16], [0.12, 0.40], [0.085, 0.62], [0.03, 0.72], [0.01, 0.74]
        ]), fur);
        outer.scale.set(1, 1, 0.55);
        ear.add(outer);
        const inn = new THREE.Mesh(lathe("earBunnyIn", [
          [0.01, 0.06], [0.055, 0.10], [0.082, 0.24], [0.075, 0.46], [0.035, 0.64], [0.01, 0.66]
        ]), inner);
        inn.scale.set(1, 1, 0.30);
        inn.position.z = 0.045;
        ear.add(inn);
        head.add(ear);
        this.ears.push(ear);
      }
      nose(0, -0.055, 0.575, 0.032, 0.026, 0.024, new THREE.MeshStandardMaterial({ color: 0xf09aaa, roughness: 0.45 }));
      smile(-0.145, 0.545, 0.045);
      /* a fluffy cotton tail */
      const tail = new THREE.Group();
      tail.position.set(0, 0.5, -0.42);
      const fluff = [[0, 0, 0, 0.13], [0.1, 0.06, 0.02, 0.09], [-0.1, 0.06, 0.02, 0.09], [0, 0.13, 0.02, 0.085], [0.05, -0.07, 0.02, 0.08], [-0.06, -0.07, 0.03, 0.08]];
      for (const [x, y, z, r] of fluff) {
        const p = new THREE.Mesh(SPH24(), belly);
        p.scale.setScalar(r);
        p.position.set(x, y, z);
        tail.add(p);
      }
      add(tail);
      this.tails.push({ m: tail, wag: 0.5, base: 0 });
      this.bigFeet = true;
    } else if (a === "dragon") {
      /* antler horns */
      for (const sx of [-1, 1]) {
        const horn = tube([[sx * 0.18, 0.42, -0.05], [sx * 0.26, 0.62, -0.12], [sx * 0.30, 0.80, -0.20]], 0.038, acc, 8);
        toHead(horn);
        const fork = tube([[sx * 0.26, 0.62, -0.12], [sx * 0.40, 0.74, -0.08]], 0.026, acc, 7);
        toHead(fork);
      }
      /* gold crest down the back of the head and spine */
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 12), acc);
        c.position.set(0, 0.40 - i * 0.12, -0.34 - i * 0.02);
        c.rotation.x = -0.5;
        toHead(c);
      }
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.17, 12), acc);
        c.position.set(0, 0.82 - i * 0.15, -0.34);
        c.rotation.x = -0.7;
        add(c);
      }
      /* long whiskers and a snout */
      for (const sx of [-1, 1]) {
        const w = tube([[sx * 0.08, -0.14, 0.52], [sx * 0.30, -0.20, 0.56], [sx * 0.52, -0.10, 0.44], [sx * 0.60, 0.06, 0.30]], 0.012, acc, 5);
        toHead(w);
      }
      this.muzzle.scale.set(0.24, 0.16, 0.22);
      nose(0, -0.06, 0.585, 0.045, 0.035, 0.03, acc);
      smile(-0.17, 0.55, 0.05);
      /* little wings */
      const wingMat = new THREE.MeshStandardMaterial({ color: sp.accent, roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      for (const sx of [-1, 1]) {
        const wing = new THREE.Group();
        wing.position.set(sx * 0.34, 0.64, -0.26);
        wing.rotation.set(0.35, sx * 0.75, sx * 0.55);
        for (let i = 0; i < 3; i++) {
          const mem = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52 + i * 0.10, 3), wingMat);
          mem.rotation.z = sx * (0.5 + i * 0.35);
          mem.position.set(sx * (0.16 + i * 0.09), 0.10 + i * 0.06, -i * 0.03);
          mem.scale.set(1, 1, 0.12);
          wing.add(mem);
        }
        add(wing);
        this.ears.push(wing);
      }
      const tail = tube([[0, 0.5, -0.36], [0.1, 0.44, -0.62], [0.28, 0.52, -0.78], [0.44, 0.44, -0.70]], 0.05, fur, 8);
      add(tail);
      const spade = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 8), acc);
      spade.position.set(0.47, 0.44, -0.68);
      spade.rotation.z = -1.1;
      add(spade);
      this.tails.push({ m: tail, wag: 0.7, base: 0 });
    } else if (a === "snake") {
      /* no ears: a cobra hood behind the head */
      const hood = new THREE.Mesh(lathe("hood", [
        [0.04, -0.16], [0.30, -0.10], [0.54, 0.08], [0.62, 0.34], [0.46, 0.52], [0.18, 0.54], [0.03, 0.48]
      ], 30), fur);
      hood.scale.set(1.10, 1.10, 0.30);
      hood.position.set(0, 0.10, -0.22);
      toHead(hood);
      const hoodBack = new THREE.Mesh(lathe("hoodB", [
        [0.03, -0.12], [0.24, -0.06], [0.44, 0.10], [0.50, 0.32], [0.34, 0.48], [0.03, 0.46]
      ], 26), inner);
      hoodBack.scale.set(1.20, 1.16, 0.20);
      hoodBack.position.set(0, 0.10, -0.34);
      toHead(hoodBack);
      const hoodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 6, 24, Math.PI), inner);
      hoodTrim.position.set(0, 0.20, -0.18);
      hoodTrim.rotation.z = Math.PI;
      toHead(hoodTrim);
      /* narrow slit eyes and a forked tongue */
      for (const e of this.eyes) e.scale.set(0.085, 0.105, 0.06);
      for (const sx of [-1, 1]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.02), this.darkMat);
        slit.position.set(sx * 0.198, 0.055, 0.487);
        slit.material = this.darkMat;
        head.add(slit);
      }
      this.muzzle.scale.set(0.14, 0.085, 0.13);
      this.muzzle.position.set(0, -0.11, 0.36);
      this.muzzle.material = fur;
      nose(0, -0.09, 0.53, 0.028, 0.018, 0.018, dark);
      const tongue = new THREE.Group();
      tongue.position.set(0, -0.14, 0.52);
      for (const sx of [-1, 1]) {
        const t = new THREE.Mesh(GEObox(), acc);
        t.scale.set(0.01, 0.008, 0.10);
        t.position.set(sx * 0.018, 0, 0.05);
        t.rotation.y = sx * 0.22;
        tongue.add(t);
      }
      head.add(tongue);
      this.tongue = tongue;
      /* the coil it rests on instead of legs */
      this.hideFeet = true;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.15, 16, 40), fur);
      coil.position.set(0, 0.17, -0.02);
      coil.rotation.x = Math.PI / 2;
      coil.scale.set(1.15, 1, 1.0);
      add(coil);
      this.coil = coil;
      const tip = new THREE.Mesh(SPH24(), fur);
      tip.scale.set(0.10, 0.10, 0.10);
      tip.position.set(0.32, 0.30, -0.22);
      add(tip);
      this.tails.push({ m: tip, wag: 0.5, base: 0 });
    } else if (a === "horse") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 16), fur);
        ear.position.set(sx * 0.24, 0.44, -0.02);
        ear.rotation.z = sx * 0.22;
        toHead(ear);
        this.ears.push(ear);
      }
      /* long forward muzzle */
      this.muzzle.scale.set(0.22, 0.18, 0.30);
      this.muzzle.position.set(0, -0.16, 0.46);
      nose(0, -0.14, 0.70, 0.05, 0.04, 0.04, acc);
      smile(-0.25, 0.63, 0.05);
      /* mane: over the brow and down the neck */
      const mane = tube([[0, 0.50, 0.10], [0, 0.58, -0.16], [0, 0.44, -0.34], [0, 0.20, -0.40], [0, -0.02, -0.36]], 0.07, acc, 8);
      toHead(mane);
      const mane2 = tube([[0, 1.06, -0.20], [0, 0.92, -0.30], [0, 0.72, -0.34]], 0.085, acc, 8);
      add(mane2);
      const forelock = new THREE.Mesh(SPH24(), acc);
      forelock.scale.set(0.12, 0.10, 0.10);
      forelock.position.set(0, 0.44, 0.20);
      toHead(forelock);
      const tail = tube([[0, 0.52, -0.36], [0, 0.34, -0.54], [0.02, 0.12, -0.62], [0.02, -0.02, -0.66]], 0.055, acc, 8);
      add(tail);
      this.tails.push({ m: tail, wag: 0.7, base: 0 });
    } else if (a === "sheep") {
      /* a cloud of wool over the whole body and the crown of the head */
      const woolMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.92, metalness: 0 });
      this.woolMat = woolMat;
      for (let i = 0; i < 14; i++) {
        const a2 = (i / 14) * Math.PI * 2;
        const p = new THREE.Mesh(SPH24(), woolMat);
        const rr = 0.27 + (i % 3) * 0.03;
        p.scale.setScalar(rr);
        p.position.set(Math.cos(a2) * 0.36, 0.58 + Math.sin(a2) * 0.22, -0.05 + Math.sin(a2 * 2) * 0.10);
        add(p);
      }
      for (let i = 0; i < 9; i++) {
        const a2 = (i / 9) * Math.PI * 2;
        const p = new THREE.Mesh(SPH24(), woolMat);
        p.scale.setScalar(0.19 + (i % 2) * 0.025);
        p.position.set(Math.cos(a2) * 0.38, 0.26 + Math.sin(a2) * 0.24, -0.16);
        toHead(p);
      }
      /* a smooth face under the wool */
      const face = new THREE.Mesh(SPH32(), new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.7 }));
      face.scale.set(0.27, 0.25, 0.17);
      face.position.set(0, -0.06, 0.37);
      toHead(face);
      this.muzzle = face;
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(SPH24(), new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.6 }));
        ear.scale.set(0.17, 0.07, 0.11);
        ear.position.set(sx * 0.44, 0.02, 0.10);
        ear.rotation.z = sx * 0.55;
        toHead(ear);
        /* curled horn */
        const horn = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.045, 8, 22, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.5 }));
        horn.position.set(sx * 0.36, 0.30, 0.14);
        horn.rotation.y = Math.PI / 2;
        horn.rotation.z = sx * 0.4;
        toHead(horn);
      }
      nose(0, -0.13, 0.50, 0.04, 0.028, 0.03, new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.4 }));
      smile(-0.20, 0.48, 0.04);
      /* keep the face clear of body wool */
      for (const e of this.eyes) { e.position.z = 0.49; }
      for (const b of this.blush) { b.position.z = 0.42; }
      this.tails.push({ m: new THREE.Mesh(SPH16(), fur), wag: 0, base: 0 });
      this.tails[this.tails.length - 1].m.scale.setScalar(0.11);
      this.tails[this.tails.length - 1].m.position.set(0, 0.52, -0.44);
      add(this.tails[this.tails.length - 1].m);
    } else if (a === "monkey") {
      for (const sx of [-1, 1]) roundEar(sx, sx * 0.47, 0.04, -0.01, 0, sx * 0.75, sx * 0.1, 0.66);
      /* a cream face mask */
      const mask = new THREE.Mesh(SPH32(), new THREE.MeshStandardMaterial({ color: 0xf0d6b4, roughness: 0.6 }));
      mask.scale.set(0.33, 0.32, 0.17);
      mask.position.set(0, -0.02, 0.35);
      toHead(mask);
      this.muzzle.scale.set(0.20, 0.14, 0.15);
      this.muzzle.position.set(0, -0.14, 0.48);
      nose(0, -0.08, 0.56, 0.035, 0.03, 0.025, dark);
      smile(-0.18, 0.53, 0.045);
      /* a long tail curling up */
      const tail = tube([[0, 0.5, -0.36], [0.06, 0.60, -0.62], [0.22, 0.78, -0.74], [0.40, 0.94, -0.62], [0.42, 1.02, -0.44]], 0.042, fur, 8);
      add(tail);
      this.tails.push({ m: tail, wag: 1.2, base: 0 });
      for (const e of this.eyes) e.position.z = 0.50;
    } else if (a === "rooster") {
      /* comb, beak, wattle */
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(SPH24(), acc);
        c.scale.set(0.085, 0.14 + (i === 1 ? 0.05 : 0), 0.07);
        c.position.set(-0.10 + i * 0.10, 0.50 + (i === 1 ? 0.03 : 0), 0.02);
        toHead(c);
      }
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0xf0b93c, roughness: 0.4 }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.10, 0.60);
      toHead(beak);
      const wattle = new THREE.Mesh(SPH24(), acc);
      wattle.scale.set(0.05, 0.075, 0.04);
      wattle.position.set(0, -0.22, 0.55);
      toHead(wattle);
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(SPH16(), inner);
        ear.scale.set(0.05, 0.06, 0.04);
        ear.position.set(sx * 0.34, 0.02, 0.18);
        toHead(ear);
      }
      /* a spread fan of tail feathers */
      const tail = new THREE.Group();
      tail.position.set(0, 0.50, -0.36);
      const cols = [0xd8304a, 0x2a8a5a, 0xe8a03a, 0x9a4ad8, 0xe8d060];
      for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.86, 10), new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.45, metalness: 0.1 }));
        const a2 = -0.72 + i * 0.36;
        f.position.set(Math.sin(a2) * 0.26, 0.46, -0.16);
        f.rotation.x = -0.32;
        f.rotation.z = a2 * 0.75;
        tail.add(f);
      }
      add(tail);
      this.tails.push({ m: tail, wag: 0.5, base: 0 });
      /* small wings */
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(SPH24(), belly);
        w.scale.set(0.07, 0.16, 0.11);
        w.position.set(sx * 0.42, 0.66, 0.02);
        w.rotation.z = sx * 0.4;
        add(w);
      }
    } else if (a === "dog") {
      /* floppy ears down each side */
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(lathe("earPup", [
          [0.02, 0.0], [0.09, -0.02], [0.12, 0.06], [0.11, 0.18], [0.06, 0.26], [0.02, 0.28]
        ]), fur);
        ear.scale.set(1, 1, 0.42);
        ear.position.set(sx * 0.44, 0.20, 0.02);
        ear.rotation.set(0.1, 0, sx * 0.9);
        toHead(ear);
        this.ears.push(ear);
      }
      this.muzzle.scale.set(0.26, 0.18, 0.22);
      this.muzzle.position.set(0, -0.13, 0.44);
      nose(0, -0.06, 0.60, 0.055, 0.04, 0.035, this.accentMat = new THREE.MeshStandardMaterial({ color: 0x2a1c16, roughness: 0.18 }));
      smile(-0.21, 0.57, 0.05);
      /* collar and tag */
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 10, 28), new THREE.MeshStandardMaterial({ color: 0xc8404a, roughness: 0.5 }));
      collar.position.set(0, 0.98, 0);
      collar.rotation.x = Math.PI / 2;
      this.group.add(collar);
      const tag = new THREE.Mesh(SPH16(), new THREE.MeshStandardMaterial({ color: 0xf0c85a, roughness: 0.25, metalness: 0.6 }));
      tag.scale.setScalar(0.045);
      tag.position.set(0, 0.90, 0.24);
      this.group.add(tag);
      const tail = tube([[0, 0.5, -0.36], [0.04, 0.66, -0.52], [0.16, 0.80, -0.56], [0.26, 0.84, -0.46]], 0.045, fur, 8);
      add(tail);
      this.tails.push({ m: tail, wag: 1.7, base: 0 });
    } else if (a === "pig") {
      /* folded triangular ears, tips forward */
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.17, 16), fur);
        ear.scale.set(1, 1, 0.55);
        ear.position.set(sx * 0.30, 0.40, 0.06);
        ear.rotation.set(0.55, 0, sx * 0.45);
        toHead(ear);
        this.ears.push(ear);
      }
      /* the broad flat snout — the thing that must never look like a hat */
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.13, 28), new THREE.MeshStandardMaterial({ color: 0xe98fa6, roughness: 0.42 }));
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.12, 0.53);
      toHead(snout);
      this.snout = snout;
      for (const sx of [-1, 1]) {
        const n = new THREE.Mesh(SPH16(), new THREE.MeshStandardMaterial({ color: 0x8a3a52, roughness: 0.5 }));
        n.scale.set(0.032, 0.042, 0.02);
        n.position.set(sx * 0.058, -0.12, 0.596);
        toHead(n);
      }
      smile(-0.235, 0.50, 0.05);
      /* a rounder, fatter body */
      this.body.scale.set(0.47, 0.42, 0.43);
      this.hip.scale.set(0.48, 0.35, 0.44);
      /* the spring-curl tail */
      const pts = [];
      for (let i = 0; i < 12; i++) {
        const a2 = i * 0.72;
        pts.push([0.02 + Math.cos(a2) * (0.10 + i * 0.008), 0.52 + Math.sin(a2) * (0.10 + i * 0.008), -0.44 - i * 0.012]);
      }
      const tail = tube(pts, 0.03, inner, 7);
      add(tail);
      this.tails.push({ m: tail, wag: 0.9, base: 0 });
    }

    void nose; void add;
  }

  /* ---------------------------------------------------------------- clothes */
  setEquip(eq) {
    const outfit = (eq && eq.outfit) || "none";
    const head = (eq && eq.head) || "none";
    const blanket = !!(eq && eq.blanket);
    const pillow = !!(eq && eq.pillow);

    if (outfit !== this.outfitName) { this.clearOutfit(); this.applyOutfit(outfit); this.outfitName = outfit; }
    if (head !== this.headName) { this.clearHead(); this.applyHead(head); this.headName = head; }
    if (blanket !== !!this.blanketGroup) { if (blanket) this.addBlanket(); else this.removeBlanket(); }
    if (pillow !== !!this.pillowGroup) { if (pillow) this.addPillow(); else this.removePillow(); }
    this.equip = { outfit, head, blanket, pillow };
  }

  clearOutfit() {
    if (this.outfitGroup) { this.group.remove(this.outfitGroup); this.outfitGroup = null; }
    this.body.material = this.furMat;
    this.belly.material = this.bellyMat;
    this.belly.visible = true;
    for (const a of this.arms) a.children[0].material = this.furMat;
  }

  applyOutfit(name) {
    const grp = new THREE.Group();
    this.outfitGroup = grp;
    this.group.add(grp);
    const cloth = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.72, metalness: 0.03 }, extra || {}));

    if (name === "pajamas") {
      const m = cloth(0xe2e9ff);
      this.body.material = m; this.hip.material = m;
      this.belly.material = cloth(0xf7faff);
      for (const a of this.arms) a.children[0].material = m;
      for (let i = 0; i < 6; i++) {
        const d = new THREE.Mesh(SPH16(), cloth(0xc8d8f0));
        d.scale.setScalar(0.03);
        d.position.set(-0.3 + (i % 3) * 0.3, 0.5 + Math.floor(i / 3) * 0.3, 0.40);
        grp.add(d);
      }
    } else if (name === "silk") {
      const m = cloth(0xEAD4B4, { roughness: 0.35, metalness: 0.15 });
      m.side = THREE.DoubleSide;
      this.body.material = m;
      this.belly.material = cloth(0xF8EAD8);
      for (const a of this.arms) a.children[0].material = m;
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 32), cloth(0xC9A878, { metalness: 0.4, roughness: 0.4 }));
      sash.rotation.x = Math.PI / 2;
      sash.position.y = 0.62;
      sash.scale.set(1, 0.95, 1);
      grp.add(sash);
    } else if (name === "priest" || name === "monk" || name === "suit") {
      const c = name === "priest" ? 0x241f2e : name === "monk" ? 0x63635a : 0x2a3550;
      const robeMat = cloth(c, { side: THREE.DoubleSide });
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 0.92, 28, 1, true), robeMat);
      robe.position.y = 0.58;
      robe.scale.set(1, 1, 0.94);
      grp.add(robe);
      this.belly.visible = false;
      if (name === "monk") {
        const sash = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.06), cloth(0x8a4a38));
        sash.position.set(0.04, 0.78, 0.3);
        sash.rotation.z = 0.42;
        grp.add(sash);
      } else if (name === "priest") {
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 24), cloth(0xf2f0ea));
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 1.0;
        grp.add(collar);
      } else {
        const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.04), cloth(0xf2f2f4));
        shirt.position.set(0, 0.86, 0.32);
        grp.add(shirt);
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.02), cloth(0x8a2a3a));
        tie.position.set(0, 0.84, 0.35);
        grp.add(tie);
      }
    } else if (name === "sheer") {
      this.belly.visible = false;
      for (let i = 0; i < 3; i++) {
        const layer = new THREE.Mesh(new THREE.ConeGeometry(0.56 + i * 0.1, 1.0 - i * 0.08, 26, 1, true),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xf3ecff : i === 1 ? 0xe8dcff : 0xffeaf6,
            transparent: true, opacity: 0.26 - i * 0.05, side: THREE.DoubleSide,
            depthWrite: false, blending: THREE.AdditiveBlending
          }));
        layer.position.y = 0.66 + i * 0.03;
        layer.scale.set(1, 1, 0.92);
        grp.add(layer);
      }
      const sparkle = sprite(glowTexture(), 0xfff0ff, 0.45, 1.4);
      sparkle.position.set(0, 0.9, 0.3);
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
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.045, 8, 30), new THREE.MeshStandardMaterial({ color: 0xf7dcea, roughness: 0.5 }));
      ring.rotation.x = Math.PI / 2 - 0.12;
      ring.position.y = 0.30;
      grp.add(ring);
    } else if (name === "mask") {
      const pad = new THREE.Mesh(SPH24(), new THREE.MeshStandardMaterial({ color: 0xf6dcea, roughness: 0.4 }));
      pad.scale.set(0.22, 0.10, 0.06);
      pad.position.set(0, -0.02, 0.47);
      grp.add(pad);
    } else if (name === "earplugs") {
      for (const sx of [-1, 1]) {
        const p = new THREE.Mesh(SPH16(), new THREE.MeshStandardMaterial({ color: 0xf7d6e2, roughness: 0.5 }));
        p.scale.set(0.06, 0.075, 0.06);
        p.position.set(sx * 0.42, 0.02, 0.02);
        grp.add(p);
      }
    } else if (name === "headset") {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.035, 8, 30, Math.PI), new THREE.MeshStandardMaterial({ color: 0x50506a, roughness: 0.4 }));
      band.position.y = 0.12;
      grp.add(band);
      for (const sx of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0x3a3a4e, roughness: 0.5 }));
        cup.rotation.z = Math.PI / 2;
        cup.position.set(sx * 0.46, 0.04, 0.02);
        grp.add(cup);
      }
    }
  }

  addBlanket() {
    const cape = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.96, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xdfe7f6, roughness: 0.8, side: THREE.DoubleSide }));
    cloth.position.y = 0.62;
    cloth.scale.set(1, 1, 0.9);
    cape.add(cloth);
    this.group.add(cape);
    this.blanketGroup = cape;
  }
  removeBlanket() { if (this.blanketGroup) { this.group.remove(this.blanketGroup); this.blanketGroup = null; } }
  addPillow() {
    const p = new THREE.Group();
    const b = new THREE.Mesh(SPH24(), new THREE.MeshStandardMaterial({ color: 0xfdf6ec, roughness: 0.7 }));
    b.scale.set(0.30, 0.14, 0.22);
    b.position.set(0, 0.86, 0.5);
    p.add(b);
    this.group.add(p);
    this.pillowGroup = p;
  }
  removePillow() { if (this.pillowGroup) { this.group.remove(this.pillowGroup); this.pillowGroup = null; } }

  /* ---------------------------------------------------------------- sleeping */
  setSleeping(on) {
    if (this.sleeping === on) return;
    this.sleeping = on;
    if (on) {
      this.idleT = 0;
      this.ensureZzz();
    }
  }

  ensureZzz() {
    if (this.zzz) return;
    const sp = textSprite("z z", { size: 44, height: 0.30, color: "#E8E4FF" });
    sp.position.set(0.30, 1.70, 0.10);
    sp.material.opacity = 0;
    this.group.add(sp);
    this.zzz = sp;
  }

  /* ---------------------------------------------------------------- score, level */
  setScore(n) {
    const value = Math.max(0, Math.min(999, Math.round(Number(n) || 0)));
    if (value === this.score && this.scoreGroup) return;
    const grew = value > this.score;
    this.score = value;
    if (value <= 0) { if (this.scoreGroup) this.scoreGroup.visible = false; return; }
    if (!this.scoreGroup) this.buildScore();
    this.scoreGroup.visible = true;
    if (grew) this.scorePop = 1;
    if (this.scoreTextValue !== value) {
      if (this.scoreLabel) this.scoreGroup.remove(this.scoreLabel);
      this.scoreLabel = textSprite(String(value), { size: 64, height: 0.26, color: "#FFF2C4", weight: 700 });
      this.scoreLabel.position.set(0, 2.16, 0);
      this.scoreGroup.add(this.scoreLabel);
      this.scoreTextValue = value;
    }
  }

  buildScore() {
    const g = new THREE.Group();
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.02, 10, 52),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    this.haloRing.rotation.x = Math.PI / 2 - 0.12;
    this.haloRing.position.y = 1.94;
    g.add(this.haloRing);
    this.haloGlow = sprite(glowTexture(), 0xffd27a, 0.24, 0.9);
    this.haloGlow.position.y = 1.94;
    g.add(this.haloGlow);
    this.group.add(g);
    this.scoreGroup = g;
    this.scoreTextValue = null;
  }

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
    this.body.scale.set(this.baseBodyX ? 1 : this.body.scale.x * w, this.body.scale.y, this.body.scale.z);
    if (!this.baseBodyX) { this.baseBodyX = true; }
    if (this.brows) { for (const b of this.brows) this.headGroup.remove(b); this.brows = null; }
    const sharp = [1.14, 1.06, 0.98, 0.92][stage];
    for (const e of this.eyes) e.scale.y = 0.118 * sharp;
    if (stage >= 1) {
      this.brows = [];
      for (const sx of [-1, 1]) {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.02), this.darkMat);
        brow.position.set(sx * 0.20, 0.24, 0.47);
        brow.rotation.z = sx * (0.16 + stage * 0.1);
        this.headGroup.add(brow);
        this.brows.push(brow);
      }
    }
    if (stage < 1) return;

    const grp = new THREE.Group();
    this.group.add(grp);
    this.evo = grp;
    const gold = new THREE.MeshStandardMaterial({ color: 0xe8c060, roughness: 0.28, metalness: 0.7 });
    const silk = new THREE.MeshStandardMaterial({ color: stage >= 3 ? 0xf6dfa8 : 0xcfc0f0, roughness: 0.5, side: THREE.DoubleSide });

    if (stage >= 2) {
      for (const sx of [-1, 1]) {
        const cap = new THREE.Mesh(SPH24(), gold);
        cap.scale.set(0.13, 0.08, 0.13);
        cap.position.set(sx * 0.40 * w, 0.94, 0);
        grp.add(cap);
      }
      const cape = new THREE.Mesh(new THREE.ConeGeometry(0.42 * w, 0.74, 20, 1, true), silk);
      cape.position.set(0, 0.86, -0.24);
      cape.scale.set(1, 1, 0.6);
      grp.add(cape);
    }
    this.wings = [];
    const wingMat = stage >= 3
      ? new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      : new THREE.MeshStandardMaterial({ color: 0xf6f0ff, roughness: 0.4, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.40 * w, 0.92, -0.28);
      wing.rotation.y = sx * 0.42;
      const feathers = stage >= 3 ? 6 : stage >= 2 ? 5 : 2;
      for (let i = 0; i < feathers; i++) {
        const len = (stage >= 3 ? 0.74 : stage >= 2 ? 0.54 : 0.28) * (1 - i * 0.08);
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, len, 12), wingMat);
        f.position.set(sx * len * 0.35, len * 0.42, -i * 0.05);
        f.rotation.z = sx * (0.5 + i * 0.14);
        f.rotation.x = -0.4 - i * 0.06;
        wing.add(f);
      }
      grp.add(wing);
      this.wings.push(wing);
    }
    if (stage >= 3) {
      const crown = new THREE.Group();
      crown.position.y = 0.46;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 10), gold);
        spike.position.set(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26);
        crown.add(spike);
      }
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 30), gold);
      band.rotation.x = Math.PI / 2;
      crown.add(band);
      this.headGroup.add(crown);
      this.crown = crown;
      const bigRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.016, 8, 56),
        new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      bigRing.rotation.x = Math.PI / 2 - 0.1;
      bigRing.position.y = 2.02;
      grp.add(bigRing);
      this.greatRing = bigRing;
    }
    if (this.sizeTier >= 1) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 44),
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
    const count = Math.min(30, 8 + (level % 10) * 3);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.55 + Math.random() * 0.55;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.2 + Math.random() * 1.9;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i] = Math.random() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: level % 10 >= 7 ? 0xfff0b0 : 0xdfe8ff, size: 0.06, map: glowTexture(),
      transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
    }));
    pts.userData.seed = seed;
    this.group.add(pts);
    this.sparkGroup = pts;

    const boltMat = new THREE.LineBasicMaterial({ color: 0xdcefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const bolt = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.3, 0.6), new THREE.Vector3(0, 1.0, 0.6)]), boltMat);
    bolt.frustumCulled = false;
    this.group.add(bolt);
    this.miniBolt = bolt;
    this.nextMiniBolt = 2 + Math.random() * 3;
  }

  celebrate(seconds = 1.4) {
    this.celebrateT = seconds;
    this.celebrateUntil = performance.now() + seconds * 1000;
    if (!this.burstGroup) { this.burstGroup = new THREE.Group(); this.group.add(this.burstGroup); }
    this.burst = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const sp = sprite(glowTexture(), i % 3 ? 0xfff0c0 : 0xc9e0ff, 0.95, 0.4);
      sp.position.set(0, 1.0, 0);
      sp.userData = { a };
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
    if (this.miniBolt) {
      if (t > (this.nextMiniBolt || 0)) {
        this.nextMiniBolt = t + 2.4 + Math.random() * 3.2;
        const pts = [];
        let a = Math.random() * Math.PI * 2, y = 0.3, r = 0.55;
        for (let i = 0; i < 6; i++) {
          pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
          a += (Math.random() - 0.5) * 1.1;
          r = clamp(r + (Math.random() - 0.5) * 0.3, 0.35, 0.85);
          y += 0.3 + Math.random() * 0.22;
        }
        this.miniBolt.geometry.dispose();
        this.miniBolt.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        this.miniBolt.userData.flash = 1;
      }
      const f = this.miniBolt.userData.flash || 0;
      this.miniBolt.material.opacity = f > 0 ? Math.max(0, f) * 0.85 : 0;
      this.miniBolt.userData.flash = Math.max(0, f - dt * 3.4);
    }
    if (this.celebrateUntil) this.celebrateT = Math.max(0, (this.celebrateUntil - performance.now()) / 1000);
    if (this.celebrateT > 0) {
      const k = 1 - this.celebrateT / 1.4;
      for (const sp of this.burst) {
        const d = sp.userData;
        const rr = 0.4 + k * 1.9;
        sp.position.set(Math.cos(d.a) * rr, 1.0 + k * 0.9, Math.sin(d.a) * rr);
        sp.material.opacity = Math.max(0, 0.95 - k);
        sp.scale.setScalar(0.4 + k * 0.5);
      }
      if (this.greatRing) this.greatRing.scale.setScalar(1 + k * 0.25);
    }
    if (this.greatRing) this.greatRing.rotation.z = t * 0.6;
    if (this.floorRing) this.floorRing.rotation.z = -t * 0.35;
    if (this.wings) for (let i = 0; i < this.wings.length; i++) {
      const sx = i === 0 ? -1 : 1;
      this.wings[i].rotation.z = sx * (0.06 + Math.sin(t * 1.1 + i) * 0.05);
    }
  }

  updateHalo(dt, t) {
    if (!this.scoreGroup || !this.scoreGroup.visible) return;
    const ring = this.haloRing;
    ring.rotation.z = t * 0.9;
    ring.position.y = 1.94 + Math.sin(t * 1.4) * 0.02;
    const pop = this.scorePop;
    if (pop > 0) this.scorePop = Math.max(0, pop - dt * 2.2);
    this.scoreGroup.scale.setScalar(1 + pop * 0.35);
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    this.haloGlow.material.opacity = (0.18 + pop * 0.3) * pulse;
    ring.material.opacity = 0.7 + 0.3 * pulse;
    if (this.scoreLabel) {
      this.scoreLabel.position.y = 2.14 + Math.sin(t * 1.4) * 0.02 + pop * 0.1;
    }
  }

  /* ---------------------------------------------------------------- life */
  update(dt, t) {
    const moving = this.speed > 0.12;
    if (moving) this.walkPhase += dt * (3.6 + this.speed * 0.7);
    const sw = moving ? Math.sin(this.walkPhase) : Math.sin(t * 1.1) * 0.10;

    /* sleepy ease */
    const target = this.sleeping ? 1 : 0;
    this.sleepBlend += (target - this.sleepBlend) * Math.min(1, dt * (this.sleeping ? 1.6 : 4.5));
    const b = this.sleepBlend;
    const ease = b * b * (3 - 2 * b);

    /* the body tips over onto its side and settles low */
    this.group.rotation.z = ease * 1.42;
    const bob = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.05 : Math.sin(t * (1.3 - ease * 0.92)) * (0.012 + ease * 0.02);
    this.group.position.y = this.baseY + bob + ease * 0.34;

    /* feet and arms */
    this.feet[0].position.z = 0.30 + sw * 0.12 * (1 - ease);
    this.feet[1].position.z = 0.30 - sw * 0.12 * (1 - ease);
    this.feet[0].position.y = 0.07 + Math.max(0, sw) * 0.045;
    this.feet[1].position.y = 0.07 + Math.max(0, -sw) * 0.045;
    if (this.hideFeet) { this.feet[0].visible = false; this.feet[1].visible = false; }

    this.arms[0].rotation.x = -sw * 0.5 * (1 - ease) - ease * 0.5;
    this.arms[1].rotation.x = sw * 0.5 * (1 - ease) - ease * 0.5;
    this.arms[0].rotation.z = 0.72 + Math.sin(t * 1.05) * 0.03 + ease * 0.35;
    this.arms[1].rotation.z = -0.72 - Math.sin(t * 1.05) * 0.03 - ease * 0.35;

    /* head: breathing bob, a slow look around, and a tuck when asleep */
    const breathe = 1 + Math.sin(t * (1.2 - ease * 0.6)) * 0.014;
    this.headGroup.position.y = 1.26 + Math.sin(t * (1.2 - ease * 0.6)) * 0.012 + (moving ? Math.abs(Math.sin(this.walkPhase)) * 0.018 : 0);
    this.headGroup.rotation.z = sw * 0.04 + Math.sin(t * 0.5) * 0.012 + ease * 0.22;
    this.headGroup.rotation.y = moving ? Math.sin(this.walkPhase * 0.5) * 0.04 : Math.sin(t * 0.3) * 0.07 * (1 - ease);
    this.headGroup.rotation.x = ease * 0.18;
    this.body.scale.y = breathe * (1 + ease * 0.03);

    /* eyes: blink, and the lids when asleep */
    const blink = (!this.sleeping && (t % 4.8) > 4.66) ? 0.1 : 1;
    const openK = 1 - Math.min(1, b * 2.2);
    for (const e of this.eyes) {
      e.visible = openK > 0.15;
      e.scale.y = 0.118 * blink * openK;
      for (const gl of e.userData.glints) gl.visible = e.visible;
    }
    for (const lid of this.sleepEyes) lid.visible = b > 0.35;

    /* the zzz drifts when asleep */
    if (b > 0.4) {
      this.ensureZzz();
      const z = this.zzz;
      const ph = (t * 0.5) % 1;
      z.position.set(0.34 + ph * 0.16, 1.62 + ph * 0.42, 0.10);
      z.material.opacity = Math.sin(ph * Math.PI) * 0.85 * Math.min(1, (b - 0.4) * 4);
    } else if (this.zzz) this.zzz.material.opacity = 0;

    /* tails and ears */
    for (const tail of this.tails) {
      if (!tail.wag) continue;
      tail.m.rotation.z = Math.sin(t * tail.wag + this.walkPhase * 0.4) * (0.16 - ease * 0.12);
      tail.m.rotation.x = (tail.base || 0) + Math.sin(t * tail.wag * 0.6) * 0.06;
    }
    for (const ear of this.ears) {
      ear.rotation.x += (Math.sin(t * 0.6 + ear.position.x * 6) * 0.03 - ear.rotation.x) * 0.12;
    }
    if (this.tongue) this.tongue.scale.z = 0.7 + 0.5 * Math.abs(Math.sin(t * 2.2));
    if (this.lamp) this.lamp.intensity = 6.5 + Math.sin(t * 1.1) * 0.5;
    this.aura.material.opacity = 0.16 + (moving ? 0.08 : 0.03) * Math.sin(t * 2);
    this.updateHalo(dt, t);
    this.updateLevelFx(dt, t);
    if (this.sparkle) this.sparkle.material.opacity = 0.3 + 0.2 * Math.sin(t * 1.6);
  }
}

function GEObox() {
  return G("box1", () => new THREE.BoxGeometry(1, 1, 1));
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
