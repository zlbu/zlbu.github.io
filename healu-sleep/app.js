/* Healu Sleep — app logic
   Five ambient spaces, three mixable layers, a gentle sleep timer. */
(() => {
  "use strict";

  /* ------------------------------------------------------------ data */
  const SPACES = [
    {
      id: "meditation",
      name: "Meditation Room",
      short: "Meditation",
      eyebrow: "Stillness",
      sub: "432 Hz · Breathing light",
      line: "A low, warm hum and a slow pulse of amber light. Stay a while, until your shoulders drop.",
      freq: "432 Hz"
    },
    {
      id: "desert",
      name: "Desert Oasis",
      short: "Desert",
      eyebrow: "Openness",
      sub: "528 Hz · Starlit dunes",
      line: "Cool air moving over the sand, a sky full of stars, and nothing that needs you tonight.",
      freq: "528 Hz"
    },
    {
      id: "cathedral",
      name: "Sagrada Cathedral",
      short: "Cathedral",
      eyebrow: "Reverence",
      sub: "396 Hz · Stained-glass moonlight",
      line: "Coloured light through tall windows, one piano note drifting up into the vault.",
      freq: "396 Hz"
    },
    {
      id: "temple",
      name: "Mountain Temple",
      short: "Temple",
      eyebrow: "Shelter",
      sub: "174 Hz · Lantern glow & soft rain",
      line: "Rain on old wood, a singing bowl struck once, a lantern keeping the dark gentle.",
      freq: "174 Hz"
    },
    {
      id: "chapel",
      name: "Quiet Chapel",
      short: "Chapel",
      eyebrow: "Rest",
      sub: "2 Hz delta pulse · Gentle piano",
      line: "Almost nothing: a candle, a slow pulse, and a few piano notes to follow all the way down.",
      freq: "2 Hz delta"
    }
  ];

  const $ = (sel) => document.querySelector(sel);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = (s) => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
                 : `${m}:${String(sec).padStart(2, "0")}`;
  };

  /* ------------------------------------------------------------ scenes */
  function seeded(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  class Scene {
    constructor(id) { this.id = id; this.w = 0; this.h = 0; this.built = false; }
    resize(w, h) { this.w = w; this.h = h; this.built = false; }
    ensure() { if (!this.built) { this.build(this.w, this.h); this.built = true; } }

    /* ---- Meditation Room ---- */
    buildMeditation(w, h) {
      const r = seeded(11);
      this.motes = Array.from({ length: Math.round(clamp(w * h / 9000, 26, 90)) }, () => ({
        x: r(), y: r(), s: 0.4 + r() * 1.7, v: 0.003 + r() * 0.012, ph: r() * 6.283, tw: 0.5 + r() * 1.4
      }));
    }
    drawMeditation(ctx, w, h, t) {
      let g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0A0711"); g.addColorStop(0.5, "#1A1207"); g.addColorStop(1, "#08060D");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5, base = h * 0.82;
      const aw = Math.min(w * 1.02, h * 0.95);
      const breath = 0.5 + 0.5 * Math.sin(t * 0.34);
      ctx.beginPath();
      ctx.moveTo(cx - aw / 2, base);
      ctx.lineTo(cx - aw / 2, h * 0.34);
      ctx.quadraticCurveTo(cx, h * 0.015, cx + aw / 2, h * 0.34);
      ctx.lineTo(cx + aw / 2, base);
      const archFill = ctx.createLinearGradient(0, h * 0.05, 0, base);
      archFill.addColorStop(0, "rgba(255, 193, 122, 0.075)");
      archFill.addColorStop(0.7, "rgba(255, 193, 122, 0.03)");
      archFill.addColorStop(1, "rgba(255, 193, 122, 0)");
      ctx.fillStyle = archFill;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 205, 150, ${0.05 + 0.05 * breath})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      const rg = ctx.createRadialGradient(cx, h * 0.62, 4, cx, h * 0.62, h * (0.34 + 0.1 * breath));
      rg.addColorStop(0, `rgba(255, 202, 142, ${0.24 + 0.1 * breath})`);
      rg.addColorStop(0.45, `rgba(226, 158, 92, ${0.1 + 0.04 * breath})`);
      rg.addColorStop(1, "rgba(120, 70, 30, 0)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);

      // floor: a quiet sheen below the arch base, no hard edge
      const fl = ctx.createLinearGradient(0, base - h * 0.08, 0, h);
      fl.addColorStop(0, "rgba(18, 12, 8, 0)");
      fl.addColorStop(0.35, "rgba(14, 10, 7, 0.55)");
      fl.addColorStop(1, "rgba(8, 6, 10, 0.9)");
      ctx.fillStyle = fl; ctx.fillRect(0, base - h * 0.08, w, h - base + h * 0.08);

      // floor pool of light
      const fg = ctx.createRadialGradient(cx, base, 2, cx, base, w * 0.45);
      fg.addColorStop(0, "rgba(255, 210, 160, 0.16)");
      fg.addColorStop(1, "rgba(255, 210, 160, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(cx, base, w * 0.44, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();

      for (const m of this.motes) {
        const y = ((m.y - t * m.v) % 1 + 1) % 1;
        const a = (0.18 + 0.5 * Math.abs(Math.sin(t * 0.5 * m.tw + m.ph))) * (1 - Math.abs(y - 0.5) * 0.7);
        ctx.beginPath();
        ctx.arc(m.x * w + Math.sin(t * 0.12 + m.ph) * 12, y * h, m.s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 226, 186, ${a})`;
        ctx.fill();
      }
    }

    /* ---- Desert Oasis ---- */
    buildDesert(w, h) {
      const r = seeded(23);
      this.stars = Array.from({ length: 170 }, () => ({
        x: r(), y: r() * 0.68, s: 0.3 + r() * 1.3, ph: r() * 6.283, tw: 0.3 + r() * 1.2
      }));
      this.streaks = Array.from({ length: 26 }, () => ({
        x: r(), y: 0.3 + r() * 0.55, len: 0.04 + r() * 0.14, v: 0.01 + r() * 0.035, a: 0.05 + r() * 0.12
      }));

      // a static crescent, cut out of a warm disc on its own canvas
      const S = 256;
      const c = document.createElement("canvas");
      c.width = S; c.height = S;
      const g = c.getContext("2d");
      const rr = S * 0.42;
      const grad = g.createLinearGradient(S * 0.2, S * 0.1, S * 0.9, S);
      grad.addColorStop(0, "#FCF4E5");
      grad.addColorStop(1, "#E2CFAF");
      g.beginPath(); g.arc(S / 2, S / 2, rr, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
      g.globalCompositeOperation = "destination-out";
      g.beginPath(); g.arc(S / 2 + rr * 0.42, S / 2 - rr * 0.3, rr * 0.9, 0, Math.PI * 2); g.fill();
      this.moon = c;
    }
    drawDesert(ctx, w, h, t) {
      let g = ctx.createLinearGradient(0, 0, 0, h * 0.7);
      g.addColorStop(0, "#050A18"); g.addColorStop(0.55, "#0C1730"); g.addColorStop(1, "#1B2A44");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      for (const s of this.stars) {
        const a = 0.25 + 0.7 * Math.abs(Math.sin(t * 0.4 * s.tw + s.ph));
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 236, 255, ${a})`;
        ctx.fill();
      }

      // crescent moon
      const mx = w * 0.76, my = h * 0.19, mr = Math.min(w, h) * 0.05;
      const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 5.2);
      mg.addColorStop(0, "rgba(226, 234, 255, 0.4)");
      mg.addColorStop(0.4, "rgba(180, 200, 240, 0.1)");
      mg.addColorStop(1, "rgba(150, 180, 230, 0)");
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr * 5.2, 0, Math.PI * 2); ctx.fill();
      if (this.moon) {
        ctx.drawImage(this.moon, mx - mr * 1.12, my - mr * 1.12, mr * 2.24, mr * 2.24);
      }

      // dune layers
      const layers = [
        { y: 0.66, amp: 0.035, col: "#14203A", speed: 0.006, k: 1.1 },
        { y: 0.74, amp: 0.045, col: "#0D172B", speed: -0.004, k: 1.7 },
        { y: 0.84, amp: 0.055, col: "#070E1C", speed: 0.0025, k: 2.4 }
      ];
      for (const L of layers) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        const ph = t * L.speed;
        for (let x = 0; x <= w; x += 8) {
          const u = x / w;
          const y = h * L.y + Math.sin(u * Math.PI * L.k + ph * 6) * h * L.amp + Math.sin(u * Math.PI * 4.3 + ph * 3) * h * L.amp * 0.35;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = L.col; ctx.fill();
      }

      // soft dune highlights
      const hg = ctx.createLinearGradient(0, h * 0.6, 0, h * 0.8);
      hg.addColorStop(0, "rgba(150, 180, 230, 0.06)");
      hg.addColorStop(1, "rgba(150, 180, 230, 0)");
      ctx.fillStyle = hg; ctx.fillRect(0, h * 0.58, w, h * 0.24);

      // breeze
      for (const s of this.streaks) {
        const x = ((s.x + t * s.v) % 1.2) - 0.1;
        const y = s.y * h + Math.sin(t * 0.4 + s.x * 9) * 6;
        const lg = ctx.createLinearGradient(x * w, y, (x + s.len) * w, y - 2);
        lg.addColorStop(0, "rgba(200, 220, 255, 0)");
        lg.addColorStop(0.5, `rgba(200, 220, 255, ${s.a})`);
        lg.addColorStop(1, "rgba(200, 220, 255, 0)");
        ctx.strokeStyle = lg; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(x * w, y); ctx.lineTo((x + s.len) * w, y - 2); ctx.stroke();
      }
    }

    /* ---- Sagrada Cathedral ---- */
    buildCathedral(w, h) {
      this.windows = [
        { x: 0.255, w: 0.1, hue: ["#F5C07A", "#C97A4A"] },
        { x: 0.5, w: 0.115, hue: ["#E7A9A2", "#8E5E9E"] },
        { x: 0.745, w: 0.1, hue: ["#8FC6C2", "#4A6E9E"] }
      ];
    }
    drawCathedral(ctx, w, h, t) {
      let g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0A0918"); g.addColorStop(0.55, "#171130"); g.addColorStop(1, "#08060F");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      const cxw = w * 0.5;
      const wg = ctx.createRadialGradient(cxw, h * 0.42, 10, cxw, h * 0.42, h * 0.62);
      wg.addColorStop(0, "rgba(126, 112, 190, 0.16)");
      wg.addColorStop(1, "rgba(126, 112, 190, 0)");
      ctx.fillStyle = wg; ctx.fillRect(0, 0, w, h);

      // receding vault arches
      ctx.strokeStyle = "rgba(158, 146, 208, 0.08)";
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) {
        const aw = w * (0.46 + i * 0.13);
        ctx.beginPath();
        ctx.moveTo(cxw - aw / 2, h * 1.02);
        ctx.lineTo(cxw - aw / 2, h * 0.42);
        ctx.quadraticCurveTo(cxw - aw * 0.3, h * 0.16, cxw, h * 0.1);
        ctx.quadraticCurveTo(cxw + aw * 0.3, h * 0.16, cxw + aw / 2, h * 0.42);
        ctx.lineTo(cxw + aw / 2, h * 1.02);
        ctx.stroke();
      }

      const base = h * 0.74;
      const winW = Math.min(w * 0.088, h * 0.075);
      const xs = [0.245, 0.5, 0.755];
      const hues = [["#F5C07A", "#C97A4A"], ["#E7A9A2", "#8E5E9E"], ["#8FC6C2", "#4A6E9E"]];

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      xs.forEach((fx, i) => {
        const cx = fx * w, ww = winW;
        const top = h * 0.3, apex = h * 0.22;
        const breathe = 0.8 + 0.2 * Math.sin(t * 0.22 + i * 1.7);
        const p = new Path2D();
        p.moveTo(cx - ww / 2, base);
        p.lineTo(cx - ww / 2, top);
        p.quadraticCurveTo(cx - ww * 0.46, apex + h * 0.02, cx, apex);
        p.quadraticCurveTo(cx + ww * 0.46, apex + h * 0.02, cx + ww / 2, top);
        p.lineTo(cx + ww / 2, base);
        p.closePath();

        const wgd = ctx.createLinearGradient(cx, apex, cx, base);
        wgd.addColorStop(0, hues[i][0] + "88");
        wgd.addColorStop(0.45, hues[i][1] + "5C");
        wgd.addColorStop(1, hues[i][1] + "24");
        ctx.fillStyle = wgd; ctx.fill(p);
        ctx.strokeStyle = `rgba(255, 238, 214, ${0.3 * breathe})`;
        ctx.lineWidth = 1.1; ctx.stroke(p);

        // tracery: mullion and transoms
        ctx.strokeStyle = "rgba(26, 16, 34, 0.65)";
        ctx.lineWidth = Math.max(1.4, ww * 0.035);
        ctx.beginPath(); ctx.moveTo(cx, apex + h * 0.04); ctx.lineTo(cx, base); ctx.stroke();
        for (let k = 1; k <= 3; k++) {
          const y = top + (base - top) * (k / 4);
          ctx.beginPath(); ctx.moveTo(cx - ww / 2, y); ctx.lineTo(cx + ww / 2, y); ctx.stroke();
        }
        // small quatrefoil near the apex
        ctx.beginPath(); ctx.arc(cx, apex + h * 0.055, ww * 0.17, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(30, 18, 38, 0.5)"; ctx.stroke();

        // light spilling down onto the floor
        // stained glass panels: a few deeper panes inside the lancet
        ctx.save();
        ctx.clip(p);
        for (let q = 0; q < 5; q++) {
          const y0 = apex + (base - apex) * (q / 5) + h * 0.004;
          const y1 = apex + (base - apex) * ((q + 1) / 5) - h * 0.004;
          ctx.fillStyle = (q % 2 ? hues[i][1] : hues[i][0]) + (q % 2 ? "26" : "1C");
          ctx.fillRect(cx - ww / 2, y0, ww, y1 - y0);
          ctx.beginPath();
          ctx.arc(cx + (q % 2 ? -1 : 1) * ww * 0.18, (y0 + y1) / 2, ww * 0.12, 0, Math.PI * 2);
          ctx.fillStyle = (q % 3 ? hues[i][0] : "#9FB0E0") + "3A";
          ctx.fill();
        }
        ctx.restore();

        const sgd = ctx.createLinearGradient(cx, base, cx + (i - 1) * w * 0.05, h);
        sgd.addColorStop(0, hues[i][1] + "18");
        sgd.addColorStop(0.5, hues[i][1] + "08");
        sgd.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sgd;
        ctx.beginPath();
        ctx.moveTo(cx - ww * 0.55, base);
        ctx.lineTo(cx + ww * 0.55, base);
        ctx.lineTo(cx + ww * 1.45 + (i - 1) * w * 0.06, h);
        ctx.lineTo(cx - ww * 1.45 + (i - 1) * w * 0.06, h);
        ctx.closePath(); ctx.fill();

        // pool of colour on the floor
        const fg = ctx.createRadialGradient(cx + (i - 1) * w * 0.03, h * 0.95, 2,
                                            cx + (i - 1) * w * 0.03, h * 0.95, ww * 2.4);
        fg.addColorStop(0, hues[i][1] + "30");
        fg.addColorStop(1, hues[i][1] + "00");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.ellipse(cx + (i - 1) * w * 0.03, h * 0.95, ww * 2.4, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // pillars framing the nave
      for (const [px, pw] of [[0.075, 0.055], [0.925, 0.055], [0.352, 0.028], [0.648, 0.028]]) {
        const pg = ctx.createLinearGradient(px * w - pw * w / 2, 0, px * w + pw * w / 2, 0);
        pg.addColorStop(0, "rgba(4, 3, 9, 0.92)");
        pg.addColorStop(0.5, "rgba(16, 13, 28, 0.8)");
        pg.addColorStop(1, "rgba(4, 3, 9, 0.92)");
        ctx.fillStyle = pg;
        ctx.fillRect(px * w - pw * w / 2, h * 0.02, pw * w, h * 1.0);
        ctx.fillStyle = "rgba(28, 22, 44, 0.75)";
        ctx.fillRect(px * w - pw * w * 0.72, h * 0.19, pw * w * 1.44, h * 0.016);
        ctx.fillRect(px * w - pw * w * 0.72, h * 0.19 + h * 0.018, pw * w * 1.44, h * 0.006);
      }

      // floor
      const fl = ctx.createLinearGradient(0, base, 0, h);
      fl.addColorStop(0, "rgba(8, 6, 14, 0)");
      fl.addColorStop(0.5, "rgba(8, 6, 14, 0.5)");
      fl.addColorStop(1, "rgba(5, 4, 9, 0.9)");
      ctx.fillStyle = fl; ctx.fillRect(0, base, w, h - base);

      // drifting dust in the light
      if (!this.dust) {
        const r = seeded(41);
        this.dust = Array.from({ length: 36 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 1.3, v: 0.004 + r() * 0.01, ph: r() * 6.28 }));
      }
      for (const d of this.dust) {
        const y = ((d.y - t * d.v) % 1 + 1) % 1;
        ctx.beginPath();
        ctx.arc(d.x * w + Math.sin(t * 0.2 + d.ph) * 10, y * h, d.s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 220, ${0.1 + 0.22 * Math.abs(Math.sin(t * 0.6 + d.ph))})`;
        ctx.fill();
      }
    }

    /* ---- Mountain Temple ---- */
    buildTemple(w, h) {
      const r = seeded(57);
      this.rain = Array.from({ length: Math.round(clamp(w / 4, 80, 170)) }, () => ({
        x: r(), y: r(), len: 0.02 + r() * 0.05, v: 0.14 + r() * 0.3, a: 0.05 + r() * 0.16
      }));
    }
    drawTemple(ctx, w, h, t) {
      let g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#050F12"); g.addColorStop(0.5, "#0A1A1B"); g.addColorStop(1, "#04100E");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // moon haze behind
      const mg = ctx.createRadialGradient(w * 0.68, h * 0.16, 6, w * 0.68, h * 0.16, h * 0.32);
      mg.addColorStop(0, "rgba(170, 205, 190, 0.18)");
      mg.addColorStop(1, "rgba(120, 170, 160, 0)");
      ctx.fillStyle = mg; ctx.fillRect(0, 0, w, h);

      // mountains
      const ridges = [
        { y: 0.58, amp: 0.1, col: "#0B1E1F", k: 1.2, off: 0.4, speed: 0.002 },
        { y: 0.68, amp: 0.13, col: "#071615", k: 1.9, off: 1.8, speed: -0.0015 },
        { y: 0.8, amp: 0.08, col: "#040D0C", k: 2.7, off: 3.3, speed: 0.001 }
      ];
      for (const R of ridges) {
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 10) {
          const u = x / w;
          const y = h * R.y - Math.abs(Math.sin(u * Math.PI * R.k + R.off + t * R.speed * 8)) * h * R.amp
                    - Math.sin(u * Math.PI * 7 + R.off) * h * 0.012;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = R.col; ctx.fill();
      }

      // mist bands
      for (let i = 0; i < 4; i++) {
        const y = h * (0.58 + i * 0.07);
        const xoff = (t * (0.004 + i * 0.002) * w) % (w * 0.6);
        const mgd = ctx.createLinearGradient(xoff - w * 0.3, y, xoff + w * 0.9, y);
        mgd.addColorStop(0, "rgba(190, 220, 210, 0)");
        mgd.addColorStop(0.5, `rgba(190, 220, 210, ${0.035 + i * 0.008})`);
        mgd.addColorStop(1, "rgba(190, 220, 210, 0)");
        ctx.fillStyle = mgd;
        ctx.beginPath(); ctx.ellipse(xoff + w * 0.3, y, w * 0.55, h * 0.018, 0, 0, Math.PI * 2); ctx.fill();
      }

      // lantern
      const lx = w * (w < 470 ? 0.74 : 0.78), ly = h * (w < 470 ? 0.27 : 0.235);
      const flick = 0.82 + 0.1 * Math.sin(t * 3.1) + 0.06 * Math.sin(t * 7.7 + 1) + 0.04 * Math.sin(t * 13.3);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, Math.min(w, h) * 0.26);
      lg.addColorStop(0, `rgba(255, 205, 130, ${0.45 * flick})`);
      lg.addColorStop(0.25, `rgba(255, 170, 90, ${0.18 * flick})`);
      lg.addColorStop(1, "rgba(255, 160, 80, 0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, Math.min(w, h) * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // hanging string + lantern body
      ctx.strokeStyle = "rgba(20, 20, 16, 0.8)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, ly - 14); ctx.stroke();
      ctx.fillStyle = `rgba(255, 196, 120, ${0.85 * flick})`;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(90, 50, 20, 0.7)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "rgba(40, 28, 16, 0.9)";
      ctx.fillRect(lx - 6, ly - 20, 12, 4);
      ctx.fillRect(lx - 6, ly + 13, 12, 4);

      // reflection
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const rg = ctx.createRadialGradient(lx, h * 0.92, 2, lx, h * 0.92, w * 0.18);
      rg.addColorStop(0, `rgba(255, 190, 120, ${0.1 * flick})`);
      rg.addColorStop(1, "rgba(255, 190, 120, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(lx, h * 0.92, w * 0.16, h * 0.03, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // rain
      ctx.lineWidth = 1;
      for (const d of this.rain) {
        const y = ((d.y + t * d.v) % 1.1) * h;
        const x = (d.x * w + y * 0.22) % (w * 1.1);
        ctx.strokeStyle = `rgba(200, 226, 220, ${d.a})`;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.len * h * 0.22, y + d.len * h); ctx.stroke();
      }
    }

    /* ---- Quiet Chapel ---- */
    buildChapel(w, h) {
      const r = seeded(71);
      this.sparks = Array.from({ length: 40 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 1.4, v: 0.003 + r() * 0.008, ph: r() * 6.28 }));
    }
    drawChapel(ctx, w, h, t) {
      let g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#05050C"); g.addColorStop(0.45, "#0A0917"); g.addColorStop(1, "#040407");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;

      // moonlight from somewhere above, with no window to name it
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const sky = ctx.createRadialGradient(w * 0.7, h * 0.04, 4, w * 0.7, h * 0.04, Math.min(w, h) * 0.6);
      sky.addColorStop(0, "rgba(176, 194, 244, 0.11)");
      sky.addColorStop(0.45, "rgba(140, 162, 216, 0.045)");
      sky.addColorStop(1, "rgba(120, 140, 200, 0)");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

      const beam = ctx.createLinearGradient(w * 0.7, h * 0.05, w * 0.42, h * 0.9);
      beam.addColorStop(0, "rgba(180, 195, 240, 0.032)");
      beam.addColorStop(1, "rgba(150, 165, 215, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(w * 0.46, 0); ctx.lineTo(w * 0.84, 0);
      ctx.lineTo(w * 0.68, h * 0.92); ctx.lineTo(w * 0.24, h * 0.92);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // the slow 2 Hz breath: a warm halo low in the room, felt more than seen
      const ccy = h * 0.66;
      const pulse = 0.55 + 0.3 * Math.sin(t * 0.5) + 0.08 * Math.sin(t * Math.PI);
      const hal = ctx.createRadialGradient(cx, ccy, 4, cx, ccy, Math.min(w, h) * 0.42);
      hal.addColorStop(0, `rgba(255, 200, 146, ${0.13 * pulse})`);
      hal.addColorStop(0.45, `rgba(238, 166, 108, ${0.05 * pulse})`);
      hal.addColorStop(1, "rgba(230, 150, 90, 0)");
      ctx.fillStyle = hal;
      ctx.beginPath(); ctx.arc(cx, ccy, Math.min(w, h) * 0.42, 0, Math.PI * 2); ctx.fill();

      for (let k = 0; k < 3; k++) {
        const ph = Math.abs((t * 0.045 + k * 0.33) % 1);
        const r = ph * Math.min(w, h) * 0.4;
        ctx.beginPath();
        ctx.arc(cx, ccy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(206, 204, 240, ${0.055 * (1 - ph)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // a candle's warmth at the bottom of the frame, almost off-screen
      const cy = h * 0.93;
      const flick = 0.85 + 0.1 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 6.1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const cg = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.min(w, h) * 0.16);
      cg.addColorStop(0, `rgba(255, 206, 152, ${0.3 * flick})`);
      cg.addColorStop(1, "rgba(255, 170, 100, 0)");
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // drifting motes
      for (const s of this.sparks) {
        const y = ((s.y - t * s.v) % 1 + 1) % 1;
        ctx.beginPath();
        ctx.arc(s.x * w + Math.sin(t * 0.16 + s.ph) * 14, y * h, s.s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 220, 250, ${0.07 + 0.22 * Math.abs(Math.sin(t * 0.4 + s.ph))})`;
        ctx.fill();
      }
    }

    build(w, h) {
      switch (this.id) {
        case "meditation": return this.buildMeditation(w, h);
        case "desert": return this.buildDesert(w, h);
        case "cathedral": return this.buildCathedral(w, h);
        case "temple": return this.buildTemple(w, h);
        case "chapel": return this.buildChapel(w, h);
      }
    }
    draw(ctx, w, h, t) {
      switch (this.id) {
        case "meditation": return this.drawMeditation(ctx, w, h, t);
        case "desert": return this.drawDesert(ctx, w, h, t);
        case "cathedral": return this.drawCathedral(ctx, w, h, t);
        case "temple": return this.drawTemple(ctx, w, h, t);
        case "chapel": return this.drawChapel(ctx, w, h, t);
      }
    }
  }

  const canvas = $("#scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  let scene = new Scene("meditation");
  let vw = 0, vh = 0, dpr = 1;

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + "px";
    canvas.style.height = vh + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.resize(vw, vh);
  }
  window.addEventListener("resize", () => { resize(); draw(performance.now()); }, { passive: true });
  window.addEventListener("orientationchange", () => setTimeout(() => { resize(); draw(performance.now()); }, 180));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastFrame = 0;
  const startTime = performance.now();
  function draw(now) {
    const t = (now - startTime) / 1000;
    if (document.hidden && audio.playing) {
      // keep audio alive, skip painting
      return;
    }
    ctx.clearRect(0, 0, vw, vh);
    scene.ensure();
    scene.draw(ctx, vw, vh, reduceMotion ? 0 : t);
  }
  function loop(now) {
    if (!document.hidden && now - lastFrame > 1000 / 30) {
      lastFrame = now;
      draw(now);
    }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------ audio */
  const STEMS = ["tone", "piano", "ambience"];
  const EXT = (() => {
    const a = document.createElement("audio");
    if (a.canPlayType('audio/ogg; codecs="vorbis"')) return "ogg";
    if (a.canPlayType("audio/mpeg")) return "mp3";
    return "ogg";
  })();

  const audio = {
    playing: false,
    space: null,
    els: {},
    loadedSpace: null,
    master: 0.92,
    mix: { tone: 0.55, piano: 0.6, ambience: 0.7 },
    fade: null
  };

  for (const stem of STEMS) {
    const el = document.createElement("audio");
    el.loop = true;
    el.preload = "none";
    el.crossOrigin = "anonymous";
    el.setAttribute("playsinline", "");
    el.addEventListener("error", () => {
      if (!el.getAttribute("src")) return;
      console.warn("[Healu] audio error", stem, el.error && el.error.code);
    });
    el.addEventListener("timeupdate", () => { if (state.timerEnd) tickTimer(); });
    el.style.display = "none";
    document.body.appendChild(el);
    audio.els[stem] = el;
  }

  function srcFor(spaceId, stem) {
    return `audio/${spaceId}-${stem}.${EXT}`;
  }

  function loadSpace(spaceId) {
    if (audio.loadedSpace === spaceId) return;
    audio.loadedSpace = spaceId;
    for (const stem of STEMS) {
      const el = audio.els[stem];
      el.src = srcFor(spaceId, stem);
      el.preload = "auto";
      el.load();
    }
  }

  function effectiveVolume(stem) {
    return clamp(audio.mix[stem] * audio.master, 0, 1);
  }

  function applyVolumes() {
    for (const stem of STEMS) audio.els[stem].volume = effectiveVolume(stem);
  }

  function fadeTo(targets, ms, then) {
    if (audio.fade) cancelAnimationFrame(audio.fade);
    const start = {};
    for (const stem of STEMS) start[stem] = audio.els[stem].volume;
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp((now - t0) / ms, 0, 1);
      const e = k * k * (3 - 2 * k);
      for (const stem of STEMS) {
        audio.els[stem].volume = clamp(start[stem] + (targets[stem] - start[stem]) * e, 0, 1);
      }
      if (k < 1) audio.fade = requestAnimationFrame(step);
      else { audio.fade = null; then && then(); }
    };
    audio.fade = requestAnimationFrame(step);
  }

  async function startPlayback() {
    const space = current();
    loadSpace(space.id);
    applyVolumes();
    const plays = STEMS.map((stem) => {
      const el = audio.els[stem];
      const p = el.play();
      return p && p.then ? p.then(() => true).catch(() => false) : Promise.resolve(true);
    });
    if (isNative) {
      try { window.HealuNative.requestNotifications(); } catch (e) { /* ignore */ }
    }
    const results = await Promise.all(plays);
    if (!results.some(Boolean)) {
      toast("Tap play once more — your browser needs a touch to start audio.");
      setPlaying(false);
      return;
    }
    setPlaying(true);
  }

  function stopPlayback(fadeMs = 320) {
    fadeTo({ tone: 0, piano: 0, ambience: 0 }, fadeMs, () => {
      for (const stem of STEMS) audio.els[stem].pause();
      applyVolumes();
    });
    setPlaying(false);
  }

  function setPlaying(on) {
    audio.playing = on;
    document.body.classList.toggle("playing", on);
    const btn = $("#play-btn");
    btn.setAttribute("aria-label", (on ? "Pause " : "Play ") + current().name);
    $("#now-label").textContent = on ? "Now playing" : "Ready when you are";
    if (!on) resetIdle();
    updateMediaSession();
    updateTimerUI();
    notifyNative();
    if (on) armIdle();
  }

  /* ------------------------------------------------------------ media session */
  function updateMediaSession() {
    if (!("mediaSession" in navigator)) return;
    const space = current();
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: space.name,
        artist: "Healu Sleep",
        album: "Five quiet places",
        artwork: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }
        ]
      });
      navigator.mediaSession.playbackState = audio.playing ? "playing" : "paused";
    } catch (e) { /* ignore */ }
  }

  if ("mediaSession" in navigator) {
    const handlers = {
      play: () => { if (!audio.playing) startPlayback(); },
      pause: () => { if (audio.playing) stopPlayback(); },
      stop: () => { stopPlayback(200); clearTimer(); },
      nexttrack: () => stepSpace(1),
      previoustrack: () => stepSpace(-1)
    };
    for (const [action, fn] of Object.entries(handlers)) {
      try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) { /* unsupported */ }
    }
  }

  /* ------------------------------------------------------------ timer */
  const state = {
    spaceId: "meditation",
    timerMin: null,
    timerEnd: null,
    timerWasPlaying: false
  };
  let timerInterval = null;
  let toastTimer = null;

  function setTimer(minutes) {
    clearTimer(false);
    if (minutes === 0) {
      state.timerMin = 0;
      state.timerEnd = null;
      document.querySelectorAll("#timer-chips .chip").forEach((c) => c.classList.toggle("active", c.dataset.min === "0"));
      toast("All night — the sound keeps going until you stop it.");
      updateTimerUI();
      return;
    }
    state.timerMin = minutes;
    state.timerEnd = Date.now() + minutes * 60000;
    state.timerWasPlaying = audio.playing;
    document.querySelectorAll("#timer-chips .chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.min) === minutes));
    if (!audio.playing) {
      startPlayback();
      state.timerWasPlaying = true;
    }
    timerInterval = setInterval(tickTimer, 1000);
    tickTimer();
    toast(minutes >= 60
      ? `Sleep timer set for ${minutes / 60 === 1 ? "1 hour" : minutes / 60 + " hours"}. It fades out gently.`
      : `Sleep timer set for ${minutes} minutes. It fades out gently.`);
  }

  function clearTimer(silent = true) {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    state.timerMin = state.timerEnd = null;
    document.querySelectorAll("#timer-chips .chip").forEach((c) => c.classList.remove("active"));
    updateTimerUI();
    if (!silent) toast("Sleep timer off.");
  }

  function tickTimer() {
    if (!state.timerEnd) { updateTimerUI(); return; }
    const left = (state.timerEnd - Date.now()) / 1000;
    if (left <= 0) {
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = null;
      state.timerEnd = null;
      state.timerMin = null;
      document.querySelectorAll("#timer-chips .chip").forEach((c) => c.classList.remove("active"));
      // gentle 20 second fade, then stop
      fadeTo({ tone: 0, piano: 0, ambience: 0 }, 20000, () => {
        for (const stem of STEMS) audio.els[stem].pause();
        applyVolumes();
        setPlaying(false);
      });
      $("#now-label").textContent = "Fading out";
      setTimeout(() => {
        setPlaying(false);
        toast("Sleep well. The room is quiet now.");
      }, 20500);
      updateTimerUI();
      return;
    }
    updateTimerUI(left);
  }

  function updateTimerUI(left) {
    const el = $("#now-timer");
    if (state.timerEnd) {
      const l = left != null ? left : (state.timerEnd - Date.now()) / 1000;
      el.textContent = `${fmt(l)} left · fades out`;
    } else if (state.timerMin === 0) {
      el.textContent = "Playing all night";
    } else {
      el.textContent = audio.playing ? "" : "";
    }
    $("#timer-jump").classList.toggle("active", !!state.timerEnd);
  }

  /* ------------------------------------------------------------ idle dim */
  let idleTimer = null;
  function armIdle() {
    resetIdle();
    idleTimer = setTimeout(() => {
      if (audio.playing) document.body.classList.add("dim");
    }, 15000);
  }
  function resetIdle() {
    document.body.classList.remove("dim");
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
  }
  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) =>
    window.addEventListener(ev, () => { if (audio.playing) armIdle(); else resetIdle(); }, { passive: true })
  );

  /* ------------------------------------------------------------ toast */
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
  }

  /* ------------------------------------------------------------ ui */
  function current() { return SPACES.find((s) => s.id === state.spaceId) || SPACES[0]; }

  function buildRail() {
    const rail = $("#space-rail");
    rail.innerHTML = "";
    SPACES.forEach((s, i) => {
      const b = document.createElement("button");
      b.className = "space-btn";
      b.dataset.id = s.id;
      b.type = "button";
      b.setAttribute("aria-label", `Play ${s.name}`);
      const short = s.short;
      b.innerHTML = `<span class="swatch"></span><span class="label"><span class="short">${short}</span><span class="full">${s.name}</span></span>`;
      b.addEventListener("click", () => {
        if (s.id === state.spaceId) {
          audio.playing ? stopPlayback() : startPlayback();
        } else {
          setSpace(s.id, true);
        }
      });
      rail.appendChild(b);
    });
  }

  function paintSpace(space) {
    $("#space-index").textContent = `Space ${String(SPACES.indexOf(space) + 1).padStart(2, "0")}`;
    $("#space-mood").textContent = space.eyebrow;
    $("#space-title").textContent = space.name;
    $("#space-sub").textContent = space.sub;
    $("#space-line").textContent = space.line;
    document.querySelectorAll(".space-btn").forEach((b) =>
      b.setAttribute("aria-current", b.dataset.id === space.id ? "true" : "false")
    );
    $("#play-btn").setAttribute("aria-label", (audio.playing ? "Pause " : "Play ") + space.name);
    document.title = `${space.name} · Healu Sleep`;
    document.body.dataset.space = space.id;
    updateMediaSession();
    notifyNative();
  }

  function setSpace(id, autoplay) {
    if (id === state.spaceId) return;
    const wasPlaying = audio.playing;
    state.spaceId = id;
    try { localStorage.setItem("healu.space", id); } catch (e) { /* ignore */ }
    saveMix();

    // canvas crossfade
    canvas.classList.add("fading");
    const oldScene = scene;
    setTimeout(() => {
      scene = new Scene(id);
      scene.resize(vw, vh);
      canvas.classList.remove("fading");
      draw(performance.now());
      oldScene.built = false;
    }, 380);

    paintSpace(current());

    if (wasPlaying) {
      fadeTo({ tone: 0, piano: 0, ambience: 0 }, 420, async () => {
        loadSpace(id);
        applyVolumes();
        try {
          await Promise.all(STEMS.map((s) => audio.els[s].play().catch(() => false)));
        } catch (e) { /* ignore */ }
        fadeTo({ tone: effectiveVolume("tone"), piano: effectiveVolume("piano"), ambience: effectiveVolume("ambience") }, 700);
        updateMediaSession();
      });
    } else {
      loadSpace(id);
      if (autoplay) startPlayback();
    }
  }

  function stepSpace(dir) {
    const i = SPACES.findIndex((s) => s.id === state.spaceId);
    const next = SPACES[(i + dir + SPACES.length) % SPACES.length];
    setSpace(next.id, audio.playing);
  }

  function saveMix() {
    try { localStorage.setItem("healu.mix", JSON.stringify(audio.mix)); } catch (e) { /* ignore */ }
  }

  function bindMixer() {
    STEMS.forEach((stem) => {
      const input = $("#mix-" + stem);
      const out = $("#val-" + stem);
      input.value = String(Math.round(audio.mix[stem] * 100));
      const sync = () => {
        audio.mix[stem] = Number(input.value) / 100;
        out.textContent = input.value + "%";
        input.style.setProperty("--fill", input.value + "%");
        if (!audio.fade) applyVolumes();
        saveMix();
      };
      input.addEventListener("input", sync);
      sync();
    });
  }

  function bindTimerChips() {
    document.querySelectorAll("#timer-chips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const min = Number(chip.dataset.min);
        if (chip.classList.contains("active")) { clearTimer(false); return; }
        setTimer(min);
      });
    });
  }

  function restore() {
    try {
      const savedSpace = localStorage.getItem("healu.space");
      if (savedSpace && SPACES.some((s) => s.id === savedSpace)) state.spaceId = savedSpace;
      const savedMix = JSON.parse(localStorage.getItem("healu.mix") || "null");
      if (savedMix && typeof savedMix === "object") {
        for (const stem of STEMS) {
          if (typeof savedMix[stem] === "number") audio.mix[stem] = clamp(savedMix[stem], 0, 1);
        }
      }
    } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------ native bridge (Android) */
  const isNative = !!(window.HealuNative && window.HealuNative.postState);
  if (isNative) document.documentElement.classList.add("native");

  window.HealuNativeReceive = {
    play() { if (!audio.playing) startPlayback(); },
    pause() { if (audio.playing) stopPlayback(220); },
    toggle() { audio.playing ? stopPlayback() : startPlayback(); },
    next() { stepSpace(1); },
    prev() { stepSpace(-1); },
    stop() { stopPlayback(180); clearTimer(); },
    setTimer(min) { setTimer(Number(min) || 0); }
  };

  function notifyNative() {
    if (!isNative) return;
    try {
      const s = current();
      window.HealuNative.postState(s.name, s.sub, audio.playing);
    } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------ install prompt */
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isNative) $("#install-btn").hidden = false;
  });
  $("#install-btn").addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    $("#install-btn").hidden = true;
  });

  /* ------------------------------------------------------------ events */
  $("#play-btn").addEventListener("click", () => {
    audio.playing ? stopPlayback() : startPlayback();
  });
  $("#mixer-jump").addEventListener("click", () => $("#layers").scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#timer-jump").addEventListener("click", () => $("#timer").scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#about-btn").addEventListener("click", () => { const d = $("#about-dialog"); d.showModal ? d.showModal() : d.setAttribute("open", ""); });
  $("#about-close").addEventListener("click", () => $("#about-dialog").close());

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "Space") { e.preventDefault(); audio.playing ? stopPlayback() : startPlayback(); }
    else if (e.key === "ArrowRight") stepSpace(1);
    else if (e.key === "ArrowLeft") stepSpace(-1);
    else if (e.key.toLowerCase() === "t") setTimer(30);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      tickTimer();
      draw(performance.now());
    }
    notifyNative();
  });

  window.addEventListener("pagehide", () => { notifyNative(); });

  /* ------------------------------------------------------------ boot */
  restore();
  buildRail();
  bindMixer();
  bindTimerChips();
  paintSpace(current());
  resize();
  loadSpace(state.spaceId);
  requestAnimationFrame(loop);
  document.body.classList.add("ready");
  updateMediaSession();
  notifyNative();

  // read-only hook used by the build's automated checks
  window.HealuSleep = {
    get state() { return { spaceId: state.spaceId, playing: audio.playing, timerEnd: state.timerEnd }; },
    get layers() { return STEMS.map((s) => ({ stem: s, paused: audio.els[s].paused, t: audio.els[s].currentTime, v: audio.els[s].volume })); },
    get mix() { return { ...audio.mix }; }
  };

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => { /* offline caching unavailable */ });
    });
  }
})();
