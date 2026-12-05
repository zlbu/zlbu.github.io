/* Healu Sleep — small building blocks the twenty rooms are made of. */

import * as THREE from "./vendor/three.module.min.js";

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const GEO = {
  sph: new THREE.SphereGeometry(1, 14, 10),
  sphHi: new THREE.SphereGeometry(1, 20, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 7),
  box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 10),
  plane: new THREE.PlaneGeometry(1, 1),
  circle: new THREE.CircleGeometry(1, 32),
  torus: new THREE.TorusGeometry(1, 0.08, 6, 24)
};

export function lam(color, opts = {}) {
  return new THREE.MeshLambertMaterial(Object.assign({ color }, opts));
}
export function glow(color, opacity = 0.6, opts = {}) {
  return new THREE.MeshBasicMaterial(Object.assign({
    color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }, opts));
}
export function mesh(geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 2;
  return t;
}

let _glow = null;
export function glowTexture() {
  if (_glow) return _glow;
  _glow = canvasTex(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(255,255,255,0.5)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  return _glow;
}

let _cloud = null;
export function cloudTexture() {
  if (_cloud) return _cloud;
  _cloud = canvasTex(128, 128, (g, w, h) => {
    for (let i = 0; i < 7; i++) {
      const x = w * (0.28 + Math.random() * 0.44);
      const y = h * (0.28 + Math.random() * 0.44);
      const r = w * (0.16 + Math.random() * 0.2);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(255,255,255,0.5)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
  return _cloud;
}

export function sprite(tex, color, opacity, scale, additive = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, color, transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false
  }));
  s.scale.set(scale, scale, 1);
  return s;
}

export function textSprite(text, opts = {}) {
  const size = opts.size || 44;
  const color = opts.color || "#F6E7CE";
  const weight = opts.weight || 600;
  const lines = String(text).split("\n");
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const font = `${weight} ${size}px ui-sans-serif, -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.font = font;
  let wText = 0;
  for (const l of lines) wText = Math.max(wText, g.measureText(l).width);
  const padX = size * 0.55, padY = size * 0.4;
  c.width = Math.ceil(wText + padX * 2) + 4;
  c.height = Math.ceil(lines.length * size * 1.24 + padY * 2);
  const gg = c.getContext("2d");
  gg.font = font;
  gg.textAlign = "center";
  gg.textBaseline = "middle";
  if (opts.bg) {
    gg.fillStyle = opts.bg;
    const r = c.height * 0.3;
    gg.beginPath();
    gg.moveTo(r, 0);
    gg.arcTo(c.width, 0, c.width, c.height, r);
    gg.arcTo(c.width, c.height, 0, c.height, r);
    gg.arcTo(0, c.height, 0, 0, r);
    gg.arcTo(0, 0, c.width, 0, r);
    gg.closePath(); gg.fill();
    if (opts.stroke) { gg.strokeStyle = opts.stroke; gg.lineWidth = 3; gg.stroke(); }
  }
  gg.fillStyle = color;
  gg.shadowColor = "rgba(0,0,0,0.45)";
  gg.shadowBlur = opts.bg ? 0 : size * 0.3;
  lines.forEach((l, i) => gg.fillText(l, c.width / 2, padY + size * (0.62 + i * 1.24)));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false
  }));
  const hWorld = opts.height || 0.5;
  sp.scale.set(hWorld * (c.width / c.height), hWorld, 1);
  sp.renderOrder = 30;
  return sp;
}

export function skyDome(top, mid, bottom) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      cTop: { value: new THREE.Color(top) },
      cMid: { value: new THREE.Color(mid) },
      cBot: { value: new THREE.Color(bottom) }
    },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; varying vec3 vP;
      void main(){ float h = clamp(vP.y*0.5+0.5, 0.0, 1.0);
        vec3 c = h < 0.5 ? mix(cBot, cMid, smoothstep(0.0,0.5,h)) : mix(cMid, cTop, smoothstep(0.5,1.0,h));
        gl_FragColor = vec4(c,1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false
  });
  return new THREE.Mesh(new THREE.SphereGeometry(500, 20, 14), mat);
}

export function stars(count, radius, color = 0xdfe8ff, size = 2.4, height = 0) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(rand(-0.1, 1));
    const r = radius * rand(0.9, 1);
    pos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
    pos[i * 3 + 1] = Math.cos(ph) * r * 0.9 + height;
    pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, transparent: true, opacity: 0.9, depthWrite: false, fog: false
  }));
}

export function groundDisc(radius, tex, color) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 64),
    tex ? new THREE.MeshLambertMaterial({ map: tex, color }) : lam(color));
  m.rotation.x = -Math.PI / 2;
  return m;
}
export function groundRect(w, d, tex, color) {
  const m = new THREE.Mesh(GEO.plane, tex ? new THREE.MeshLambertMaterial({ map: tex, color }) : lam(color));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(w, d, 1);
  return m;
}

/* ---- textures ---- */
export const TEX = {
  wood: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#3a2a20"; g.fillRect(0, 0, w, h);
    const planks = 9;
    for (let i = 0; i < planks; i++) {
      const y = (i * h) / planks;
      const s = 40 + Math.random() * 20;
      g.fillStyle = `rgb(${s + 18},${s + 6},${s - 4})`;
      g.fillRect(0, y + 2, w, h / planks - 4);
      for (let k = 0; k < 30; k++) {
        g.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.07})`;
        g.beginPath();
        const yy = y + Math.random() * (h / planks);
        g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 3, w * 0.6, yy - 3, w, yy + 1); g.stroke();
      }
    }
  }, [6, 6]),
  stone: (base = "#2a2436", line = "rgba(10,8,16,0.9)") => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const n = 4;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = 8 + Math.random() * 10;
      g.fillStyle = `rgba(${s},${s},${s + 6},0.35)`;
      const off = (y % 2) * (w / n / 2);
      g.fillRect(x * w / n + off + 2, y * h / n + 2, w / n - 4, h / n - 4);
    }
    g.fillStyle = "rgba(255,255,255,0.16)";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = line; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke();
      g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke();
    }
  }, [8, 8]),
  sand: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#6d5836"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const s = 10 + Math.random() * 34;
      g.fillStyle = `rgba(${s + 40},${s + 26},${s + 6},${0.05 + Math.random() * 0.12})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
    }
  }, [10, 10]),
  grass: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#31492f"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const s = 30 + Math.random() * 50;
      g.fillStyle = `rgba(${s * 0.6},${s * 0.95},${s * 0.55},${0.1 + Math.random() * 0.2})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 3);
    }
  }, [12, 12]),
  gravel: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#4a5058"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const s = 70 + Math.random() * 90;
      g.fillStyle = `rgba(${s},${s},${s * 0.96},${0.12 + Math.random() * 0.2})`;
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.4, 0, Math.PI * 2); g.fill();
    }
  }, [10, 10]),
  snow: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#c9d6e4"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.2})`;
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, Math.PI * 2); g.fill();
    }
  }, [10, 10]),
  plank: () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#2c3a44"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(${40 + Math.random() * 30},${50 + Math.random() * 30},${60 + Math.random() * 30},0.9)`;
      g.fillRect(0, i * h / 8 + 1, w, h / 8 - 2);
    }
  }, [6, 6]),
  glass: () => canvasTex(256, 512, (g, w, h) => {
    const cols = ["#F5C07A", "#E7A9A2", "#8FC6C2", "#9FB0E0", "#C79BE8", "#FADCA0"];
    const rows = 10;
    for (let y = 0; y < rows; y++) for (let x = 0; x < 4; x++) {
      g.globalAlpha = 0.62;
      g.fillStyle = cols[(x + y) % cols.length];
      g.fillRect(x * w / 4, y * h / rows, w / 4 - 2, h / rows - 2);
    }
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(20,14,24,0.7)"; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); }
    for (let i = 0; i <= rows; i++) { g.beginPath(); g.moveTo(0, i * h / rows); g.lineTo(w, i * h / rows); g.stroke(); }
  }),
  books: () => canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#1a1410"; g.fillRect(0, 0, w, h);
    const cols = ["#7a3b2e", "#3b5a7a", "#5a7a3b", "#7a6a3b", "#4a3b6a", "#7a3b5a"];
    let x = 0;
    while (x < w) {
      const bw = 6 + Math.random() * 12;
      g.fillStyle = cols[(Math.random() * cols.length) | 0];
      const bh = h * (0.55 + Math.random() * 0.4);
      g.fillRect(x, h - bh, bw - 1, bh);
      g.fillStyle = "rgba(255,230,180,0.25)";
      g.fillRect(x + 1, h - bh + 6, bw - 3, 2);
      x += bw;
    }
  }, [1, 1]),
  pajama: () => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = "#cdd7f2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.55)";
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const px = x * 16 + (y % 2 ? 8 : 0), py = y * 16;
      g.beginPath(); g.arc(px, py, 3.2, 0, Math.PI * 2); g.fill();
    }
  }, [3, 3])
};

