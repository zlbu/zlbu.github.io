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
    map: tex, transparent: true, depthWrite: false, depthTest: !!opts.depth, fog: false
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

export function groundDisc(radius, tex, color, rep = 1) {
  let map = tex;
  if (tex && rep !== 1) {
    map = tex.clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set((tex.repeat.x || 1) * rep, (tex.repeat.y || 1) * rep);
    map.needsUpdate = true;
  }
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 64),
    map ? new THREE.MeshLambertMaterial({ map, color }) : lam(color));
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
  trunk.userData.foliage = 6;            // a trunk the camera is inside, gone too
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const r = (2.4 - i * 0.5) * (opts.spread || 1);
    const crown = mesh(GEO.sph, lam(leaf), x + rand(-0.6, 0.6), h * 0.6 + i * h * 0.16, z + rand(-0.6, 0.6), r, r * 0.85, r);
    crown.userData.foliage = 11;
    g.add(crown);
  }
  return trunk;
}

export function pine(g, x, z, h = rand(9, 16)) {
  g.add(mesh(GEO.cyl, lam(0x2b2119), x, h * 0.28, z, 0.34, h * 0.56, 0.34));
  for (let k = 0; k < 3; k++) {
    const s = 2.9 - k * 0.75;
    const tuft = mesh(GEO.cone, lam(0x14302a), x, h * 0.42 + k * h * 0.19, z, s, h * 0.42, s);
    tuft.userData.foliage = 11;
    g.add(tuft);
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
    const bloom = mesh(GEO.sph, lam(c), x + rand(-1.6, 1.6), h * 0.72 + rand(-0.4, 1.2), z + rand(-1.6, 1.6), r, r * 0.7, r);
    bloom.userData.foliage = 11;
    g.add(bloom);
  }
}

export function rocks(g, count, spread, color = 0x463522) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = rand(spread * 0.25, spread);
    const s = rand(0.6, 2.4);
    const m = mesh(GEO.sph, lam(color), Math.cos(a) * r, s * 0.35, Math.sin(a) * r, s * 1.5, s * 0.8, s);
    g.add(m);
    /* a boulder's rounded crown is somewhere to climb: the top of the sphere */
    m.userData.surface = { dy: s * 0.8, hw: s * 0.7, hd: s * 0.55, kind: "rock" };
    m.userData.climbable = true;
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

/* ---- organic shapes ---- */
export function lathe(pts, seg = 22, arc = Math.PI * 2) {
  return new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg, 0, arc
  );
}

let _aurora = null;
export function auroraTexture() {
  if (_aurora) return _aurora;
  _aurora = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = (i / 60) * w;
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "rgba(255,255,255,0)");
      grd.addColorStop(0.35, `rgba(255,255,255,${0.05 + Math.random() * 0.16})`);
      grd.addColorStop(0.7, `rgba(255,255,255,${0.03 + Math.random() * 0.1})`);
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(x, Math.sin(i * 0.4) * 20, w / 60 + 3, h);
    }
  });
  return _aurora;
}

/* A curtain of light across the sky: the northern-lights look. */
export function aurora(g, opts = {}) {
  const colors = opts.colors || [0x5cf0c0, 0x7ab8ff, 0xc79bff];
  const layers = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: auroraTexture(), color: colors[i % colors.length], transparent: true, opacity: 0.3,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    }));
    m.position.set((opts.x || 0) + (i - 1) * 14, (opts.y || 40) + i * 6, opts.z ?? -70);
    m.scale.set(150 - i * 20, 34 - i * 5, 1);
    m.rotation.x = -0.1;
    g.add(m); layers.push(m);
  }
  return (t) => {
    layers.forEach((m, i) => {
      m.position.x = (opts.x || 0) + Math.sin(t * 0.045 + i * 1.1) * 16 + (i - 1) * 14;
      m.material.opacity = 0.16 + 0.16 * Math.sin(t * 0.14 + i * 1.9);
      m.scale.y = (34 - i * 5) * (1 + 0.1 * Math.sin(t * 0.09 + i));
      m.rotation.z = Math.sin(t * 0.03 + i) * 0.06;
    });
  };
}

/* Rising steam over a bath or a pot. */
export function steam(g, x, z, count = 10, spread = 1.8, height = 3.2, color = 0xe4eef4) {
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const p = sprite(cloudTexture(), color, 0.1, rand(1.2, 2.6), false);
    p.position.set(x + rand(-spread, spread), rand(0.3, height), z + rand(-spread, spread));
    p.userData.y0 = p.position.y;
    p.userData.s = rand(0.4, 1.2);
    g.add(p); puffs.push(p);
  }
  return (t) => {
    for (const p of puffs) {
      p.position.y = p.userData.y0 + ((t * 0.28 * p.userData.s) % 3.4);
      p.material.opacity = 0.05 + 0.09 * (1 - ((p.position.y - p.userData.y0) / 3.4));
      p.material.rotation = Math.sin(t * 0.2 + p.userData.s * 4) * 0.3;
    }
  };
}

/* The little shop stall each keeper stands behind. */
export function stall(g, x, z, rot = 0, color = 0xffc79a) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rot;
  // counter
  grp.add(mesh(GEO.box, lam(0x5a3f2c), 0, 0.5, 0, 1.9, 1.0, 0.62));
  grp.add(mesh(GEO.box, lam(0x7a5a3c), 0, 1.03, 0, 2.1, 0.12, 0.78));
  // posts and a striped awning
  for (const sx of [-0.95, 0.95]) {
    grp.add(mesh(GEO.cyl, lam(0x4a3524), sx, 1.25, -0.26, 0.05, 2.5, 0.05));
  }
  const awn = mesh(GEO.plane, lam(color, { side: THREE.DoubleSide }), 0, 2.5, 0.05, 2.2, 1.5);
  awn.rotation.x = -Math.PI / 2 + 0.42;
  grp.add(awn);
  for (let i = 0; i < 4; i++) {
    const stripe = mesh(GEO.plane, lam(0xfff3e2, { side: THREE.DoubleSide }), -0.8 + i * 0.54, 2.51, 0.06, 0.22, 1.42);
    stripe.rotation.x = Math.PI / 2 - 0.42;
    grp.add(stripe);
  }
  // goods: folded blankets and a lantern
  grp.add(mesh(GEO.box, lam(0xe6d2f0), -0.5, 1.14, 0.02, 0.42, 0.14, 0.34));
  grp.add(mesh(GEO.box, lam(0xf7d8c4), 0.05, 1.14, 0.02, 0.42, 0.14, 0.34));
  grp.add(mesh(GEO.box, lam(0xc9e2ff), 0.6, 1.14, 0.02, 0.34, 0.14, 0.34));
  const lamp = sprite(glowTexture(), color, 0.8, 1.8);
  lamp.position.set(0.95, 2.15, 0.1);
  grp.add(lamp);
  const light = new THREE.PointLight(color, 6, 12, 2);
  light.position.set(0, 2.4, 0.4);
  grp.add(light);
  g.add(grp);
  return { group: grp, light, lamp };
}

