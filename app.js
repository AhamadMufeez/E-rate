import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { FIREBASE_CONFIG, FIRESTORE_DATABASE_ID } from "./firebase-config.js";

const CATEGORIES = [
  "Grains, Flours & Pulses",
  "Oils, Sweeteners & Salt",
  "Spices & Masalas",
  "Dairy, Bakery & Eggs",
  "Vegetables & Aromatics",
  "Fruits, Beverages & Pantry Snacks",
  "Personal Care & Household Cleaning"
];

const HOME_CATEGORIES = [
  { id: "GROCERIES", label: "Groceries", subtitle: "Rice, atta, dals, oil, sugar & salt", icon: "🧺", color: "#15803d", bg: "#dcfce7", firestoreCategory: "Grains, Flours & Pulses" },
  { id: "BAKERY", label: "Bakery", subtitle: "Bread, biscuits & rusk", icon: "🥖", color: "#b45309", bg: "#fef3c7", firestoreCategory: "Dairy, Bakery & Eggs" },
  { id: "DRINKS", label: "Drinks", subtitle: "Tea leaves & coffee powder", icon: "☕", color: "#0f766e", bg: "#ccfbf1", firestoreCategory: "Fruits, Beverages & Pantry Snacks" },
  { id: "VEGETABLES", label: "Vegetables", subtitle: "Onions, tomatoes, potatoes & greens", icon: "🥬", color: "#166534", bg: "#dcfce7", firestoreCategory: "Vegetables & Aromatics" },
  { id: "FRUITS", label: "Fruits", subtitle: "Bananas, apples & seasonal citrus", icon: "🍎", color: "#be123c", bg: "#ffe4e6", firestoreCategory: "Fruits, Beverages & Pantry Snacks" },
  { id: "DAIRY_EGGS", label: "Dairy & Eggs", subtitle: "Milk, curd, butter, paneer & eggs", icon: "🥛", color: "#1d4ed8", bg: "#dbeafe", firestoreCategory: "Dairy, Bakery & Eggs" },
  { id: "SPICES_MASALA", label: "Spices & Masala", subtitle: "Turmeric, chilli, jeera & masalas", icon: "🌶️", color: "#c2410c", bg: "#ffedd5", firestoreCategory: "Spices & Masalas" },
  { id: "SNACKS_PICKLES", label: "Snacks & Pickles", subtitle: "Namkeen, ketchup, pickles & papad", icon: "🥨", color: "#a16207", bg: "#fef9c3", firestoreCategory: "Fruits, Beverages & Pantry Snacks" },
  { id: "HOME_CARE", label: "Home & Care", subtitle: "Soap, shampoo, detergent & cleaners", icon: "🧴", color: "#4338ca", bg: "#e0e7ff", firestoreCategory: "Personal Care & Household Cleaning" }
];

const HOME_CAT_EXACT = {
  bread: "BAKERY",
  "biscuits or rusk": "BAKERY",
  "tea leaves / tea bags": "DRINKS",
  "coffee powder": "DRINKS",
  bananas: "FRUITS",
  "apples or seasonal citrus": "FRUITS",
  "namkeen or chips": "SNACKS_PICKLES",
  "tomato ketchup": "SNACKS_PICKLES",
  "pickles (achar) & papad": "SNACKS_PICKLES",
  milk: "DAIRY_EGGS",
  "curd (dahi)": "DAIRY_EGGS",
  butter: "DAIRY_EGGS",
  paneer: "DAIRY_EGGS",
  "cheese slices or cubes": "DAIRY_EGGS",
  eggs: "DAIRY_EGGS"
};

function homeCategoryIdFor(name, fallbackCategory) {
  const lower = String(name || "").trim().toLowerCase();
  if (HOME_CAT_EXACT[lower]) return HOME_CAT_EXACT[lower];
  if (/(bread|biscuit|rusk|cake|bun|bakery)/.test(lower)) return "BAKERY";
  if (/(ketchup|namkeen|chips|pickle|achar|papad|snack|sauce)/.test(lower)) return "SNACKS_PICKLES";
  if (/(^tea$|\btea |coffee|juice|drink|beverage|soda)/.test(lower)) return "DRINKS";
  if (/(banana|apple|citrus|orange|mango|fruit|grape|papaya)/.test(lower)) return "FRUITS";
  if (/(milk|curd|dahi|butter|paneer|cheese|\begg)/.test(lower)) return "DAIRY_EGGS";
  if (fallbackCategory === "Vegetables & Aromatics") return "VEGETABLES";
  if (fallbackCategory === "Spices & Masalas") return "SPICES_MASALA";
  if (fallbackCategory === "Personal Care & Household Cleaning") return "HOME_CARE";
  if (fallbackCategory === "Dairy, Bakery & Eggs") return "DAIRY_EGGS";
  if (fallbackCategory === "Fruits, Beverages & Pantry Snacks") return "SNACKS_PICKLES";
  return "GROCERIES";
}

function homeCategoryMeta(id) {
  return HOME_CATEGORIES.find((c) => c.id === id) || HOME_CATEGORIES[0];
}

const MASTER_CATALOG = [
  [1, "Boiled / meals rice", "Grains, Flours & Pulses", "1 kg", 56, 49, 58, 62, 60],
  [2, "Basmati or raw rice", "Grains, Flours & Pulses", "1 kg", 118, 102, 108, 115, 113],
  [3, "Wheat flour (atta)", "Grains, Flours & Pulses", "5 kg", 248, 224, 240, 252, 252],
  [4, "Semolina (rava / sooji)", "Grains, Flours & Pulses", "500 g", 34, 29, 36, 39, 39],
  [5, "Gram flour (besan)", "Grains, Flours & Pulses", "500 g", 58, 50, 50, 56, 53],
  [6, "All-purpose flour (maida)", "Grains, Flours & Pulses", "500 g", 32, 27, 30, 34, 32],
  [7, "Flattened rice (poha)", "Grains, Flours & Pulses", "500 g", 42, 36, 44, 48, 46],
  [8, "Toor dal (split pigeon pea)", "Grains, Flours & Pulses", "1 kg", 162, 145, 152, 160, 156],
  [9, "Moong dal (green gram)", "Grains, Flours & Pulses", "1 kg", 134, 118, 136, 144, 140],
  [10, "Urad dal (black gram)", "Grains, Flours & Pulses", "1 kg", 145, 129, 140, 148, 147],
  [11, "Chana dal (Bengal gram)", "Grains, Flours & Pulses", "1 kg", 102, 89, 92, 98, 95],
  [12, "Chickpeas / kidney beans (rajma)", "Grains, Flours & Pulses", "1 kg", 152, 135, 154, 164, 162],
  [13, "Coconut oil", "Oils, Sweeteners & Salt", "500 ml", 185, 164, 174, 182, 178],
  [14, "Sunflower or refined cooking oil", "Oils, Sweeteners & Salt", "1 L", 142, 128, 145, 152, 147],
  [15, "Ghee", "Oils, Sweeteners & Salt", "500 ml", 338, 305, 330, 344, 340],
  [16, "Iodized salt", "Oils, Sweeteners & Salt", "1 kg", 26, 22, 27, 29, 28],
  [17, "Sugar", "Oils, Sweeteners & Salt", "1 kg", 46, 41, 44, 48, 46],
  [18, "Jaggery (gud)", "Oils, Sweeteners & Salt", "1 kg", 92, 79, 82, 88, 85],
  [19, "Tamarind (imli)", "Oils, Sweeteners & Salt", "500 g", 108, 92, 112, 118, 115],
  [20, "Turmeric powder (haldi)", "Spices & Masalas", "200 g", 68, 58, 62, 66, 64],
  [21, "Red chilli powder", "Spices & Masalas", "200 g", 86, 74, 88, 95, 93],
  [22, "Coriander powder (dhania)", "Spices & Masalas", "200 g", 62, 52, 59, 65, 62],
  [23, "Cumin seeds (jeera)", "Spices & Masalas", "100 g", 66, 56, 68, 74, 72],
  [24, "Mustard seeds (rai)", "Spices & Masalas", "100 g", 28, 23, 24, 26, 25],
  [25, "Black peppercorn", "Spices & Masalas", "100 g", 112, 96, 108, 116, 112],
  [26, "Fenugreek seeds (methi)", "Spices & Masalas", "100 g", 26, 21, 27, 31, 29],
  [27, "Asafoetida (hing)", "Spices & Masalas", "50 g", 94, 80, 85, 92, 87],
  [28, "Garam masala", "Spices & Masalas", "100 g", 78, 66, 80, 86, 83],
  [29, "Sambar masala", "Spices & Masalas", "100 g", 54, 45, 52, 56, 54],
  [30, "Cardamom (elaichi)", "Spices & Masalas", "50 g", 188, 164, 172, 184, 178],
  [31, "Cloves & cinnamon", "Spices & Masalas", "50 g", 64, 54, 66, 72, 69],
  [32, "Milk", "Dairy, Bakery & Eggs", "1 L", 58, 52, 56, 60, 58],
  [33, "Curd (dahi)", "Dairy, Bakery & Eggs", "400 g", 35, 30, 36, 40, 38],
  [34, "Butter", "Dairy, Bakery & Eggs", "500 g", 289, 262, 278, 286, 282],
  [35, "Paneer", "Dairy, Bakery & Eggs", "200 g", 89, 77, 92, 98, 95],
  [36, "Cheese slices or cubes", "Dairy, Bakery & Eggs", "200 g", 138, 121, 134, 142, 138],
  [37, "Bread", "Dairy, Bakery & Eggs", "1 pack", 45, 39, 40, 44, 42],
  [38, "Eggs", "Dairy, Bakery & Eggs", "12 pcs", 84, 73, 86, 92, 92],
  [39, "Onions", "Vegetables & Aromatics", "1 kg", 38, 31, 39, 45, 42],
  [40, "Tomatoes", "Vegetables & Aromatics", "1 kg", 36, 29, 30, 34, 32],
  [41, "Potatoes", "Vegetables & Aromatics", "1 kg", 30, 24, 28, 32, 30],
  [42, "Garlic", "Vegetables & Aromatics", "250 g", 62, 52, 65, 70, 68],
  [43, "Ginger", "Vegetables & Aromatics", "250 g", 48, 39, 42, 46, 44],
  [44, "Green chillies", "Vegetables & Aromatics", "100 g", 16, 12, 15, 18, 15],
  [45, "Coriander & curry leaves", "Vegetables & Aromatics", "1 bunch", 18, 13, 19, 22, 22],
  [46, "Coconuts", "Vegetables & Aromatics", "1 pc", 38, 31, 32, 36, 34],
  [47, "Carrots", "Vegetables & Aromatics", "500 g", 29, 23, 31, 35, 33],
  [48, "Okra (lady finger) or brinjal", "Vegetables & Aromatics", "500 g", 34, 27, 32, 36, 34],
  [49, "Spinach or cabbage", "Vegetables & Aromatics", "1 pc", 32, 25, 26, 30, 28],
  [50, "Bananas", "Fruits, Beverages & Pantry Snacks", "1 dozen", 56, 46, 58, 64, 61],
  [51, "Apples or seasonal citrus", "Fruits, Beverages & Pantry Snacks", "1 kg", 168, 144, 155, 164, 158],
  [52, "Tea leaves / tea bags", "Fruits, Beverages & Pantry Snacks", "250 g", 132, 115, 128, 136, 132],
  [53, "Coffee powder", "Fruits, Beverages & Pantry Snacks", "200 g", 212, 186, 214, 224, 219],
  [54, "Biscuits or rusk", "Fruits, Beverages & Pantry Snacks", "1 pack", 42, 35, 36, 40, 38],
  [55, "Namkeen or chips", "Fruits, Beverages & Pantry Snacks", "1 pack", 48, 40, 50, 55, 54],
  [56, "Tomato ketchup", "Fruits, Beverages & Pantry Snacks", "500 g", 98, 84, 96, 100, 98],
  [57, "Pickles (achar) & papad", "Fruits, Beverages & Pantry Snacks", "1 pack", 115, 98, 105, 112, 107],
  [58, "Bathing soap or body wash", "Personal Care & Household Cleaning", "1 pack", 128, 110, 130, 138, 134],
  [59, "Shampoo & conditioner", "Personal Care & Household Cleaning", "180 ml", 168, 146, 155, 162, 160],
  [60, "Toothpaste & toothbrushes", "Personal Care & Household Cleaning", "150 g", 94, 81, 92, 96, 94],
  [61, "Hand wash & sanitizer", "Personal Care & Household Cleaning", "200 ml", 88, 75, 90, 96, 93],
  [62, "Hair oil or body lotion", "Personal Care & Household Cleaning", "200 ml", 148, 128, 136, 142, 139],
  [63, "Detergent powder or liquid", "Personal Care & Household Cleaning", "1 kg", 154, 136, 156, 164, 162],
  [64, "Dishwash liquid or bar", "Personal Care & Household Cleaning", "500 ml", 108, 94, 105, 112, 107],
  [65, "Floor cleaner & toilet cleaner", "Personal Care & Household Cleaning", "1 L", 198, 174, 184, 192, 188],
  [66, "Scrubbers / sponges", "Personal Care & Household Cleaning", "1 pack", 42, 34, 44, 48, 46],
  [67, "Garbage bags & tissue/kitchen rolls", "Personal Care & Household Cleaning", "1 pack", 89, 75, 86, 92, 89],
  [68, "Mosquito repellent & batteries", "Personal Care & Household Cleaning", "1 pack", 96, 82, 87, 93, 90]
].map(([number, name, category, unit, storeRate, costRate, zomatoRate, blinkitRate, swiggyRate]) => ({
  number,
  name,
  category,
  unit,
  storeRate,
  costRate,
  zomatoRate,
  blinkitRate,
  swiggyRate,
  appsAvg: (zomatoRate + blinkitRate + swiggyRate) / 3,
  imageUrl: `assets/items/img_sku_${String(number).padStart(2, "0")}.jpg`
}));