/* ---- creatures & vegetation ---- */
export function tree(g, x, z, opts = {}) {
  const h = opts.h || rand(7, 12);
  const leaf = opts.leaf || 0x2f5535;
  const trunk = mesh(GEO.cyl, lam(0x4a3626), x, h * 0.35, z, 0.32, h * 0.7, 0.32);
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const r = (2.4 - i * 0.5) * (opts.spread || 1);
    g.add(mesh(GEO.sph, lam(leaf), x + rand(-0.6, 0.6), h * 0.6 + i * h * 0.16, z + rand(-0.6, 0.6), r, r * 0.85, r));
  }
  return trunk;
}

export function pine(g, x, z, h = rand(9, 16)) {
  g.add(mesh(GEO.cyl, lam(0x2b2119), x, h * 0.28, z, 0.34, h * 0.56, 0.34));
  for (let k = 0; k < 3; k++) {
    const s = 2.9 - k * 0.75;
    g.add(mesh(GEO.cone, lam(0x14302a), x, h * 0.42 + k * h * 0.19, z, s, h * 0.42, s));
  }
}

export function bamboo(g, x, z, h = rand(8, 14)) {
  for (let i = 0; i < 3; i++) {
    const bx = x + rand(-0.7, 0.7), bz = z + rand(-0.7, 0.7);
    const hh = h * rand(0.8, 1.2);
    g.add(mesh(GEO.cylLo, lam(0x5f7a44), bx, hh / 2, bz, 0.09, hh, 0.09));
    for (let k = 0; k < 3; k++) {
      const y = hh * (0.55 + k * 0.15);
      const leaf = mesh(GEO.cone, lam(0x7fa055), bx + 0.35, y, bz, 0.05, 1.5, 0.9);
      leaf.rotation.z = -0.9 + k * 0.3;
      leaf.rotation.y = i * 2 + k;
      g.add(leaf);
    }
  }
}

