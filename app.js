(() => {
  "use strict";

  const STORAGE_KEYS = {
    restaurants: "office_lunch_restaurants_v1",
    history: "office_lunch_history_v1",
    prefs: "office_lunch_prefs_v1",
  };

  const CATEGORIES = ["全部", "飯麵主食", "日韓料理", "健康輕食", "異國風味", "鍋物湯品", "速食輕餐"];

  const CATEGORY_EMOJI = {
    飯麵主食: "🍱",
    日韓料理: "🍣",
    健康輕食: "🥗",
    異國風味: "🍛",
    鍋物湯品: "🍲",
    速食輕餐: "🍔",
  };

  // Every { bg, fg } pair exceeds WCAG AA (>= 6.0:1 contrast) and alternates dark/light luminance
  const WHEEL_SLICES = [
    { bg: "#B8351E", fg: "#FFFFFF" }, // 深朱紅 (6.0:1)
    { bg: "#FBE3B5", fg: "#1E1712" }, // 暖杏奶油 (13.4:1)
    { bg: "#216347", fg: "#FFFFFF" }, // 深抹茶 (7.1:1)
    { bg: "#F4C28E", fg: "#1E1712" }, // 烤布蕾橘 (10.6:1)
    { bg: "#2B5B7C", fg: "#FFFFFF" }, // 靛青瓷 (7.3:1)
    { bg: "#E9D9B8", fg: "#1E1712" }, // 玄米茶 (12.2:1)
    { bg: "#7C3F2C", fg: "#FFFFFF" }, // 焙茶棕 (8.5:1)
    { bg: "#D7EAD9", fg: "#1E1712" }, // 淺青瓷 (13.5:1)
  ];

  const LUNCH_FORTUNES = [
    { stamp: "上上籤", text: "大吉 · 今日宜加一顆滷蛋或荷包蛋 🥚" },
    { stamp: "食神籤", text: "大吉 · 吃飽剛好，下午開會不打瞌睡 ⚡" },
    { stamp: "滿福籤", text: "中吉 · 飯後適合揪團來杯微糖去冰 🧋" },
    { stamp: "幸運籤", text: "大吉 · 今天排隊不會排太久，安心出發 🚶" },
    { stamp: "招財籤", text: "中吉 · 吃這家今天寫程式／做報告特別順 💻" },
    { stamp: "飽足籤", text: "小吉 · 記得多夾點青菜均衡一下 🥬" },
    { stamp: "神選籤", text: "上吉 · 全辦公室都會點頭的完美決定 👏" },
  ];

  const DEFAULT_RESTAURANTS = [
    { id: "r1", name: "排骨雞腿便當", category: "飯麵主食", price: "$", note: "經典不敗，快速飽足", emoji: "🍱", enabled: true },
    { id: "r2", name: "紅燒牛肉麵", category: "飯麵主食", price: "$$", note: "加酸菜最對味", emoji: "🍜", enabled: true },
    { id: "r3", name: "港式燒臘三寶飯", category: "飯麵主食", price: "$", note: "油雞叉燒配蔥油", emoji: "🍗", enabled: true },
    { id: "r4", name: "水餃與酸辣湯", category: "飯麵主食", price: "$", note: "月底救星、銅板美食", emoji: "🥟", enabled: true },
    { id: "r5", name: "日式豚骨拉麵", category: "日韓料理", price: "$$$", note: "犒賞自己一下", emoji: "🍥", enabled: true },
    { id: "r6", name: "壽司與海鮮丼", category: "日韓料理", price: "$$", note: "清爽無負擔", emoji: "🍣", enabled: true },
    { id: "r7", name: "韓式石鍋拌飯", category: "日韓料理", price: "$$", note: "鍋巴香脆微辣開胃", emoji: "🥘", enabled: true },
    { id: "r8", name: "舒肥雞健康餐盒", category: "健康輕食", price: "$$", note: "紫米飯＋滿滿蔬菜", emoji: "🥗", enabled: true },
    { id: "r9", name: "夏威夷拌飯 Poke", category: "健康輕食", price: "$$", note: "自選配料超清爽", emoji: "🥑", enabled: true },
    { id: "r10", name: "日式濃厚咖哩飯", category: "異國風味", price: "$$", note: "歐姆蛋配炸豬排", emoji: "🍛", enabled: true },
    { id: "r11", name: "泰式打拋豬飯", category: "異國風味", price: "$$", note: "酸辣下飯、附泰奶更讚", emoji: "🌶️", enabled: true },
    { id: "r12", name: "義大利麵與燉飯", category: "異國風味", price: "$$", note: "適合同事聚餐聊天", emoji: "🍝", enabled: true },
    { id: "r13", name: "個人小火鍋", category: "鍋物湯品", price: "$$", note: "冷氣房吃鍋最爽快", emoji: "🍲", enabled: true },
    { id: "r14", name: "美式漢堡速食", category: "速食輕餐", price: "$$", note: "薯條加大的快樂", emoji: "🍔", enabled: true },
  ];

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery.matches);
  }

  // State
  const state = {
    restaurants: [],
    history: [],
    mode: "wheel", // "wheel" | "lots"
    filterCategory: "全部",
    filterPrice: "all",
    avoidRecent: false,
    soundEnabled: true,
    isDrawing: false,
    wheelRotation: 0,
    currentResult: null,
    currentFortune: null,
    resultConfirmed: false,
  };

  // DOM References
  const dom = {
    srAnnouncer: document.getElementById("sr-announcer"),
    todayLabel: document.getElementById("today-label"),
    soundToggle: document.getElementById("sound-toggle"),
    soundIcon: document.getElementById("sound-icon"),
    soundLabel: document.getElementById("sound-label"),
    shareBtn: document.getElementById("share-btn"),

    tabWheel: document.getElementById("tab-wheel"),
    tabLots: document.getElementById("tab-lots"),
    modeWheelPanel: document.getElementById("mode-wheel-panel"),
    modeLotsPanel: document.getElementById("mode-lots-panel"),

    activeCount: document.getElementById("active-count"),
    categoryFilters: document.getElementById("category-filters"),
    priceFilters: document.getElementById("price-filters"),
    avoidRecentToggle: document.getElementById("avoid-recent-toggle"),

    wheelCanvas: document.getElementById("wheel-canvas"),
    wheelPointer: document.getElementById("wheel-pointer"),
    wheelCenterBtn: document.getElementById("wheel-center-btn"),

    lotsCylinder: document.getElementById("lots-cylinder"),
    winningStick: document.getElementById("winning-stick"),
    stickNamePreview: document.getElementById("stick-name-preview"),
    lotsHint: document.getElementById("lots-hint"),

    primaryDrawBtn: document.getElementById("primary-draw-btn"),
    drawBtnEmoji: document.getElementById("draw-btn-emoji"),
    drawBtnText: document.getElementById("draw-btn-text"),

    resultCard: document.getElementById("result-card"),
    resultPlaceholder: document.getElementById("result-placeholder"),
    resultContent: document.getElementById("result-content"),
    resultFortune: document.getElementById("result-fortune"),
    resultMeta: document.getElementById("result-meta"),
    resultEmoji: document.getElementById("result-emoji"),
    resultName: document.getElementById("result-name"),
    resultNote: document.getElementById("result-note"),
    confirmEatBtn: document.getElementById("confirm-eat-btn"),
    rerollExcludeBtn: document.getElementById("reroll-exclude-btn"),

    panelTabMenu: document.getElementById("panel-tab-menu"),
    panelTabHistory: document.getElementById("panel-tab-history"),
    panelMenu: document.getElementById("panel-menu"),
    panelHistory: document.getElementById("panel-history"),
    totalCountBadge: document.getElementById("total-count-badge"),
    historyCountBadge: document.getElementById("history-count-badge"),

    addForm: document.getElementById("add-restaurant-form"),
    inputName: document.getElementById("input-name"),
    inputCategory: document.getElementById("input-category"),
    inputPrice: document.getElementById("input-price"),
    inputNote: document.getElementById("input-note"),

    selectAllBtn: document.getElementById("select-all-btn"),
    deselectAllBtn: document.getElementById("deselect-all-btn"),
    openBulkBtn: document.getElementById("open-bulk-btn"),
    resetDefaultsBtn: document.getElementById("reset-defaults-btn"),
    restaurantList: document.getElementById("restaurant-list"),

    clearHistoryBtn: document.getElementById("clear-history-btn"),
    historyList: document.getElementById("history-list"),

    bulkModal: document.getElementById("bulk-modal"),
    closeBulkModal: document.getElementById("close-bulk-modal"),
    cancelBulkBtn: document.getElementById("cancel-bulk-btn"),
    confirmBulkBtn: document.getElementById("confirm-bulk-btn"),
    bulkTextarea: document.getElementById("bulk-textarea"),
    bulkReplaceCheckbox: document.getElementById("bulk-replace-checkbox"),

    toast: document.getElementById("toast"),
    confettiCanvas: document.getElementById("confetti-canvas"),
  };

  // Screen reader announcement helper
  function announce(message) {
    if (!dom.srAnnouncer) return;
    dom.srAnnouncer.textContent = "";
    requestAnimationFrame(() => {
      dom.srAnnouncer.textContent = message;
    });
  }

  // Audio synthesizer (Web Audio API)
  const audio = {
    ctx: null,
    ensureContext() {
      if (!state.soundEnabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playTick(pitch = 680) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    },
    playWin() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      });
    },
  };

  // Confetti controller (skipped automatically when prefers-reduced-motion is active)
  const confetti = {
    particles: [],
    rafId: null,
    burst() {
      if (prefersReducedMotion()) return;
      const canvas = dom.confettiCanvas;
      const ctx = canvas.getContext("2d");
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const colors = ["#C23B22", "#E6A82E", "#256B4B", "#2B5B7C", "#F4C28E", "#1E1712"];
      const cx = window.innerWidth * 0.3;
      const cy = window.innerHeight * 0.45;

      for (let i = 0; i < 60; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 8.5;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 110,
          y: cy + (Math.random() - 0.5) * 60,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4,
          size: 6 + Math.random() * 6,
          color: colors[i % colors.length],
          rotation: Math.random() * 360,
          vRot: (Math.random() - 0.5) * 12,
          life: 1,
        });
      }

      if (!this.rafId) this.loop();
    },
    loop() {
      const canvas = dom.confettiCanvas;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      this.particles = this.particles.filter((p) => p.life > 0.02);
      for (const p of this.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.life -= 0.015;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }

      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(() => this.loop());
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        this.rafId = null;
      }
    },
  };

  // Helpers
  function uid() {
    return "r_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function inferEmoji(name, category) {
    const rules = [
      [/拉麵|烏龍麵|牛肉麵|乾麵|陽春麵|涼麵|麵/, "🍜"],
      [/義大利麵|義麵/, "🍝"],
      [/壽司|生魚片|丼/, "🍣"],
      [/咖哩/, "🍛"],
      [/火鍋|小火鍋|麻辣|臭臭鍋|鍋/, "🍲"],
      [/水餃|鍋貼|煎餃|八方/, "🥟"],
      [/漢堡|麥當勞|摩斯|肯德基|炸雞|速食/, "🍔"],
      [/披薩|pizza/i, "🍕"],
      [/沙拉|健康|輕食|sub|波奇|poke/i, "🥗"],
      [/便當|排骨|雞腿|自助餐|燒臘|滷肉飯|控肉飯|飯/, "🍱"],
      [/泰式|越南|河粉|打拋/, "🌶️"],
      [/韓式|泡菜|石鍋|豆腐鍋/, "🥘"],
      [/早午餐|吐司|三明治|貝果|蛋餅/, "🥪"],
      [/粥|湯/, "🥣"],
    ];
    for (const [regex, emoji] of rules) {
      if (regex.test(name)) return emoji;
    }
    return CATEGORY_EMOJI[category] || "🍽️";
  }

  function inferCategory(name) {
    if (/壽司|拉麵|烏龍|丼|大戶屋|韓式|石鍋|泡菜|居酒屋/.test(name)) return "日韓料理";
    if (/沙拉|健康|輕食|波奇|poke|subway|蔬食/i.test(name)) return "健康輕食";
    if (/咖哩|泰式|義麵|義大利|越南|河粉|美式|墨西哥|印度/.test(name)) return "異國風味";
    if (/鍋|麻辣燙|滷味|湯/.test(name)) return "鍋物湯品";
    if (/漢堡|麥當勞|摩斯|肯德基|披薩|炸雞|三明治|早午餐|吐司/.test(name)) return "速食輕餐";
    return "飯麵主食";
  }

  let toastTimer = null;
  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove("is-visible");
    }, 2600);
  }

  function getRecentNames(limit = 3) {
    return new Set(state.history.slice(0, limit).map((item) => item.name));
  }

  function getCandidatePool() {
    const recentNames = state.avoidRecent ? getRecentNames(3) : new Set();
    return state.restaurants.filter((item) => {
      if (!item.enabled) return false;
      if (state.filterCategory !== "全部" && item.category !== state.filterCategory) return false;
      if (state.filterPrice !== "all" && item.price !== state.filterPrice) return false;
      if (state.avoidRecent && recentNames.has(item.name)) return false;
      return true;
    });
  }

  function formatDateBadge() {
    const now = new Date();
    const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const w = weekdays[now.getDay()];
    dom.todayLabel.textContent = `${m}月${d}日（週${w}）午餐時段`;
  }

  function formatTimeAgo(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    const now = new Date();
    const isToday =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    if (isToday) return `今天 ${hh}:${mm}`;
    return `${date.getMonth() + 1}/${date.getDate()} ${hh}:${mm}`;
  }

  // Persistence & Share Link
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.restaurants, JSON.stringify(state.restaurants));
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history));
      localStorage.setItem(
        STORAGE_KEYS.prefs,
        JSON.stringify({
          soundEnabled: state.soundEnabled,
          avoidRecent: state.avoidRecent,
          mode: state.mode,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function encodeShareList(list) {
    const compact = list.map((r) => [r.name, r.category, r.price, r.note || "", r.enabled ? 1 : 0]);
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeShareList(encoded) {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const compact = JSON.parse(json);
    if (!Array.isArray(compact) || compact.length === 0) return null;
    return compact
      .filter((entry) => Array.isArray(entry) && typeof entry[0] === "string" && entry[0].trim())
      .map((entry) => {
        const name = entry[0].trim().slice(0, 30);
        const category = CATEGORIES.includes(entry[1]) && entry[1] !== "全部" ? entry[1] : inferCategory(name);
        const price = ["$", "$$", "$$$"].includes(entry[2]) ? entry[2] : "$$";
        const note = typeof entry[3] === "string" ? entry[3].slice(0, 40) : "";
        const enabled = entry[4] !== 0;
        return { id: uid(), name, category, price, note, emoji: inferEmoji(name, category), enabled };
      });
  }

  function loadState() {
    if (window.location.hash.startsWith("#list=")) {
      try {
        const encoded = window.location.hash.slice(6);
        const imported = decodeShareList(encoded);
        if (imported && imported.length > 0) {
          state.restaurants = imported;
          saveState();
          history.replaceState(null, "", window.location.pathname + window.location.search);
          setTimeout(() => showToast(`已載入同事分享的 ${imported.length} 家午餐名單！`), 300);
        }
      } catch {
        // Fallback
      }
    }

    if (state.restaurants.length === 0) {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.restaurants);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            state.restaurants = parsed;
          }
        }
      } catch {
        // Ignore
      }
    }

    if (state.restaurants.length === 0) {
      state.restaurants = DEFAULT_RESTAURANTS.map((item) => ({ ...item }));
    }

    try {
      const rawHistory = localStorage.getItem(STORAGE_KEYS.history);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) state.history = parsed;
      }
    } catch {
      // Ignore
    }

    try {
      const rawPrefs = localStorage.getItem(STORAGE_KEYS.prefs);
      if (rawPrefs) {
        const prefs = JSON.parse(rawPrefs);
        if (typeof prefs.soundEnabled === "boolean") state.soundEnabled = prefs.soundEnabled;
        if (typeof prefs.avoidRecent === "boolean") state.avoidRecent = prefs.avoidRecent;
        if (prefs.mode === "wheel" || prefs.mode === "lots") state.mode = prefs.mode;
      }
    } catch {
      // Ignore
    }
  }

  // Rendering: Category Filter Chips
  function renderCategoryFilters() {
    dom.categoryFilters.innerHTML = "";
    CATEGORIES.forEach((cat) => {
      const isSelected = state.filterCategory === cat;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (isSelected ? " is-active" : "");
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        if (state.isDrawing) return;
        state.filterCategory = cat;
        renderAll();
        announce(`分類已切換為${cat}，符合條件共 ${getCandidatePool().length} 家餐廳`);
      });
      dom.categoryFilters.appendChild(btn);
    });
  }

  // Rendering: Wheel Canvas (High-contrast accessible slices)
  function drawWheel() {
    const canvas = dom.wheelCanvas;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const displaySize = canvas.clientWidth || 350;
    const targetPx = Math.round(displaySize * dpr);

    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const size = displaySize;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 4;

    ctx.clearRect(0, 0, size, size);

    const pool = getCandidatePool();
    canvas.setAttribute(
      "aria-label",
      pool.length > 0
        ? `午餐轉盤，目前共有 ${pool.length} 家候選餐廳`
        : "午餐轉盤，目前沒有符合條件的餐廳"
    );

    if (pool.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#F3EAE0";
      ctx.fill();
      ctx.strokeStyle = "#76695D";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#1E1712";
      ctx.font = `700 ${Math.max(14, size * 0.044)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("目前沒有符合條件的餐廳", cx, cy - 12);
      ctx.fillStyle = "#4A4037";
      ctx.font = `600 ${Math.max(12, size * 0.036)}px "Noto Sans TC", sans-serif`;
      ctx.fillText("請調整篩選或勾選右側名單", cx, cy + 16);
      return;
    }

    const TWO_PI = Math.PI * 2;
    const sliceAngle = TWO_PI / pool.length;
    const outerSafeMargin = 24; // Keeps labels completely clear of outer pegs and 12-o'clock pointer
    const innerSafeRadius = Math.max(46, size * 0.145); // Keeps labels clear of center "開抽!" button
    const maxTextWidth = Math.max(46, radius - outerSafeMargin - innerSafeRadius);
    const labelCenterRadius = innerSafeRadius + maxTextWidth * 0.52;

    function fitLabelToWidth(text, maxWidth) {
      if (ctx.measureText(text).width <= maxWidth) return text;
      const chars = Array.from(text);
      while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > maxWidth) {
        chars.pop();
      }
      return chars.join("") + "…";
    }

    pool.forEach((item, i) => {
      const start = state.wheelRotation + i * sliceAngle;
      const end = start + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();

      let colorIdx = i % WHEEL_SLICES.length;
      // Avoid last slice matching first slice when odd count wraps around
      if (i === pool.length - 1 && pool.length > 1 && colorIdx === 0) {
        colorIdx = 3;
      }
      const sliceStyle = WHEEL_SLICES[colorIdx];
      ctx.fillStyle = sliceStyle.bg;
      ctx.fill();

      ctx.strokeStyle = "#1E1712";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label with guaranteed high-contrast foreground color and upright orientation
      const midAngle = start + sliceAngle / 2;
      const normAngle = ((midAngle % TWO_PI) + TWO_PI) % TWO_PI;
      const isLeftHalf = normAngle > Math.PI / 2 && normAngle < Math.PI * 1.5;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(isLeftHalf ? midAngle + Math.PI : midAngle);

      const baseFontSize = pool.length > 12 ? 12 : pool.length > 6 ? 13 : 13.5;
      ctx.fillStyle = sliceStyle.fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const tx = isLeftHalf ? -labelCenterRadius : labelCenterRadius;
      if (pool.length <= 6) {
        // Large wedges: stack emoji above full restaurant name, auto-scaling font down to 11.5px before truncating
        ctx.font = `700 20px "Noto Sans TC", sans-serif`;
        ctx.fillText(item.emoji || "🍽️", tx, -12);
        let sizePx = baseFontSize;
        ctx.font = `700 ${sizePx}px "Noto Sans TC", sans-serif`;
        while (sizePx > 11.5 && ctx.measureText(item.name).width > maxTextWidth) {
          sizePx -= 0.5;
          ctx.font = `700 ${sizePx}px "Noto Sans TC", sans-serif`;
        }
        ctx.fillText(fitLabelToWidth(item.name, maxTextWidth), tx, 11);
      } else {
        ctx.font = `700 ${baseFontSize}px "Noto Sans TC", sans-serif`;
        const withEmoji = `${item.emoji} ${item.name}`;
        const rawLabel =
          pool.length <= 10 && ctx.measureText(withEmoji).width <= maxTextWidth ? withEmoji : item.name;
        const label = fitLabelToWidth(rawLabel, maxTextWidth);
        ctx.fillText(label, tx, 0);
      }
      ctx.restore();
    });

    // Outer peg dots
    pool.forEach((_, i) => {
      const angle = state.wheelRotation + i * sliceAngle;
      const px = cx + Math.cos(angle) * (radius - 7);
      const py = cy + Math.sin(angle) * (radius - 7);
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#FFF8EA";
      ctx.fill();
      ctx.strokeStyle = "#1E1712";
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });
  }

  // Rendering: Restaurant List
  function renderRestaurantList() {
    const poolIds = new Set(getCandidatePool().map((i) => i.id));
    const recentNames = getRecentNames(3);

    dom.totalCountBadge.textContent = String(state.restaurants.length);
    dom.restaurantList.innerHTML = "";

    if (state.restaurants.length === 0) {
      dom.restaurantList.innerHTML = `<li class="empty-state">名單是空的，趕快新增幾家公司附近的愛店吧！</li>`;
      return;
    }

    state.restaurants.forEach((item) => {
      const li = document.createElement("li");
      const inPool = poolIds.has(item.id);
      li.className = "restaurant-item";
      if (!item.enabled) li.classList.add("is-disabled");
      else if (!inPool) li.classList.add("is-filtered-out");

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "item-checkbox";
      checkbox.checked = item.enabled;
      checkbox.setAttribute("aria-label", `納入候選：${item.name}`);
      checkbox.addEventListener("change", () => {
        if (state.isDrawing) {
          checkbox.checked = item.enabled;
          return;
        }
        item.enabled = checkbox.checked;
        saveState();
        renderAll();
        announce(`已${item.enabled ? "啟用" : "暫停"} ${item.name}`);
      });

      const emojiSpan = document.createElement("span");
      emojiSpan.className = "item-emoji";
      emojiSpan.setAttribute("aria-hidden", "true");
      emojiSpan.textContent = item.emoji || "🍽️";

      const info = document.createElement("div");
      info.className = "item-info";

      const nameRow = document.createElement("div");
      nameRow.className = "item-name-row";

      const nameSpan = document.createElement("span");
      nameSpan.className = "item-name";
      nameSpan.textContent = item.name;
      nameRow.appendChild(nameSpan);

      if (recentNames.has(item.name)) {
        const tag = document.createElement("span");
        tag.className = "item-status-tag recent";
        tag.textContent = "近期吃過";
        nameRow.appendChild(tag);
      }

      if (!item.enabled) {
        const tag = document.createElement("span");
        tag.className = "item-status-tag muted";
        tag.textContent = "已暫停";
        nameRow.appendChild(tag);
      } else if (!inPool) {
        const tag = document.createElement("span");
        tag.className = "item-status-tag muted";
        tag.textContent = "篩選外";
        nameRow.appendChild(tag);
      }

      const meta = document.createElement("div");
      meta.className = "item-meta";
      const parts = [item.category, item.price];
      if (item.note) parts.push(item.note);
      meta.textContent = parts.join(" · ");

      info.appendChild(nameRow);
      info.appendChild(meta);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "item-delete-btn";
      delBtn.title = `刪除 ${item.name}`;
      delBtn.setAttribute("aria-label", `刪除餐廳 ${item.name}`);
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        if (state.isDrawing) return;
        state.restaurants = state.restaurants.filter((r) => r.id !== item.id);
        saveState();
        renderAll();
        showToast(`已移除「${item.name}」`);
      });

      li.appendChild(checkbox);
      li.appendChild(emojiSpan);
      li.appendChild(info);
      li.appendChild(delBtn);
      dom.restaurantList.appendChild(li);
    });
  }

  // Rendering: History List
  function renderHistoryList() {
    dom.historyCountBadge.textContent = String(state.history.length);
    dom.historyList.innerHTML = "";

    if (state.history.length === 0) {
      dom.historyList.innerHTML = `<li class="empty-state">還沒有紀錄喔！<br/>抽到喜歡的餐廳後按「就決定吃這個」就會記在這裡。</li>`;
      return;
    }

    state.history.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const emoji = document.createElement("span");
      emoji.className = "item-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = entry.emoji || "🍽️";

      const info = document.createElement("div");
      info.className = "item-info";

      const name = document.createElement("div");
      name.className = "item-name";
      name.textContent = entry.name;

      const meta = document.createElement("div");
      meta.className = "item-meta";
      meta.textContent = `${entry.category} · ${entry.price}`;

      info.appendChild(name);
      info.appendChild(meta);

      const time = document.createElement("span");
      time.className = "history-time";
      time.textContent = formatTimeAgo(entry.at);

      li.appendChild(emoji);
      li.appendChild(info);
      li.appendChild(time);
      dom.historyList.appendChild(li);
    });
  }

  // Rendering: Mode & Controls
  function syncModeUI() {
    const isWheel = state.mode === "wheel";
    dom.tabWheel.classList.toggle("is-active", isWheel);
    dom.tabWheel.setAttribute("aria-selected", String(isWheel));
    dom.tabWheel.tabIndex = isWheel ? 0 : -1;

    dom.tabLots.classList.toggle("is-active", !isWheel);
    dom.tabLots.setAttribute("aria-selected", String(!isWheel));
    dom.tabLots.tabIndex = !isWheel ? 0 : -1;

    dom.modeWheelPanel.classList.toggle("is-hidden", !isWheel);
    dom.modeLotsPanel.classList.toggle("is-hidden", isWheel);

    dom.drawBtnEmoji.textContent = isWheel ? "🎯" : "🎋";
    dom.drawBtnText.textContent = isWheel ? "轉動幸運大轉盤！" : "搖動籤筒求午間靈籤！";
  }

  function syncSoundUI() {
    dom.soundToggle.setAttribute("aria-pressed", String(state.soundEnabled));
    dom.soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";
    dom.soundLabel.textContent = state.soundEnabled ? "音效開" : "靜音中";
  }

  function syncDrawButtons() {
    const pool = getCandidatePool();
    dom.activeCount.textContent = String(pool.length);

    const disabled = state.isDrawing || pool.length === 0;
    dom.primaryDrawBtn.disabled = disabled;
    dom.wheelCenterBtn.disabled = disabled;
    dom.lotsCylinder.disabled = disabled;

    if (pool.length === 0) {
      dom.drawBtnText.textContent = "沒有符合篩選的餐廳";
    } else if (state.isDrawing) {
      dom.drawBtnText.textContent = state.mode === "wheel" ? "轉盤轉動中…" : "搖籤中…";
    } else {
      dom.drawBtnText.textContent = state.mode === "wheel" ? "轉動幸運大轉盤！" : "搖動籤筒求午間靈籤！";
    }
  }

  function renderResultCard() {
    if (!state.currentResult) {
      dom.resultCard.classList.remove("has-result");
      dom.resultCard.classList.add("is-empty");
      dom.resultPlaceholder.classList.remove("is-hidden");
      dom.resultContent.classList.add("is-hidden");
      return;
    }

    const item = state.currentResult;
    const fortune = state.currentFortune || LUNCH_FORTUNES[0];

    dom.resultCard.classList.remove("is-empty");
    dom.resultCard.classList.remove("has-result");
    void dom.resultCard.offsetWidth;
    dom.resultCard.classList.add("has-result");

    dom.resultPlaceholder.classList.add("is-hidden");
    dom.resultContent.classList.remove("is-hidden");

    dom.resultFortune.textContent = fortune.text;
    dom.resultMeta.textContent = `${item.category} · ${item.price}`;
    dom.resultEmoji.textContent = item.emoji || "🍽️";
    dom.resultName.textContent = item.name;
    dom.resultNote.textContent = item.note || "今天就交給命運的安排，出發吃飯吧！";

    if (state.resultConfirmed) {
      dom.confirmEatBtn.textContent = "🎉 已記下今日午餐！";
      dom.confirmEatBtn.disabled = true;
    } else {
      dom.confirmEatBtn.innerHTML = `<span aria-hidden="true">✅</span> 就決定吃這個！`;
      dom.confirmEatBtn.disabled = false;
    }
  }

  function renderAll() {
    renderCategoryFilters();
    syncModeUI();
    syncSoundUI();
    dom.avoidRecentToggle.checked = state.avoidRecent;
    renderRestaurantList();
    renderHistoryList();
    syncDrawButtons();
    drawWheel();
  }

  // Drawing Logic
  function pickRandomFromPool(pool) {
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] % pool.length;
    }
    return Math.floor(Math.random() * pool.length);
  }

  function finishDraw(winner, fortune) {
    state.isDrawing = false;
    state.currentResult = winner;
    state.currentFortune = fortune;
    state.resultConfirmed = false;
    syncDrawButtons();
    renderResultCard();
    audio.playWin();
    confetti.burst();
    announce(`抽籤結果：${winner.name}，分類${winner.category}，預算${winner.price}。${fortune.text}`);
  }

  function triggerPointerBounce() {
    if (prefersReducedMotion()) return;
    dom.wheelPointer.classList.add("is-ticking");
    setTimeout(() => dom.wheelPointer.classList.remove("is-ticking"), 65);
  }

  function startWheelDraw(pool) {
    const winnerIdx = pickRandomFromPool(pool);
    const winner = pool[winnerIdx];
    const fortune = LUNCH_FORTUNES[Math.floor(Math.random() * LUNCH_FORTUNES.length)];

    const TWO_PI = Math.PI * 2;
    const sliceAngle = TWO_PI / pool.length;
    const jitter = (Math.random() - 0.5) * 0.65;
    const targetMod = (((-Math.PI / 2 - (winnerIdx + 0.5 + jitter) * sliceAngle) % TWO_PI) + TWO_PI) % TWO_PI;

    // Respect prefers-reduced-motion: jump smoothly without fast rotation
    if (prefersReducedMotion()) {
      state.wheelRotation = targetMod;
      drawWheel();
      setTimeout(() => finishDraw(winner, fortune), 180);
      return;
    }

    const currentMod = ((state.wheelRotation % TWO_PI) + TWO_PI) % TWO_PI;
    const delta = (targetMod - currentMod + TWO_PI) % TWO_PI;

    const extraSpins = 5 + Math.floor(Math.random() * 3);
    const startRotation = state.wheelRotation;
    const totalDelta = extraSpins * TWO_PI + delta;
    const duration = 4200;
    const startTime = performance.now();

    let lastSliceUnderPointer = -1;

    function animate(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4.2);

      state.wheelRotation = startRotation + totalDelta * eased;
      drawWheel();

      const pointerAngle = (((-Math.PI / 2 - state.wheelRotation) % TWO_PI) + TWO_PI) % TWO_PI;
      const currentSlice = Math.floor(pointerAngle / sliceAngle) % pool.length;
      if (currentSlice !== lastSliceUnderPointer) {
        lastSliceUnderPointer = currentSlice;
        audio.playTick(540 + (1 - t) * 260);
        triggerPointerBounce();
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        state.wheelRotation = state.wheelRotation % TWO_PI;
        drawWheel();
        finishDraw(winner, fortune);
      }
    }

    requestAnimationFrame(animate);
  }

  function startLotsDraw(pool) {
    const winnerIdx = pickRandomFromPool(pool);
    const winner = pool[winnerIdx];
    const fortune = LUNCH_FORTUNES[Math.floor(Math.random() * LUNCH_FORTUNES.length)];

    const revealStick = () => {
      dom.lotsCylinder.classList.remove("is-shaking");
      const stampEl = dom.winningStick.querySelector(".stick-stamp");
      if (stampEl) stampEl.textContent = fortune.stamp;
      dom.stickNamePreview.textContent = winner.name.slice(0, 7);
      dom.winningStick.classList.add("is-revealed");
      dom.lotsHint.textContent = `籤落定音！今天抽到的是「${winner.name}」`;
      finishDraw(winner, fortune);
    };

    dom.winningStick.classList.remove("is-revealed");

    if (prefersReducedMotion()) {
      setTimeout(revealStick, 180);
      return;
    }

    dom.lotsCylinder.classList.add("is-shaking");
    dom.lotsHint.textContent = "喀啦喀啦… 食神正在為你挑選今天的命定午餐！";

    let ticks = 0;
    const tickInterval = setInterval(() => {
      ticks += 1;
      audio.playTick(400 + Math.random() * 240);
      if (ticks >= 10) clearInterval(tickInterval);
    }, 135);

    setTimeout(() => {
      clearInterval(tickInterval);
      revealStick();
    }, 1550);
  }

  function startDraw() {
    if (state.isDrawing) return;
    const pool = getCandidatePool();
    if (pool.length === 0) {
      showToast("目前沒有符合條件的餐廳，請放寬篩選或新增名單！");
      return;
    }

    state.isDrawing = true;
    syncDrawButtons();
    announce("開始抽籤，請稍候");

    if (state.mode === "wheel") {
      startWheelDraw(pool);
    } else {
      startLotsDraw(pool);
    }
  }

  // Accessible keyboard arrow navigation for tablists (WAI-ARIA Tabs Pattern)
  function bindTablistKeyboard(tabs, onSelect) {
    tabs.forEach((tab, idx) => {
      tab.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          onSelect(tabs[nextIdx]);
          tabs[nextIdx].focus();
        }
      });
    });
  }

  // Event Bindings
  function bindEvents() {
    const selectModeTab = (tab) => {
      if (state.isDrawing) return;
      state.mode = tab.dataset.mode;
      dom.winningStick.classList.remove("is-revealed");
      saveState();
      syncModeUI();
      syncDrawButtons();
      if (state.mode === "wheel") {
        requestAnimationFrame(drawWheel);
      }
      announce(`已切換至${state.mode === "wheel" ? "幸運大轉盤" : "辦公室求籤筒"}模式`);
    };

    const modeTabs = [dom.tabWheel, dom.tabLots];
    modeTabs.forEach((tab) => tab.addEventListener("click", () => selectModeTab(tab)));
    bindTablistKeyboard(modeTabs, selectModeTab);

    // Price filter chips
    dom.priceFilters.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (state.isDrawing) return;
        state.filterPrice = chip.dataset.price;
        dom.priceFilters.querySelectorAll(".chip").forEach((c) => {
          const active = c === chip;
          c.classList.toggle("is-active", active);
          c.setAttribute("aria-pressed", String(active));
        });
        renderAll();
        announce(`預算篩選已更新為${chip.textContent}，符合條件共 ${getCandidatePool().length} 家餐廳`);
      });
    });

    // Avoid recent toggle
    dom.avoidRecentToggle.addEventListener("change", () => {
      if (state.isDrawing) return;
      state.avoidRecent = dom.avoidRecentToggle.checked;
      saveState();
      renderAll();
      if (state.avoidRecent && state.history.length === 0) {
        showToast("目前還沒有吃過紀錄，確認午餐後就會自動避開！");
      } else {
        announce(
          `${state.avoidRecent ? "已開啟" : "已關閉"}避開近期吃過，符合條件共 ${getCandidatePool().length} 家餐廳`
        );
      }
    });

    // Draw triggers
    dom.primaryDrawBtn.addEventListener("click", startDraw);
    dom.wheelCenterBtn.addEventListener("click", startDraw);
    dom.lotsCylinder.addEventListener("click", startDraw);

    // Spacebar shortcut
    document.addEventListener("keydown", (e) => {
      if (e.code !== "Space") return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "A") return;
      if (dom.bulkModal.open) return;
      e.preventDefault();
      startDraw();
    });

    // Confirm lunch result
    dom.confirmEatBtn.addEventListener("click", () => {
      if (!state.currentResult || state.resultConfirmed) return;
      const item = state.currentResult;
      state.history.unshift({
        id: uid(),
        name: item.name,
        category: item.category,
        price: item.price,
        emoji: item.emoji,
        at: new Date().toISOString(),
      });
      state.history = state.history.slice(0, 50);
      state.resultConfirmed = true;
      saveState();
      renderResultCard();
      renderAll();
      showToast(`已決定今天吃「${item.name}」，開動啦！🍽️`);
    });

    // Reject & reroll
    dom.rerollExcludeBtn.addEventListener("click", () => {
      if (state.isDrawing || !state.currentResult) return;
      const rejected = state.currentResult;
      const target = state.restaurants.find((r) => r.id === rejected.id);
      const remainingBefore = getCandidatePool().length;

      if (target && remainingBefore > 1) {
        target.enabled = false;
        saveState();
        renderAll();
        showToast(`已暫時略過「${rejected.name}」，再抽一次！`);
        startDraw();
      } else {
        showToast("只剩這一家候選囉，再抽還是它 😆");
      }
    });

    // Sound toggle
    dom.soundToggle.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      saveState();
      syncSoundUI();
      if (state.soundEnabled) audio.playTick(760);
      announce(state.soundEnabled ? "已開啟音效" : "已靜音");
    });

    // Share link
    dom.shareBtn.addEventListener("click", async () => {
      try {
        const encoded = encodeShareList(state.restaurants);
        const shareUrl = `${window.location.origin}${window.location.pathname}#list=${encoded}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          showToast("已複製名單分享連結！貼到同事群組即可同步名單 🔗");
        } else {
          window.prompt("複製以下連結分享給同事：", shareUrl);
        }
      } catch {
        showToast("產生分享連結失敗，請再試一次");
      }
    });

    // Right panel tabs
    const selectSidebarTab = (tab) => {
      const isMenu = tab.dataset.panel === "menu";
      dom.panelTabMenu.classList.toggle("is-active", isMenu);
      dom.panelTabMenu.setAttribute("aria-selected", String(isMenu));
      dom.panelTabMenu.tabIndex = isMenu ? 0 : -1;

      dom.panelTabHistory.classList.toggle("is-active", !isMenu);
      dom.panelTabHistory.setAttribute("aria-selected", String(!isMenu));
      dom.panelTabHistory.tabIndex = !isMenu ? 0 : -1;

      dom.panelMenu.classList.toggle("is-hidden", !isMenu);
      dom.panelHistory.classList.toggle("is-hidden", isMenu);
    };

    const sidebarTabs = [dom.panelTabMenu, dom.panelTabHistory];
    sidebarTabs.forEach((tab) => tab.addEventListener("click", () => selectSidebarTab(tab)));
    bindTablistKeyboard(sidebarTabs, selectSidebarTab);

    // Add single restaurant
    dom.addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = dom.inputName.value.trim();
      if (!name) return;

      const category = dom.inputCategory.value;
      const price = dom.inputPrice.value;
      const note = dom.inputNote.value.trim();

      state.restaurants.unshift({
        id: uid(),
        name,
        category,
        price,
        note,
        emoji: inferEmoji(name, category),
        enabled: true,
      });

      dom.inputName.value = "";
      dom.inputNote.value = "";
      saveState();
      renderAll();
      showToast(`已新增「${name}」到午餐名單！`);
      dom.inputName.focus();
    });

    // Select all / Deselect all
    dom.selectAllBtn.addEventListener("click", () => {
      if (state.isDrawing) return;
      state.restaurants.forEach((r) => (r.enabled = true));
      saveState();
      renderAll();
      announce("已全選所有餐廳");
    });

    dom.deselectAllBtn.addEventListener("click", () => {
      if (state.isDrawing) return;
      state.restaurants.forEach((r) => (r.enabled = false));
      saveState();
      renderAll();
      announce("已取消勾選所有餐廳");
    });

    // Reset defaults
    dom.resetDefaultsBtn.addEventListener("click", () => {
      if (state.isDrawing) return;
      state.restaurants = DEFAULT_RESTAURANTS.map((item) => ({ ...item, id: uid() }));
      state.filterCategory = "全部";
      state.filterPrice = "all";
      dom.priceFilters.querySelectorAll(".chip").forEach((c) => {
        const active = c.dataset.price === "all";
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", String(active));
      });
      saveState();
      renderAll();
      showToast("已恢復預設的 14 家台灣辦公室午餐名單！");
    });

    // Clear history
    dom.clearHistoryBtn.addEventListener("click", () => {
      state.history = [];
      saveState();
      renderAll();
      showToast("已清空吃過紀錄");
    });

    // Bulk import modal with focus restoration
    dom.openBulkBtn.addEventListener("click", () => {
      dom.bulkTextarea.value = "";
      dom.bulkReplaceCheckbox.checked = false;
      dom.bulkModal.showModal();
      dom.bulkTextarea.focus();
    });

    const closeModal = () => {
      dom.bulkModal.close();
      dom.openBulkBtn.focus();
    };
    dom.closeBulkModal.addEventListener("click", closeModal);
    dom.cancelBulkBtn.addEventListener("click", closeModal);
    dom.bulkModal.addEventListener("cancel", () => {
      requestAnimationFrame(() => dom.openBulkBtn.focus());
    });
    dom.bulkModal.addEventListener("click", (e) => {
      if (e.target === dom.bulkModal) closeModal();
    });

    dom.confirmBulkBtn.addEventListener("click", () => {
      const raw = dom.bulkTextarea.value;
      const names = raw
        .split(/[\n,，、]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (names.length === 0) {
        showToast("請至少輸入一家餐廳名稱");
        dom.bulkTextarea.focus();
        return;
      }

      const uniqueNames = [...new Set(names)];
      const newItems = uniqueNames.map((name) => {
        const clean = name.slice(0, 30);
        const category = inferCategory(clean);
        return {
          id: uid(),
          name: clean,
          category,
          price: "$$",
          note: "",
          emoji: inferEmoji(clean, category),
          enabled: true,
        };
      });

      if (dom.bulkReplaceCheckbox.checked) {
        state.restaurants = newItems;
      } else {
        const existingNames = new Set(state.restaurants.map((r) => r.name));
        const toAdd = newItems.filter((item) => !existingNames.has(item.name));
        state.restaurants = [...toAdd, ...state.restaurants];
      }

      saveState();
      renderAll();
      closeModal();
      showToast(`已成功匯入 ${newItems.length} 家餐廳！`);
    });

    // Resize redraw
    window.addEventListener("resize", () => {
      if (state.mode === "wheel") drawWheel();
    });
  }

  // Init
  function init() {
    formatDateBadge();
    loadState();
    bindEvents();
    renderAll();
  }

  init();
})();