const CATALOG_BY_NAME = new Map(
  MASTER_CATALOG.map((sku) => [sku.name.trim().toLowerCase(), sku])
);

function itemPhotoUrl(name) {
  return CATALOG_BY_NAME.get(String(name || "").trim().toLowerCase())?.imageUrl || null;
}

function catalogSkuForName(name) {
  return CATALOG_BY_NAME.get(String(name || "").trim().toLowerCase()) || null;
}

function needsBenchmarkFill(item) {
  return (
    (Number(item.storeRate) || 0) <= 0 &&
    (Number(item.zomatoRate) || 0) <= 0 &&
    (Number(item.blinkitRate) || 0) <= 0 &&
    (Number(item.swiggyRate) || 0) <= 0
  );
}

function compareWithApps(item) {
  const rates = [item.zomatoRate, item.blinkitRate, item.swiggyRate].filter((x) => Number(x) > 0);
  const store = Number(item.storeRate) || 0;
  if (store <= 0 || rates.length === 0) {
    return { status: "NO_DATA", diff: 0, badgeText: "Add Price", subText: "Click Edit", cls: "" };
  }
  const avg = rates.reduce((a, b) => a + b, 0) / rates.length;
  const diff = store - avg;
  const absR = Math.round(Math.abs(diff));
  if (diff <= -1) {
    return { status: "CHEAPER", diff, badgeText: `↓ ₹${absR} LESS`, subText: "Good price", cls: "lower" };
  }
  if (diff >= 1) {
    return { status: "HIGHER", diff, badgeText: `↑ ₹${absR} HIGH`, subText: "Check price", cls: "higher" };
  }
  return { status: "SAME", diff, badgeText: "= SAME", subText: "Equal to apps", cls: "same" };
}

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app, FIRESTORE_DATABASE_ID);

const state = {
  user: null,
  profile: null,
  items: [],
  history: [],
  alerts: [],
  activeTab: "dashboard",
  tabHistory: [],
  searchQuery: "",
  selectedHomeCategory: null,
  compareSearchQuery: "",
  compareFilter: null,
  compareSort: "BIGGEST_DIFF",
  didAutoFillBenchmark: false,
  visibleCatalogSkus: [],
  analyticsItemId: null,
  trendWindow: "7",
  seriesVisibility: { store: true, zomato: true, blinkit: true, swiggy: true },
  editingItem: null,
  unsubs: [],
  toastTimer: null
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}

function formatInr(v) {
  const n = Number(v) || 0;
  if (n <= 0) return "—";
  return Math.abs(n - Math.round(n)) < 0.01 ? `₹${Math.round(n)}` : `₹${n.toFixed(2)}`;
}

function formatDeltaPct(pct) {
  const sign = pct >= 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

function marketAvg(item) {
  const rates = [item.zomatoRate, item.blinkitRate, item.swiggyRate].filter((x) => x > 0);
  if (rates.length === 0) return item.storeRate || 0;
  return rates.reduce((a, b) => a + b, 0) / rates.length;
}

function lowestPlatform(item) {
  const list = [
    ["Zomato Hyperpure", item.zomatoRate],
    ["Blinkit", item.blinkitRate],
    ["Swiggy Instamart", item.swiggyRate]
  ].filter((x) => x[1] > 0);
  if (list.length === 0) return null;
  list.sort((a, b) => a[1] - b[1]);
  return list[0];
}

function highestPlatform(item) {
  const list = [
    ["Zomato Hyperpure", item.zomatoRate],
    ["Blinkit", item.blinkitRate],
    ["Swiggy Instamart", item.swiggyRate]
  ].filter((x) => x[1] > 0);
  if (list.length === 0) return null;
  list.sort((a, b) => b[1] - a[1]);
  return list[0];
}

function marketDeltaPct(item) {
  const avg = marketAvg(item);
  if (!item.previousAvgRate || item.previousAvgRate <= 0 || avg <= 0) return 0;
  return ((avg - item.previousAvgRate) / item.previousAvgRate) * 100;
}

function storeMarginPct(item) {
  if (!item.costRate || item.costRate <= 0 || !item.storeRate || item.storeRate <= 0) return 0;
  return ((item.storeRate - item.costRate) / item.costRate) * 100;
}

function recommendedStoreRate(item, defaultMarginPct) {
  const marginPrice =
    item.costRate > 0 ? item.costRate * (1 + defaultMarginPct / 100) : item.storeRate;
  const avg = marketAvg(item);
  let blended = marginPrice;
  if (marginPrice > 0 && avg > 0) {
    blended = Math.min(avg * 0.98, Math.max(marginPrice, avg * 0.94));
  } else if (avg > 0) {
    blended = avg * 0.98;
  }
  return Math.round(blended * 100) / 100;
}

function configuredFeedCount(profile) {
  if (!profile) return 0;
  return [profile.zomatoFeedUrl, profile.blinkitFeedUrl, profile.swiggyFeedUrl].filter(
    (u) => typeof u === "string" && u.trim().length > 0
  ).length;
}

function updateBackButton() {
  const canGoBack =
    state.tabHistory.length > 0 ||
    state.activeTab !== "dashboard" ||
    state.searchQuery.trim().length > 0 ||
    state.selectedHomeCategory !== null;
  const btn = $("header-back-btn");
  if (btn) btn.disabled = !canGoBack;
}

function switchTab(tab, recordHistory = true) {
  if (tab === "dashboard" && state.activeTab === "dashboard") {
    state.searchQuery = "";
    state.selectedHomeCategory = null;
    const si = $("search-input");
    if (si) si.value = "";
    const cb = $("clear-search-btn");
    if (cb) cb.classList.add("hidden");
    renderDashboard();
    updateBackButton();
    return;
  }
  if (tab !== state.activeTab && recordHistory) {
    state.tabHistory.push(state.activeTab);
    if (state.tabHistory.length > 20) state.tabHistory.shift();
  }
  state.activeTab = tab;
  ["dashboard", "compare", "analytics", "alerts", "profile", "store"].forEach((t) => {
    const el = $(`tab-${t}`);
    if (el) el.classList.toggle("hidden", t !== tab);
  });
  const activeNav = tab === "store" ? "profile" : tab;
  document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.tab === activeNav);
  });
  updateBackButton();
  if (tab === "analytics") renderAnalytics();
  if (tab === "compare") renderCompare();
  if (tab === "profile") renderProfile();
}