export function cherry(g, x, z, petalsColor = 0xf3b8cd) {
  const h = rand(6, 9);
  g.add(mesh(GEO.cyl, lam(0x4a3626), x, h * 0.35, z, 0.34, h * 0.7, 0.34));
  for (let i = 0; i < 4; i++) {
    const r = rand(2.2, 3.4);
    const c = new THREE.Color(petalsColor).offsetHSL(0, 0, rand(-0.06, 0.08)).getHex();
    g.add(mesh(GEO.sph, lam(c), x + rand(-1.6, 1.6), h * 0.72 + rand(-0.4, 1.2), z + rand(-1.6, 1.6), r, r * 0.7, r));
  }
}

export function rocks(g, count, spread, color = 0x463522) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(spread * 0.25, spread);
    const s = rand(0.6, 2.4);
    g.add(mesh(GEO.sph, lam(color), Math.cos(a) * r, s * 0.35, Math.sin(a) * r, s * 1.5, s * 0.8, s));
  }
}

export function mountains(g, count, radius, height, color, spread = 1) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand(-0.1, 0.1);
    const d = radius * rand(0.9, 1.25);
    g.add(mesh(GEO.cone, lam(color), Math.cos(a) * d, height * rand(0.4, 0.7), Math.sin(a) * d,
      rand(30, 55) * spread, height * rand(0.8, 1.4), rand(30, 55) * spread));
  }
}

