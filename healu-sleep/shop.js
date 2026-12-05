/* Healu Sleep — the little wardrobe the guides keep beside the cloud pillars. */

export const CATEGORIES = [
  {
    id: "outfit", label: "Outfits", hint: "One at a time · $2.99 each",
    items: [
      {
        sku: "sleep_priest_299", id: "priest", price: "$2.99",
        name: "Priest Robe",
        line: "A long dark robe, white collar, a thin gold line. Quiet and a little solemn.",
        accent: "#2a2733", accent2: "#c9a86a", icon: "✝"
      },
      {
        sku: "sleep_monk_299", id: "monk", price: "$2.99",
        name: "Monk Robe",
        line: "Soft grey-green robes with a rust sash and a loop of wooden beads.",
        accent: "#5b5b52", accent2: "#8a4a38", icon: "◍"
      },
      {
        sku: "sleep_suit_299", id: "suit", price: "$2.99",
        name: "Tailored Suit",
        line: "Navy wool, a clean white shirt, one narrow tie. For the calmest meeting.",
        accent: "#27324a", accent2: "#f2f2f4", icon: "❖"
      },
      {
        sku: "sleep_pajamas_299", id: "pajamas", price: "$2.99",
        name: "Cloud Pajamas",
        line: "Pastel striped sleepwear with tiny stars. The one you reach for first.",
        accent: "#cdd7f2", accent2: "#ffffff", icon: "✦"
      },
      {
        sku: "sleep_silk_299", id: "silk", price: "$2.99",
        name: "Satin Silk Set",
        line: "Champagne satin that catches the lamplight, with a pearl sash.",
        accent: "#ead4b4", accent2: "#c9a878", icon: "❋"
      },
      {
        sku: "sleep_sheer_299", id: "sheer", price: "$2.99",
        name: "Dreamy Sheer Chiffon",
        line: "Layered translucent chiffon in lilac and pearl, drifting like a dream.",
        accent: "#e8dcff", accent2: "#ffeaf6", icon: "☁"
      }
    ]
  },
  {
    id: "head", label: "Headwear", hint: "One at a time · $1.49 each",
    items: [
      {
        sku: "sleep_headband_149", id: "headband", price: "$1.49",
        name: "Fluffy Plush Headband",
        line: "The plush ear band everyone is wearing to bed.",
        accent: "#f3dcea", accent2: "#fbeaf3", icon: "❉"
      },
      {
        sku: "sleep_mask_149", id: "mask", price: "$1.49",
        name: "Silk Sleep Mask",
        line: "A padded silk mask on a soft band. Total darkness, total quiet.",
        accent: "#f6dcea", accent2: "#fdf1f6", icon: "☾"
      },
      {
        sku: "sleep_earplugs_149", id: "earplugs", price: "$1.49",
        name: "Cloud Earplugs",
        line: "Two soft pink plugs, small enough to forget you have them in.",
        accent: "#f7d6e2", accent2: "#fff2f7", icon: "◦"
      },
      {
        sku: "sleep_headset_149", id: "headset", price: "$1.49",
        name: "Lo-Fi Studio Headset",
        line: "A soft grey headset with a tiny mic. For listening to the rain in stereo.",
        accent: "#50506a", accent2: "#8a8ab0", icon: "♪"
      }
    ]
  },
  {
    id: "bed", label: "For the bed", hint: "Wear both if you like",
    items: [
      {
        sku: "sleep_blanket_249", id: "blanket", price: "$2.49",
        name: "Chunky Cloud Knit Blanket",
        line: "A chunky knit cloud to pull round your shoulders wherever you wander.",
        accent: "#dfe7f6", accent2: "#eef3ff", icon: "❍"
      },
      {
        sku: "sleep_pillow_199", id: "pillow", price: "$1.99",
        name: "Moonlight Cloud Pillow",
        line: "A puffy cloud pillow with a little crescent moon, held in both arms.",
        accent: "#fdf6ec", accent2: "#ffe9a8", icon: "☽"
      }
    ]
  }
];

export const ALL_ITEMS = CATEGORIES.flatMap((c) => c.items);
export const ITEM_BY_ID = Object.fromEntries(ALL_ITEMS.map((i) => [i.id, i]));

const KEY_OWNED = "healu.owned";
const KEY_EQUIP = "healu.equip";

export function ownedSkus() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY_OWNED) || "[]");
    return Array.isArray(raw) ? raw.filter((s) => ALL_ITEMS.some((i) => i.sku === s)) : [];
  } catch (e) { return []; }
}

export function markOwned(sku) {
  if (!ALL_ITEMS.some((i) => i.sku === sku)) return ownedSkus();
  const list = ownedSkus();
  if (!list.includes(sku)) list.push(sku);
  try { localStorage.setItem(KEY_OWNED, JSON.stringify(list)); } catch (e) { /* ignore */ }
  return list;
}

export function ownsItem(id) {
  const item = ITEM_BY_ID[id];
  return !!item && ownedSkus().includes(item.sku);
}

const OUTFIT_IDS = ["none", "priest", "monk", "suit", "pajamas", "silk", "sheer"];
const HEAD_IDS = ["none", "headband", "mask", "earplugs", "headset"];

export function loadEquip() {
  let eq = null;
  try { eq = JSON.parse(localStorage.getItem(KEY_EQUIP) || "null"); } catch (e) { /* ignore */ }
  eq = eq && typeof eq === "object" ? eq : {};
  return {
    outfit: OUTFIT_IDS.includes(eq.outfit) ? eq.outfit : "none",
    head: HEAD_IDS.includes(eq.head) ? eq.head : "none",
    blanket: !!eq.blanket,
    pillow: !!eq.pillow
  };
}

export function saveEquip(eq) {
  try { localStorage.setItem(KEY_EQUIP, JSON.stringify(eq)); } catch (e) { /* ignore */ }
}

/* Google Play Billing bridge (Android app). The web build has no bridge, and
   says so rather than pretending a purchase happened. */
export function hasBillingBridge() {
  return !!(window.HealuBilling && typeof window.HealuBilling.purchase === "function");
}

export function startPurchase(sku) {
  if (hasBillingBridge()) {
    try { window.HealuBilling.purchase(sku); return "native"; }
    catch (e) { return "error"; }
  }
  return "web";
}

export const PLAY_URL = "https://play.google.com/store/apps/details?id=kr.co.healusleep.app";

window.HealuBillingReceive = {
  onPurchase(sku) {
    markOwned(sku);
    window.dispatchEvent(new CustomEvent("healu:purchase", { detail: { sku, ok: true } }));
  },
  onPurchaseFailed(sku, message) {
    window.dispatchEvent(new CustomEvent("healu:purchase", { detail: { sku, ok: false, message } }));
  },
  onRestore(skus) {
    (skus || []).forEach((s) => markOwned(s));
    window.dispatchEvent(new CustomEvent("healu:purchase", { detail: { restore: true } }));
  },
  onStoreReady(skus) {
    window.dispatchEvent(new CustomEvent("healu:store", { detail: { skus: skus || [] } }));
  }
};