/* A canvas tent: two sloped sides and a ridge. */
export function tent(g, x, z, color = 0xd8c6a8, size = 4) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  const mat = lam(color, { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const panel = mesh(GEO.plane, mat, side * size * 0.26, size * 0.42, 0, size * 0.9, size * 0.95);
    panel.rotation.y = side * Math.PI / 2;
    panel.rotation.z = side * 0.42;
    grp.add(panel);
  }
  grp.add(mesh(GEO.cyl, lam(0x5a4a34), 0, size * 0.82, 0, 0.07, size * 1.6, 0.07));
  grp.add(mesh(GEO.cyl, lam(0x4a3a28), 0, size * 0.82, 0, 0.05, size * 1.6, 0.05)).rotation.x = Math.PI / 2;
  g.add(grp);
  return grp;
}

/* A wooden deck / jetty. */
export function deck(g, x, z, w, d, tex, color = 0xb0a08a, y = 0.12) {
  const m = new THREE.Mesh(GEO.plane, tex ? new THREE.MeshLambertMaterial({ map: tex, color }) : lam(color));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.scale.set(w, d, 1);
  g.add(m);
  for (const sx of [-w / 2 + 0.3, w / 2 - 0.3]) {
    for (let i = 0; i < Math.max(1, Math.round(d / 3)); i++) {
      const zz = z - d / 2 + (d / Math.max(1, Math.round(d / 3))) * (i + 0.5);
      g.add(mesh(GEO.cyl, lam(0x4a3a28), x + sx, -0.4, zz, 0.14, 1.4, 0.14));
    }
  }
  return m;
}

/* A slow meteor, one every so often. */
export function meteorShower(g, opts = {}) {
  const m = sprite(glowTexture(), opts.color || 0xffffff, 0, opts.size || 8);
  m.position.set(0, -999, 0);
  g.add(m);
  let next = opts.first || 6;
  let t0 = 0;
  return (t) => {
    if (t > next) { next = t + rand(opts.everyMin || 9, opts.everyMax || 22); t0 = t; }
    if (!t0) return;
    const k = t - t0;
    if (k < 2.2) {
      m.position.set((opts.x || -90) + k * (opts.speedX || 80), (opts.y || 90) - k * (opts.speedY || 22), opts.z ?? -140);
      m.material.opacity = Math.max(0, 0.75 - k * 0.34);
    } else m.material.opacity = 0;
  };
}

/* Wind chimes on a post. */
export function windChime(g, x, z, color = 0xd8c8a0, height = 3.4) {
  g.add(mesh(GEO.cyl, lam(0x3a3028), x, height / 2, z, 0.08, height, 0.08));
  const grp = new THREE.Group();
  grp.position.set(x, height, z);
  for (let i = 0; i < 3; i++) {
    grp.add(mesh(GEO.cyl, lam(color), (i - 1) * 0.16, -0.35 - i * 0.05, (i - 1) * 0.08, 0.06, 0.6 + i * 0.12, 0.06));
  }
  g.add(grp);
  return (t) => {
    grp.rotation.z = Math.sin(t * 1.5 + x) * 0.12;
    grp.rotation.x = Math.cos(t * 1.1 + z) * 0.09;
  };
}

