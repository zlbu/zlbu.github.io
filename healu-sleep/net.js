/* Healu Sleep — room presence, movement and chat.
   A tiny MQTT 3.1.1 client over WebSocket (public brokers) carries people who are
   far apart; BroadcastChannel carries the tabs of one browser. Either one alone is
   enough to see others, and when both are unavailable the room quietly stays solo. */

/* Public brokers, tried in order. The first one listens on 443, which works on
   networks that only let HTTPS out; the rest are the usual public test brokers. */
const BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081/mqtt"
];
const TOPIC_ROOT = "healusleep/v1/room/";
const HEARTBEAT_MS = 6000;
const POSE_MS = 180;
const PEER_TIMEOUT_MS = 16000;

const enc = new TextEncoder();

function randId() {
  const a = new Uint8Array(8);
  (crypto.getRandomValues ? crypto : { getRandomValues: (x) => { for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 256) | 0; } }).getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

const CALM_A = ["Quiet", "Still", "Soft", "Amber", "Warm", "Slow", "Gentle", "Pale", "Silent", "Moonlit", "Calm", "Drowsy"];
const CALM_B = ["Otter", "Fawn", "Heron", "Moth", "Lynx", "Sparrow", "Crane", "Fox", "Doe", "Finch", "Hare", "Koala"];

export function makeNickname() {
  const pick = (a) => a[(Math.random() * a.length) | 0];
  return `${pick(CALM_A)} ${pick(CALM_B)} ${10 + ((Math.random() * 89) | 0)}`;
}

export function cleanNick(raw) {
  const s = String(raw || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 18);
  return s || makeNickname();
}