export function waterDisc(g, x, z, rx, rz, color = 0x1d3a52, opacity = 0.92) {
  const m = mesh(GEO.circle, new THREE.MeshBasicMaterial({ color, transparent: true, opacity }), x, 0.06, z, rx, 1, rz);
  m.rotation.x = -Math.PI / 2;
  g.add(m);
  const shine = sprite(glowTexture(), 0x9fd0ff, 0.22, Math.max(rx, rz) * 1.8);
  shine.position.set(x, 0.2, z);
  shine.rotation.x = -Math.PI / 2;
  g.add(shine);
  return m;
}

export function reeds(g, count, cx, cz, spread) {
  for (let i = 0; i < count; i++) {
    const x = cx + rand(-spread, spread), z = cz + rand(-spread, spread);
    g.add(mesh(GEO.cone, lam(0x4c5a34), x, 0.9, z, 0.06, 1.8, 0.06));
  }
}

/* ---- furniture ---- */
export function bench(g, x, z, rot = 0, color = 0x4a3626) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rot;
  grp.add(mesh(GEO.box, lam(color), 0, 0.5, 0, 2.2, 0.14, 0.6));
  grp.add(mesh(GEO.box, lam(color), 0, 0.85, -0.26, 2.2, 0.5, 0.12));
  for (const sx of [-0.85, 0.85]) grp.add(mesh(GEO.box, lam(0x2a2118), sx, 0.24, 0, 0.14, 0.5, 0.5));
  g.add(grp);
  return grp;
}

export function lantern(g, x, z, color = 0xffc07a, height = 3.4, intensity = 6) {
  g.add(mesh(GEO.cyl, lam(0x2a2118), x, height / 2, z, 0.12, height, 0.12));
  const head = mesh(GEO.box, glow(color, 0.85), x, height + 0.2, z, 0.5, 0.6, 0.5);
  g.add(head);
  const halo = sprite(glowTexture(), color, 0.55, 3.2);
  halo.position.set(x, height + 0.2, z);
  g.add(halo);
  const light = new THREE.PointLight(color, intensity, 26, 2);
  light.position.set(x, height + 0.3, z);
  g.add(light);
  return { light, halo, seed: Math.random() * 10 };
}

export function stringLights(g, from, to, count = 8, color = 0xffd9a0) {
  const bulbs = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = from.x + (to.x - from.x) * t;
    const z = from.z + (to.z - from.z) * t;
    const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 1.4;
    const b = sprite(glowTexture(), color, 0.85, 0.5);
    b.position.set(x, y, z);
    g.add(b);
    bulbs.push({ b, ph: t * 6 });
  }
  return bulbs;
}

export function campfire(g, x, z) {
  const stoneMat = lam(0x4a4640);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.add(mesh(GEO.sph, stoneMat, x + Math.cos(a) * 1.4, 0.2, z + Math.sin(a) * 1.4, 0.4, 0.3, 0.4));
  }
  const logs = mesh(GEO.cyl, lam(0x2e2016), x, 0.3, z, 0.5, 1.6, 0.5);
  logs.rotation.z = Math.PI / 2;
  g.add(logs);
  const fire = sprite(glowTexture(), 0xffa860, 0.85, 4.5);
  fire.position.set(x, 0.9, z);
  g.add(fire);
  const light = new THREE.PointLight(0xff9a50, 12, 34, 2);
  light.position.set(x, 2, z);
  g.add(light);
  return { light, fire, seed: Math.random() * 8 };
}