function clearSubscriptions() {
  state.unsubs.forEach((u) => u());
  state.unsubs = [];
}

async function ensureStoreProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      userId: user.uid,
      storeName: "My Kirana Store",
      ownerName: (user.displayName || "Store Owner").slice(0, 80),
      city: "",
      pincode: "",
      defaultMarginPct: 12.0,
      autoNotifyEnabled: true,
      defaultAlertThresholdPct: 5.0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
}

function subscribeUserData(uid) {
  clearSubscriptions();

  const uRef = doc(db, "users", uid);
  state.unsubs.push(
    onSnapshot(uRef, (snap) => {
      state.profile = snap.exists() ? snap.data() : null;
      renderAll();
      populateSettingsForm();
    })
  );

  const itemsRef = collection(db, "users", uid, "groceryItems");
  state.unsubs.push(
    onSnapshot(itemsRef, (snap) => {
      state.items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
      if (!state.analyticsItemId && state.items.length > 0) {
        state.analyticsItemId = state.items[0].id;
      }
      renderAll();
      if (!state.didAutoFillBenchmark && state.items.length > 0) {
        state.didAutoFillBenchmark = true;
        const zeroCatalog = state.items.filter(
          (i) => i.sourceType === "CATALOG" && needsBenchmarkFill(i) && catalogSkuForName(i.name)
        );
        if (zeroCatalog.length > 0) {
          fillMissingBenchmarkRates(zeroCatalog);
        }
      }
    })
  );

  const histRef = collection(db, "users", uid, "rateHistory");
  state.unsubs.push(
    onSnapshot(histRef, (snap) => {
      state.history = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.recordedAtMillis || 0) - (b.recordedAtMillis || 0));
      if (state.activeTab === "analytics") renderAnalytics();
    })
  );

  const alertsRef = collection(db, "users", uid, "priceAlerts");
  state.unsubs.push(
    onSnapshot(alertsRef, (snap) => {
      const prevIds = new Set(state.alerts.map((a) => a.id));
      state.alerts = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));

      state.alerts.forEach((a) => {
        if (!a.acknowledged && !prevIds.has(a.id) && prevIds.size > 0 && "Notification" in window && Notification.permission === "granted") {
          new Notification(`e-rate Alert: ${a.itemName}`, { body: a.summary });
        }
      });
      renderAll();
    })
  );
}

function customAvatarKey(uid) {
  return `erate_custom_avatar_${uid || "default"}`;
}

function getEffectiveAvatarUrl() {
  const uid = state.user?.uid;
  try {
    const local = uid ? localStorage.getItem(customAvatarKey(uid)) : null;
    if (local) return { url: local, isCustom: true };
  } catch {
    // ignore storage errors
  }
  if (state.user?.photoURL) {
    return { url: state.user.photoURL, isCustom: false };
  }
  return { url: null, isCustom: false };
}

