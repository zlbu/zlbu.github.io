/* Healu Sleep — the little animal you walk around as. */

import * as THREE from "./vendor/three.module.min.js";
import { GEO, lam, mesh, glowTexture, sprite } from "./props.js";

export const ANIMALS = ["bunny", "cat", "bear", "puppy", "capybara", "fox"];
export const ANIMAL_LABEL = {
  bunny: "Bunny", cat: "Cat", bear: "Bear", puppy: "Puppy", capybara: "Capybara", fox: "Fox"
};
export const GENDERS = ["girl", "boy", "neutral"];

const PALETTE = {
  girl: { body: 0xF7C6D9, accent: 0xE39CB6, skin: 0xFBE7D4, inner: 0xF7D5E2 },
  boy: { body: 0xA8C8F0, accent: 0x7BA6D6, skin: 0xF7E4D2, inner: 0xCFE0F6 },
  neutral: { body: 0xD9C8F0, accent: 0xB29CDF, skin: 0xF8EBDD, inner: 0xE2D6F6 }
};

const ANIMAL_TINT = {
  bunny: 0x000000, cat: 0x1a1a1a, bear: 0x2a1a10, puppy: 0x2a1a10, capybara: 0x3a2a18, fox: 0x2a1208
};

function mixHex(a, b, k) {
  return new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
}