export function pavilion(g, x, z, size = 10, roofColor = 0x241a12, woodColor = 0x4a3524) {
  g.add(mesh(GEO.cyl, lam(0x3a2a1c), x, 0.5, z, size * 0.9, 0.9, size * 0.9));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(mesh(GEO.cyl, lam(woodColor), x + Math.cos(a) * size * 0.75, 3.6, z + Math.sin(a) * size * 0.75, 0.4, 6.4, 0.4));
  }
  g.add(mesh(new THREE.ConeGeometry(size * 1.05, 3.4, 6), lam(roofColor), x, 8.4, z));
  return { x, z };
}

export function torii(g, x, z, rot = 0, color = 0x8a3a2a) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rot;
  grp.add(mesh(GEO.cyl, lam(color), -2.4, 3.6, 0, 0.28, 7.2, 0.28));
  grp.add(mesh(GEO.cyl, lam(color), 2.4, 3.6, 0, 0.28, 7.2, 0.28));
  grp.add(mesh(GEO.box, lam(color), 0, 7.1, 0, 6.4, 0.4, 0.5));
  grp.add(mesh(GEO.box, lam(color), 0, 6.2, 0, 5.4, 0.28, 0.4));
  g.add(grp);
  return grp;
}

export function stoneLantern(g, x, z, color = 0xffc987) {
  g.add(mesh(GEO.cyl, lam(0x4d4f48), x, 0.9, z, 0.45, 1.8, 0.45));
  g.add(mesh(GEO.box, lam(0x5c5e56), x, 2.2, z, 1.2, 0.8, 1.2));
  g.add(mesh(new THREE.ConeGeometry(1.1, 0.7, 4), lam(0x4d4f48), x, 2.9, z));
  const flame = sprite(glowTexture(), color, 0.8, 2.2);
  flame.position.set(x, 2.25, z);
  g.add(flame);
  const light = new THREE.PointLight(color, 5, 18, 2);
  light.position.set(x, 2.4, z);
  g.add(light);
  return { light, flame };
}

/* ---- playground ---- */
export function swingSet(g, x, z, rot = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rot;
  for (const sx of [-2.6, 2.6]) {
    grp.add(mesh(GEO.cyl, lam(0x5a4a3a), sx, 2.6, 0, 0.16, 5.2, 0.16));
  }
  grp.add(mesh(GEO.box, lam(0x5a4a3a), 0, 5.1, 0, 5.6, 0.22, 0.22));
  for (const sx of [-1.2, 1.2]) {
    grp.add(mesh(GEO.box, lam(0x8a8078), sx - 0.16, 3.4, 0, 0.05, 3.2, 0.05));
    grp.add(mesh(GEO.box, lam(0x8a8078), sx + 0.16, 3.4, 0, 0.05, 3.2, 0.05));
    grp.add(mesh(GEO.box, lam(0x3a4a6a), sx, 1.9, 0, 0.7, 0.1, 0.4));
  }
  g.add(grp);
  return grp;
}

export function slide(g, x, z, rot = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rot;
  grp.add(mesh(GEO.box, lam(0x4a4a56), 0, 1.6, 0, 1.6, 3.2, 1.6));
  const chute = mesh(GEO.box, lam(0x8a5a6a), 1.9, 1.6, 0, 3.4, 0.16, 1.1);
  chute.rotation.z = -0.45;
  grp.add(chute);
  g.add(grp);
  return grp;
}

export function seesaw(g, x, z, rot = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rot;
  grp.add(mesh(GEO.box, lam(0x4a4a56), 0, 0.5, 0, 0.5, 1.0, 0.5));
  const beam = mesh(GEO.box, lam(0x7a5a3a), 0, 1.05, 0, 5.0, 0.16, 0.5);
  beam.rotation.z = 0.12;
  grp.add(beam);
  g.add(grp);
  return grp;
}