function renderMiniAvatars() {
  const { url } = getEffectiveAvatarUrl();
  const personSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`;
  ["sidebar-profile-avatar-wrap", "mobile-profile-avatar-wrap"].forEach((id) => {
    const el = $(id);
    if (!el) return;
    if (url) {
      el.innerHTML = `<img src="${escapeHtml(url)}" alt="Profile" />`;
    } else {
      el.innerHTML = personSvg;
    }
  });
}

function renderHeaderAndBadges() {
  const storeName = state.profile?.storeName?.trim() || "My Kirana Store";
  $("header-store-name").textContent = storeName;
  $("sidebar-user-email").textContent = state.user?.email || "Google Store Session";
  $("store-account-email").textContent = state.user?.email || "Authenticated via Google";

  const feedCount = configuredFeedCount(state.profile);
  $("header-sync-label").textContent = feedCount > 0 ? `Sync (${feedCount})` : "Price Feeds";

  const unreadCount = state.alerts.filter((a) => !a.acknowledged).length;
  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);
  ["sidebar-alerts-badge", "mobile-alerts-badge"].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.textContent = badgeText;
    el.classList.toggle("hidden", unreadCount === 0);
  });
  renderMiniAvatars();
}

function buildRateCardElement(item) {
  const avg = marketAvg(item);
  const low = lowestPlatform(item)?.[0];
  const cmp = compareWithApps(item);
  const defaultMargin = state.profile?.defaultMarginPct ?? 12.0;
  const target = recommendedStoreRate(item, defaultMargin);
  const photo = itemPhotoUrl(item.name);
  const thumbHtml = photo
    ? `<img class="table-thumb" src="${photo}" alt="${escapeHtml(item.name)}" loading="lazy" />`
    : `<div class="table-thumb" style="display:flex;align-items:center;justify-content:center;background:var(--primary-container);font-size:18px">🛒</div>`;

  const card = document.createElement("div");
  card.className = `rate-card ${cmp.cls ? `row-${cmp.cls}` : ""}`;
  card.onclick = () => {
    state.analyticsItemId = item.id;
    switchTab("analytics");
  };
  card.innerHTML = `
    <div class="rate-card-top">
      <div class="rate-card-item">
        ${thumbHtml}
        <div style="min-width:0">
          <div class="item-name-cell">${escapeHtml(item.name)} ${item.alertsEnabled ? "🔔" : ""}</div>
          <div class="item-meta-cell">${escapeHtml(item.unit)}</div>
        </div>
      </div>
      <div class="rate-card-badge-col">
        <span class="cmp-badge ${cmp.cls}">${cmp.badgeText}</span>
        <div class="cmp-subtext ${cmp.cls}">${cmp.subText}</div>
      </div>
    </div>
    <div class="rate-card-prices">
      <div class="rate-tile store">
        <div class="rate-tile-label">Yours</div>
        <div class="rate-tile-val mono">${formatInr(item.storeRate)}</div>
      </div>
      <div class="rate-tile ${low === "Zomato Hyperpure" && item.zomatoRate > 0 ? "low" : ""}">
        <div class="rate-tile-label">Zomato</div>
        <div class="rate-tile-val mono">${formatInr(item.zomatoRate)}</div>
        ${low === "Zomato Hyperpure" && item.zomatoRate > 0 ? `<div class="mini-tag low">★ Low</div>` : ""}
      </div>
      <div class="rate-tile ${low === "Blinkit" && item.blinkitRate > 0 ? "low" : ""}">
        <div class="rate-tile-label">Blinkit</div>
        <div class="rate-tile-val mono">${formatInr(item.blinkitRate)}</div>
        ${low === "Blinkit" && item.blinkitRate > 0 ? `<div class="mini-tag low">★ Low</div>` : ""}
      </div>
      <div class="rate-tile ${low === "Swiggy Instamart" && item.swiggyRate > 0 ? "low" : ""}">
        <div class="rate-tile-label">Swiggy</div>
        <div class="rate-tile-val mono">${formatInr(item.swiggyRate)}</div>
        ${low === "Swiggy Instamart" && item.swiggyRate > 0 ? `<div class="mini-tag low">★ Low</div>` : ""}
      </div>
    </div>
    <div class="rate-card-bottom">
      <span class="small muted">Apps Avg <strong class="mono">${formatInr(avg)}</strong> • Target <strong class="mono">${formatInr(target)}</strong></span>
      <div class="rate-card-actions">
        <button class="icon-btn trend-act" type="button" title="View history">📈</button>
        <button class="icon-btn edit-act" type="button" title="Edit rates">✏️</button>
      </div>
    </div>
  `;
  card.querySelector(".trend-act").onclick = (e) => {
    e.stopPropagation();
    state.analyticsItemId = item.id;
    switchTab("analytics");
  };
  card.querySelector(".edit-act").onclick = (e) => {
    e.stopPropagation();
    openSkuModal(item, null);
  };
  return card;
}

function renderDashboard() {
  const q = state.searchQuery.trim().toLowerCase();
  const activeCatId = state.selectedHomeCategory;
  const isSearching = q.length > 0;
  const showingDetail = activeCatId !== null || isSearching;

  const trackedByHomeCat = {};
  const availableByHomeCat = {};
  let missingRatesCount = 0;

  const trackedNames = new Set(state.items.map((i) => i.name.trim().toLowerCase()));
  state.items.forEach((item) => {
    const cId = homeCategoryIdFor(item.name, item.category);
    trackedByHomeCat[cId] = (trackedByHomeCat[cId] || 0) + 1;
    if (needsBenchmarkFill(item) && catalogSkuForName(item.name)) {
      missingRatesCount++;
    }
  });

  const allRemainingSkus = MASTER_CATALOG.filter(
    (sku) => !trackedNames.has(sku.name.toLowerCase())
  );
  const catalogTotalByCat = {};
  MASTER_CATALOG.forEach((sku) => {
    const cId = homeCategoryIdFor(sku.name, sku.category);
    catalogTotalByCat[cId] = (catalogTotalByCat[cId] || 0) + 1;
  });
  allRemainingSkus.forEach((sku) => {
    const cId = homeCategoryIdFor(sku.name, sku.category);
    availableByHomeCat[cId] = (availableByHomeCat[cId] || 0) + 1;
  });

  const activeMeta = activeCatId ? homeCategoryMeta(activeCatId) : null;
  const loc = [state.profile?.city, state.profile?.pincode].filter(Boolean).join(" • ");
  $("home-page-title").textContent =
    activeMeta && !isSearching ? activeMeta.label : "Shop Categories";
  $("dashboard-subtitle").textContent =
    activeMeta && !isSearching
      ? activeMeta.subtitle
      : loc
        ? `${loc} • Tap a section to browse or edit your items`
        : "Tap a section like Groceries, Bakery or Drinks to view items";
  $("active-rows-pill").textContent = `${HOME_CATEGORIES.length} sections`;

  const unreadCount = state.alerts.filter((a) => !a.acknowledged).length;
  $("kpi-tracked").textContent = String(state.items.length);
  $("kpi-categories").textContent = String(HOME_CATEGORIES.length);
  $("kpi-alerts").textContent = String(unreadCount);
  $("kpi-alerts-card").classList.toggle("highlight", unreadCount > 0);

  const fillBanner = $("fill-rates-banner");
  if (fillBanner) {
    fillBanner.classList.toggle("hidden", missingRatesCount === 0);
    $("fill-rates-title").textContent = `${missingRatesCount} items need prices`;
  }

  $("home-categories-overview").classList.toggle("hidden", showingDetail);
  $("home-category-detail").classList.toggle("hidden", !showingDetail);

  // Category Cards Grid
  const catGrid = $("home-categories-grid");
  catGrid.innerHTML = "";
  HOME_CATEGORIES.forEach((cat) => {
    const trackedCount = trackedByHomeCat[cat.id] || 0;
    const baseTotal = catalogTotalByCat[cat.id] || 0;
    const availCount = availableByHomeCat[cat.id] || 0;
    const totalCount = baseTotal + Math.max(0, trackedCount - (baseTotal - availCount));
    const pillText = trackedCount > 0 ? `${trackedCount}/${totalCount}` : `${totalCount}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "home-cat-card";
    btn.onclick = () => {
      state.selectedHomeCategory = cat.id;
      renderDashboard();
      updateBackButton();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    btn.innerHTML = `
      <div class="home-cat-top">
        <div class="home-cat-icon" style="background:${cat.bg};color:${cat.color}" aria-hidden="true">${cat.icon}</div>
        <span class="home-cat-pill mono" style="background:${cat.bg};color:${cat.color}">${pillText}</span>
      </div>
      <div>
        <div class="home-cat-name">${escapeHtml(cat.label)}</div>
        <div class="home-cat-sub">${escapeHtml(cat.subtitle)}</div>
      </div>
    `;
    catGrid.appendChild(btn);
  });

  // Home Overview Add-All card
  const addAllCard = $("home-add-all-card");
  if (addAllCard) {
    addAllCard.classList.toggle("hidden", allRemainingSkus.length === 0);
    $("home-add-all-title").textContent = `${allRemainingSkus.length} more items ready`;
    $("add-all-catalog-btn").textContent = `+ Add All (${allRemainingSkus.length})`;
  }

  // Detail View (selected category or search)
  if (!showingDetail) {
    state.visibleCatalogSkus = allRemainingSkus;
    return;
  }

  const filteredItems = state.items.filter((item) => {
    const cId = homeCategoryIdFor(item.name, item.category);
    const catOk = !activeCatId || cId === activeCatId;
    const catLabel = homeCategoryMeta(cId).label.toLowerCase();
    const qOk =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      catLabel.includes(q) ||
      item.unit.toLowerCase().includes(q);
    return catOk && qOk;
  });

  const filteredCatalog = allRemainingSkus.filter((sku) => {
    const cId = homeCategoryIdFor(sku.name, sku.category);
    const catOk = !activeCatId || cId === activeCatId;
    const catLabel = homeCategoryMeta(cId).label.toLowerCase();
    const qOk =
      !q ||
      sku.name.toLowerCase().includes(q) ||
      sku.category.toLowerCase().includes(q) ||
      catLabel.includes(q) ||
      sku.unit.toLowerCase().includes(q);
    return catOk && qOk;
  });

  state.visibleCatalogSkus = filteredCatalog;
  const catAddAllBtn = $("home-cat-add-all-btn");
  const catNewBtn = $("home-cat-new-item-btn");
  catAddAllBtn.classList.toggle("hidden", filteredCatalog.length === 0);
  catAddAllBtn.textContent = `+ Add All (${filteredCatalog.length})`;
  catNewBtn.classList.toggle("hidden", filteredCatalog.length > 0);

  $("dashboard-nomatch").classList.toggle(
    "hidden",
    filteredItems.length > 0 || filteredCatalog.length > 0
  );

  // Tracked items inside category (simple uncluttered cards — NO comparison matrix)
  const trackedSec = $("home-tracked-section");
  const trackedList = $("home-tracked-list");
  trackedSec.classList.toggle("hidden", filteredItems.length === 0);
  $("home-tracked-heading").textContent = `In Your Store (${filteredItems.length})`;
  trackedList.innerHTML = "";
  filteredItems.forEach((item) => {
    const photo = itemPhotoUrl(item.name);
    const cLabel = homeCategoryMeta(homeCategoryIdFor(item.name, item.category)).label;
    const thumbHtml = photo
      ? `<img class="table-thumb" src="${photo}" alt="${escapeHtml(item.name)}" loading="lazy" />`
      : `<div class="table-thumb" style="display:flex;align-items:center;justify-content:center;background:var(--primary-container);font-size:18px">🛒</div>`;

    const card = document.createElement("div");
    card.className = "home-item-card";
    card.onclick = () => openSkuModal(item, null);
    card.innerHTML = `
      <div class="home-item-left">
        ${thumbHtml}
        <div style="min-width:0">
          <div class="item-name-cell">${escapeHtml(item.name)}</div>
          <div class="item-meta-cell">${escapeHtml(item.unit)} • ${escapeHtml(cLabel)}</div>
        </div>
      </div>
      <div class="home-item-price-wrap">
        <span class="home-item-price mono">${formatInr(item.storeRate)}</span>
        <button class="icon-btn" type="button" title="Edit ${escapeHtml(item.name)}">✏️</button>
      </div>
    `;
    trackedList.appendChild(card);
  });

  // Catalog items ready to add inside category
  const catalogSec = $("home-catalog-section");
  const catalogList = $("home-catalog-list");
  catalogSec.classList.toggle("hidden", filteredCatalog.length === 0);
  $("home-catalog-heading").textContent = `Ready to Add (${filteredCatalog.length})`;
  catalogList.innerHTML = "";
  filteredCatalog.forEach((sku) => {
    const row = document.createElement("div");
    row.className = "catalog-row";
    row.onclick = () => openSkuModal(null, sku);
    row.innerHTML = `
      <div class="catalog-left">
        <img class="catalog-thumb" src="${sku.imageUrl}" alt="${escapeHtml(sku.name)}" loading="lazy" />
        <div style="min-width:0">
          <div class="catalog-name">${escapeHtml(sku.name)}</div>
          <div class="catalog-meta">${escapeHtml(sku.unit)} • Shop rate ${formatInr(sku.storeRate)}</div>
        </div>
      </div>
      <span class="add-pill">+ Add</span>
    `;
    catalogList.appendChild(row);
  });
}

function renderCompare() {
  const all = state.items;
  let lowerCount = 0;
  let sameCount = 0;
  let higherCount = 0;
  let missingRatesCount = 0;
  all.forEach((i) => {
    const s = compareWithApps(i).status;
    if (s === "CHEAPER") lowerCount++;
    else if (s === "SAME") sameCount++;
    else if (s === "HIGHER") higherCount++;
    if (needsBenchmarkFill(i) && catalogSkuForName(i.name)) {
      missingRatesCount++;
    }
  });

  const cmpFill = $("compare-fill-banner");
  if (cmpFill) {
    cmpFill.classList.toggle("hidden", missingRatesCount === 0);
    $("compare-fill-title").textContent = `${missingRatesCount} items need prices`;
  }

  $("compare-count-all").textContent = String(all.length);
  $("compare-count-lower").textContent = String(lowerCount);
  $("compare-count-same").textContent = String(sameCount);
  $("compare-count-higher").textContent = String(higherCount);
  $("compare-tab-all").classList.toggle("active", !state.compareFilter);
  $("compare-tab-lower").classList.toggle("active", state.compareFilter === "CHEAPER");
  $("compare-tab-same").classList.toggle("active", state.compareFilter === "SAME");
  $("compare-tab-higher").classList.toggle("active", state.compareFilter === "HIGHER");

  const q = state.compareSearchQuery.trim().toLowerCase();
  const filtered = all
    .filter((i) => {
      const s = compareWithApps(i).status;
      const statusOk = !state.compareFilter || s === state.compareFilter;
      const qOk =
        !q ||
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.unit.toLowerCase().includes(q);
      return statusOk && qOk;
    })
    .sort((a, b) => {
      const da = compareWithApps(a).diff;
      const db = compareWithApps(b).diff;
      if (state.compareSort === "HIGHER_FIRST") return db - da;
      if (state.compareSort === "CHEAPER_FIRST") return da - db;
      return Math.abs(db) - Math.abs(da);
    });

  $("compare-empty").classList.toggle("hidden", all.length > 0);
  const grid = $("compare-cards-grid");
  grid.innerHTML = "";
  filtered.forEach((item) => grid.appendChild(buildRateCardElement(item)));
}