/* ---- buildings you can walk into ---- */
/* Returns { group, colliders, door: {x,z}, box } */
export function building(cfg) {
  const w = cfg.w, d = cfg.d, h = cfg.h;
  const t = 0.4;
  const group = new THREE.Group();
  group.position.set(cfg.x || 0, 0, cfg.z || 0);
  group.rotation.y = cfg.rot || 0;

  const style = cfg.wallStyle || "solid";
  const wallMat = lam(cfg.wall || 0x6a5a4a);
  const trimMat = lam(cfg.trim || 0x3a2c22);
  const frameMat = lam(cfg.frame || 0x2b2320);
  const floorMat = cfg.floorTex
    ? new THREE.MeshLambertMaterial({ map: cfg.floorTex, color: cfg.floorColor || 0xffffff })
    : lam(cfg.floorColor || 0x3a2f26);
  const glassMat = new THREE.MeshBasicMaterial({
    color: cfg.glassTint || 0xbfe0ea, transparent: true, opacity: 0.16,
    side: THREE.DoubleSide, depthWrite: false, fog: false
  });

  // floor
  const floor = mesh(GEO.plane, floorMat, 0, 0.04, 0, w, d);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const dw = cfg.doorW || 2.8, dh = cfg.doorH || 3.3;

  // ---- walls ----
  const solidSide = (x, y, z, sx, sy, sz) => group.add(mesh(GEO.box, wallMat, x, y, z, sx, sy, sz));
  const glassPanel = (x, y, z, sx, sy, sz, ry = 0) => {
    const pane = mesh(GEO.plane, glassMat, x, y, z, sx, sy);
    pane.rotation.y = ry;
    group.add(pane);
    // frame around the pane
    const bar = mesh(GEO.box, frameMat, 0, 0, 0, 1, 1, 1);
    bar.visible = false;
    group.add(bar);
    return pane;
  };

  if (style === "open") {
    // corner posts and a beam ring only: a pavilion
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      group.add(mesh(GEO.cyl, frameMat, sx * (w / 2 - 0.2), h / 2, sz * (d / 2 - 0.2), 0.14, h, 0.14));
    }
    group.add(mesh(GEO.box, frameMat, 0, h - 0.1, -d / 2 + 0.2, w, 0.22, 0.16));
    for (const sz of [-1, 1]) {
      group.add(mesh(GEO.box, frameMat, -w / 2 + 0.2, h - 0.1, sz * (d / 2 - 0.2), 0.16, 0.2, d));
      group.add(mesh(GEO.box, frameMat, w / 2 - 0.2, h - 0.1, sz * (d / 2 - 0.2), 0.16, 0.2, d));
    }
    // a low rail at waist height, so the pavilion reads as a room
    const railMat = lam(cfg.trim || 0x3a2c22);
    group.add(mesh(GEO.box, railMat, -w / 2 + 0.2, 0.55, 0, 0.12, 0.12, d));
    group.add(mesh(GEO.box, railMat, w / 2 - 0.2, 0.55, 0, 0.12, 0.12, d));
    group.add(mesh(GEO.box, railMat, 0, 0.55, -d / 2 + 0.2, w, 0.12, 0.12));
    // the doorway side stays open
    group.add(mesh(GEO.box, railMat, -(dw / 2 + (w - dw) / 4 + 0.2), 0.55, d / 2 - 0.2, (w - dw) / 2, 0.12, 0.12));
    group.add(mesh(GEO.box, railMat, (dw / 2 + (w - dw) / 4 + 0.2), 0.55, d / 2 - 0.2, (w - dw) / 2, 0.12, 0.12));
  } else if (style === "glass" || style === "half") {
    const lower = style === "half" ? Math.min(1.5, h * 0.35) : 0;
    if (lower > 0) {
      solidSide(0, lower / 2, -d / 2, w, lower, t);
      solidSide(-w / 2, lower / 2, 0, t, lower, d);
      solidSide(w / 2, lower / 2, 0, t, lower, d);
      solidSide(-(dw / 2 + (w - dw) / 4), lower / 2, d / 2, (w - dw) / 2, lower, t);
      solidSide((dw / 2 + (w - dw) / 4), lower / 2, d / 2, (w - dw) / 2, lower, t);
    }
    glassPanel(-w / 2, h / 2, 0, d, h, 0, Math.PI / 2);
    glassPanel(w / 2, h / 2, 0, d, h, 0, Math.PI / 2);
    glassPanel(0, h / 2, -d / 2, w, h, 0, 0);
    // glazing bars
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) {
      group.add(mesh(GEO.box, frameMat, sx * w / 2, h / 2, -d / 2 + (d / 4) * i, 0.1, h, 0.1));
    }
    for (const sz of [-1, 1]) {
      group.add(mesh(GEO.box, frameMat, 0, h - 0.12, sz * d / 2, w, 0.16, 0.16));
    }
    for (const sx of [-1, 1]) {
      group.add(mesh(GEO.box, frameMat, sx * w / 2, h - 0.12, 0, 0.16, 0.16, d));
    }
    // front wall above the door
    group.add(mesh(GEO.box, wallMat, 0, dh + (h - dh) / 2, d / 2, w, h - dh, t));
    group.add(mesh(GEO.box, frameMat, -dw / 2, dh / 2, d / 2, 0.14, dh, 0.14));
    group.add(mesh(GEO.box, frameMat, dw / 2, dh / 2, d / 2, 0.14, dh, 0.14));
  } else {
    // back wall
    group.add(mesh(GEO.box, wallMat, 0, h / 2, -d / 2, w, h, t));
    // side walls
    group.add(mesh(GEO.box, wallMat, -w / 2, h / 2, 0, t, h, d));
    group.add(mesh(GEO.box, wallMat, w / 2, h / 2, 0, t, h, d));
    // front wall with a doorway
    const segW = (w - dw) / 2;
    group.add(mesh(GEO.box, wallMat, -(dw / 2 + segW / 2), h / 2, d / 2, segW, h, t));
    group.add(mesh(GEO.box, wallMat, (dw / 2 + segW / 2), dh + (h - dh) / 2, d / 2, segW, h, t));
    group.add(mesh(GEO.box, trimMat, 0, dh + (h - dh) / 2, d / 2, dw, h - dh, t));
    // a door frame, so the doorway reads from a distance
    group.add(mesh(GEO.box, trimMat, -dw / 2 - 0.08, dh / 2, d / 2 + 0.02, 0.16, dh, t + 0.1));
    group.add(mesh(GEO.box, trimMat, dw / 2 + 0.08, dh / 2, d / 2 + 0.02, 0.16, dh, t + 0.1));

    // windows along the sides
    const winTex = cfg.windowTex || null;
    const winMat = winTex
      ? new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.85, fog: false, side: THREE.DoubleSide })
      : glow(cfg.windowGlow || 0xffd9a0, 0.55);
    const winCount = cfg.windows == null ? 2 : cfg.windows;
    for (let i = 0; i < winCount; i++) {
      const z = -d / 2 + (d / (winCount + 1)) * (i + 1);
      for (const side of [-1, 1]) {
        const win = mesh(GEO.plane, winMat, side * (w / 2 + 0.03), h * 0.58, z, 1.5, 1.9);
        win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(win);
        // muntins
        group.add(mesh(GEO.box, trimMat, side * (w / 2 + 0.05), h * 0.58, z, 0.06, 1.95, 0.05));
        group.add(mesh(GEO.box, trimMat, side * (w / 2 + 0.05), h * 0.58, z, 0.06, 0.05, 1.55));
      }
    }
  }

  // porch over the door
  if (cfg.porch) {
    const px = cfg.porchW || dw + 1.4;
    for (const sx of [-1, 1]) {
      group.add(mesh(GEO.cyl, frameMat, sx * (px / 2 - 0.2), 1.5, d / 2 + 1.5, 0.09, 3, 0.09));
    }
    const roof = mesh(GEO.box, lam(cfg.roofColor || 0x2a2118), 0, 3.1, d / 2 + 0.75, px + 0.6, 0.18, 2.1);
    roof.rotation.x = -0.16;
    group.add(roof);
  }

  // lamp over the door
  if (cfg.doorLamp !== false) {
    const lamp = sprite(glowTexture(), cfg.lampColor || 0xffc07a, 0.75, 2.0);
    lamp.position.set(0, dh + 0.6, d / 2 + 0.35);
    group.add(lamp);
  }

  // ---- roof ----
  const roofMat = lam(cfg.roofColor || 0x2a2118);
  if (cfg.roof === "dome") {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.max(w, d) * 0.62, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
    dome.position.y = h;
    group.add(dome);
  } else if (cfg.roof === "pagoda") {
    for (let i = 0; i < 3; i++) {
      const s = (Math.max(w, d) * 0.8) * (1 - i * 0.22);
      group.add(mesh(new THREE.ConeGeometry(s, 1.35, 4), roofMat, 0, h + 0.5 + i * 1.05, 0));
    }
  } else if (cfg.roof === "flat") {
    group.add(mesh(GEO.box, roofMat, 0, h + 0.16, 0, w + 1.0, 0.32, d + 1.0));
    if (cfg.parapet) {
      for (const [x, z, ww, dd] of [[0, -d / 2, w + 1, 0.16], [0, d / 2, w + 1, 0.16], [-w / 2, 0, 0.16, d + 1], [w / 2, 0, 0.16, d + 1]]) {
        group.add(mesh(GEO.box, roofMat, x, h + 0.5, z, ww, 0.7, dd));
      }
    }
  } else if (cfg.roof === "glass") {
    const rise = cfg.roofRise || 1.8;
    const len = Math.sqrt((d / 2) ** 2 + rise ** 2);
    const paneMat = new THREE.MeshBasicMaterial({
      color: 0xcfe6f2, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, fog: false
    });
    for (const side of [-1, 1]) {
      const slab = mesh(GEO.box, paneMat, 0, h + rise / 2, side * d / 4, w + 0.9, 0.06, len);
      slab.rotation.x = side * Math.atan2(rise, d / 2);
      group.add(slab);
      for (let i = 0; i <= 6; i++) {
        const bar = mesh(GEO.box, frameMat, -w / 2 + (w / 6) * i, h + rise / 2, side * d / 4, 0.06, 0.1, len);
        bar.rotation.x = side * Math.atan2(rise, d / 2);
        group.add(bar);
      }
    }
    group.add(mesh(GEO.box, frameMat, 0, h + rise, 0, w + 1.0, 0.12, 0.12));
  } else if (cfg.roof !== "none") {
    const len = Math.sqrt((d / 2) ** 2 + (cfg.roofRise || 2.2) ** 2);
    for (const side of [-1, 1]) {
      const slab = mesh(GEO.box, roofMat, 0, h + (cfg.roofRise || 2.2) / 2, side * d / 4, w + 1.2, 0.28, len);
      slab.rotation.x = side * Math.atan2(cfg.roofRise || 2.2, d / 2);
      group.add(slab);
    }
    for (const side of [-1, 1]) {
      const tri = new THREE.Shape();
      tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, cfg.roofRise || 2.2); tri.closePath();
      const end = new THREE.Mesh(new THREE.ShapeGeometry(tri), wallMat);
      end.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      end.position.set(side * w / 2, h, 0);
      group.add(end);
    }
  }

  // ceiling, so the roof does not read as a hole from within
  if (cfg.roof !== "flat" && cfg.roof !== "glass" && cfg.roof !== "none" && style !== "open") {
    const ceil = mesh(GEO.plane, lam(cfg.ceiling || 0x2a2420), 0, h - 0.08, 0, w, d);
    ceil.rotation.x = Math.PI / 2;
    group.add(ceil);
  }

  // interior light
  if (cfg.innerLight !== false) {
    const l1 = new THREE.PointLight(cfg.innerColor || 0xffbe86, cfg.innerPower || 9, Math.max(w, d) * 1.9, 2);
    l1.position.set(0, h * 0.72, 0);
    group.add(l1);
  }

  // a wooden deck around the doorway
  if (cfg.deckTex || cfg.deckColor) {
    const dm = new THREE.Mesh(GEO.plane, cfg.deckTex ? new THREE.MeshLambertMaterial({ map: cfg.deckTex, color: 0xb8a58c }) : lam(cfg.deckColor || 0x6a5540));
    dm.rotation.x = -Math.PI / 2;
    dm.position.set(0, 0.11, d / 2 + 1.1);
    dm.scale.set(w + 1.4, 2.6, 1);
    group.add(dm);
  }

  if (cfg.furnish) cfg.furnish(group, { w, d, h, doorW: dw, style });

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
  const segW2 = (w - dw) / 2;
  addBox(0, -d / 2, w / 2 + t / 2, t / 2);
  addBox(-w / 2, 0, t / 2, d / 2);
  addBox(w / 2, 0, t / 2, d / 2);
  addBox(-(dw / 2 + segW2 / 2), d / 2, segW2 / 2, t / 2);
  addBox((dw / 2 + segW2 / 2), d / 2, segW2 / 2, t / 2);

  return {
    group, colliders,
    door: { x: (cfg.x || 0), z: (cfg.z || 0) + d / 2 + 2.4 },
    box: { x: cfg.x || 0, z: cfg.z || 0, hw: w / 2, hd: d / 2 },
    rect: { x: cfg.x || 0, z: cfg.z || 0, w, d, h },
    name: cfg.name || ""
  };
}