/* ---- weather & light ---- */
export function fireflies(count, spread, height, color, size = 0.18) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-spread, spread);
    pos[i * 3 + 1] = rand(0.4, height);
    pos[i * 3 + 2] = rand(-spread, spread);
    seed[i] = Math.random() * 100;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, transparent: true, opacity: 0.85, depthWrite: false,
    blending: THREE.AdditiveBlending, map: glowTexture(), fog: false
  }));
  pts.userData.seed = seed;
  pts.userData.base = pos.slice();
  return pts;
}
export function animateMotes(pts, t, spread) {
  const p = pts.geometry.attributes.position;
  const base = pts.userData.base, seed = pts.userData.seed;
  for (let i = 0; i < p.count; i++) {
    const s = seed[i];
    p.array[i * 3] = base[i * 3] + Math.sin(t * 0.12 + s) * spread * 0.16;
    p.array[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.24 + s * 1.7) * 0.7;
    p.array[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.1 + s * 0.7) * spread * 0.16;
  }
  p.needsUpdate = true;
}

export function falling(count, spread, height, color, size, opts = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-spread, spread);
    pos[i * 3 + 1] = rand(0, height);
    pos[i * 3 + 2] = rand(-spread, spread);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, transparent: true, opacity: opts.opacity || 0.7, depthWrite: false, fog: false,
    map: opts.round ? glowTexture() : null
  }));
  pts.userData.fall = opts.speed || 3.5;
  pts.userData.spread = spread;
  pts.userData.height = height;
  pts.userData.sway = opts.sway || 0.6;
  return pts;
}
export function animateFalling(pts, t, dt) {
  const p = pts.geometry.attributes.position;
  const fall = pts.userData.fall, h = pts.userData.height, spread = pts.userData.spread;
  for (let i = 0; i < p.count; i++) {
    p.array[i * 3 + 1] -= fall * dt * (0.6 + (i % 5) * 0.12);
    p.array[i * 3] += Math.sin(t * 0.7 + i) * dt * pts.userData.sway;
    if (p.array[i * 3 + 1] < 0) {
      p.array[i * 3 + 1] = h;
      p.array[i * 3] = rand(-spread, spread);
      p.array[i * 3 + 2] = rand(-spread, spread);
    }
  }
  p.needsUpdate = true;
}

export function rain(count, spread, height, color = 0xbfe0dc, opacity = 0.5) {
  return falling(count, spread, height, color, 0.11, { speed: 26, opacity, sway: 0.15 });
}

