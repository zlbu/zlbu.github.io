/* Healu Sleep — the little number over your head.
   One point for every night you fall asleep with the room playing (once a day,
   the streak growing), one for every purchase in the Cozy Sleep Shop. */

const KEY = "healu.points";

export function loadPoints() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p && typeof p === "object") {
      return {
        total: Math.max(0, Number(p.total) || 0),
        streak: Math.max(0, Number(p.streak) || 0),
        lastNight: typeof p.lastNight === "string" ? p.lastNight : "",
        purchases: Math.max(0, Number(p.purchases) || 0)
      };
    }
  } catch (e) { /* ignore */ }
  return { total: 0, streak: 0, lastNight: "", purchases: 0 };
}

export function savePoints(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
}

export function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

/* One night per calendar day. Coming back the next day keeps the streak alive. */
export function recordNight(p) {
  const today = dayKey();
  if (p.lastNight === today) return { gained: false, total: p.total, streak: p.streak };
  p.streak = p.lastNight === yesterdayKey() ? p.streak + 1 : 1;
  p.lastNight = today;
  p.total += 1;
  savePoints(p);
  return { gained: true, total: p.total, streak: p.streak };
}

/* Every completed purchase adds one. */
export function recordPurchase(p) {
  p.purchases += 1;
  p.total += 1;
  savePoints(p);
  return { gained: true, total: p.total, streak: p.streak };
}

export function resetPoints(p) {
  p.total = 0; p.streak = 0; p.lastNight = ""; p.purchases = 0;
  savePoints(p);
  return p;
}