function renderProfile() {
  const user = state.user;
  const profile = state.profile;
  const ownerName =
    profile?.ownerName?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split("@")[0] ||
    "Store Owner";
  const storeName = profile?.storeName?.trim() || "My Kirana Store";
  const loc = [profile?.city, profile?.pincode].filter(Boolean).join(" • ");

  $("profile-owner-name").textContent = ownerName;
  $("profile-user-email").textContent = user?.email || "Signed in with Google";
  $("profile-store-badge").textContent = loc ? `${storeName} • ${loc}` : storeName;
  $("profile-stat-tracked").textContent = String(state.items.length);
  $("profile-stat-alerts").textContent = String(state.alerts.filter((a) => !a.acknowledged).length);
  $("profile-stat-feeds").textContent = String(configuredFeedCount(profile));

  const { url, isCustom } = getEffectiveAvatarUrl();
  const avatarEl = $("profile-avatar-lg");
  if (url) {
    avatarEl.innerHTML = `<img src="${escapeHtml(url)}" alt="${escapeHtml(ownerName)} profile picture" />`;
  } else {
    avatarEl.textContent = ownerName.charAt(0).toUpperCase() || "P";
  }
  $("profile-photo-reset-btn").classList.toggle("hidden", !isCustom);
  renderQuickSignInUI();
  renderMiniAvatars();
}

function renderAnalytics() {
  const hasItems = state.items.length > 0;
  $("analytics-empty").classList.toggle("hidden", hasItems);
  $("analytics-content").classList.toggle("hidden", !hasItems);
  if (!hasItems) return;

  const activeItem = state.items.find((i) => i.id === state.analyticsItemId) || state.items[0];
  state.analyticsItemId = activeItem.id;

  const selectEl = $("analytics-item-select");
  if (selectEl) {
    selectEl.innerHTML = state.items
      .map(
        (item) =>
          `<option value="${escapeHtml(item.id)}"${item.id === activeItem.id ? " selected" : ""}>${escapeHtml(item.name)} (${escapeHtml(item.unit)})</option>`
      )
      .join("");
    selectEl.onchange = () => {
      state.analyticsItemId = selectEl.value;
      renderAnalytics();
    };
  }

  $("chart-item-name").textContent = activeItem.name;
  $("chart-item-meta").textContent = `${activeItem.category} • ${activeItem.unit}`;

  const defaultMargin = state.profile?.defaultMarginPct ?? 12.0;
  const low = lowestPlatform(activeItem);
  const high = highestPlatform(activeItem);
  $("ins-avg").textContent = formatInr(marketAvg(activeItem));
  $("ins-low").textContent = low ? `${low[0]} (${formatInr(low[1])})` : "—";
  $("ins-high").textContent = high ? `${high[0]} (${formatInr(high[1])})` : "—";
  $("ins-rec").textContent = formatInr(recommendedStoreRate(activeItem, defaultMargin));
  $("ins-margin").textContent =
    activeItem.costRate > 0 ? `${storeMarginPct(activeItem).toFixed(1)}%` : "—";
  $("ins-swing").textContent = formatDeltaPct(marketDeltaPct(activeItem));

  const cutoff =
    state.trendWindow === "all"
      ? 0
      : Date.now() - Number(state.trendWindow) * 24 * 60 * 60 * 1000;
  const points = state.history.filter(
    (p) => p.itemId === activeItem.id && (p.recordedAtMillis || 0) >= cutoff
  );

  drawTrendChart(points);

  const snaps = [...points].reverse().slice(0, 10);
  $("snapshots-section").classList.toggle("hidden", snaps.length === 0);
  $("snapshots-title").textContent = `Snapshot Log (${points.length})`;
  const snapList = $("snapshots-list");
  snapList.innerHTML = "";
  snaps.forEach((pt) => {
    const dt = new Date(pt.recordedAtMillis || Date.now()).toLocaleString();
    const div = document.createElement("div");
    div.className = "snapshot-row";
    div.innerHTML = `
      <div>
        <div class="bold small">${dt}</div>
        <div class="muted small">Z ${formatInr(pt.zomatoRate)} • B ${formatInr(pt.blinkitRate)} • S ${formatInr(pt.swiggyRate)}</div>
      </div>
      <div style="text-align:right">
        <div class="mono bold small">Avg ${formatInr(pt.marketAvgRate)}</div>
        <div class="small" style="color:var(--primary)">Store ${formatInr(pt.storeRate)}</div>
      </div>
    `;
    snapList.appendChild(div);
  });
}