/* ------------------------------------------------------------ landmarks
   Low-poly silhouettes on the horizon: a shape you recognise, a few lit
   windows, and a soft glow around it. Light enough to keep sixty frames. */

function landmarkGlow(color = 0xffd8a0, size = 8) {
  return sprite(glowTexture(), color, 0.28, size);
}

function litWindows(g, x, y, z, w, h, count = 12, color = 0xffd8a0) {
  for (let i = 0; i < count; i++) {
    g.add(mesh(GEO.box, new THREE.MeshBasicMaterial({ color, fog: false }),
      x + rand(-w, w), y + rand(0, h), z + rand(-w * 0.5, w * 0.5), 0.18, 0.18, 0.18));
  }
}

export const LANDMARKS = {
  /* Seoul: a tapering tower with a lit crown */
  lotte(g, o) {
    const h = o.h || 46;
    const body = new THREE.Group();
    body.add(mesh(new THREE.CylinderGeometry(1.5, 3.0, h * 0.62, 10), lam(0x3a4250), 0, h * 0.31, 0));
    body.add(mesh(new THREE.CylinderGeometry(0.9, 1.5, h * 0.22, 10), lam(0x44505e), 0, h * 0.73, 0));
    body.add(mesh(new THREE.ConeGeometry(1.0, h * 0.16, 10), lam(0x4a5866), 0, h * 0.92, 0));
    litWindows(body, 0, h * 0.12, 0, 1.2, h * 0.5, 16, 0xffe0b0);
    const crown = sprite(glowTexture(), 0xbfd8ff, 0.55, 7);
    crown.position.y = h * 0.93;
    body.add(crown);
    g.add(body);
    return body;
  },

  /* a theme park across the trees: a wheel, a castle, lanterns */
  everland(g, o) {
    const grp = new THREE.Group();
    const wheel = new THREE.Group();
    wheel.position.set(-4.5, 12, 0);
    wheel.add(mesh(new THREE.TorusGeometry(7, 0.14, 6, 40), lam(0x4a4458)));
    wheel.add(mesh(new THREE.TorusGeometry(5.4, 0.08, 6, 36), lam(0x4a4458)));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = mesh(GEO.cyl, lam(0x3a3448), Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0, 0.06, 6.4, 0.06);
      spoke.rotation.z = a + Math.PI / 2;
      wheel.add(spoke);
      const cab = mesh(GEO.box, new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xff9ec4, 0x9fd8ff][i % 3], fog: false }),
        Math.cos(a) * 7, Math.sin(a) * 7, 0, 0.35, 0.35, 0.3);
      wheel.add(cab);
    }
    wheel.add(mesh(GEO.cyl, lam(0x3a3448), 0, -7, 0, 0.2, 8, 0.2));
    grp.add(wheel);
    const castle = new THREE.Group();
    castle.position.set(5, 0, -1);
    castle.add(mesh(GEO.cyl, lam(0x5a4a6a), 0, 3.4, 0, 2.2, 6.8, 2.2));
    castle.add(mesh(new THREE.ConeGeometry(2.6, 2.6, 8), lam(0x6a3a5a), 0, 8, 0));
    for (const sx of [-2.6, 2.6]) {
      castle.add(mesh(GEO.cyl, lam(0x5a4a6a), sx, 2.6, 0, 0.9, 5.2, 0.9));
      castle.add(mesh(new THREE.ConeGeometry(1.2, 2.2, 8), lam(0x6a3a5a), sx, 6.0, 0));
    }
    const glow = sprite(glowTexture(), 0xffc8e0, 0.4, 7);
    glow.position.set(0, 6, 0);
    castle.add(glow);
    grp.add(castle);
    for (let i = 0; i < 16; i++) {
      const l = sprite(glowTexture(), [0xffd27a, 0xff9ec4, 0x9fd8ff][i % 3], 0.7, 0.6);
      l.position.set(rand(-11, 11), rand(1, 7), rand(-3, 3));
      grp.add(l);
    }
    g.add(grp);
    return grp;
  },

  eiffel(g, o) {
    const h = o.h || 32;
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: o.color || 0xffcf8a, transparent: true, opacity: 0.9, fog: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.16, 0.42, h * 0.62, 6), mat, 0, h * 0.31, 0);
      leg.position.x = sx * 1.5;
      leg.position.z = sz * 1.5;
      leg.rotation.z = -sx * 0.14;
      leg.rotation.x = sz * 0.14;
      grp.add(leg);
    }
    grp.add(mesh(GEO.box, mat, 0, h * 0.3, 0, 3.4, 0.2, 3.4));
    grp.add(mesh(GEO.box, mat, 0, h * 0.52, 0, 2.2, 0.2, 2.2));
    const spire = mesh(new THREE.CylinderGeometry(0.08, 0.55, h * 0.46, 6), mat, 0, h * 0.75, 0);
    grp.add(spire);
    grp.add(mesh(new THREE.CylinderGeometry(0.03, 0.08, h * 0.12, 6), mat, 0, h * 0.98, 0));
    const gl = landmarkGlow(0xffd8a0, 7);
    gl.position.y = h * 0.55;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  pisa(g, o) {
    const h = o.h || 16;
    const grp = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const r = 1.7 - i * 0.06;
      const ring = mesh(new THREE.CylinderGeometry(r, r, h / 7 * 0.92, 14), lam(i % 2 ? 0xe8e0d0 : 0xd8d0c0), 0, i * (h / 7), 0);
      ring.rotation.z = -0.12;
      ring.position.x = -i * 0.12 * (h / 7) * 0.5;
      grp.add(ring);
    }
    grp.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 8), lam(0xd0c8b8), -0.9, h * 0.98, 0));
    grp.rotation.z = 0.06;
    g.add(grp);
    return grp;
  },

  gothic(g, o) {
    const h = o.h || 26;
    const grp = new THREE.Group();
    const stone = lam(o.color || 0x4a4458);
    grp.add(mesh(GEO.box, stone, 0, h * 0.28, 0, 5.4, h * 0.56, 3.2));
    for (const sx of [-1, 1]) {
      grp.add(mesh(GEO.box, stone, sx * 2.4, h * 0.44, 0.6, 1.5, h * 0.88, 1.5));
      grp.add(mesh(new THREE.ConeGeometry(1.1, h * 0.3, 6), stone, sx * 2.4, h * 0.98, 0.6));
    }
    const rose = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20),
      new THREE.MeshBasicMaterial({ color: 0xffc8a0, transparent: true, opacity: 0.7, fog: false, side: THREE.DoubleSide }));
    rose.position.set(0, h * 0.36, 1.65);
    grp.add(rose);
    grp.add(mesh(new THREE.ConeGeometry(1.4, h * 0.22, 6), stone, 0, h * 0.66, 0));
    const gl = landmarkGlow(0xffd0b0, 8);
    gl.position.y = h * 0.35;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  pyramids(g, o) {
    const grp = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const h = (o.h || 18) * (1 - i * 0.22);
      const p = mesh(new THREE.ConeGeometry(h * 0.8, h, 4), lam(0x8a7050), i * 9 - 6, h / 2, i * 4);
      p.rotation.y = 0.5;
      grp.add(p);
    }
    g.add(grp);
    return grp;
  },

  burj(g, o) {
    const h = o.h || 58;
    const grp = new THREE.Group();
    const mat = lam(0x3a4a5a);
    let y = 0;
    for (let i = 0; i < 5; i++) {
      const hh = h * (0.3 - i * 0.045);
      grp.add(mesh(new THREE.CylinderGeometry(1.4 - i * 0.2, 1.8 - i * 0.22, hh, 8), mat, 0, y + hh / 2, 0));
      y += hh;
    }
    grp.add(mesh(new THREE.CylinderGeometry(0.05, 0.5, h * 0.28, 6), mat, 0, y + h * 0.14, 0));
    litWindows(grp, 0, h * 0.1, 0.9, 1.0, h * 0.6, 14, 0xbfe0ff);
    const gl = landmarkGlow(0x9fd8ff, 8);
    gl.position.y = h * 0.6;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  opera(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x4a4a52), 0, 1.2, 0, 14, 2.4, 6));
    for (let i = 0; i < 3; i++) {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(3.4 - i * 0.5, 16, 10, 0, Math.PI, 0, Math.PI / 2),
        lam(0xe8e4dc, { side: THREE.DoubleSide }));
      shell.position.set(-4 + i * 4.2, 2.4, 0);
      shell.rotation.y = -0.4;
      grp.add(shell);
    }
    const gl = landmarkGlow(0xdce8ff, 8);
    gl.position.y = 4;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  marina(g, o) {
    const grp = new THREE.Group();
    for (const sx of [-3.2, 0, 3.2]) {
      grp.add(mesh(GEO.box, lam(0x3a4250), sx, 10, 0, 2.0, 20, 1.8));
    }
    grp.add(mesh(GEO.box, lam(0x5a6472), 0, 20.6, 0, 9.6, 1.4, 2.4));
    grp.add(mesh(GEO.box, lam(0x5a6472), 0, 17.4, 2.6, 4.8, 1.0, 4.8));
    litWindows(grp, 0, 6, 1.0, 4.0, 12, 12, 0xffe0b0);
    g.add(grp);
    return grp;
  },

  taj(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0xe8e0d0), 0, 2.4, 0, 12, 4.8, 8));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xf2ece0));
    dome.position.y = 4.8;
    grp.add(dome);
    grp.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), lam(0xf2ece0), 0, 7.6, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      grp.add(mesh(GEO.cyl, lam(0xf2ece0), sx * 5.4, 5.4, sz * 3.4, 0.5, 10.8, 0.5));
      grp.add(mesh(new THREE.ConeGeometry(0.7, 1.2, 8), lam(0xf2ece0), sx * 5.4, 11.2, sz * 3.4));
    }
    const gl = landmarkGlow(0xfff0d8, 9);
    gl.position.y = 5;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  colosseum(g, o) {
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.6, 8, 24, 1, true, 0, Math.PI * 1.7),
      lam(0x8a7a62, { side: THREE.DoubleSide }));
    ring.position.y = 4;
    grp.add(ring);
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.16, 5, 26, Math.PI * 1.7),
        lam(0x9a8a70));
      t.rotation.x = Math.PI / 2;
      t.position.y = 1.6 + i * 2.4;
      grp.add(t);
    }
    const gl = landmarkGlow(0xffc890, 8);
    gl.position.y = 4;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  bigben(g, o) {
    const h = o.h || 30;
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x6a5a44), 0, h * 0.4, 0, 2.6, h * 0.8, 2.6));
    grp.add(mesh(GEO.box, lam(0x7a6a50), 0, h * 0.84, 0, 3.0, 2.2, 3.0));
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe6b0, fog: false }));
    clock.position.set(0, h * 0.84, 1.55);
    grp.add(clock);
    grp.add(mesh(new THREE.ConeGeometry(2.0, h * 0.16, 4), lam(0x4a4038), 0, h * 0.95, 0));
    litWindows(grp, 0, h * 0.15, 1.35, 0.6, h * 0.5, 8, 0xffe0b0);
    g.add(grp);
    return grp;
  },

  empire(g, o) {
    const h = o.h || 40;
    const grp = new THREE.Group();
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const hh = h * (0.34 - i * 0.06);
      const w = 3.4 - i * 0.7;
      grp.add(mesh(GEO.box, lam(0x3e4654), 0, y + hh / 2, 0, w, hh, w));
      y += hh;
    }
    grp.add(mesh(GEO.cyl, lam(0x4a5260), 0, y + h * 0.16, 0, 0.3, h * 0.32, 0.3));
    litWindows(grp, 0, h * 0.1, 1.75, 1.2, h * 0.5, 14, 0xffe0b0);
    const gl = landmarkGlow(0xffd8a0, 7);
    gl.position.y = h * 0.5;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  petronas(g, o) {
    const h = o.h || 38;
    const grp = new THREE.Group();
    for (const sx of [-2.2, 2.2]) {
      let y = 0;
      for (let i = 0; i < 3; i++) {
        const hh = h * (0.4 - i * 0.08);
        grp.add(mesh(GEO.cyl, lam(0x9fb0c4), sx, y + hh / 2, 0, 1.5 - i * 0.3, hh, 1.5 - i * 0.3));
        y += hh;
      }
      grp.add(mesh(new THREE.ConeGeometry(0.5, h * 0.16, 6), lam(0xbfd0e0), sx, y + h * 0.08, 0));
    }
    grp.add(mesh(GEO.box, lam(0xbfd0e0), 0, h * 0.44, 0, 4.6, 0.3, 0.5));
    const gl = landmarkGlow(0xbfe0ff, 8);
    gl.position.y = h * 0.5;
    grp.add(gl);
    g.add(grp);
    return grp;
  },

  liberty(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x5a5a52), 0, 2.4, 0, 5, 4.8, 5));
    grp.add(mesh(GEO.box, lam(0x6a6a60), 0, 6.4, 0, 3, 3.2, 3));
    const body = mesh(new THREE.ConeGeometry(1.3, 5.6, 8), lam(0x7fbfae), 0, 10.6, 0);
    grp.add(body);
    grp.add(mesh(GEO.sphHi, lam(0x7fbfae), 0, 13.8, 0, 0.8, 0.8, 0.8));
    const arm = mesh(GEO.cyl, lam(0x7fbfae), 0.8, 14.4, 0, 0.2, 2.4, 0.2);
    arm.rotation.z = -0.3;
    grp.add(arm);
    const flame = sprite(glowTexture(), 0xffd27a, 0.85, 1.6);
    flame.position.set(1.3, 15.6, 0);
    grp.add(flame);
    g.add(grp);
    return grp;
  }
};


