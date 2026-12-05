/* Healu Sleep — the little turntable in the character picker.
   A second, tiny Three.js scene: your own animal, turning slowly and breathing,
   so the choice is made in 3D rather than from a flat icon. */

import * as THREE from "./vendor/three.module.min.js";
import { Avatar, maskToEquip } from "./avatar.js";
import { glowTexture, sprite, mesh, lam, GEO } from "./props.js";

export class CharacterPreview {
  constructor(canvas) {
    this.canvas = canvas;
    this.ok = false;
    this.avatar = null;
    this.raf = null;
    this.time = 0;
    this.last = 0;
    this.spin = 0;
    this.profile = { animal: "rabbit", gender: "neutral" };
    this.equip = { outfit: "none", head: "none", blanket: false, pillow: false };
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;
      this.ok = true;
    } catch (e) {
      this.ok = false;
      return;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    this.camera.position.set(0, 1.45, 4.35);
    this.camera.lookAt(0, 1.0, 0);

    this.scene.add(new THREE.HemisphereLight(0xffe8d2, 0x2a2036, 2.4));
    const key = new THREE.DirectionalLight(0xffd7b4, 2.6);
    key.position.set(2.4, 4.2, 3.2);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xb9a8ff, 1.9);
    rim.position.set(-2.6, 2.4, -3.0);
    this.scene.add(rim);
    const fill = new THREE.PointLight(0xffc9a0, 6, 9, 2);
    fill.position.set(0.6, 1.2, 2.4);
    this.scene.add(fill);

    // a soft pedestal, so the character is standing on something
    const pedestal = mesh(GEO.circle, new THREE.MeshBasicMaterial({
      color: 0x1b1526, transparent: true, opacity: 0.55
    }), 0, 0.01, 0);
    pedestal.rotation.x = -Math.PI / 2;
    pedestal.scale.set(1.5, 1.5, 1);
    this.scene.add(pedestal);
    const glowDisc = sprite(glowTexture(), 0xffcf9a, 0.5, 3.6);
    glowDisc.rotation.x = -Math.PI / 2;
    glowDisc.position.y = 0.02;
    this.scene.add(glowDisc);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.012, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd9b0, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.02;
    this.scene.add(haloRing);
    this.haloRing = haloRing;

    this.build(this.profile, this.equip);

    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    }
    this.resize();
  }

  build(profile, equip) {
    if (!this.ok) return;
    if (this.avatar) {
      this.scene.remove(this.avatar.group);
    }
    const av = new Avatar({ animal: profile.animal, gender: profile.gender });
    av.setEquip(equip || maskToEquip(0));
    av.group.rotation.y = this.spin;
    this.scene.add(av.group);
    this.avatar = av;
  }

  set(profile, equip) {
    this.profile = Object.assign({}, this.profile, profile || {});
    this.equip = equip || this.equip;
    this.build(this.profile, this.equip);
    this.spin = -0.5;
  }

  resize() {
    if (!this.ok) return;
    const w = this.canvas.clientWidth || 320;
    const h = this.canvas.clientHeight || 220;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (!this.ok || this.raf) return;
    this.last = performance.now();
    const loop = (now) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.time += dt;
      this.spin += dt * 0.55;
      if (this.avatar) {
        this.avatar.group.rotation.y = Math.sin(this.spin * 0.5) * 0.7 + 0.15;
        this.avatar.speed = 0;
        this.avatar.update(dt, this.time);
      }
      if (this.haloRing) this.haloRing.rotation.z = this.time * 0.3;
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  info() {
    if (!this.ok) return { ok: false };
    const r = this.renderer.info.render;
    return { ok: true, triangles: r.triangles, calls: r.calls, running: !!this.raf };
  }
}