function drawTrendChart(points) {
  const canvas = $("trend-canvas");
  const noHist = $("chart-no-history");
  const inspectBar = $("chart-inspect-bar");

  if (points.length < 2) {
    noHist.classList.remove("hidden");
    inspectBar.classList.add("hidden");
    $("chart-min").textContent = "Min —";
    $("chart-max").textContent = "Max —";
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  noHist.classList.add("hidden");
  inspectBar.classList.remove("hidden");

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(300, Math.floor(rect.width * dpr));
  canvas.height = Math.max(160, Math.floor(rect.height * dpr));

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const w = rect.width;
  const h = rect.height;

  let lo = Infinity;
  let hi = -Infinity;
  points.forEach((p) => {
    const vals = [];
    if (state.seriesVisibility.store && p.storeRate > 0) vals.push(p.storeRate);
    if (state.seriesVisibility.zomato && p.zomatoRate > 0) vals.push(p.zomatoRate);
    if (state.seriesVisibility.blinkit && p.blinkitRate > 0) vals.push(p.blinkitRate);
    if (state.seriesVisibility.swiggy && p.swiggyRate > 0) vals.push(p.swiggyRate);
    if (p.marketAvgRate > 0) vals.push(p.marketAvgRate);
    vals.forEach((v) => {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    });
  });
  if (!Number.isFinite(lo)) {
    lo = 0;
    hi = 100;
  }
  const span = Math.max(10, hi - lo);
  const minY = Math.max(0, lo - span * 0.15);
  const maxY = hi + span * 0.15;

  $("chart-min").textContent = `Min ${formatInr(lo)}`;
  $("chart-max").textContent = `Max ${formatInr(hi)}`;

  const last = points[points.length - 1];
  $("inspect-date").textContent = new Date(last.recordedAtMillis).toLocaleString();
  $("inspect-values").textContent = `Avg ${formatInr(last.marketAvgRate)} • Store ${formatInr(last.storeRate)}`;

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(205,226,212,0.7)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = (h * i) / 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const stepX = w / (points.length - 1);
  const yFor = (val) => h - ((val - minY) / (maxY - minY)) * h;

  const series = [
    ["zomato", "#dc2626", (p) => p.zomatoRate],
    ["blinkit", "#b45309", (p) => p.blinkitRate],
    ["swiggy", "#ea580c", (p) => p.swiggyRate],
    ["store", "#15803d", (p) => p.storeRate]
  ];

  series.forEach(([key, color, getVal]) => {
    if (!state.seriesVisibility[key]) return;
    const pts = points
      .map((p, idx) => ({ x: idx * stepX, y: yFor(getVal(p)), v: getVal(p) }))
      .filter((pt) => pt.v > 0);
    if (pts.length < 2) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.stroke();

    ctx.fillStyle = color;
    pts.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  canvas.onclick = (ev) => {
    const r = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    const idx = Math.round(ratio * (points.length - 1));
    const pt = points[idx];
    if (pt) {
      $("inspect-date").textContent = new Date(pt.recordedAtMillis).toLocaleString();
      $("inspect-values").textContent = `Avg ${formatInr(pt.marketAvgRate)} • Store ${formatInr(pt.storeRate)}`;
    }
  };
}

function renderAlerts() {
  const unread = state.alerts.filter((a) => !a.acknowledged).length;
  $("alerts-subtitle").textContent = `${unread} unread alert(s) across tracked grocery SKUs`;
  $("mark-all-read-btn").classList.toggle("hidden", unread === 0);
  $("alerts-empty").classList.toggle("hidden", state.alerts.length > 0);

  if ("Notification" in window && Notification.permission !== "granted") {
    $("browser-notif-banner").classList.remove("hidden");
  } else {
    $("browser-notif-banner").classList.add("hidden");
  }

  const list = $("alerts-list");
  list.innerHTML = "";
  state.alerts.forEach((alert) => {
    const isUp = alert.changePct >= 0;
    const card = document.createElement("div");
    card.className = `card alert-card ${alert.acknowledged ? "" : "unread"}`;
    const ts = alert.createdAt?.toDate ? alert.createdAt.toDate().toLocaleString() : "Just now";
    card.innerHTML = `
      <div class="alert-top">
        <div>
          <div class="bold">${escapeHtml(alert.itemName)}</div>
          <div class="small" style="color:var(--primary)">${escapeHtml(alert.platform)}</div>
        </div>
        <span class="swing-pill ${isUp ? "up" : "down"}">${formatDeltaPct(alert.changePct)}</span>
      </div>
      <div>${escapeHtml(alert.summary)}</div>
      <div class="alert-bottom">
        <span class="muted small">${formatInr(alert.previousRate)} → ${formatInr(alert.newRate)} • ${ts}</span>
        ${
          alert.acknowledged
            ? `<span class="muted small">Read</span>`
            : `<button class="btn btn-outline ack-btn" type="button">Acknowledge</button>`
        }
      </div>
    `;
    const ackBtn = card.querySelector(".ack-btn");
    if (ackBtn) {
      ackBtn.onclick = async () => {
        await updateDoc(doc(db, "users", state.user.uid, "priceAlerts", alert.id), {
          acknowledged: true,
          updatedAt: serverTimestamp()
        });
      };
    }
    list.appendChild(card);
  });
}

function populateSettingsForm() {
  const p = state.profile || {};
  $("set-store-name").value = p.storeName || "My Kirana Store";
  $("set-owner-name").value = p.ownerName || "Store Owner";
  $("set-city").value = p.city || "";
  $("set-pincode").value = p.pincode || "";
  $("set-margin").value = p.defaultMarginPct ?? 12;
  $("set-threshold").value = p.defaultAlertThresholdPct ?? 5;
  $("set-auto-notify").checked = p.autoNotifyEnabled ?? true;
  $("set-zomato-url").value = p.zomatoFeedUrl || "";
  $("set-blinkit-url").value = p.blinkitFeedUrl || "";
  $("set-swiggy-url").value = p.swiggyFeedUrl || "";
  $("set-api-key").value = p.feedApiKey || "";
}

function renderAll() {
  renderHeaderAndBadges();
  renderDashboard();
  renderAlerts();
  updateBackButton();
  if (state.activeTab === "analytics") renderAnalytics();
  if (state.activeTab === "compare") renderCompare();
  if (state.activeTab === "profile") renderProfile();
}

function openSkuModal(existingItem, suggestion) {
  state.editingItem = existingItem;
  const catSel = $("sku-category");
  catSel.innerHTML = CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

  $("sku-form-error").classList.add("hidden");
  if (existingItem) {
    $("sku-modal-title").textContent = "Edit Grocery Rates";
    $("sku-name").value = existingItem.name;
    catSel.value = CATEGORIES.includes(existingItem.category) ? existingItem.category : CATEGORIES[0];
    $("sku-unit").value = existingItem.unit;
    $("sku-store-rate").value = existingItem.storeRate || "";
    $("sku-cost-rate").value = existingItem.costRate || "";
    $("sku-zomato-rate").value = existingItem.zomatoRate || "";
    $("sku-blinkit-rate").value = existingItem.blinkitRate || "";
    $("sku-swiggy-rate").value = existingItem.swiggyRate || "";
    $("sku-threshold").value = existingItem.alertThresholdPct ?? 5;
    $("sku-alerts-enabled").checked = existingItem.alertsEnabled ?? true;
    $("sku-delete-btn").classList.remove("hidden");
  } else if (suggestion) {
    $("sku-modal-title").textContent = "Add Catalog SKU";
    $("sku-name").value = suggestion.name;
    catSel.value = suggestion.category;
    $("sku-unit").value = suggestion.unit;
    $("sku-store-rate").value = suggestion.storeRate || "";
    $("sku-cost-rate").value = suggestion.costRate || "";
    $("sku-zomato-rate").value = suggestion.zomatoRate || "";
    $("sku-blinkit-rate").value = suggestion.blinkitRate || "";
    $("sku-swiggy-rate").value = suggestion.swiggyRate || "";
    $("sku-threshold").value = state.profile?.defaultAlertThresholdPct ?? 5;
    $("sku-alerts-enabled").checked = true;
    $("sku-delete-btn").classList.add("hidden");
  } else {
    $("sku-modal-title").textContent = "Add Grocery SKU";
    $("sku-form").reset();
    catSel.value = CATEGORIES[0];
    $("sku-unit").value = "1 kg";
    $("sku-threshold").value = state.profile?.defaultAlertThresholdPct ?? 5;
    $("sku-alerts-enabled").checked = true;
    $("sku-delete-btn").classList.add("hidden");
  }

  $("sku-modal").classList.remove("hidden");
}

function closeSkuModal() {
  $("sku-modal").classList.add("hidden");
  state.editingItem = null;
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Quick Google Sign-In Preferences (non-sensitive UI metadata only)
const QUICK_SIGNIN_KEY = "erate_quick_signin";
const SAVED_ACCOUNT_KEY = "erate_saved_google_account";

function isQuickSignInEnabled() {
  try {
    const raw = localStorage.getItem(QUICK_SIGNIN_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

function setQuickSignInEnabled(enabled) {
  try {
    localStorage.setItem(QUICK_SIGNIN_KEY, String(Boolean(enabled)));
    if (!enabled) {
      localStorage.removeItem(SAVED_ACCOUNT_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

function getSavedGoogleAccount() {
  if (!isQuickSignInEnabled()) return null;
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const email = String(parsed?.email || "").trim();
    if (!email) return null;
    const displayName =
      String(parsed?.displayName || "").trim() || email.split("@")[0] || "Shopkeeper";
    return { email, displayName };
  } catch {
    return null;
  }
}

function saveGoogleAccount(user) {
  if (!user?.email || !isQuickSignInEnabled()) return;
  try {
    const email = String(user.email).trim();
    const displayName =
      String(user.displayName || "").trim() || email.split("@")[0] || "Shopkeeper";
    localStorage.setItem(SAVED_ACCOUNT_KEY, JSON.stringify({ email, displayName }));
  } catch {
    // ignore storage quota errors
  }
}

function clearSavedGoogleAccount() {
  try {
    localStorage.removeItem(SAVED_ACCOUNT_KEY);
  } catch {
    // ignore
  }
}

function renderQuickSignInUI() {
  const enabled = isQuickSignInEnabled();
  const saved = getSavedGoogleAccount();

  const authToggle = $("auth-quick-signin-toggle");
  const setToggle = $("set-quick-signin-toggle");
  if (authToggle) authToggle.checked = enabled;
  if (setToggle) setToggle.checked = enabled;

  const card = $("saved-account-card");
  const switchBtn = $("google-switch-account-btn");
  const label = $("google-signin-label");
  if (card && switchBtn && label) {
    if (enabled && saved) {
      const initial = (saved.displayName || saved.email || "G").charAt(0).toUpperCase();
      $("saved-account-avatar").textContent = initial;
      $("saved-account-name").textContent = `Continue as ${saved.displayName}`;
      $("saved-account-email").textContent = saved.email;
      label.textContent = `Sign in as ${saved.email}`;
      card.classList.remove("hidden");
      switchBtn.classList.remove("hidden");
    } else {
      label.textContent = "Sign in with Google";
      card.classList.add("hidden");
      switchBtn.classList.add("hidden");
    }
  }

  const settingsRow = $("saved-account-settings-row");
  const settingsText = $("settings-saved-email-text");
  if (settingsRow && settingsText) {
    if (enabled && saved) {
      settingsText.textContent = `Saved Gmail: ${saved.email}`;
      settingsRow.classList.remove("hidden");
    } else {
      settingsRow.classList.add("hidden");
    }
  }

  const profileToggle = $("profile-quick-signin-toggle");
  if (profileToggle) profileToggle.checked = enabled;
  const profileSavedRow = $("profile-saved-row");
  const profileSavedText = $("profile-saved-email-text");
  if (profileSavedRow && profileSavedText) {
    if (enabled && saved) {
      profileSavedText.textContent = `Saved Gmail: ${saved.email}`;
      profileSavedRow.classList.remove("hidden");
    } else {
      profileSavedRow.classList.add("hidden");
    }
  }
}

async function signInWithGoogle({ useSavedHint = true } = {}) {
  $("auth-error").classList.add("hidden");
  try {
    const provider = new GoogleAuthProvider();
    const saved = useSavedHint ? getSavedGoogleAccount() : null;
    if (saved?.email) {
      provider.setCustomParameters({ login_hint: saved.email });
    } else {
      provider.setCustomParameters({ prompt: "select_account" });
    }
    const result = await signInWithPopup(auth, provider);
    if (result?.user) {
      saveGoogleAccount(result.user);
      renderQuickSignInUI();
    }
  } catch (err) {
    const el = $("auth-error");
    if (err.code === "auth/popup-closed-by-user") {
      return;
    }
    el.textContent =
      err.code === "auth/unauthorized-domain"
        ? `Add "${location.hostname}" under Firebase Console -> Authentication -> Settings -> Authorized domains.`
        : err.message || "Google Sign-In failed.";
    el.classList.remove("hidden");
  }
}

// Event Listeners
$("google-signin-btn").onclick = () => signInWithGoogle({ useSavedHint: true });
$("google-switch-account-btn").onclick = () => signInWithGoogle({ useSavedHint: false });
$("saved-account-card").onclick = (ev) => {
  if (ev.target.closest("#saved-forget-btn")) return;
  signInWithGoogle({ useSavedHint: true });
};
$("saved-account-card").onkeydown = (ev) => {
  if (ev.key === "Enter" || ev.key === " ") {
    ev.preventDefault();
    signInWithGoogle({ useSavedHint: true });
  }
};
$("saved-forget-btn").onclick = (ev) => {
  ev.stopPropagation();
  clearSavedGoogleAccount();
  renderQuickSignInUI();
};
$("auth-quick-signin-toggle").onchange = (ev) => {
  setQuickSignInEnabled(ev.target.checked);
  renderQuickSignInUI();
};
$("set-quick-signin-toggle").onchange = (ev) => {
  const checked = ev.target.checked;
  setQuickSignInEnabled(checked);
  if (checked && state.user) {
    saveGoogleAccount(state.user);
  }
  renderQuickSignInUI();
};
$("forget-saved-account-btn").onclick = () => {
  clearSavedGoogleAccount();
  renderQuickSignInUI();
  showToast("Saved Gmail removed from quick sign-in.");
};

const handleSignOut = () => signOut(auth);
$("sidebar-signout-btn").onclick = handleSignOut;
$("store-signout-btn").onclick = handleSignOut;
$("profile-signout-btn").onclick = handleSignOut;

$("profile-open-store-btn").onclick = () => switchTab("store");
$("compare-go-home-btn").onclick = () => switchTab("dashboard");

$("profile-quick-signin-toggle").onchange = (ev) => {
  const checked = ev.target.checked;
  setQuickSignInEnabled(checked);
  if (checked && state.user) saveGoogleAccount(state.user);
  renderQuickSignInUI();
};
$("profile-forget-account-btn").onclick = () => {
  clearSavedGoogleAccount();
  renderQuickSignInUI();
  showToast("Saved Gmail removed from quick sign-in.");
};

$("profile-photo-input").onchange = (ev) => {
  const file = ev.target.files?.[0];
  if (!file || !state.user) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 256;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      try {
        localStorage.setItem(customAvatarKey(state.user.uid), canvas.toDataURL("image/jpeg", 0.85));
        renderProfile();
        showToast("Profile picture updated.");
      } catch {
        showToast("Unable to save photo in browser storage.");
      }
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
};

$("profile-photo-reset-btn").onclick = () => {
  if (!state.user) return;
  try {
    localStorage.removeItem(customAvatarKey(state.user.uid));
  } catch {
    // ignore
  }
  renderProfile();
  showToast("Profile picture reset.");
};

document.querySelectorAll("[data-compare-filter]").forEach((btn) => {
  btn.onclick = () => {
    const val = btn.dataset.compareFilter;
    state.compareFilter = val === "all" ? null : state.compareFilter === val ? null : val;
    renderCompare();
  };
});

document.querySelectorAll("#compare-sort-chips .chip").forEach((btn) => {
  btn.onclick = () => {
    state.compareSort = btn.dataset.sort;
    document
      .querySelectorAll("#compare-sort-chips .chip")
      .forEach((c) => c.classList.toggle("active", c === btn));
    renderCompare();
  };
});

$("compare-search-input").oninput = (ev) => {
  state.compareSearchQuery = ev.target.value;
  renderCompare();
};

renderQuickSignInUI();

document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

async function addAllCatalogSkus() {
  if (!state.user) return;
  const list = state.visibleCatalogSkus || [];
  if (list.length === 0) {
    showToast("All listed groceries are already added.");
    return;
  }
  const addBtn = $("add-all-catalog-btn");
  const emptyAddAllBtn = $("empty-add-all-btn");
  if (addBtn) addBtn.disabled = true;
  if (emptyAddAllBtn) emptyAddAllBtn.disabled = true;

  try {
    const uid = state.user.uid;
    const threshold = Math.min(100, Math.max(0.5, Number(state.profile?.defaultAlertThresholdPct ?? 5)));
    const nowMillis = Date.now();
    for (let i = 0; i < list.length; i += 200) {
      const chunk = list.slice(i, i + 200);
      const batch = writeBatch(db);
      chunk.forEach((sku) => {
        const itemRef = doc(collection(db, "users", uid, "groceryItems"));
        batch.set(itemRef, {
          userId: uid,
          name: sku.name.slice(0, 80),
          category: sku.category.slice(0, 60),
          unit: sku.unit.slice(0, 24),
          storeRate: sku.storeRate,
          costRate: sku.costRate,
          zomatoRate: sku.zomatoRate,
          blinkitRate: sku.blinkitRate,
          swiggyRate: sku.swiggyRate,
          previousAvgRate: sku.appsAvg,
          alertThresholdPct: threshold,
          alertsEnabled: true,
          sourceType: "BENCHMARK",
          lastSyncedLabel: "Market benchmark • Tap Edit",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        batch.set(doc(collection(db, "users", uid, "rateHistory")), {
          userId: uid,
          itemId: itemRef.id,
          itemName: sku.name.slice(0, 80),
          storeRate: sku.storeRate,
          zomatoRate: sku.zomatoRate,
          blinkitRate: sku.blinkitRate,
          swiggyRate: sku.swiggyRate,
          marketAvgRate: sku.appsAvg,
          recordedAtMillis: nowMillis,
          createdAt: serverTimestamp()
        });
      });
      await batch.commit();
    }
    showToast(`Added ${list.length} items with market rates.`);
  } catch (err) {
    showToast(err.message || "Failed to add catalog items.");
  } finally {
    if (addBtn) addBtn.disabled = false;
    if (emptyAddAllBtn) emptyAddAllBtn.disabled = false;
  }
}

async function fillMissingBenchmarkRates(explicitTargets = null) {
  if (!state.user) return;
  const targets = (explicitTargets || state.items).filter(
    (i) => needsBenchmarkFill(i) && catalogSkuForName(i.name)
  );
  if (targets.length === 0) {
    showToast("All items already have prices.");
    return;
  }
  const btn = $("fill-missing-rates-btn");
  if (btn) btn.disabled = true;
  try {
    const uid = state.user.uid;
    const nowMillis = Date.now();
    for (let i = 0; i < targets.length; i += 200) {
      const chunk = targets.slice(i, i + 200);
      const batch = writeBatch(db);
      chunk.forEach((item) => {
        const sku = catalogSkuForName(item.name);
        if (!sku) return;
        batch.update(doc(db, "users", uid, "groceryItems", item.id), {
          storeRate: sku.storeRate,
          costRate: sku.costRate,
          zomatoRate: sku.zomatoRate,
          blinkitRate: sku.blinkitRate,
          swiggyRate: sku.swiggyRate,
          previousAvgRate: sku.appsAvg,
          sourceType: "BENCHMARK",
          lastSyncedLabel: "Market benchmark • Tap Edit",
          updatedAt: serverTimestamp()
        });
        batch.set(doc(collection(db, "users", uid, "rateHistory")), {
          userId: uid,
          itemId: item.id,
          itemName: item.name,
          storeRate: sku.storeRate,
          zomatoRate: sku.zomatoRate,
          blinkitRate: sku.blinkitRate,
          swiggyRate: sku.swiggyRate,
          marketAvgRate: sku.appsAvg,
          recordedAtMillis: nowMillis,
          createdAt: serverTimestamp()
        });
      });
      await batch.commit();
    }
    showToast(`Loaded market rates for ${targets.length} items.`);
  } catch (err) {
    showToast(err.message || "Failed to load market rates.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

$("fill-missing-rates-btn").onclick = () => fillMissingBenchmarkRates(null);
const compareFillBtn = $("compare-fill-btn");
if (compareFillBtn) compareFillBtn.onclick = () => fillMissingBenchmarkRates(null);

$("header-add-sku-btn").onclick = () => openSkuModal(null, null);
$("add-all-catalog-btn").onclick = addAllCatalogSkus;
$("home-cat-add-all-btn").onclick = addAllCatalogSkus;
$("home-cat-new-item-btn").onclick = () => openSkuModal(null, null);
$("home-compare-shortcut").onclick = () => switchTab("compare");
$("kpi-alerts-card").onclick = () => switchTab("alerts");

function clearHomeSelection() {
  state.searchQuery = "";
  state.selectedHomeCategory = null;
  $("search-input").value = "";
  $("clear-search-btn").classList.add("hidden");
  renderDashboard();
  updateBackButton();
}

$("home-cat-back-btn").onclick = clearHomeSelection;

$("header-sync-btn").onclick = () => {
  if (configuredFeedCount(state.profile) > 0) {
    syncConfiguredFeeds();
  } else {
    switchTab("store");
  }
};

$("brand-home-btn").onclick = () => switchTab("dashboard");

$("header-back-btn").onclick = () => {
  if (state.activeTab === "dashboard" && (state.searchQuery || state.selectedHomeCategory)) {
    clearHomeSelection();
  } else if (state.tabHistory.length > 0) {
    const prev = state.tabHistory.pop();
    switchTab(prev, false);
  } else if (state.activeTab !== "dashboard") {
    switchTab("dashboard", false);
  }
};

$("search-input").oninput = (e) => {
  state.searchQuery = e.target.value;
  $("clear-search-btn").classList.toggle("hidden", !state.searchQuery);
  renderDashboard();
  updateBackButton();
};

$("clear-search-btn").onclick = () => {
  state.searchQuery = "";
  $("search-input").value = "";
  $("clear-search-btn").classList.add("hidden");
  renderDashboard();
  updateBackButton();
};

$("reset-filters-btn").onclick = clearHomeSelection;

$("sku-modal-close").onclick = closeSkuModal;
$("sku-cancel-btn").onclick = closeSkuModal;

$("sku-form").onsubmit = async (e) => {
  e.preventDefault();
  const uid = state.user?.uid;
  if (!uid) return;

  const name = $("sku-name").value.trim();
  const category = $("sku-category").value;
  const unit = $("sku-unit").value.trim();
  const storeRate = Number($("sku-store-rate").value || 0);
  const costRate = Number($("sku-cost-rate").value || 0);
  const zomatoRate = Number($("sku-zomato-rate").value || 0);
  const blinkitRate = Number($("sku-blinkit-rate").value || 0);
  const swiggyRate = Number($("sku-swiggy-rate").value || 0);
  const alertThresholdPct = Number($("sku-threshold").value || 5);
  const alertsEnabled = $("sku-alerts-enabled").checked;

  const errEl = $("sku-form-error");
  if (!name || !unit) {
    errEl.textContent = "Item name and pack/unit are required.";
    errEl.classList.remove("hidden");
    return;
  }

  const active = [zomatoRate, blinkitRate, swiggyRate].filter((x) => x > 0);
  const mktAvg = active.length ? active.reduce((a, b) => a + b, 0) / active.length : storeRate;

  try {
    const batch = writeBatch(db);
    const itemsCol = collection(db, "users", uid, "groceryItems");
    const existing = state.editingItem;
    const itemRef = existing ? doc(itemsCol, existing.id) : doc(itemsCol);

    if (!existing) {
      batch.set(itemRef, {
        userId: uid,
        name,
        category,
        unit,
        storeRate,
        costRate,
        zomatoRate,
        blinkitRate,
        swiggyRate,
        previousAvgRate: mktAvg,
        alertThresholdPct,
        alertsEnabled,
        sourceType: "MANUAL",
        lastSyncedLabel: "Updated manually",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      const prevAvg = marketAvg(existing) || mktAvg;
      batch.update(itemRef, {
        name,
        category,
        unit,
        storeRate,
        costRate,
        zomatoRate,
        blinkitRate,
        swiggyRate,
        previousAvgRate: prevAvg,
        alertThresholdPct,
        alertsEnabled,
        sourceType: "MANUAL",
        lastSyncedLabel: "Updated manually",
        updatedAt: serverTimestamp()
      });

      if (alertsEnabled && (state.profile?.autoNotifyEnabled ?? true) && prevAvg > 0 && mktAvg > 0) {
        const pct = ((mktAvg - prevAvg) / prevAvg) * 100;
        if (Math.abs(pct) >= alertThresholdPct) {
          const alertRef = doc(collection(db, "users", uid, "priceAlerts"));
          batch.set(alertRef, {
            userId: uid,
            itemId: itemRef.id,
            itemName: name,
            platform: "Market Avg",
            previousRate: prevAvg,
            newRate: mktAvg,
            changePct: pct,
            summary: `Market Avg rate ${pct >= 0 ? "increased" : "dropped"} by ${formatDeltaPct(pct)} (₹${Math.round(prevAvg)} → ₹${Math.round(mktAvg)})`,
            acknowledged: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      }
    }

    const histRef = doc(collection(db, "users", uid, "rateHistory"));
    batch.set(histRef, {
      userId: uid,
      itemId: itemRef.id,
      itemName: name,
      storeRate,
      zomatoRate,
      blinkitRate,
      swiggyRate,
      marketAvgRate: mktAvg,
      recordedAtMillis: Date.now(),
      createdAt: serverTimestamp()
    });

    await batch.commit();
    closeSkuModal();
    showToast(existing ? "Grocery SKU updated." : "Grocery SKU added.");
  } catch (err) {
    errEl.textContent = err.message || "Failed to save SKU.";
    errEl.classList.remove("hidden");
  }
};

$("sku-delete-btn").onclick = async () => {
  if (!state.editingItem || !state.user) return;
  await deleteDoc(doc(db, "users", state.user.uid, "groceryItems", state.editingItem.id));
  closeSkuModal();
  showToast("Grocery SKU deleted.");
};

$("save-settings-btn").onclick = async () => {
  if (!state.user) return;
  const storeName = $("set-store-name").value.trim();
  const ownerName = $("set-owner-name").value.trim();
  const margin = Number($("set-margin").value);
  const threshold = Number($("set-threshold").value);
  const errEl = $("settings-error");
  errEl.classList.add("hidden");

  if (!storeName || !ownerName) {
    errEl.textContent = "Store name and owner name are required.";
    errEl.classList.remove("hidden");
    return;
  }

  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      storeName,
      ownerName,
      city: $("set-city").value.trim(),
      pincode: $("set-pincode").value.trim(),
      defaultMarginPct: margin,
      defaultAlertThresholdPct: threshold,
      autoNotifyEnabled: $("set-auto-notify").checked,
      zomatoFeedUrl: $("set-zomato-url").value.trim(),
      blinkitFeedUrl: $("set-blinkit-url").value.trim(),
      swiggyFeedUrl: $("set-swiggy-url").value.trim(),
      feedApiKey: $("set-api-key").value.trim(),
      updatedAt: serverTimestamp()
    });
    showToast("Store settings saved.");
  } catch (err) {
    errEl.textContent = err.message || "Unable to save store settings.";
    errEl.classList.remove("hidden");
  }
};

async function syncConfiguredFeeds() {
  if (!state.profile || !state.user) return;
  const urls = [
    ["zomatoRate", state.profile.zomatoFeedUrl],
    ["blinkitRate", state.profile.blinkitFeedUrl],
    ["swiggyRate", state.profile.swiggyFeedUrl]
  ].filter(([, url]) => typeof url === "string" && url.trim().length > 0);

  if (urls.length === 0) {
    showToast("Add at least one platform JSON feed URL in Store & APIs.");
    return;
  }

  try {
    const headers = state.profile.feedApiKey
      ? { Authorization: `Bearer ${state.profile.feedApiKey}` }
      : {};
    const merged = new Map();

    for (const [field, url] of urls) {
      const resp = await fetch(url.trim(), { headers });
      if (!resp.ok) throw new Error(`Feed HTTP ${resp.status} from ${url}`);
      const json = await resp.json();
      const rows = Array.isArray(json.items) ? json.items : Array.isArray(json) ? json : [];
      rows.forEach((row) => {
        const key = String(row.name || "").trim().toLowerCase();
        if (!key) return;
        const cur = merged.get(key) || {
          name: String(row.name).trim(),
          unit: row.unit || "1 unit",
          category: row.category || "Other"
        };
        cur[field] = Number(row.rate ?? row.price ?? row[field] ?? 0);
        merged.set(key, cur);
      });
    }

    if (merged.size === 0) {
      showToast("Feed responded with 0 grocery items.");
      return;
    }

    const batch = writeBatch(db);
    const byName = new Map(state.items.map((i) => [i.name.trim().toLowerCase(), i]));
    const uid = state.user.uid;
    const margin = state.profile.defaultMarginPct ?? 12;

    Array.from(merged.values()).slice(0, 60).forEach((q) => {
      const existing = byName.get(q.name.toLowerCase());
      const z = q.zomatoRate ?? existing?.zomatoRate ?? 0;
      const b = q.blinkitRate ?? existing?.blinkitRate ?? 0;
      const s = q.swiggyRate ?? existing?.swiggyRate ?? 0;
      const active = [z, b, s].filter((x) => x > 0);
      const avg = active.length ? active.reduce((a, c) => a + c, 0) / active.length : existing?.storeRate || 0;
      const itemRef = existing
        ? doc(db, "users", uid, "groceryItems", existing.id)
        : doc(collection(db, "users", uid, "groceryItems"));

      if (existing) {
        batch.update(itemRef, {
          zomatoRate: z,
          blinkitRate: b,
          swiggyRate: s,
          previousAvgRate: marketAvg(existing) || avg,
          sourceType: "FEED_API",
          lastSyncedLabel: "Synced from API feed",
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(itemRef, {
          userId: uid,
          name: q.name,
          category: q.category,
          unit: q.unit,
          storeRate: Math.round(avg * (1 + margin / 100) * 100) / 100,
          costRate: avg,
          zomatoRate: z,
          blinkitRate: b,
          swiggyRate: s,
          previousAvgRate: avg,
          alertThresholdPct: state.profile.defaultAlertThresholdPct ?? 5,
          alertsEnabled: true,
          sourceType: "FEED_API",
          lastSyncedLabel: "Imported from API feed",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      batch.set(doc(collection(db, "users", uid, "rateHistory")), {
        userId: uid,
        itemId: itemRef.id,
        itemName: q.name,
        storeRate: existing?.storeRate || avg * (1 + margin / 100),
        zomatoRate: z,
        blinkitRate: b,
        swiggyRate: s,
        marketAvgRate: avg,
        recordedAtMillis: Date.now(),
        createdAt: serverTimestamp()
      });
    });

    await batch.commit();
    showToast(`Synced ${merged.size} SKU(s) from platform feeds.`);
  } catch (err) {
    showToast(`Sync failed: ${err.message}`);
  }
}

$("sync-settings-btn").onclick = syncConfiguredFeeds;

$("mark-all-read-btn").onclick = async () => {
  if (!state.user) return;
  const unread = state.alerts.filter((a) => !a.acknowledged);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.forEach((a) => {
    batch.update(doc(db, "users", state.user.uid, "priceAlerts", a.id), {
      acknowledged: true,
      updatedAt: serverTimestamp()
    });
  });
  await batch.commit();
  showToast("All alerts marked as read.");
};

$("enable-browser-notif-btn").onclick = async () => {
  if ("Notification" in window) {
    await Notification.requestPermission();
    renderAlerts();
  }
};

document.querySelectorAll("#window-chips .chip").forEach((btn) => {
  btn.onclick = () => {
    state.trendWindow = btn.dataset.window;
    document.querySelectorAll("#window-chips .chip").forEach((c) => c.classList.toggle("active", c === btn));
    renderAnalytics();
  };
});

document.querySelectorAll(".series-chip").forEach((btn) => {
  btn.onclick = () => {
    const k = btn.dataset.series;
    state.seriesVisibility[k] = !state.seriesVisibility[k];
    btn.classList.toggle("active", state.seriesVisibility[k]);
    renderAnalytics();
  };
});

function updateScrollTopBtn() {
  const y = window.scrollY || document.documentElement.scrollTop || 0;
  $("scroll-top-btn").classList.toggle("hidden", y < 220);
}

window.addEventListener("scroll", updateScrollTopBtn, { passive: true });

// Horizontal mouse-wheel only for trackpad X swipes or Shift+wheel; plain vertical wheel always scrolls the page
document.addEventListener(
  "wheel",
  (ev) => {
    if (ev.ctrlKey) return;
    const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement;
    if (!targetEl) return;

    const hTarget = targetEl.closest(".table-scroll, .chips-row, .mobile-tab-strip");
    if (hTarget && hTarget.scrollWidth > hTarget.clientWidth) {
      const isHorizontalGesture =
        Math.abs(ev.deltaX) > Math.abs(ev.deltaY) || (ev.shiftKey && ev.deltaY !== 0);
      if (isHorizontalGesture) {
        const delta = ev.deltaX !== 0 ? ev.deltaX : ev.deltaY;
        if (delta !== 0) {
          hTarget.scrollLeft += delta;
          ev.preventDefault();
        }
      }
    }
  },
  { passive: false }
);

$("scroll-top-btn").onclick = () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
};

onAuthStateChanged(auth, async (user) => {
  state.user = user;
  if (user) {
    saveGoogleAccount(user);
    renderQuickSignInUI();
    $("auth-view").classList.add("hidden");
    $("app-view").classList.remove("hidden");
    try {
      await ensureStoreProfile(user);
      subscribeUserData(user.uid);
    } catch (err) {
      showToast(err.message || "Error loading store profile.");
    }
  } else {
    clearSubscriptions();
    renderQuickSignInUI();
    $("app-view").classList.add("hidden");
    $("auth-view").classList.remove("hidden");
  }
});