export class Avatar {
  constructor(opts = {}) {
    const animal = ANIMALS.includes(opts.animal) ? opts.animal : "bunny";
    const gender = GENDERS.includes(opts.gender) ? opts.gender : "neutral";
    const pal = PALETTE[gender];
    const baseBody = opts.color != null ? opts.color : pal.body;
    this.animal = animal;
    this.gender = gender;
    this.palette = pal;
    this.group = new THREE.Group();
    this.walkPhase = 0;
    this.speed = 0;
    this.outfit = { outfit: "none", head: "none", blanket: false, pillow: false };
    this.outfitName = "none";
    this.headName = "none";
    this.hasBlanket = false;
    this.hasPillow = false;
    this.outfitGroup = null;
    this.headGroup = null;
    this.extras = {};

    this.bodyMat = lam(mixHex(baseBody, ANIMAL_TINT[animal], 0.08));
    this.trimMat = lam(mixHex(pal.accent, baseBody, 0.25));
    this.skinMat = lam(pal.skin);
    const dark = lam(0x2a2233);

    const girth = animal === "capybara" ? 1.12 : animal === "bear" ? 1.06 : 1;
    this.body = mesh(GEO.sph, this.bodyMat, 0, 0.78, 0, 0.46 * girth, 0.55, 0.44 * girth);
    this.group.add(this.body);
    this.belly = mesh(GEO.sph, lam(pal.inner), 0, 0.72, 0.2, 0.3 * girth, 0.34, 0.24);
    this.group.add(this.belly);

    this.head = mesh(GEO.sph, this.skinMat, 0, 1.46, 0.02, 0.4, 0.38, 0.38);
    this.group.add(this.head);

    // muzzle and nose
    const muzzle = mesh(GEO.sph, lam(pal.skin), 0, 1.36, 0.32, 0.17, 0.13, 0.13);
    this.group.add(muzzle);
    this.group.add(mesh(GEO.sph, dark, 0, 1.38, 0.44, 0.055, 0.04, 0.04));

    this.eyes = [];
    for (const sx of [-1, 1]) {
      const eye = mesh(GEO.sph, dark, sx * 0.15, 1.5, 0.33, 0.06, 0.075, 0.03);
      this.group.add(eye);
      this.eyes.push(eye);
      const spark = mesh(GEO.sph, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
        sx * 0.15 + 0.018, 1.53, 0.36, 0.018, 0.02, 0.01);
      this.group.add(spark);
      // blush
      const blush = mesh(GEO.sph, lam(pal.inner, { transparent: true, opacity: 0.65 }),
        sx * 0.26, 1.38, 0.3, 0.07, 0.045, 0.02);
      this.group.add(blush);
    }

    this.tails = [];
    this.buildAnimal(animal, pal, baseBody);

    const scarf = mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 16), this.trimMat, 0, 1.13, 0);
    scarf.rotation.x = Math.PI / 2;
    this.group.add(scarf);

    this.arms = [];
    for (const sx of [-1, 1]) {
      const arm = mesh(GEO.sph, this.bodyMat, sx * 0.45 * girth, 0.82, 0, 0.13, 0.22, 0.13);
      this.group.add(arm);
      this.arms.push(arm);
    }
    this.feet = [];
    for (const sx of [-1, 1]) {
      const f = mesh(GEO.sph, this.trimMat, sx * 0.19, 0.13, 0.06, 0.17, 0.11, 0.22);
      this.group.add(f);
      this.feet.push(f);
    }
    this.halo = sprite(glowTexture(), 0xffe2b8, 0.28, 2.4);
    this.halo.position.y = 0.05;
    this.group.add(this.halo);
  }

  buildAnimal(animal, pal, baseBody) {
    const g = this.group;
    const fur = lam(mixHex(baseBody, ANIMAL_TINT[animal], 0.16));
    const inner = lam(pal.inner);

    if (animal === "bunny") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.17, 1.78, -0.02);
        ear.rotation.z = sx * 0.16;
        const outer = mesh(GEO.sph, fur, 0, 0.34, 0, 0.11, 0.42, 0.08);
        ear.add(outer);
        ear.add(mesh(GEO.sph, inner, 0, 0.34, 0.045, 0.06, 0.3, 0.03));
        g.add(ear);
        this["ear" + (sx > 0 ? "R" : "L")] = ear;
      }
      const tail = mesh(GEO.sph, lam(0xfdf6f2), 0, 0.7, -0.42, 0.16, 0.16, 0.16);
      g.add(tail); this.tails.push({ m: tail, wag: 0 });
    } else if (animal === "cat") {
      for (const sx of [-1, 1]) {
        const ear = mesh(new THREE.ConeGeometry(0.15, 0.3, 4), fur, sx * 0.26, 1.76, 0);
        ear.rotation.z = sx * 0.22;
        g.add(ear);
        const tip = mesh(new THREE.ConeGeometry(0.07, 0.14, 4), inner, sx * 0.27, 1.72, 0.02);
        tip.rotation.z = sx * 0.22;
        g.add(tip);
      }
      const tail = mesh(GEO.cyl, fur, 0.0, 0.8, -0.52, 0.09, 0.7, 0.09);
      tail.rotation.x = 1.1;
      g.add(tail);
      this.tails.push({ m: tail, wag: 1 });
      // whiskers
      for (const sx of [-1, 1]) for (const dy of [-0.02, 0.03]) {
        const w = mesh(GEO.cyl, lam(0xf0e8e0), sx * 0.34, 1.36 + dy, 0.3, 0.006, 0.3, 0.006);
        w.rotation.z = Math.PI / 2 + sx * 0.1;
        g.add(w);
      }
    } else if (animal === "bear") {
      for (const sx of [-1, 1]) {
        const ear = mesh(GEO.sph, fur, sx * 0.3, 1.78, 0, 0.14, 0.14, 0.1);
        g.add(ear);
        g.add(mesh(GEO.sph, inner, sx * 0.3, 1.78, 0.06, 0.07, 0.07, 0.04));
      }
      const tail = mesh(GEO.sph, fur, 0, 0.72, -0.44, 0.13, 0.13, 0.1);
      g.add(tail); this.tails.push({ m: tail, wag: 0 });
    } else if (animal === "puppy") {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(sx * 0.33, 1.62, 0);
        ear.rotation.z = sx * 0.35;
        ear.add(mesh(GEO.sph, mixHex(baseBody, 0x5a3a20, 0.45), 0, -0.18, 0, 0.12, 0.26, 0.09));
        g.add(ear);
        this["ear" + (sx > 0 ? "R" : "L")] = ear;
      }
      const tail = mesh(new THREE.ConeGeometry(0.1, 0.5, 6), fur, 0, 0.95, -0.5);
      tail.rotation.x = -0.7;
      g.add(tail);
      this.tails.push({ m: tail, wag: 1.6 });
    } else if (animal === "capybara") {
      for (const sx of [-1, 1]) {
        const ear = mesh(GEO.sph, mixHex(baseBody, 0x3a2a18, 0.4), sx * 0.24, 1.76, -0.02, 0.08, 0.07, 0.05);
        g.add(ear);
      }
      const muzzle = mesh(GEO.sph, lam(mixHex(pal.skin, 0x8a6a48, 0.2)), 0, 1.33, 0.33, 0.2, 0.15, 0.15);
      g.add(muzzle);
    } else if (animal === "fox") {
      for (const sx of [-1, 1]) {
        const ear = mesh(new THREE.ConeGeometry(0.16, 0.36, 4), fur, sx * 0.26, 1.8, 0);
        ear.rotation.z = sx * 0.2;
        g.add(ear);
        const tip = mesh(new THREE.ConeGeometry(0.075, 0.16, 4), lam(0xfdf2ea), sx * 0.26, 1.83, 0.02);
        tip.rotation.z = sx * 0.2;
        g.add(tip);
      }
      const tail = new THREE.Group();
      tail.position.set(0, 0.85, -0.42);
      tail.rotation.x = -0.9;
      tail.add(mesh(new THREE.ConeGeometry(0.19, 0.95, 8), fur, 0, -0.1, 0));
      tail.add(mesh(new THREE.ConeGeometry(0.12, 0.3, 8), lam(0xfdf2ea), 0, -0.6, 0));
      g.add(tail);
      this.tails.push({ m: tail, wag: 1.2 });
    }

    // a small gender accent
    if (this.gender === "girl") {
      const bow = new THREE.Group();
      bow.position.set(0.3, 1.72, 0.06);
      bow.add(mesh(GEO.sph, lam(0xf7a8c8), -0.06, 0, 0, 0.07, 0.05, 0.04));
      bow.add(mesh(GEO.sph, lam(0xf7a8c8), 0.06, 0, 0, 0.07, 0.05, 0.04));
      bow.add(mesh(GEO.sph, lam(0xffd6e6), 0, 0, 0.02, 0.03, 0.03, 0.03));
      g.add(bow);
      this.bow = bow;
    } else if (this.gender === "boy") {
      const cap = mesh(GEO.sph, lam(0x8fb8e8), 0, 1.72, -0.02, 0.3, 0.16, 0.3);
      g.add(cap);
      this.cap = cap;
    }
  }

  setEquip(eq) {
    const outfit = (eq && eq.outfit) || "none";
    const head = (eq && eq.head) || "none";
    const blanket = !!(eq && eq.blanket);
    const pillow = !!(eq && eq.pillow);

    if (outfit !== this.outfitName) {
      this.clearOutfit();
      this.applyOutfit(outfit);
      this.outfitName = outfit;
    }
    if (head !== this.headName) {
      this.clearHead();
      this.applyHead(head);
      this.headName = head;
    }
    if (blanket !== this.hasBlanket) {
      if (blanket) this.addBlanket(); else this.removeBlanket();
      this.hasBlanket = blanket;
    }
    if (pillow !== this.hasPillow) {
      if (pillow) this.addPillow(); else this.removePillow();
      this.hasPillow = pillow;
    }
    this.outfit = { outfit, head, blanket, pillow };
    const ay = pillow ? 0.95 : 0.82;
    this.arms[0].position.y = ay;
    this.arms[1].position.y = ay;
  }

  clearOutfit() {
    if (this.outfitGroup) { this.group.remove(this.outfitGroup); this.outfitGroup = null; }
    this.body.visible = true;
    this.belly.visible = true;
    this.body.material = this.bodyMat;
    this.belly.material = lam(this.palette.inner);
    for (const a of this.arms) a.material = this.bodyMat;
  }

  applyOutfit(name) {
    const g = this.group;
    const grp = new THREE.Group();
    this.outfitGroup = grp;
    const dark = 0x1b1a22;

    if (name === "pajamas") {
      const mat = new THREE.MeshLambertMaterial({ map: pajamaTexture(), color: 0xdbe4fa });
      this.body.material = mat;
      this.belly.material = new THREE.MeshLambertMaterial({ map: pajamaTexture(), color: 0xf2f6ff });
      for (const a of this.arms) a.material = mat;
    } else if (name === "silk") {
      const mat = new THREE.MeshPhongMaterial({ color: 0xEAD4B4, shininess: 90, specular: 0x6a5a48 });
      this.body.material = mat;
      this.belly.material = new THREE.MeshPhongMaterial({ color: 0xF6E7D2, shininess: 80, specular: 0x6a5a48 });
      for (const a of this.arms) a.material = mat;
      const sash = mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), new THREE.MeshPhongMaterial({ color: 0xC9A878, shininess: 100 }), 0, 0.6, 0);
      sash.rotation.x = Math.PI / 2;
      sash.scale.set(1, 1, 0.7);
      grp.add(sash);
    } else if (name === "priest" || name === "monk" || name === "suit") {
      this.belly.visible = false;
      const cloth = name === "priest" ? 0x1d1b24 : name === "monk" ? 0x5b5b52 : 0x27324a;
      const robeMat = lam(cloth, { side: THREE.DoubleSide });
      const robe = mesh(new THREE.CylinderGeometry(0.5, 0.82, 1.36, 16, 1, true), robeMat, 0, 0.7, 0);
      robe.scale.set(1, 1, 0.82);
      grp.add(robe);
      this.body.material = robeMat;
      this.body.scale.set(0.46, 0.55, 0.44);
      for (const a of this.arms) a.material = robeMat;

      if (name === "priest") {
        const collar = mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 16), lam(0xf2f0ea), 0, 1.16, 0);
        collar.rotation.x = Math.PI / 2;
        grp.add(collar);
        grp.add(mesh(GEO.box, lam(0xd8b060), 0, 0.86, 0.36, 0.05, 0.26, 0.02));
        grp.add(mesh(GEO.box, lam(0xd8b060), 0, 0.92, 0.36, 0.16, 0.05, 0.02));
      } else if (name === "monk") {
        const sash = mesh(GEO.box, lam(0x8a4a38), 0.05, 0.85, 0.32, 0.9, 0.14, 0.06);
        sash.rotation.z = 0.4;
        grp.add(sash);
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 9) * Math.PI;
          grp.add(mesh(GEO.sph, lam(0x7a5a3a), Math.cos(a) * 0.34, 1.02 + Math.sin(a) * 0.16, 0.2, 0.035, 0.035, 0.035));
        }
      } else {
        // suit: white shirt V and a tie
        grp.add(mesh(GEO.box, lam(0xf2f2f4), 0, 1.0, 0.34, 0.22, 0.5, 0.03));
        grp.add(mesh(GEO.box, lam(0x8a2a3a), 0, 0.98, 0.37, 0.07, 0.4, 0.02));
        for (const sx of [-1, 1]) {
          const lapel = mesh(GEO.box, lam(0x1c2438), sx * 0.18, 1.0, 0.33, 0.16, 0.5, 0.03);
          lapel.rotation.z = sx * 0.18;
          grp.add(lapel);
        }
      }
    } else if (name === "sheer") {
      // dreamy layered chiffon: translucent veil layers, nothing revealing
      this.belly.visible = false;
      for (let i = 0; i < 3; i++) {
        const layer = mesh(new THREE.ConeGeometry(0.72 + i * 0.12, 1.25 - i * 0.1, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xf3ecff : i === 1 ? 0xe8dcff : 0xffeaf6,
            transparent: true, opacity: 0.22 - i * 0.04, side: THREE.DoubleSide,
            depthWrite: false, blending: THREE.AdditiveBlending
          }), 0, 0.78 + i * 0.05, 0);
        layer.scale.set(1, 1, 0.82);
        grp.add(layer);
      }
      const sparkle = sprite(glowTexture(), 0xfff0ff, 0.5, 1.6);
      sparkle.position.set(0, 1.0, 0.3);
      grp.add(sparkle);
      this.sparkle = sparkle;
    }
    g.add(grp);
  }

  clearHead() {
    if (this.headGroup) { this.group.remove(this.headGroup); this.headGroup = null; }
  }

  applyHead(name) {
    if (name === "none" || !name) return;
    const grp = new THREE.Group();
    this.headGroup = grp;
    if (name === "headband") {
      const ring = mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 18), lam(0xf3dcea), 0, 1.66, 0);
      ring.rotation.x = Math.PI / 2;
      grp.add(ring);
      for (const sx of [-1, 1]) {
        const ear = mesh(GEO.sph, lam(0xfbeaf3), sx * 0.34, 1.96, -0.04, 0.15, 0.2, 0.1);
        ear.rotation.z = sx * 0.3;
        grp.add(ear);
        grp.add(mesh(GEO.sph, lam(0xf7cfe0), sx * 0.34, 1.94, 0.02, 0.07, 0.1, 0.04));
      }
    } else if (name === "mask") {
      const band = mesh(new THREE.TorusGeometry(0.4, 0.045, 6, 18), lam(0xe9d8ea), 0, 1.52, 0);
      band.rotation.x = Math.PI / 2;
      grp.add(band);
      const pad = mesh(GEO.sph, new THREE.MeshPhongMaterial({ color: 0xf6dcea, shininess: 70 }), 0, 1.52, 0.34, 0.28, 0.12, 0.06);
      grp.add(pad);
      grp.add(mesh(GEO.sph, lam(0xfdf1f6), 0, 1.52, 0.38, 0.16, 0.07, 0.03));
    } else if (name === "earplugs") {
      for (const sx of [-1, 1]) {
        const plug = mesh(GEO.sph, lam(0xf7d6e2), sx * 0.38, 1.55, 0.02, 0.075, 0.1, 0.075);
        grp.add(plug);
        grp.add(mesh(GEO.sph, lam(0xfff2f7), sx * 0.38, 1.55, 0.07, 0.04, 0.05, 0.03));
      }
    } else if (name === "headset") {
      const band = mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20, Math.PI), lam(0x50506a), 0, 1.62, 0);
      band.rotation.z = Math.PI;
      grp.add(band);
      for (const sx of [-1, 1]) {
        const cup = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), lam(0x3a3a4e), sx * 0.42, 1.5, 0.02);
        cup.rotation.z = Math.PI / 2;
        grp.add(cup);
        grp.add(mesh(GEO.cyl, lam(0x8a8ab0), sx * 0.47, 1.5, 0.02, 0.06, 0.04, 0.06));
      }
      const mic = mesh(GEO.cyl, lam(0x3a3a4e), 0.36, 1.32, 0.2, 0.02, 0.3, 0.02);
      mic.rotation.x = 0.6;
      grp.add(mic);
    }
    this.group.add(grp);
  }

  addBlanket() {
    const cape = new THREE.Group();
    const cloth = mesh(new THREE.ConeGeometry(0.8, 1.22, 14, 1, true), lam(0xdfe7f6, { side: THREE.DoubleSide }), 0, 1.0, -0.1);
    cloth.scale.set(1, 1, 0.72);
    cape.add(cloth);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      cape.add(mesh(GEO.sph, lam(0xeef3ff), Math.cos(a) * 0.36, 1.4, Math.sin(a) * 0.38 - 0.05, 0.1, 0.08, 0.1));
    }
    this.group.add(cape);
    this.blanketGroup = cape;
  }
  removeBlanket() {
    if (this.blanketGroup) { this.group.remove(this.blanketGroup); this.blanketGroup = null; }
  }
  addPillow() {
    const p = new THREE.Group();
    p.add(mesh(GEO.sph, lam(0xfdf6ec), 0, 1.0, 0.5, 0.34, 0.16, 0.26));
    p.add(mesh(GEO.sph, lam(0xf3e6d6), 0, 1.02, 0.48, 0.24, 0.1, 0.18));
    p.add(mesh(GEO.sph, lam(0xffe9a8), 0.1, 1.06, 0.62, 0.06, 0.06, 0.02));
    this.group.add(p);
    this.pillowGroup = p;
  }
  removePillow() {
    if (this.pillowGroup) { this.group.remove(this.pillowGroup); this.pillowGroup = null; }
  }

  update(dt, t) {
    const moving = this.speed > 0.15;
    if (moving) this.walkPhase += dt * (4.2 + this.speed * 0.9);
    const sw = moving ? Math.sin(this.walkPhase) : Math.sin(t * 1.4) * 0.15;
    const lift = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.07 : Math.sin(t * 1.4) * 0.012;
    this.group.position.y = lift;
    this.feet[0].position.z = 0.06 + sw * 0.16;
    this.feet[1].position.z = 0.06 - sw * 0.16;
    this.feet[0].position.y = 0.13 + Math.max(0, sw) * 0.06;
    this.feet[1].position.y = 0.13 + Math.max(0, -sw) * 0.06;
    this.arms[0].rotation.x = -sw * 0.5;
    this.arms[1].rotation.x = sw * 0.5;
    this.head.rotation.z = sw * 0.05;
    const breathe = 1 + Math.sin(t * 1.2) * 0.012;
    this.body.scale.y = (this.outfitName === 'pajamas' || this.outfitName === 'silk' ? 0.56 : 0.55) * breathe;
    this.halo.material.opacity = 0.22 + (moving ? 0.1 : 0.05) * Math.sin(t * 2);

    for (const tail of this.tails) {
      if (!tail.wag) continue;
      tail.m.rotation.z = Math.sin(t * tail.wag + this.walkPhase * 0.5) * 0.18;
    }
    if (this.earL) this.earL.rotation.z = -0.16 + Math.sin(t * 0.8) * 0.04;
    if (this.earR) this.earR.rotation.z = 0.16 - Math.sin(t * 0.8) * 0.04;
    if (this.eyes) {
      // a slow blink
      const blink = (t % 4.2) > 4.05 ? 0.2 : 1;
      for (const e of this.eyes) e.scale.y = 0.075 * blink;
    }
  }
}

let _pajama = null;
function pajamaTexture() {
  if (_pajama) return _pajama;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#dbe4fa"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,255,0.7)";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.beginPath(); g.arc(x * 16 + (y % 2 ? 8 : 0), y * 16, 3, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(200,170,225,0.4)";
  for (let i = 0; i < 12; i++) {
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