export const LANDMARKS2 = {
  goldenGate(g, o) {
    const grp = new THREE.Group();
    for (const sx of [-9, 9]) {
      grp.add(mesh(GEO.box, lam(0xb04a2a), sx, 11, 0, 1.2, 22, 1.2));
      grp.add(mesh(GEO.box, lam(0xb04a2a), sx, 18, 0, 1.6, 1.0, 1.6));
    }
    for (let i = 0; i < 2; i++) {
      grp.add(mesh(GEO.box, lam(0xb04a2a), 0, 20 + i * 1.6, 0, 20, 0.5, 0.6));
    }
    grp.add(mesh(GEO.box, lam(0x8a3a22), 0, 1.2, 0, 20, 0.6, 3.2));
    for (let i = 0; i < 7; i++) {
      const h = 6 + Math.sin((i / 6) * Math.PI) * 10;
      grp.add(mesh(GEO.cyl, lam(0xb04a2a), -8 + i * 2.6, h * 0.5 + 1, 0, 0.08, h, 0.08));
    }
    const gl = landmarkGlow(0xffb070, 8); gl.position.y = 16; grp.add(gl);
    g.add(grp); return grp;
  },
  sphinx(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0xb09a70), 0, 2.2, 0, 12, 4.4, 5));
    grp.add(mesh(GEO.box, lam(0xb09a70), 4.4, 5.4, 0, 3.4, 3.4, 3.4));
    grp.add(mesh(GEO.box, lam(0xa08a60), 4.4, 7.4, 0, 4.2, 0.8, 4.2));
    for (const sx of [-1, 1]) grp.add(mesh(GEO.box, lam(0xb09a70), sx * 3.4, 1.2, 2.2, 1.2, 2.4, 2.6));
    g.add(grp); return grp;
  },
  parthenon(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0xd8d0c0), 0, 0.6, 0, 12, 1.2, 7));
    for (let i = 0; i < 8; i++) {
      grp.add(mesh(GEO.cyl, lam(0xe8e0d0), -5.4 + i * 1.55, 3.2, 3, 0.42, 4.2, 0.42));
      grp.add(mesh(GEO.cyl, lam(0xe8e0d0), -5.4 + i * 1.55, 3.2, -3, 0.42, 4.2, 0.42));
    }
    grp.add(mesh(GEO.box, lam(0xd8d0c0), 0, 5.6, 0, 12.4, 0.8, 7.2));
    const tri = new THREE.Shape(); tri.moveTo(-6.2, 0); tri.lineTo(6.2, 0); tri.lineTo(0, 2.6); tri.closePath();
    for (const sz of [-1, 1]) {
      const ped = new THREE.Mesh(new THREE.ShapeGeometry(tri), lam(0xe0d8c8));
      ped.position.set(0, 6, sz * 3.6);
      grp.add(ped);
    }
    g.add(grp); return grp;
  },
  brandenburg(g, o) {
    const grp = new THREE.Group();
    for (let i = 0; i < 6; i++) grp.add(mesh(GEO.box, lam(0xe0d8c8), -5 + i * 2, 4, 0, 0.9, 8, 0.9));
    grp.add(mesh(GEO.box, lam(0xe0d8c8), 0, 8.4, 0, 12, 1.2, 1.6));
    grp.add(mesh(GEO.box, lam(0xd0c8b8), 0, 1.0, 0, 12, 2, 3));
    grp.add(mesh(GEO.box, lam(0x4a4038), 0, 10, 0, 2.4, 2.2, 1.4));
    g.add(grp); return grp;
  },
  angkor(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x6a5a44), 0, 2, 0, 14, 4, 10));
    for (const sx of [-4, 0, 4]) {
      grp.add(mesh(GEO.cyl, lam(0x7a6a50), sx, 6, 0, 1.2, 8, 1.2));
      grp.add(mesh(new THREE.ConeGeometry(1.8, 3.2, 6), lam(0x6a5a44), sx, 11, 0));
    }
    g.add(grp); return grp;
  },
  kinkakuji(g, o) {
    const grp = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const w = 8 - i * 1.8;
      grp.add(mesh(GEO.box, i === 1 ? lam(0xe8c060) : lam(0xc9a24a), 0, 2 + i * 3, 0, w, 3, w * 0.8));
      grp.add(mesh(new THREE.ConeGeometry(w * 0.9, 1.6, 4), lam(0x4a3a28), 0, 4 + i * 3, 0));
    }
    grp.add(mesh(new THREE.ConeGeometry(1.2, 2.4, 6), lam(0xe8c060), 0, 12.4, 0));
    const gl = landmarkGlow(0xffd27a, 8); gl.position.y = 7; grp.add(gl);
    g.add(grp); return grp;
  },
  fujiTorii(g, o) {
    const grp = new THREE.Group();
    const fuji = mesh(new THREE.ConeGeometry(16, 12, 8), lam(0x5a6a86), 0, 6, -8);
    grp.add(fuji);
    grp.add(mesh(new THREE.ConeGeometry(6, 3, 8), lam(0xe8f0ff), 0, 10.6, -8));
    grp.add(mesh(GEO.cyl, lam(0xc0392b), -2.4, 3.6, 2, 0.24, 7.2, 0.24));
    grp.add(mesh(GEO.cyl, lam(0xc0392b), 2.4, 3.6, 2, 0.24, 7.2, 0.24));
    grp.add(mesh(GEO.box, lam(0xc0392b), 0, 7.2, 2, 6.4, 0.36, 0.4));
    g.add(grp); return grp;
  },
  greatWall(g, o) {
    const grp = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const x = -18 + i * 4;
      grp.add(mesh(GEO.box, lam(0x8a7a62), x, 2 + Math.sin(i * 0.5) * 1.6, 0, 4.2, 3.2, 1.6));
      if (i % 3 === 0) grp.add(mesh(GEO.box, lam(0x9a8a70), x, 4.6 + Math.sin(i * 0.5) * 1.6, 0, 2.4, 2.2, 2.2));
    }
    g.add(grp); return grp;
  },
  taipei101(g, o) {
    const grp = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const w = 3.2 - (i % 2 ? 0.3 : 0);
      grp.add(mesh(GEO.box, lam(0x4a6a7a), 0, 3 + i * 5, 0, w, 4.2, w));
      grp.add(mesh(GEO.box, lam(0x6a8a9a), 0, 5.4 + i * 5, 0, w + 0.5, 0.4, w + 0.5));
    }
    grp.add(mesh(GEO.cyl, lam(0x8aa8b8), 0, 46, 0, 0.3, 8, 0.3));
    g.add(grp); return grp;
  },
  gyeongbokgung(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x8a7a62), 0, 1.4, 0, 16, 2.8, 10));
    for (let i = 0; i < 5; i++) grp.add(mesh(GEO.cyl, lam(0x9a3a2a), -6 + i * 3, 5, 2.4, 0.32, 4.4, 0.32));
    grp.add(mesh(GEO.box, lam(0x9a3a2a), 0, 5.6, 2.4, 14, 0.5, 0.6));
    for (let i = 0; i < 3; i++) {
      const w = 18 - i * 3;
      grp.add(mesh(new THREE.ConeGeometry(w * 0.55, 2.2, 4), lam(0x2a3038), 0, 7 + i * 2.2, 0));
    }
    g.add(grp); return grp;
  },
  gwanghwamun(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x8a8070), 0, 2.4, 0, 14, 4.8, 3));
    for (let i = 0; i < 3; i++) {
      grp.add(mesh(GEO.box, lam(0x2a2420), -4 + i * 4, 1.6, 1.6, 2.2, 3.2, 0.4));
    }
    for (let i = 0; i < 2; i++) {
      grp.add(mesh(new THREE.ConeGeometry(9 - i * 1.6, 2, 4), lam(0x2a3038), 0, 5.6 + i * 2, 0));
    }
    g.add(grp); return grp;
  },
  sungnyemun(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x8a8070), 0, 2, 0, 10, 4, 6));
    grp.add(mesh(GEO.cyl, lam(0x9a3a2a), 0, 1.6, 3.4, 1.6, 3.2, 1.6));
    for (let i = 0; i < 2; i++) grp.add(mesh(new THREE.ConeGeometry(6.4 - i * 1.6, 2, 4), lam(0x2a3038), 0, 5 + i * 2, 0));
    g.add(grp); return grp;
  },
  dabotap(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x9a9080), 0, 0.6, 0, 4, 1.2, 4));
    for (let i = 0; i < 3; i++) {
      grp.add(mesh(GEO.cyl, lam(0xa89c8a), 0, 2 + i * 2.4, 0, 1.8 - i * 0.4, 0.8, 1.8 - i * 0.4));
      grp.add(mesh(GEO.box, lam(0x9a9080), 0, 2.8 + i * 2.4, 0, 3.2 - i * 0.6, 0.4, 3.2 - i * 0.6));
    }
    grp.add(mesh(GEO.sphHi, lam(0xb0a890), 0, 9.6, 0, 0.4, 0.4, 0.4));
    g.add(grp); return grp;
  },
  cheomseongdae(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(new THREE.CylinderGeometry(2.2, 2.8, 9, 14), lam(0x8a8478), 0, 4.5, 0));
    grp.add(mesh(GEO.box, lam(0x7a7468), 0, 9.6, 0, 4.6, 0.7, 4.6));
    grp.add(mesh(GEO.box, lam(0x2a2420), 1.9, 5.4, 0, 0.9, 0.9, 0.4));
    g.add(grp); return grp;
  },
  incheonBridge(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x9aa8b8), 0, 2, 0, 46, 0.8, 3.4));
    for (let i = 0; i < 3; i++) {
      const x = -14 + i * 14;
      grp.add(mesh(GEO.box, lam(0xc0ccd8), x, 14, 0, 1.4, 24, 1.4));
      for (const sx of [-1, 1]) {
        const stay = mesh(GEO.cyl, lam(0xa8b8c8), x + sx * 7, 8, 0, 0.1, 14, 0.1);
        stay.rotation.z = sx * 0.5;
        grp.add(stay);
      }
    }
    const gl = landmarkGlow(0xbfd8ff, 8); gl.position.y = 16; grp.add(gl);
    g.add(grp); return grp;
  },
  namsanTower(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(new THREE.CylinderGeometry(1.2, 2.4, 24, 10), lam(0x8a9098), 0, 12, 0));
    grp.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.2, 12), lam(0xaab0b8), 0, 25, 0));
    grp.add(mesh(GEO.cyl, lam(0xc0c8d0), 0, 29, 0, 0.24, 8, 0.24));
    const gl = landmarkGlow(0xffd8a0, 8); gl.position.y = 25; grp.add(gl);
    g.add(grp); return grp;
  },
  sagrada(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x8a7a62), 0, 6, 0, 16, 12, 10));
    for (const sx of [-3.4, 3.4]) {
      grp.add(mesh(new THREE.ConeGeometry(2.2, 22, 8), lam(0x9a8a70), sx, 22, 0));
    }
    for (const sx of [-7, 7]) {
      grp.add(mesh(new THREE.ConeGeometry(1.4, 14, 8), lam(0x8a7a62), sx, 18, 2.4));
    }
    for (let i = 0; i < 6; i++) grp.add(mesh(GEO.cyl, lam(0x9a8a70), -5 + i * 2, 12, 5, 0.3, 4, 0.3));
    const gl = landmarkGlow(0xffd0a0, 9); gl.position.y = 14; grp.add(gl);
    g.add(grp); return grp;
  },
  notreDame(g, o) {
    const grp = new THREE.Group();
    grp.add(mesh(GEO.box, lam(0x8a8272), 0, 8, 0, 14, 16, 8));
    for (const sx of [-4, 4]) {
      grp.add(mesh(GEO.box, lam(0x9a9282), sx, 12, 0, 3.4, 24, 3.4));
      grp.add(mesh(new THREE.ConeGeometry(2.2, 12, 6), lam(0x7a7262), sx, 30, 0));
    }
    grp.add(mesh(new THREE.ConeGeometry(2, 14, 6), lam(0x7a7262), 0, 23, 0));
    const rose = new THREE.Mesh(new THREE.CircleGeometry(2, 20), new THREE.MeshBasicMaterial({ color: 0xffc8a0, transparent: true, opacity: 0.75, fog: false }));
    rose.position.set(0, 12, 4.1);
    grp.add(rose);
    g.add(grp); return grp;
  }
};
for (const k of Object.keys(LANDMARKS2)) LANDMARKS[k] = LANDMARKS2[k];

export function landmark(g, kind, x, z, opts = {}) {
  const fn = LANDMARKS[kind];
  if (!fn) return null;
  const grp = new THREE.Group();
  const inner = fn(grp, opts);
  const scale = opts.scale || 1;
  (inner || grp).position.set(x, 0, z);
  (inner || grp).scale.multiplyScalar(scale);
  (inner || grp).rotation.y = opts.rot != null ? opts.rot : Math.atan2(-x, -z);
  g.add(inner || grp);
  return inner || grp;
}