/* ---- buildings you can walk into ---- */
/* Returns { group, colliders, door: {x,z}, inside(p) } */
export function building(cfg) {
  const w = cfg.w, d = cfg.d, h = cfg.h;
  const t = 0.45;
  const group = new THREE.Group();
  group.position.set(cfg.x || 0, 0, cfg.z || 0);
  group.rotation.y = cfg.rot || 0;

  const wallMat = lam(cfg.wall || 0x6a5a4a);
  const trimMat = lam(cfg.trim || 0x3a2c22);
  const floorMat = cfg.floorTex
    ? new THREE.MeshLambertMaterial({ map: cfg.floorTex, color: cfg.floorColor || 0xffffff })
    : lam(cfg.floorColor || 0x3a2f26);

  const floor = mesh(GEO.plane, floorMat, 0, 0.04, 0, w, d);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const dw = cfg.doorW || 3.4, dh = cfg.doorH || 4.2;

  // back wall
  group.add(mesh(GEO.box, wallMat, 0, h / 2, -d / 2, w, h, t));
  // side walls
  group.add(mesh(GEO.box, wallMat, -w / 2, h / 2, 0, t, h, d));
  group.add(mesh(GEO.box, wallMat, w / 2, h / 2, 0, t, h, d));
  // front wall with a doorway
  const segW = (w - dw) / 2;
  group.add(mesh(GEO.box, wallMat, -(dw / 2 + segW / 2), h / 2, d / 2, segW, h, t));
  group.add(mesh(GEO.box, wallMat, (dw / 2 + segW / 2), h / 2, d / 2, segW, h, t));
  group.add(mesh(GEO.box, trimMat, 0, dh + (h - dh) / 2, d / 2, dw, h - dh, t));

  // windows along the sides
  const winTex = cfg.windowTex || null;
  const winMat = winTex
    ? new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.85, fog: false, side: THREE.DoubleSide })
    : glow(cfg.windowGlow || 0xffd9a0, 0.55);
  const winCount = cfg.windows == null ? 3 : cfg.windows;
  for (let i = 0; i < winCount; i++) {
    const z = -d / 2 + (d / (winCount + 1)) * (i + 1);
    for (const side of [-1, 1]) {
      const win = mesh(GEO.plane, winMat, side * (w / 2 + 0.02), h * 0.55, z, 1.6, 2.0);
      win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(win);
    }
  }
  // lamp over the door
  if (cfg.doorLamp !== false) {
    const lamp = sprite(glowTexture(), cfg.lampColor || 0xffc07a, 0.75, 2.6);
    lamp.position.set(0, dh + 0.9, d / 2 + 0.4);
    group.add(lamp);
  }

  // roof
  const roofMat = lam(cfg.roofColor || 0x2a2118);
  if (cfg.roof === "dome") {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.max(w, d) * 0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
    dome.position.y = h;
    group.add(dome);
  } else if (cfg.roof === "pagoda") {
    for (let i = 0; i < 3; i++) {
      const s = (Math.max(w, d) * 0.78) * (1 - i * 0.22);
      group.add(mesh(new THREE.ConeGeometry(s, 1.5, 4), roofMat, 0, h + 0.6 + i * 1.2, 0));
    }
  } else if (cfg.roof === "flat") {
    group.add(mesh(GEO.box, roofMat, 0, h + 0.2, 0, w + 1.2, 0.4, d + 1.2));
  } else {
    // gable: two slanted slabs
    const len = Math.sqrt((d / 2) ** 2 + (cfg.roofRise || 2.6) ** 2);
    for (const side of [-1, 1]) {
      const slab = mesh(GEO.box, roofMat, 0, h + (cfg.roofRise || 2.6) / 2, side * d / 4, w + 1.4, 0.3, len);
      slab.rotation.x = side * Math.atan2(cfg.roofRise || 2.6, d / 2);
      group.add(slab);
    }
    // gable ends
    for (const side of [-1, 1]) {
      const tri = new THREE.Shape();
      tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, cfg.roofRise || 2.6); tri.closePath();
      const geo = new THREE.ShapeGeometry(tri);
      const end = new THREE.Mesh(geo, wallMat);
      end.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      end.position.set(side * w / 2, h, 0);
      group.add(end);
    }
  }

  // ceiling inside, so the roof does not read as a hole from within
  if (cfg.roof !== "flat") {
    const ceil = mesh(GEO.plane, lam(cfg.ceiling || 0x2a2420), 0, h - 0.1, 0, w, d);
    ceil.rotation.x = Math.PI / 2;
    group.add(ceil);
  }

  // interior light
  if (cfg.innerLight !== false) {
    const l1 = new THREE.PointLight(cfg.innerColor || 0xffbe86, cfg.innerPower || 10, Math.max(w, d) * 1.6, 2);
    l1.position.set(0, h * 0.7, 0);
    group.add(l1);
  }

  if (cfg.furnish) cfg.furnish(group, { w, d, h, doorW: dw });

  // colliders in world space (buildings are axis aligned unless rotated)
  const rot = cfg.rot || 0;
  const colliders = [];
  const addBox = (lx, lz, hw, hd) => {
    const cos = Math.cos(rot), sin = Math.sin(rot);
    colliders.push({
      x: (cfg.x || 0) + lx * cos + lz * sin,
      z: (cfg.z || 0) - lx * sin + lz * cos,
      hw, hd, rot
    });
  };
  addBox(0, -d / 2, w / 2 + t / 2, t / 2);
  addBox(-w / 2, 0, t / 2, d / 2);
  addBox(w / 2, 0, t / 2, d / 2);
  addBox(-(dw / 2 + segW / 2), d / 2, segW / 2, t / 2);
  addBox((dw / 2 + segW / 2), d / 2, segW / 2, t / 2);

  return {
    group, colliders,
    door: { x: (cfg.x || 0), z: (cfg.z || 0) + d / 2 + 3 },
    box: { x: cfg.x || 0, z: cfg.z || 0, hw: w / 2, hd: d / 2 }
  };
}