export function cleanMessage(raw) {
  return String(raw || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
}

/* ------------------------------------------------------------ MQTT over WebSocket */

function utf8(s) {
  const b = enc.encode(s);
  const out = new Uint8Array(2 + b.length);
  out[0] = b.length >> 8; out[1] = b.length & 255;
  out.set(b, 2);
  return out;
}
function varLen(n) {
  const out = [];
  do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 0x80; out.push(d); } while (n > 0);
  return out;
}
function concat(parts) {
  const len = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function frame(type, parts) {
  const body = concat(parts);
  return concat([new Uint8Array([type]), new Uint8Array(varLen(body.length)), body]);
}

class MqttClient {
  constructor(url, clientId, handlers) {
    this.url = url;
    this.user = null;
    this.pass = null;
    try {
      const u = new URL(url);
      if (u.username) {
        this.user = decodeURIComponent(u.username);
        this.pass = decodeURIComponent(u.password || "");
        u.username = "";
        u.password = "";
        this.url = u.toString().replace(/\/$/, "") || url;
      }
    } catch (e) { /* keep the url as given */ }
    this.clientId = clientId;
    this.h = handlers;
    this.ws = null;
    this.buf = new Uint8Array(0);
    this.topic = null;
    this.timer = null;
    this.ping = null;
    this.closed = false;
    this.open = false;
    this.readyOnce = false;
  }

  connect(topic) {
    this.topic = topic;
    try {
      this.ws = new WebSocket(this.url, "mqtt");
    } catch (e) {
      this.h.onError && this.h.onError("ws-ctor");
      return;
    }
    this.ws.binaryType = "arraybuffer";
    const failTimer = setTimeout(() => {
      if (!this.open) { try { this.ws.close(); } catch (e) { /* ignore */ } }
    }, 7000);

    this.ws.onopen = () => {
      clearTimeout(failTimer);
      this.open = true;
      const flags = 0x02 | (this.user ? 0xc0 : 0);
      const parts = [utf8("MQTT"), new Uint8Array([4, flags]), new Uint8Array([0, 30]), utf8(this.clientId)];
      if (this.user) { parts.push(utf8(this.user)); parts.push(utf8(this.pass || "")); }
      this.send(frame(0x10, parts));
      this.ping = setInterval(() => this.send(new Uint8Array([0xc0, 0x00])), 22000);
      this.ackTimer = setTimeout(() => {
        if (!this.readyOnce) { try { this.ws.close(); } catch (e) { /* ignore */ } }
      }, 6000);
    };
    this.ws.onmessage = (ev) => {
      const bytes = new Uint8Array(ev.data);
      this.buf = concat([this.buf, bytes]);
      this.drain();
    };
    this.ws.onerror = () => { this.h.onError && this.h.onError("ws-error"); };
    this.ws.onclose = () => {
      clearTimeout(failTimer);
      this.open = false;
      if (this.ping) clearInterval(this.ping);
      this.ping = null;
      if (!this.closed) this.h.onClose && this.h.onClose();
    };
  }

  send(bytes) {
    if (this.ws && this.ws.readyState === 1) {
      try { this.ws.send(bytes); } catch (e) { /* ignore */ }
    }
  }

  drain() {
    let i = 0;
    const b = this.buf;
    while (i < b.length) {
      const type = b[i];
      let mult = 1, len = 0, p = i + 1, done = false;
      while (p < b.length) {
        const d = b[p++];
        len += (d & 0x7f) * mult;
        mult *= 128;
        if ((d & 0x80) === 0) { done = true; break; }
      }
      if (!done || p + len > b.length) break;
      this.packet(type, b.subarray(p, p + len));
      i = p + len;
    }
    this.buf = b.subarray(i);
  }

  packet(type, body) {
    const kind = type & 0xf0;
    if (kind === 0x20) { // CONNACK
      this.readyOnce = true;
      if (this.ackTimer) clearTimeout(this.ackTimer);
      if (body[1] === 0) {
        this.send(frame(0x82, [new Uint8Array([0, 1]), utf8(this.topic), new Uint8Array([0])]));
        this.h.onReady && this.h.onReady();
      } else {
        this.h.onError && this.h.onError("connack " + body[1]);
      }
    } else if (kind === 0x30) { // PUBLISH
      const qos = (type >> 1) & 3;
      const tl = (body[0] << 8) | body[1];
      const topic = new TextDecoder().decode(body.subarray(2, 2 + tl));
      const start = 2 + tl + (qos > 0 ? 2 : 0);
      const payload = new TextDecoder().decode(body.subarray(start));
      this.h.onMessage && this.h.onMessage(topic, payload);
    }
  }

  publish(topic, text) {
    this.send(frame(0x30, [utf8(topic), enc.encode(text)]));
  }

  close() {
    this.closed = true;
    if (this.ping) clearInterval(this.ping);
    this.ping = null;
    try { this.ws && this.ws.close(); } catch (e) { /* ignore */ }
  }
}

/* ------------------------------------------------------------ rooms */

export class RoomNet {
  constructor(handlers = {}) {
    this.h = handlers;
    this.id = randId();
    this.nick = cleanNick(localStorage.getItem("healu.nick") || "");
    this.spaceId = null;
    this.peers = new Map();
    this.mids = new Set();
    this.pose = { x: 0, z: 0, ry: 0 };
    this.lastPoseSent = 0;
    this.lastPose = { x: 0, z: 0, ry: 0 };
    this.mqtt = null;
    this.bc = null;
    this.brokerTries = 0;
    this.ready = false;
    this.timers = [];
    this.lastHello = 0;
    this.lastOnline = 0;
    this.transport = "solo";
    this.profile = { animal: "bunny", gender: "neutral" };
    this.outfit = 0;
    this.halo = 0;
  }

  get topic() { return TOPIC_ROOT + (this.spaceId || "meditation"); }

  status() {
    return {
      transport: this.transport,
      broker: (this.mqtt && this.mqtt.url) || "—",
      ready: this.ready,
      peers: this.peers.size,
      topic: this.topic
    };
  }

  setNickname(name) {
    this.nick = cleanNick(name);
    try { localStorage.setItem("healu.nick", this.nick); } catch (e) { /* ignore */ }
    this.hello();
    this.h.onSelf && this.h.onSelf(this.nick);
  }

  join(spaceId) {
    const changing = this.spaceId && this.spaceId !== spaceId;
    if (this.spaceId === spaceId && (this.mqtt || this.bc)) return;
    if (this.spaceId) this.broadcast({ t: "b" });
    this.spaceId = spaceId;
    this.peers.clear();
    this.notifyOnline();

    if (this.bc) { try { this.bc.close(); } catch (e) { /* ignore */ } this.bc = null; }
    try {
      this.bc = new BroadcastChannel("healu-room-" + spaceId);
      this.bc.onmessage = (ev) => this.receive(ev.data, "local");
      this.transport = "local";
    } catch (e) { this.bc = null; }

    if (this.mqtt) { this.mqtt.close(); this.mqtt = null; }
    this.connectBroker(this.brokerTries);

    this.hello();
    if (!this.timers.length) this.startTimers();
    if (changing) { this.lastHello = 0; }
  }

  connectBroker(index) {
    if (index >= BROKERS.length) {
      // try the list again later; local tabs keep working meanwhile
      this.retry = setTimeout(() => { this.brokerTries = 0; this.connectBroker(0); }, 30000);
      return;
    }
    const url = BROKERS[index];
    const client = new MqttClient(url, "healu-" + this.id + "-" + index, {
      onReady: () => {
        this.ready = true;
        this.transport = "relay";
        this.brokerTries = index;
        this.h.onStatus && this.h.onStatus("relay");
        this.hello(true);
      },
      onMessage: (topic, payload) => {
        if (topic !== this.topic) return;
        let obj = null;
        try { obj = JSON.parse(payload); } catch (e) { return; }
        this.receive(obj, "relay");
      },
      onClose: () => {
        this.ready = false;
        this.h.onStatus && this.h.onStatus(this.bc ? "local" : "solo");
        if (!this.mqtt || this.mqtt !== client) return;
        clearTimeout(this.reconnect);
        this.reconnect = setTimeout(() => {
          this.brokerTries = (this.brokerTries + 1) % (BROKERS.length + 1);
          this.connectBroker(this.brokerTries);
        }, 3500);
      },
      onError: () => { /* onClose follows */ }
    });
    this.mqtt = client;
    client.connect(this.topic);
  }

  startTimers() {
    this.timers.push(setInterval(() => this.tick(), POSE_MS));
    this.timers.push(setInterval(() => this.prune(), 3000));
  }

  get online() { return this.peers.size + 1; }

  /* the badge in the corner is only redrawn when the number really changes;
     the pose tick runs every 180 ms and must not repaint it */
  notifyOnline() {
    const n = this.online;
    if (n === this.lastOnline) return;
    this.lastOnline = n;
    this.h.onOnline && this.h.onOnline(n);
  }

  hello(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHello < HEARTBEAT_MS) return;
    this.lastHello = now;
    this.broadcast({
      t: "h", n: this.nick, x: +this.pose.x.toFixed(2), z: +this.pose.z.toFixed(2), r: +this.pose.ry.toFixed(2),
      an: this.profile.animal, ge: this.profile.gender, o: this.outfit, hs: this.halo,
      sl: this.pose.sleeping ? 1 : 0
    });
  }

  setProfile(profile, outfit, halo) {
    if (profile) this.profile = { animal: profile.animal || "bunny", gender: profile.gender || "neutral" };
    if (typeof outfit === "number") this.outfit = outfit;
    if (typeof halo === "number") this.halo = halo;
    this.hello(true);
    for (const p of this.peers.values()) this.h.onPeer && this.h.onPeer(p);
  }

  setPose(x, z, ry, sleeping) {
    this.pose.x = x; this.pose.z = z; this.pose.ry = ry;
    if (typeof sleeping === "boolean") this.pose.sleeping = sleeping;
  }

  tick() {
    this.hello();
    const now = performance.now();
    // in a crowded room everyone sends a little less often
    const dense = this.peers.size > 40;
    const gap = dense ? 420 : POSE_MS;
    const moved = Math.abs(this.pose.x - this.lastPose.x) > 0.03 ||
                  Math.abs(this.pose.z - this.lastPose.z) > 0.03 ||
                  Math.abs(this.pose.ry - this.lastPose.ry) > 0.05 ||
                  this.pose.sleeping !== this.lastPose.sleeping;
    if (moved && now - this.lastPoseSent > gap) {
      this.lastPoseSent = now;
      this.lastPose = { ...this.pose };
      this.broadcast({ t: "p", x: +this.pose.x.toFixed(2), z: +this.pose.z.toFixed(2), r: +this.pose.ry.toFixed(2), an: this.profile.animal, ge: this.profile.gender, o: this.outfit, hs: this.halo, sl: this.pose.sleeping ? 1 : 0 });
    }
    this.notifyOnline();
  }

  prune() {
    const now = performance.now();
    for (const [id, p] of this.peers) {
      if (now - p.lastSeen > PEER_TIMEOUT_MS) {
        this.peers.delete(id);
        this.h.onLeave && this.h.onLeave(id);
      }
    }
    this.notifyOnline();
  }

  push(targetId, roomId) {
    if (!targetId) return null;
    this.broadcast({ t: "push", to: targetId, room: roomId });
    return roomId;
  }

  chat(text) {
    const msg = cleanMessage(text);
    if (!msg) return null;
    const mid = randId();
    this.mids.add(mid);
    this.broadcast({ t: "c", mid, m: msg, n: this.nick });
    return { mid, nick: this.nick, text: msg, self: true };
  }

  broadcast(obj) {
    const msg = { ...obj, id: this.id, ts: Date.now() };
    const raw = JSON.stringify(msg);
    if (this.bc) { try { this.bc.postMessage(msg); } catch (e) { /* ignore */ } }
    if (this.mqtt && this.ready) this.mqtt.publish(this.topic, raw);
  }

  receive(obj, via) {
    if (!obj || typeof obj !== "object" || !obj.id || obj.id === this.id) return;
    if (obj.t === "b") {
      if (this.peers.delete(obj.id)) this.h.onLeave && this.h.onLeave(obj.id);
      this.notifyOnline();
      return;
    }
    if (obj.t === "push") {
      if (obj.to && obj.to !== this.id) return;
      this.h.onPush && this.h.onPush({ from: obj.id, room: obj.room });
      return;
    }
    if (obj.t === "c") {
      if (obj.mid) {
        if (this.mids.has(obj.mid)) return;
        this.mids.add(obj.mid);
        if (this.mids.size > 200) this.mids.delete(this.mids.values().next().value);
      }
      const peer = this.upsert(obj);
      this.h.onChat && this.h.onChat({ id: obj.id, nick: peer.nick, text: cleanMessage(obj.m), via });
      return;
    }
    if (obj.t === "h" || obj.t === "p") {
      const known = this.peers.has(obj.id);
      const peer = this.upsert(obj);
      if (!known && obj.t === "h") {
        const now = performance.now();
        if (now - (this.lastReply || 0) > 700) { this.lastReply = now; this.hello(true); }
      }
      this.h.onPeer && this.h.onPeer(peer);
      if (obj.t === "h") this.h.onHello && this.h.onHello(peer);
    }
  }

  upsert(obj) {
    let p = this.peers.get(obj.id);
    const fresh = !p;
    if (!p) {
      p = { id: obj.id, nick: "Someone", x: 0, z: 0, ry: 0, lastSeen: 0, joined: performance.now() };
      this.peers.set(obj.id, p);
    }
    p.lastSeen = performance.now();
    if (typeof obj.n === "string" && obj.n) p.nick = cleanNick(obj.n);
    if (typeof obj.x === "number" && typeof obj.z === "number") {
      p.x = obj.x; p.z = obj.z;
      if (typeof obj.r === "number") p.ry = obj.r;
    }
    if (typeof obj.sl === "number") p.sleeping = !!obj.sl;
    if (typeof obj.an === "string") p.animal = obj.an;
    if (typeof obj.ge === "string") p.gender = obj.ge;
    if (typeof obj.o === "number") p.outfit = obj.o;
    if (typeof obj.hs === "number") p.halo = obj.hs;
    if (fresh) {
      this.notifyOnline();
      this.h.onJoin && this.h.onJoin(p);
    }
    return p;
  }

  leave() {
    if (this.spaceId) this.broadcast({ t: "b" });
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
    if (this.mqtt) { this.mqtt.close(); this.mqtt = null; }
    if (this.bc) { try { this.bc.close(); } catch (e) { /* ignore */ } this.bc = null; }
    this.peers.clear();
    this.ready = false;
    this.spaceId = null;
    this.transport = "solo";
  }
}
