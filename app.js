(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rad = typeof r === "number" ? r : Array.isArray(r) ? r[0] : 0;
      this.beginPath();
      this.moveTo(x + rad, y);
      this.arcTo(x + w, y, x + w, y + h, rad);
      this.arcTo(x + w, y + h, x, y + h, rad);
      this.arcTo(x, y + h, x, y, rad);
      this.arcTo(x, y, x + w, y, rad);
      this.closePath();
      return this;
    };
  }

  // UI Elemente
  const rotatePrompt = document.getElementById("rotate-prompt");
  const coinPill = document.getElementById("coin-pill");
  const coinCountEl = document.getElementById("coin-count");
  const overlay = document.getElementById("overlay");
  const startPanel = document.getElementById("start-panel");
  const gameoverPanel = document.getElementById("gameover-panel");
  const rankPill = document.getElementById("rank-pill");
  const challengeBanner = document.getElementById("challenge-banner");
  const shareChallengeBtn = document.getElementById("share-challenge-btn");
  const openShopStartBtn = document.getElementById("open-shop-start");
  const openShopGoBtn = document.getElementById("open-shop-go");
  const goBadge = document.getElementById("go-badge");
  const goScoreEl = document.getElementById("go-score");
  const goRecordDiffEl = document.getElementById("go-record-diff");
  const journeyFillEl = document.getElementById("journey-fill");
  const statBestEl = document.getElementById("stat-best");
  const statObstaclesEl = document.getElementById("stat-obstacles");
  const statCollectedEl = document.getElementById("stat-collected");
  const statLostEl = document.getElementById("stat-lost");
  const statSecuredEl = document.getElementById("stat-secured");
  const statMilestonesEl = document.getElementById("stat-milestones");
  const friendCodeInput = document.getElementById("friend-code-input");
  const addFriendBtn = document.getElementById("add-friend-btn");
  const exportSaveBtn = document.getElementById("export-save-btn");
  const importSaveBtn = document.getElementById("import-save-btn");

  const shopModal = document.getElementById("shop-modal");
  const shopGrid = document.getElementById("shop-grid");
  const tabBtns = document.querySelectorAll(".tab-btn");

  const leaderboardModal = document.getElementById("leaderboard-modal");
  const leaderboardListEl = document.getElementById("leaderboard-list");

  const settingsModal = document.getElementById("settings-modal");
  const musicVolumeSlider = document.getElementById("music-volume");
  const musicVolLabel = document.getElementById("music-vol-label");
  const sfxVolumeSlider = document.getElementById("sfx-volume");
  const sfxVolLabel = document.getElementById("sfx-vol-label");
  const playerNameInput = document.getElementById("player-name-input");
  const saveNameBtn = document.getElementById("save-name-btn");
  const toastEl = document.getElementById("toast");

  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const iosPwaTip = document.getElementById("ios-pwa-tip");
  const rotateBackBtn = document.getElementById("rotate-back-btn");
  const safariBarHint = document.getElementById("safari-bar-hint");
  const openFriendsTopBtn = document.getElementById("open-friends-top");
  const friendsBadgeEl = document.getElementById("friends-badge");
  const friendsModal = document.getElementById("friends-modal");
  const friendsStatusSub = document.getElementById("friends-status-sub");
  const onlineFriendInput = document.getElementById("online-friend-input");
  const sendFriendReqBtn = document.getElementById("send-friend-req-btn");
  const friendRequestsSection = document.getElementById("friend-requests-section");
  const friendRequestsListEl = document.getElementById("friend-requests-list");
  const friendsListEl = document.getElementById("friends-list");
  const socialPopup = document.getElementById("social-popup");
  const socialPopupText = document.getElementById("social-popup-text");
  const socialPopupActions = document.getElementById("social-popup-actions");
  const spectateBar = document.getElementById("spectate-bar");
  const spectateLabel = document.getElementById("spectate-label");
  const exitSpectateBtn = document.getElementById("exit-spectate-btn");

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

 function safeReadStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {}
  }

  // Zusätzliche Offline-Spiegelung in IndexedDB + Persistenz-Antrag
  const IDB_NAME = "horizon_runner_idb_v1";
  const IDB_STORE = "saves";

  function openSaveDB() {
    return new Promise((resolve) => {
      try {
        if (!window.indexedDB) return resolve(null);
        const req = window.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function writeIDB(key, value) {
    const db = await openSaveDB();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(value, key);
    } catch (_) {}
  }

  async function readIDB(key) {
    const db = await openSaveDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2600);
  }

  // ==========================================
  // 1. PERSISTENTER SPEICHER, BESTENLISTE & SHOP
  // ==========================================
  const SAVE_KEY = "horizon_runner_save_v4";

  const DEFAULT_RIVALS = [
    { name: "Julia",  meters: 484,   isBot: true },
    { name: "Jonas", meters: 1283,  isBot: true },
    { name: "Lukas", meters: 2459,  isBot: true },
    { name: "Phillip",  meters: 4172,  isBot: true },
    { name: "Tim", meters: 8437,  isBot: true },
    { name: "Laura",  meters: 11541, isBot: true }
  ];

  const CHARACTERS = [
    { id: "runner",   name: "Horizont-Läufer", desc: "Athletischer Sprint",      cost: 0,    icon: "🏃" },
    { id: "skater",   name: "Street-Skater",   desc: "Skateboard & Kickflip",    cost: 90,   icon: "🛹" },
    { id: "ninja",    name: "Schatten-Ninja",  desc: "Katana & Luft-Salto",      cost: 160,  icon: "🥷" },
    { id: "cat",      name: "Dach-Katze",      desc: "Eleganter Katzensprung",   cost: 240,  icon: "🐈" },
    { id: "wolf",     name: "Nacht-Wolf",      desc: "Kraftvoller Galopp",       cost: 340,  icon: "🐺" },
    { id: "fox",      name: "Polar-Fuchs",     desc: "Flinker Bogensprung",      cost: 460,  icon: "🦊" },
    { id: "kangaroo", name: "Turbo-Känguru",   desc: "Federnder Box-Hüpfer",     cost: 600,  icon: "🦘" },
    { id: "frog",     name: "Neon-Frosch",     desc: "Kräftiger Sprung-Stoß",    cost: 750,  icon: "🐸" },
    { id: "panda",    name: "Rollen-Panda",    desc: "Kugel-Rolle in der Luft",  cost: 920,  icon: "🐼" },
    { id: "owl",      name: "Nacht-Eule",      desc: "Lautloser Flügelschlag",   cost: 1150, icon: "🦉" },
    { id: "penguin",  name: "Eis-Pinguin",     desc: "Flinker Flügel-Hüpfer",    cost: 1400, icon: "🐧" },
    { id: "samurai",  name: "Ronin-Samurai",   desc: "Strohhut & Klingen-Dash",  cost: 1700, icon: "⚔️" },
    { id: "knight",   name: "Stahl-Ritter",    desc: "Federhelm & Wappenschild", cost: 2050, icon: "🛡️" },
    { id: "wizard",   name: "Sternen-Magier",  desc: "Schwebt mit Kristallstab", cost: 2450, icon: "🧙" },
    { id: "mecha",    name: "Cyber-Unit",      desc: "Schwebender Gleitkern",    cost: 2900, icon: "🤖" },
    { id: "ghost",    name: "Nebel-Geist",     desc: "Schwereloses Gleiten",     cost: 3400, icon: "👻" },
    { id: "astro",    name: "Astronaut",       desc: "Raumanzug & Jetpack",      cost: 4000, icon: "👨‍🚀" },
    { id: "dragon",   name: "Himmels-Drache",  desc: "Schwingen & Feuer-Sprung", cost: 4800, icon: "🐉" },
    { id: "phoenix",  name: "Sonnen-Phönix",   desc: "Brennende Schwingen",      cost: 5800, icon: "🔥" },
    { id: "cosmic",   name: "Galaxie-Titan",   desc: "Umlaufbahn & Sternenkern", cost: 7500, icon: "🌌" }
  ];

  const COLORS = [
    { id: "crimson",  name: "Crimson Classic", desc: "Weiß & Karminrot",      cost: 0,    body: "#ffffff", accent: "#ff5964", visor: "#ff5964", glow: null },
    { id: "sakura",   name: "Sakura Rosa",     desc: "Zartes Blütenrosa",     cost: 80,   body: "#ff8fab", accent: "#ff477e", visor: "#fff0f3", glow: "#ff7096" },
    { id: "ocean",    name: "Tiefsee-Blau",    desc: "Marine & Türkis",       cost: 150,  body: "#0c4a6e", accent: "#38bdf8", visor: "#e0f2fe", glow: "#38bdf8" },
    { id: "cyber",    name: "Cyber Cyan",      desc: "Nachtblau & Neon",      cost: 260,  body: "#0f172a", accent: "#00f5d4", visor: "#00f5d4", glow: "#00f5d4" },
    { id: "solar",    name: "Solaris Gold",    desc: "Gold & Reinweiß",       cost: 420,  body: "#ffd166", accent: "#ffffff", visor: "#1e293b", glow: "#ffd166" },
    { id: "emerald",  name: "Jade Geist",      desc: "Mint & Smaragd",        cost: 650,  body: "#ecfdf5", accent: "#10b981", visor: "#047857", glow: "#34d399" },
    { id: "lava",     name: "Magma-Kern",      desc: "Vulkan & Glutorange",   cost: 950,  body: "#1c1917", accent: "#f97316", visor: "#fde047", glow: "#fb923c" },
    { id: "arctic",   name: "Gletscher-Eis",   desc: "Frostweiß & Kristall",  cost: 1300, body: "#f0f9ff", accent: "#7dd3fc", visor: "#0284c7", glow: "#bae6fd" },
    { id: "void",     name: "Astral Violett",  desc: "Indigo & Neon-Pink",    cost: 1750, body: "#1e1b4b", accent: "#c084fc", visor: "#f472b6", glow: "#c084fc" },
    { id: "obsidian", name: "24K Obsidian",    desc: "Mattschwarz & Gold",    cost: 2400, body: "#09090b", accent: "#fbbf24", visor: "#fef08a", glow: "#f59e0b" },
    { id: "aurora",   name: "Nordlicht-Glanz", desc: "Dunkelgrün & Plasma",   cost: 3200, body: "#064e3b", accent: "#2dd4bf", visor: "#a7f3d0", glow: "#2dd4bf" },
    { id: "prism",    name: "Holo-Prisma",     desc: "Animierter Regenbogen", cost: 4500, body: "#f8fafc", accent: "#38bdf8", visor: "#ffffff", glow: "#c084fc", animated: true }
  ];

  const TRAILS = [
    { id: "wind",      name: "Pure Wind",      desc: "Feiner Luftzug",          cost: 0,    color: "rgba(255,255,255,0.45)" },
    { id: "rosa",      name: "Rosa Blüten",    desc: "Sanfter Rosa-Schimmer",   cost: 75,   color: "#ff8fab" },
    { id: "stardust",  name: "Sternenstaub",   desc: "Goldene Funken",          cost: 160,  color: "#ffd166" },
    { id: "embers",    name: "Glutspur",       desc: "Leuchtende Glut",         cost: 280,  color: "#ff5964" },
    { id: "ice",       name: "Eiskristalle",   desc: "Frostige Splitter",       cost: 450,  color: "#bae6fd" },
    { id: "aurora",    name: "Polarlicht",     desc: "Türkiser Schweif",        cost: 700,  color: "#00f5d4" },
    { id: "shadow",    name: "Schattennebel",  desc: "Violetter Dunst",         cost: 1050, color: "#c084fc" },
    { id: "toxic",     name: "Neon-Säure",     desc: "Giftgrüne Spuren",        cost: 1500, color: "#84cc16" },
    { id: "lightning", name: "Hochspannung",   desc: "Elektrisches Blau",       cost: 2100, color: "#38bdf8" },
    { id: "royal",     name: "Königsgold",     desc: "Edler Goldstaub",         cost: 2900, color: "#f59e0b" },
    { id: "plasma",    name: "Hyper-Plasma",   desc: "Strahlendes Magenta",     cost: 3800, color: "#ec4899" },
    { id: "rainbow",   name: "Prisma-Schweif", desc: "Animierter Regenbogen",   cost: 5000, color: "#38bdf8", animated: true }
  ];

  function createPlayerId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "hz-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  let saveData = {
    version: 7,
    playerId: createPlayerId(),
    playerName: "Spieler",
    bestMeters: 0,
    coins: 0,
    missionIndex: 0,
    dailyStreak: 0,
    lastPlayDate: "",
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 50,
    sfxVolume: 50,
    rivals: [],
    unlockedCharacters: ["runner"],
    equippedCharacter: "runner",
    unlockedColors: ["crimson"],
    equippedColor: "crimson",
    unlockedTrails: ["wind"],
    equippedTrail: "wind"
  };

  let activeChallenge = null;

  try {
    const raw = safeReadStorage(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      saveData = { ...saveData, ...parsed };
      if (!saveData.playerId) saveData.playerId = createPlayerId();
      if (!Array.isArray(saveData.rivals)) saveData.rivals = [];
    }
  } catch (_) {}

  let coinPopTimer = null;
  function updateLiveCoinHUD(animate = false) {
    coinCountEl.textContent = saveData.coins;
    if (animate) {
      coinPill.classList.add("pop");
      clearTimeout(coinPopTimer);
      coinPopTimer = setTimeout(() => coinPill.classList.remove("pop"), 150);
    }
  }

  function hasAffordableShopItem() {
    const check = (list, key) => list.some((it) => !saveData[key].includes(it.id) && saveData.coins >= it.cost);
    return check(CHARACTERS, "unlockedCharacters") ||
           check(COLORS, "unlockedColors") ||
           check(TRAILS, "unlockedTrails");
  }

  function getPlayerRankInfo() {
    const entries = getLeaderboardEntries();
    const idx = entries.findIndex((e) => e.isMe);
    return { rank: idx >= 0 ? idx + 1 : entries.length, total: entries.length };
  }

  function updateMetaUI() {
    const canBuy = hasAffordableShopItem();
    openShopStartBtn.classList.toggle("has-unlock", canBuy);
    openShopGoBtn.classList.toggle("has-unlock", canBuy);

    if (saveData.bestMeters > 0 || saveData.dailyStreak > 0) {
      const { rank, total } = getPlayerRankInfo();
      const parts = [`🏆 Rang #${rank}/${total}`];
      if (saveData.dailyStreak > 0) parts.push(`🔥 ${saveData.dailyStreak}T Serie`);
      rankPill.textContent = parts.join("  ·  ");
      rankPill.classList.remove("hidden");
    } else {
      rankPill.classList.add("hidden");
    }
  }

  function claimDailyReward() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (saveData.lastPlayDate === today) return;

    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yesterday = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;

    saveData.dailyStreak = saveData.lastPlayDate === yesterday ? (saveData.dailyStreak || 0) + 1 : 1;
    saveData.lastPlayDate = today;

    const bonus = Math.min(120, 20 + saveData.dailyStreak * 15);
    saveData.coins += bonus;
    persistSave();
    updateLiveCoinHUD(true);
    showToast(`🔥 Tag ${saveData.dailyStreak} Bonus: +${bonus} Münzen!`);
  }

  function persistSave() {
    const serialized = JSON.stringify(saveData);
    safeWriteStorage(SAVE_KEY, serialized);
    writeIDB(SAVE_KEY, serialized);
    updateLiveCoinHUD(false);
    if (typeof updateMetaUI === "function") updateMetaUI();
  }

  // Beim Start prüfen, ob in IndexedDB ein neuerer/vollständigerer Stand liegt
  readIDB(SAVE_KEY).then((rawIdb) => {
    if (!rawIdb) return;
    try {
      const parsed = JSON.parse(rawIdb);
      const idbScore = (parsed.bestMeters || 0) + (parsed.coins || 0) + (parsed.unlockedCharacters?.length || 0) * 100;
      const curScore = (saveData.bestMeters || 0) + (saveData.coins || 0) + (saveData.unlockedCharacters?.length || 0) * 100;
      if (idbScore > curScore) {
        saveData = { ...saveData, ...parsed };
        if (!Array.isArray(saveData.rivals)) saveData.rivals = [];
        persistSave();
        syncSettingsUI();
      }
    } catch (_) {}
  });

  function sanitizeName(raw) {
    return String(raw || "")
      .replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, "")
      .trim()
      .slice(0, 14);
  }

  // Herausforderungs-Link (?rival=Name:Meter) kugelsicher auswerten
  function parseIncomingChallenge() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawRival = params.get("rival");
      if (!rawRival) return;

      const splitIdx = rawRival.lastIndexOf(":");
      if (splitIdx === -1) return;

      const namePart = rawRival.slice(0, splitIdx);
      const scorePart = rawRival.slice(splitIdx + 1).replace(/\D/g, "");
      const cleanName = sanitizeName(namePart) || "Rivale";
      const score = Math.max(50, Math.min(999999, parseInt(scorePart, 10) || 0));
      if (!score) return;

      const existing = saveData.rivals.find((r) => r.name.toLowerCase() === cleanName.toLowerCase());
      if (existing) {
        existing.meters = Math.max(existing.meters, score);
      } else {
        saveData.rivals.push({ name: cleanName, meters: score, isFriend: true });
      }
      activeChallenge = { name: cleanName, meters: score, beatenThisRun: false };
      persistSave();

      challengeBanner.textContent = `⚔️ Duell: Schlage ${cleanName} (${score} m) für +50 Bonus-Münzen!`;
      challengeBanner.classList.remove("hidden");
    } catch (_) {}
  }

  // ==========================================
  // 1B. ONLINE-MODUL: UNIQUE USERNAMES, FREUNDE & LIVE-VIEW
  // ==========================================
  const SUPABASE_URL = "https://zaemooqoutyugaamifoa.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_9L6t5j3KJ60rOwWxUibqRw_KN8JcrON";

  let sb = null;
  let presenceChannel = null;
  let socialSubChannel = null;
  let broadcastChannel = null;
  let spectateChannel = null;
  let cloudFriends = [];
  let pendingRequests = [];
  let presenceMap = new Map();
  let spectatorCount = 0;
  let broadcastAccum = 0;
  let socialPopupTimer = null;

  const spectating = {
    active: false,
    friend: null,
    charId: "runner",
    colorId: "crimson",
    trailId: "wind"
  };

  function isCloudReady() {
    return Boolean(
      navigator.onLine &&
      window.supabase &&
      SUPABASE_URL.startsWith("https://") &&
      !SUPABASE_URL.includes("HIER_DEINE") &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_ANON_KEY.includes("HIER_DEIN")
    );
  }

  function showSocialPopup(text, buttons = [], durationMs = 6500) {
    socialPopupText.textContent = text;
    socialPopupActions.innerHTML = "";
    buttons.forEach((cfg) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mini-action-btn ${cfg.cls || ""}`;
      b.textContent = cfg.label;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        socialPopup.classList.add("hidden");
        cfg.onClick();
      });
      socialPopupActions.appendChild(b);
    });
    socialPopup.classList.remove("hidden");
    clearTimeout(socialPopupTimer);
    socialPopupTimer = setTimeout(() => socialPopup.classList.add("hidden"), durationMs);
  }

  function updateFriendsBadge() {
    const count = pendingRequests.length;
    friendsBadgeEl.textContent = count > 9 ? "9+" : String(count);
    friendsBadgeEl.classList.toggle("hidden", count === 0);
  }

  function getMergedFriends() {
    const map = new Map();
    saveData.rivals.forEach((f) => {
      map.set(f.name.toLowerCase(), { name: f.name, meters: f.meters, isFriend: true });
    });
    cloudFriends.forEach((cf) => {
      const key = cf.username.toLowerCase();
      const prev = map.get(key);
      map.set(key, {
        name: cf.username,
        meters: Math.max(prev ? prev.meters : 0, cf.best_meters || 0),
        isFriend: true,
        playerId: cf.player_id
      });
    });
    return Array.from(map.values());
  }

  function getActiveCharacter() {
    const cid = spectating.active ? spectating.charId : saveData.equippedCharacter;
    return CHARACTERS.find((c) => c.id === cid) || CHARACTERS[0];
  }

  function getActiveColor() {
    const colId = spectating.active ? spectating.colorId : saveData.equippedColor;
    const c = COLORS.find((item) => item.id === colId) || COLORS[0];
    if (c.animated) {
      const hue = (performance.now() * 0.12) % 360;
      return {
        ...c,
        accent: `hsl(${hue}, 92%, 62%)`,
        visor: `hsl(${(hue + 140) % 360}, 95%, 68%)`,
        glow: `hsl(${hue}, 95%, 65%)`
      };
    }
    return c;
  }

  function getActiveTrail() {
    const trId = spectating.active ? spectating.trailId : saveData.equippedTrail;
    const t = TRAILS.find((item) => item.id === trId) || TRAILS[0];
    if (t.animated) {
      const hue = (performance.now() * 0.18) % 360;
      return { ...t, color: `hsl(${hue}, 95%, 64%)` };
    }
    return t;
  }

  function getLeaderboardEntries() {
    const entries = DEFAULT_RIVALS.map((r) => ({ ...r }));
    getMergedFriends().forEach((f) => {
      entries.push({ name: f.name, meters: f.meters, isFriend: true });
    });
    entries.push({
      name: saveData.playerName || "Spieler",
      meters: saveData.bestMeters,
      isMe: true
    });
    return entries.sort((a, b) => b.meters - a.meters);
  }

  let runRivalMarkers = [];
  function prepareRunRivals() {
    const list = [];
    DEFAULT_RIVALS.forEach((r) => list.push({ name: r.name, meters: r.meters, isFriend: false, passed: false }));
    getMergedFriends().forEach((f) => list.push({ name: f.name, meters: f.meters, isFriend: true, passed: false }));
    runRivalMarkers = list.sort((a, b) => a.meters - b.meters);
  }

  async function syncProfileToCloud(explicitName = null) {
    if (!sb || !navigator.onLine) return { ok: false, offline: true };
    const desiredName = (explicitName || saveData.playerName || "").trim();
    if (!desiredName || desiredName.toLowerCase() === "spieler") {
      return { ok: true, skippedDefault: true };
    }

    const lower = desiredName.toLowerCase();
    const { data: existing, error: checkErr } = await sb
      .from("profiles")
      .select("player_id, username")
      .eq("username_lower", lower)
      .maybeSingle();

    if (checkErr) return { ok: false, error: checkErr.message };
    if (existing && existing.player_id !== saveData.playerId) {
      return { ok: false, taken: true };
    }

    const { error: upsertErr } = await sb.from("profiles").upsert({
      player_id: saveData.playerId,
      username: desiredName,
      username_lower: lower,
      best_meters: saveData.bestMeters || 0,
      equipped_character: saveData.equippedCharacter,
      equipped_color: saveData.equippedColor,
      equipped_trail: saveData.equippedTrail,
      updated_at: new Date().toISOString()
    }, { onConflict: "player_id" });

    if (upsertErr) {
      return { ok: false, taken: upsertErr.code === "23505", error: upsertErr.message };
    }
    return { ok: true };
  }

  async function loadCloudSocial() {
    if (!sb || !navigator.onLine) return;
    try {
      const { data: rows, error } = await sb
        .from("friendships")
        .select("id, requester_id, addressee_id, status")
        .or(`requester_id.eq.${saveData.playerId},addressee_id.eq.${saveData.playerId}`);

      if (error || !rows) return;

      const otherIds = new Set();
      rows.forEach((r) => {
        otherIds.add(r.requester_id === saveData.playerId ? r.addressee_id : r.requester_id);
      });

      let profilesById = new Map();
      if (otherIds.size > 0) {
        const { data: profs } = await sb
          .from("profiles")
          .select("player_id, username, best_meters, equipped_character, equipped_color, equipped_trail")
          .in("player_id", Array.from(otherIds));
        (profs || []).forEach((p) => profilesById.set(p.player_id, p));
      }

      const nextFriends = [];
      const nextPending = [];

      rows.forEach((r) => {
        const isIncoming = r.addressee_id === saveData.playerId;
        const otherId = isIncoming ? r.requester_id : r.addressee_id;
        const prof = profilesById.get(otherId);
        if (!prof) return;

        if (r.status === "accepted") {
          nextFriends.push({ ...prof, friendshipId: r.id });
        } else if (r.status === "pending" && isIncoming) {
          nextPending.push({ ...prof, friendshipId: r.id });
        }
      });

      cloudFriends = nextFriends.sort((a, b) => (b.best_meters || 0) - (a.best_meters || 0));
      pendingRequests = nextPending;
      updateFriendsBadge();
      if (typeof updateMetaUI === "function") updateMetaUI();
      if (!friendsModal.classList.contains("hidden")) renderFriendsModal();
      if (!leaderboardModal.classList.contains("hidden")) renderLeaderboard();
    } catch (_) {}
  }

  async function respondFriendRequest(friendshipId, accept) {
    if (!sb) return;
    initAudio();
    if (accept) {
      await sb.from("friendships").update({ status: "accepted" }).eq("id", friendshipId);
      SFX.newZone();
      showToast("Freundschaft angenommen!");
    } else {
      await sb.from("friendships").delete().eq("id", friendshipId);
      SFX.uiClick();
      showToast("Anfrage abgelehnt.");
    }
    await loadCloudSocial();
  }

  async function removeFriend(friendshipId, name) {
    if (!sb) return;
    initAudio();
    await sb.from("friendships").delete().eq("id", friendshipId);
    SFX.uiClick();
    showToast(`${name} entfernt.`);
    await loadCloudSocial();
  }

  async function sendFriendRequestByName() {
    initAudio();
    if (!sb || !navigator.onLine) {
      showToast("Nur mit Internetverbindung möglich.");
      return;
    }
    if (!saveData.playerName || saveData.playerName.toLowerCase() === "spieler") {
      showToast("Bitte zuerst eigenen Username in den Einstellungen speichern.");
      return;
    }
    const targetRaw = sanitizeName(onlineFriendInput.value);
    if (!targetRaw) return;
    if (targetRaw.toLowerCase() === saveData.playerName.toLowerCase()) {
      showToast("Du kannst dir nicht selbst schreiben.");
      return;
    }

    await syncProfileToCloud();

    const { data: targetProf, error: lookupErr } = await sb
      .from("profiles")
      .select("player_id, username")
      .eq("username_lower", targetRaw.toLowerCase())
      .maybeSingle();

    if (lookupErr) {
      SFX.slam();
      showToast(`Cloud-Fehler: ${lookupErr.message}`);
      return;
    }

    if (!targetProf) {
      SFX.slam();
      showToast(`Kein Spieler namens "${targetRaw}" gefunden.`);
      return;
    }

    const { data: existing } = await sb
      .from("friendships")
      .select("id, requester_id, status")
      .or(`and(requester_id.eq.${saveData.playerId},addressee_id.eq.${targetProf.player_id}),and(requester_id.eq.${targetProf.player_id},addressee_id.eq.${saveData.playerId})`)
      .maybeSingle();

    if (existing) {
      if (existing.status === "accepted") {
        showToast(`Ihr seid bereits mit ${targetProf.username} befreundet.`);
      } else if (existing.requester_id === targetProf.player_id) {
        await respondFriendRequest(existing.id, true);
      } else {
        showToast(`Anfrage an ${targetProf.username} ist schon raus.`);
      }
      onlineFriendInput.value = "";
      return;
    }

    const { error } = await sb.from("friendships").insert({
      requester_id: saveData.playerId,
      addressee_id: targetProf.player_id,
      status: "pending"
    });

    if (error) {
      showToast("Anfrage konnte nicht gesendet werden.");
      return;
    }

    onlineFriendInput.value = "";
    SFX.coin(4);
    showToast(`Freundschaftsanfrage an ${targetProf.username} gesendet!`);
  }

  function updateOnlinePresence(isPlaying = false) {
    if (!presenceChannel || !sb) return;
    try {
      presenceChannel.track({
        player_id: saveData.playerId,
        username: saveData.playerName || "Spieler",
        playing: isPlaying,
        meters: Math.floor(meters)
      });
    } catch (_) {}
  }

  function startHostBroadcastChannel() {
    if (!sb || !navigator.onLine) return;
    if (broadcastChannel) return;
    broadcastChannel = sb.channel(`live:${saveData.playerId}`, {
      config: { presence: { key: saveData.playerId } }
    });
    broadcastChannel.on("presence", { event: "sync" }, () => {
      const state = broadcastChannel.presenceState();
      let watchers = 0;
      Object.values(state).forEach((arr) => {
        arr.forEach((item) => {
          if (item.role === "spectator") watchers += 1;
        });
      });
      spectatorCount = watchers;
    });
    broadcastChannel.subscribe();
  }

  function sendLiveFrame(ended = false) {
    if (!broadcastChannel || spectatorCount <= 0) return;
    if (ended) {
      broadcastChannel.send({
        type: "broadcast",
        event: "frame",
        payload: { ended: true, finalMeters: Math.floor(meters) }
      });
      return;
    }
    broadcastChannel.send({
      type: "broadcast",
      event: "frame",
      payload: {
        m: Math.round(meters),
        spd: Math.round(speed),
        wo: Math.round(worldOffset),
        py: Math.round(player.y - groundY),
        vy: Math.round(player.vy),
        gr: player.grounded,
        rc: Number(player.runCycle.toFixed(2)),
        fa: Number(player.flipAngle.toFixed(2)),
        ch: saveData.equippedCharacter,
        co: saveData.equippedColor,
        tr: saveData.equippedTrail,
        pw: {
          t: Number(powerState.turboTimer.toFixed(1)),
          mg: Number(powerState.magnetTimer.toFixed(1)),
          sh: powerState.hasShield
        },
        obs: obstacles.slice(0, 8).map((o) => ({
          t: o.type,
          v: o.variant || 0,
          b: o.biomeId,
          x: Math.round(o.x - player.x),
          y: Math.round(o.y - groundY),
          w: o.w,
          h: o.h
        })),
        cns: coins.slice(0, 14).map((c) => ({
          x: Math.round(c.x - player.x),
          y: Math.round(c.y - groundY)
        }))
      }
    });
  }

  function startSpectating(friend) {
    if (!sb || !navigator.onLine) {
      showToast("Keine Internetverbindung.");
      return;
    }
    stopSpectating(true);
    initAudio();
    SFX.uiClick();

    spectating.active = true;
    spectating.friend = friend;
    spectating.charId = friend.equipped_character || "runner";
    spectating.colorId = friend.equipped_color || "crimson";
    spectating.trailId = friend.equipped_trail || "wind";

    friendsModal.classList.add("hidden");
    overlay.classList.add("hidden");
    spectateLabel.textContent = `LIVE · ${friend.username} · Verbinde...`;
    spectateBar.classList.remove("hidden");

    obstacles = [];
    coins = [];
    powerups = [];
    particles = [];
    floatingTexts = [];
    gameState = STATE.START;

    spectateChannel = sb.channel(`live:${friend.player_id}`, {
      config: { presence: { key: `spec-${saveData.playerId}` } }
    });

    spectateChannel.on("broadcast", { event: "frame" }, ({ payload }) => {
      if (!spectating.active || !payload) return;
      if (payload.ended) {
        showToast(`${friend.username} hat die Runde bei ${payload.finalMeters} m beendet.`);
        stopSpectating(false);
        return;
      }
      meters = payload.m;
      speed = payload.spd || BASE_SPEED;
      worldOffset = payload.wo || worldOffset;
      player.y = groundY + (payload.py || 0);
      player.vy = payload.vy || 0;
      player.grounded = Boolean(payload.gr);
      player.runCycle = payload.rc || 0;
      player.flipAngle = payload.fa || 0;
      spectating.charId = payload.ch || "runner";
      spectating.colorId = payload.co || "crimson";
      spectating.trailId = payload.tr || "wind";
      if (payload.pw) {
        powerState.turboTimer = payload.pw.t || 0;
        powerState.magnetTimer = payload.pw.mg || 0;
        powerState.hasShield = Boolean(payload.pw.sh);
      }
      obstacles = (payload.obs || []).map((o) => ({
        type: o.t,
        variant: o.v,
        biomeId: o.b,
        x: player.x + o.x,
        y: groundY + o.y,
        w: o.w,
        h: o.h,
        wingPhase: performance.now() * 0.014
      }));
      coins = (payload.cns || []).map((c) => ({
        x: player.x + c.x,
        y: groundY + c.y,
        bob: performance.now() * 0.006
      }));
      spectateLabel.textContent = `LIVE · ${friend.username} · ${payload.m} m`;
    });

    spectateChannel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await spectateChannel.track({ role: "spectator", player_id: saveData.playerId });
      }
    });
  }

  function stopSpectating(silent = false) {
    if (spectateChannel && sb) {
      try { sb.removeChannel(spectateChannel); } catch (_) {}
      spectateChannel = null;
    }
    if (!spectating.active) return;
    spectating.active = false;
    spectating.friend = null;
    spectateBar.classList.add("hidden");
    obstacles = [];
    coins = [];
    powerState.turboTimer = 0;
    powerState.magnetTimer = 0;
    powerState.hasShield = false;
    player.y = groundY;
    player.grounded = true;
    meters = 0;
    if (!silent) {
      startPanel.classList.remove("hidden");
      gameoverPanel.classList.add("hidden");
      overlay.classList.remove("hidden");
    }
  }

  function renderFriendsModal() {
    if (!isCloudReady()) {
      friendsStatusSub.textContent = navigator.onLine
        ? "Online-Server noch nicht konfiguriert (Offline-Modus aktiv)."
        : "Offline – Freunde & Live-View sind mit Internetverbindung verfügbar.";
    } else {
      friendsStatusSub.textContent = `Angemeldet als "${saveData.playerName}" · Freunde erscheinen automatisch auf deiner Straße.`;
    }

    // Offene Anfragen
    friendRequestsListEl.innerHTML = "";
    friendRequestsSection.classList.toggle("hidden", pendingRequests.length === 0);
    pendingRequests.forEach((req) => {
      const row = document.createElement("div");
      row.className = "lb-row rival";

      const meta = document.createElement("div");
      meta.className = "friend-meta";
      meta.innerHTML = `<span>${req.username}</span><span class="friend-subline">Rekord: ${req.best_meters || 0} m</span>`;

      const acts = document.createElement("div");
      acts.className = "friend-actions";

      const acc = document.createElement("button");
      acc.type = "button";
      acc.className = "mini-action-btn accept";
      acc.textContent = "Annehmen";
      acc.addEventListener("click", (e) => { e.stopPropagation(); respondFriendRequest(req.friendshipId, true); });

      const dec = document.createElement("button");
      dec.type = "button";
      dec.className = "mini-action-btn danger";
      dec.textContent = "✕";
      dec.addEventListener("click", (e) => { e.stopPropagation(); respondFriendRequest(req.friendshipId, false); });

      acts.appendChild(acc);
      acts.appendChild(dec);
      row.appendChild(meta);
      row.appendChild(acts);
      friendRequestsListEl.appendChild(row);
    });

    // Freundesliste
    friendsListEl.innerHTML = "";
    if (cloudFriends.length === 0) {
      const empty = document.createElement("div");
      empty.className = "friends-empty";
      empty.textContent = isCloudReady()
        ? "Noch keine Online-Freunde. Gib oben einfach einen Username ein!"
        : "Verbinde dich mit dem Internet, um Freunde hinzuzufügen und live zuzuschauen.";
      friendsListEl.appendChild(empty);
      return;
    }

    cloudFriends.forEach((f) => {
      const pres = presenceMap.get(f.player_id);
      const isPlaying = Boolean(pres && pres.playing);
      const isOnline = Boolean(pres);

      const row = document.createElement("div");
      row.className = `lb-row ${isPlaying ? "rival" : ""}`;

      const meta = document.createElement("div");
      meta.className = "friend-meta";
      const statusText = isPlaying
        ? `Spielt gerade · ${pres.meters || 0} m`
        : isOnline
          ? `Online · Rekord ${f.best_meters || 0} m`
          : `Rekord: ${f.best_meters || 0} m`;
      const dotClass = isPlaying ? "playing" : isOnline ? "online" : "";
      meta.innerHTML = `<span>${f.username}</span><span class="friend-subline"><span class="status-dot ${dotClass}"></span>${statusText}</span>`;

      const acts = document.createElement("div");
      acts.className = "friend-actions";

      if (isPlaying) {
        const watchBtn = document.createElement("button");
        watchBtn.type = "button";
        watchBtn.className = "mini-action-btn watch";
        watchBtn.textContent = "👁️ Zuschauen";
        watchBtn.addEventListener("click", (e) => { e.stopPropagation(); startSpectating(f); });
        acts.appendChild(watchBtn);
      }

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "mini-action-btn danger";
      rmBtn.title = "Freund entfernen";
      rmBtn.textContent = "✕";
      rmBtn.addEventListener("click", (e) => { e.stopPropagation(); removeFriend(f.friendshipId, f.username); });
      acts.appendChild(rmBtn);

      row.appendChild(meta);
      row.appendChild(acts);
      friendsListEl.appendChild(row);
    });
  }

  async function initOnline() {
    if (!isCloudReady()) return;
    if (sb) {
      try {
        if (presenceChannel) sb.removeChannel(presenceChannel);
        if (socialSubChannel) sb.removeChannel(socialSubChannel);
        if (broadcastChannel) sb.removeChannel(broadcastChannel);
      } catch (_) {}
      presenceChannel = null;
      socialSubChannel = null;
      broadcastChannel = null;
    }

    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    await syncProfileToCloud();
    await loadCloudSocial();

    presenceChannel = sb.channel("horizon_presence", {
      config: { presence: { key: saveData.playerId } }
    });
    presenceChannel.on("presence", { event: "sync" }, () => {
      const state = presenceChannel.presenceState();
      const nextMap = new Map();
      Object.values(state).forEach((entries) => {
        entries.forEach((item) => {
          if (item.player_id) nextMap.set(item.player_id, item);
        });
      });
      presenceMap = nextMap;
      if (!friendsModal.classList.contains("hidden")) renderFriendsModal();
    });
    presenceChannel.subscribe((status) => {
      if (status === "SUBSCRIBED") updateOnlinePresence(gameState === STATE.PLAYING);
    });

    socialSubChannel = sb
      .channel(`social:${saveData.playerId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "friendships",
        filter: `addressee_id=eq.${saveData.playerId}`
      }, async (payload) => {
        await loadCloudSocial();
        const req = pendingRequests.find((p) => p.friendshipId === payload.new.id);
        if (req) {
          SFX.overtake();
          showSocialPopup(`👋 ${req.username} möchte dein Freund sein`, [
            { label: "✓", cls: "accept", onClick: () => respondFriendRequest(req.friendshipId, true) },
            { label: "✕", cls: "danger", onClick: () => respondFriendRequest(req.friendshipId, false) }
          ]);
        }
      })
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "friendships",
        filter: `requester_id=eq.${saveData.playerId}`
      }, async (payload) => {
        if (payload.new && payload.new.status === "accepted") {
          await loadCloudSocial();
          const f = cloudFriends.find((c) => c.player_id === payload.new.addressee_id);
          if (f) {
            SFX.newZone();
            showSocialPopup(`🤝 ${f.username} hat deine Anfrage angenommen!`);
          }
        }
      })
      .subscribe();
  }

  persistSave();
  parseIncomingChallenge();

  // ==========================================
  // 2. MISSIONEN
  // ==========================================
  const MISSIONS = [
    { type: "obstacles", target: 12,    reward: 25,  label: "12 Hindernisse überwinden" },
    { type: "coins",     target: 25,    reward: 35,  label: "25 Münzen in einer Runde" },
    { type: "meters",    target: 2000,  reward: 50,  label: "Stadt & Highway erreichen" },
    { type: "powerups",  target: 2,     reward: 55,  label: "2 Power-Ups einsammeln" },
    { type: "meters",    target: 4000,  reward: 75,  label: "Küstenstraße & Strand erreichen" },
    { type: "obstacles", target: 35,    reward: 90,  label: "35 Hindernisse in einer Runde" },
    { type: "meters",    target: 6000,  reward: 110, label: "Hochgebirge erreichen" },
    { type: "meters",    target: 10000, reward: 200, label: "Bis ins Weltall reisen" }
  ];

  function getCurrentMission() {
    const idx = saveData.missionIndex % MISSIONS.length;
    const cycle = Math.floor(saveData.missionIndex / MISSIONS.length);
    const base = MISSIONS[idx];
    const mult = 1 + cycle * 0.5;
    const target = Math.round(base.target * mult);
    const reward = Math.round(base.reward * mult);
    return {
      ...base,
      target,
      reward,
      label: cycle > 0 && base.type !== "meters"
        ? `${target} ${base.type === "coins" ? "Münzen" : base.type === "powerups" ? "Power-Ups" : "Hindernisse"} sammeln`
        : base.label
    };
  }

  // ==========================================
  // 3. AUDIO ENGINE: DYNAMISCHE SPIELMUSIK + SFX
  // ==========================================
  let audioCtx = null;
  let musicCompressor = null;
  let sfxCompressor = null;
  let musicGain = null;
  let musicFilter = null;
  let sfxGain = null;
  let musicStep = 0;
  let musicInterval = null;

  const CHORD_BASS = [110.0, 87.31, 130.81, 98.0];
  const CHORD_ARPS = [
    [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 440.0, 329.63],
    [174.61, 220.0, 261.63, 349.23, 261.63, 220.0, 329.63, 261.63],
    [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 493.88, 392.0],
    [196.0, 246.94, 293.66, 392.0, 293.66, 246.94, 440.0, 293.66]
  ];

  function getMusicVol() {
    return typeof saveData.musicVolume === "number"
      ? saveData.musicVolume
      : (saveData.musicEnabled === false ? 0 : 50);
  }

  function getSfxVol() {
    return typeof saveData.sfxVolume === "number"
      ? saveData.sfxVolume
      : (saveData.sfxEnabled === false ? 0 : 50);
  }

  function createLimiter(ctx) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 10;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;
    comp.connect(ctx.destination);
    return comp;
  }

  function initAudio() {
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();

        // Getrennte Limiter, damit Effekte die Musik nie herunterdrücken
        musicCompressor = createLimiter(audioCtx);
        sfxCompressor = createLimiter(audioCtx);

        musicFilter = audioCtx.createBiquadFilter();
        musicFilter.type = "lowpass";
        musicFilter.frequency.value = 2600;

        musicGain = audioCtx.createGain();
        musicFilter.connect(musicGain);
        musicGain.connect(musicCompressor);

        sfxGain = audioCtx.createGain();
        sfxGain.connect(sfxCompressor);

        updateMusicVolume();
        updateSfxVolume();
        startMusicLoop();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  function updateMusicVolume() {
    try {
      if (!audioCtx || !musicGain || !musicFilter) return;
      const now = audioCtx.currentTime;
      const ratio = Math.max(0, Math.min(1, getMusicVol() / 100));
      // Kräftiger Boost, damit Musik bei 100% richtig laut und bei 50% auf Augenhöhe mit SFX ist
      const maxGain = gameState === STATE.PLAYING ? 3.2 : 2.6;
      const targetVol = ratio > 0 ? ratio * maxGain : 0.0;
      const targetFreq = gameState === STATE.PLAYING ? 3000 : 1900;
      musicGain.gain.setTargetAtTime(targetVol, now, 0.08);
      musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.18);
    } catch (_) {}
  }

  function updateSfxVolume() {
    try {
      if (!audioCtx || !sfxGain) return;
      const ratio = Math.max(0, Math.min(1, getSfxVol() / 100));
      sfxGain.gain.setTargetAtTime(ratio * 0.78, audioCtx.currentTime, 0.04);
    } catch (_) {}
  }

  function playMusicNote(freq, type, duration, vol, delay = 0) {
    if (!audioCtx || getMusicVol() <= 0 || isPortraitBlocked) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(g);
      g.connect(musicFilter);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    } catch (_) {}
  }

  function playSoftKick() {
    if (!audioCtx || getMusicVol() <= 0 || isPortraitBlocked) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      g.gain.setValueAtTime(0.34, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(musicGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (_) {}
  }

  function startMusicLoop() {
    if (musicInterval) return;
    musicInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state !== "running" || getMusicVol() <= 0 || isPortraitBlocked) return;

      const chordIdx = Math.floor(musicStep / 8) % 4;
      const stepInChord = musicStep % 8;
      const inSpace = meters >= 8000;
      const inCity = meters >= 2000 && meters < 4000;

      if (stepInChord === 0 || stepInChord === 4) {
        const bassFreq = CHORD_BASS[chordIdx];
        playMusicNote(bassFreq, inCity ? "sawtooth" : "triangle", 0.42, 0.36);
        if (gameState === STATE.PLAYING) playSoftKick();
      }

      const arpFreq = CHORD_ARPS[chordIdx][stepInChord] * (inSpace ? 2 : 1);
      const arpWave = inSpace ? "sine" : inCity ? "triangle" : "sine";
      playMusicNote(arpFreq, arpWave, 0.24, gameState === STATE.PLAYING ? 0.24 : 0.19);

      if (stepInChord === 0) {
        playMusicNote(CHORD_ARPS[chordIdx][2] * 0.5, "sine", 1.2, 0.17);
      }

      musicStep = (musicStep + 1) % 32;
    }, 240);
  }

  function haptic(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  function playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.12, volume = 0.14, delay = 0 }) {
    if (getSfxVol() <= 0 || !audioCtx || !sfxGain) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      // Einheitliche, nicht mehr dominante Effekt-Lautstärke
      const normalizedVol = Math.min(0.46, 0.16 + volume * 1.4);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(normalizedVol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  const SFX = {
    uiClick() {
      playTone({ freq: 520, endFreq: 660, type: "sine", duration: 0.055, volume: 0.09 });
    },
    jump(charId = "runner") {
      switch (charId) {
        case "cat":
          playTone({ freq: 520, endFreq: 810, type: "sine", duration: 0.075, volume: 0.11 });
          playTone({ freq: 760, endFreq: 590, type: "sine", duration: 0.06, volume: 0.08, delay: 0.055 });
          break;
        case "wolf":
          playTone({ freq: 185, endFreq: 350, type: "triangle", duration: 0.11, volume: 0.13 });
          playTone({ freq: 140, endFreq: 95, type: "sawtooth", duration: 0.07, volume: 0.06, delay: 0.02 });
          break;
        case "fox":
          playTone({ freq: 440, endFreq: 860, type: "sine", duration: 0.085, volume: 0.12 });
          break;
        case "kangaroo":
          playTone({ freq: 165, endFreq: 510, type: "sine", duration: 0.16, volume: 0.15 });
          playTone({ freq: 330, endFreq: 680, type: "triangle", duration: 0.11, volume: 0.08, delay: 0.03 });
          break;
        case "frog":
          playTone({ freq: 155, endFreq: 390, type: "triangle", duration: 0.08, volume: 0.14 });
          playTone({ freq: 310, endFreq: 540, type: "sine", duration: 0.075, volume: 0.11, delay: 0.05 });
          break;
        case "panda":
          playTone({ freq: 210, endFreq: 420, type: "sine", duration: 0.09, volume: 0.13 });
          playTone({ freq: 320, endFreq: 510, type: "triangle", duration: 0.09, volume: 0.1, delay: 0.065 });
          break;
        case "owl":
          playTone({ freq: 360, endFreq: 250, type: "sine", duration: 0.14, volume: 0.09 });
          playTone({ freq: 460, endFreq: 560, type: "sine", duration: 0.08, volume: 0.07, delay: 0.04 });
          break;
        case "penguin":
          playTone({ freq: 620, endFreq: 920, type: "sine", duration: 0.065, volume: 0.11 });
          playTone({ freq: 720, endFreq: 980, type: "sine", duration: 0.055, volume: 0.08, delay: 0.055 });
          break;
        case "skater":
          playTone({ freq: 190, endFreq: 85, type: "square", duration: 0.035, volume: 0.1 });
          playTone({ freq: 310, endFreq: 610, type: "sine", duration: 0.1, volume: 0.11, delay: 0.02 });
          break;
        case "ninja":
          playTone({ freq: 820, endFreq: 310, type: "triangle", duration: 0.075, volume: 0.11 });
          playTone({ freq: 360, endFreq: 690, type: "sine", duration: 0.08, volume: 0.09, delay: 0.02 });
          break;
        case "samurai":
          playTone({ freq: 940, endFreq: 1380, type: "triangle", duration: 0.09, volume: 0.1 });
          playTone({ freq: 250, endFreq: 470, type: "sine", duration: 0.09, volume: 0.1 });
          break;
        case "knight":
          playTone({ freq: 205, endFreq: 330, type: "square", duration: 0.08, volume: 0.09 });
          playTone({ freq: 490, endFreq: 560, type: "triangle", duration: 0.08, volume: 0.1, delay: 0.02 });
          break;
        case "wizard":
          [659.25, 880, 1174.66].forEach((f, i) => {
            playTone({ freq: f, endFreq: f * 1.12, type: "sine", duration: 0.11, volume: 0.09, delay: i * 0.035 });
          });
          break;
        case "mecha":
          playTone({ freq: 230, endFreq: 740, type: "sawtooth", duration: 0.12, volume: 0.08 });
          break;
        case "ghost":
          playTone({ freq: 410, endFreq: 640, type: "sine", duration: 0.16, volume: 0.1 });
          playTone({ freq: 620, endFreq: 470, type: "sine", duration: 0.12, volume: 0.07, delay: 0.09 });
          break;
        case "astro":
          playTone({ freq: 145, endFreq: 390, type: "sawtooth", duration: 0.13, volume: 0.08 });
          playTone({ freq: 320, endFreq: 650, type: "sine", duration: 0.12, volume: 0.09, delay: 0.02 });
          break;
        case "dragon":
          playTone({ freq: 150, endFreq: 320, type: "sawtooth", duration: 0.13, volume: 0.1 });
          playTone({ freq: 260, endFreq: 175, type: "triangle", duration: 0.14, volume: 0.09, delay: 0.04 });
          break;
        case "phoenix":
          playTone({ freq: 392, endFreq: 784, type: "triangle", duration: 0.14, volume: 0.11 });
          playTone({ freq: 587.33, endFreq: 1046.5, type: "sine", duration: 0.14, volume: 0.09, delay: 0.04 });
          break;
        case "cosmic":
          playTone({ freq: 330, endFreq: 990, type: "sine", duration: 0.16, volume: 0.1 });
          playTone({ freq: 495, endFreq: 1320, type: "triangle", duration: 0.15, volume: 0.08, delay: 0.04 });
          break;
        default:
          playTone({ freq: 255, endFreq: 560, type: "sine", duration: 0.11, volume: 0.13 });
      }
      haptic(8);
    },
    land(charId = "runner") {
      if (charId === "cat" || charId === "ghost" || charId === "owl" || charId === "wizard") {
        playTone({ freq: 240, endFreq: 160, type: "sine", duration: 0.045, volume: 0.045 });
      } else if (charId === "knight" || charId === "mecha" || charId === "panda") {
        playTone({ freq: 95, endFreq: 38, type: "triangle", duration: 0.095, volume: 0.14 });
      } else if (charId === "skater") {
        playTone({ freq: 210, endFreq: 95, type: "square", duration: 0.045, volume: 0.08 });
      } else {
        playTone({ freq: 120, endFreq: 50, type: "triangle", duration: 0.07, volume: 0.1 });
      }
    },
    slam() {
      playTone({ freq: 400, endFreq: 90, type: "sawtooth", duration: 0.1, volume: 0.09 });
      haptic(10);
    },
    birdWhoosh(biomeId = "village") {
      if (biomeId === "city" || biomeId === "stratosphere") {
        playTone({ freq: 220, endFreq: 105, type: "sawtooth", duration: 0.24, volume: 0.055 });
      } else if (biomeId === "space") {
        playTone({ freq: 160, endFreq: 68, type: "triangle", duration: 0.28, volume: 0.08 });
      } else if (biomeId === "coast") {
        playTone({ freq: 720, endFreq: 540, type: "sine", duration: 0.14, volume: 0.055 });
      } else {
        playTone({ freq: 310, endFreq: 190, type: "sine", duration: 0.18, volume: 0.06 });
      }
    },
    coin(streak) {
      const f = PENTATONIC[streak % PENTATONIC.length];
      playTone({ freq: f, endFreq: f * 1.12, type: "sine", duration: 0.15, volume: 0.13 });
      haptic(5);
    },
    overtake() {
      [659.25, 880, 1174.66].forEach((f, i) => {
        playTone({ freq: f, type: "triangle", duration: 0.2, volume: 0.14, delay: i * 0.055 });
      });
      haptic(15);
    },
    powerup() {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        playTone({ freq: f, type: "triangle", duration: 0.18, volume: 0.14, delay: i * 0.045 });
      });
      haptic(18);
    },
    smash() {
      playTone({ freq: 220, endFreq: 65, type: "sawtooth", duration: 0.18, volume: 0.16 });
      haptic(14);
    },
    shieldBreak() {
      playTone({ freq: 620, endFreq: 180, type: "triangle", duration: 0.28, volume: 0.18 });
      haptic(22);
    },
    milestone() {
      [587.33, 783.99, 1046.5].forEach((f, i) => {
        playTone({ freq: f, type: "triangle", duration: 0.24, volume: 0.12, delay: i * 0.06 });
      });
      haptic(14);
    },
    newZone() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone({ freq: f, type: "sine", duration: 0.36, volume: 0.13, delay: i * 0.065 });
      });
      haptic(18);
    },
    crash() {
      playTone({ freq: 150, endFreq: 35, type: "sawtooth", duration: 0.32, volume: 0.2 });
      playTone({ freq: 95, endFreq: 28, type: "square", duration: 0.28, volume: 0.13 });
      haptic(28);
    }
  };

  // ==========================================
  // 4. WELTEN-REISE (2000m PRO ETAPPE)
  // ==========================================
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function lerpRGB(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  const BIOME_LENGTH = 2000;

  const BIOMES = [
    {
      id: "village", name: "Dorf & Bauernhof", weather: "clear",
      skyTint: null, skyTintStrength: 0,
      mtn1: [96, 146, 164], mtn2: [68, 118, 124],
      roadTop: [76, 92, 68], roadBody: [46, 44, 42], subGround: [30, 44, 30],
      laneColor: "rgba(255, 248, 225, 0.55)", starFloor: 0.0, spaceFactor: 0.0
    },
    {
      id: "city", name: "Stadt & Highway", weather: "clear",
      skyTint: [54, 66, 96], skyTintStrength: 0.18,
      mtn1: [76, 90, 120], mtn2: [48, 58, 84],
      roadTop: [58, 64, 78], roadBody: [28, 32, 42], subGround: [16, 20, 30],
      laneColor: "rgba(255, 255, 255, 0.72)", starFloor: 0.0, spaceFactor: 0.0
    },
    {
      id: "coast", name: "Küstenstraße & Strand", weather: "rain",
      skyTint: [44, 72, 98], skyTintStrength: 0.28,
      mtn1: [68, 114, 148], mtn2: [44, 84, 116],
      roadTop: [62, 72, 86], roadBody: [30, 36, 48], subGround: [14, 42, 64],
      laneColor: "rgba(255, 255, 255, 0.6)", starFloor: 0.0, spaceFactor: 0.0
    },
    {
      id: "mountains", name: "Hochgebirge", weather: "snow",
      skyTint: [152, 180, 212], skyTintStrength: 0.26,
      mtn1: [122, 148, 178], mtn2: [82, 104, 134],
      roadTop: [74, 84, 102], roadBody: [38, 44, 56], subGround: [22, 30, 44],
      laneColor: "rgba(255, 224, 130, 0.72)", starFloor: 0.08, spaceFactor: 0.0
    },
    {
      id: "stratosphere", name: "Stratosphäre", weather: "aurora",
      skyTint: [18, 28, 68], skyTintStrength: 0.65,
      mtn1: [44, 58, 102], mtn2: [28, 38, 76],
      roadTop: [62, 78, 126], roadBody: [30, 40, 74], subGround: [14, 20, 44],
      laneColor: "rgba(0, 245, 212, 0.7)", starFloor: 0.58, spaceFactor: 0.45
    },
    {
      id: "space", name: "Tiefes Weltall", weather: "cosmos",
      skyTint: [4, 7, 18], skyTintStrength: 0.96,
      mtn1: [14, 18, 38], mtn2: [8, 12, 26],
      roadTop: [56, 84, 152], roadBody: [18, 26, 58], subGround: [4, 7, 20],
      laneColor: "rgba(125, 211, 252, 0.88)", starFloor: 1.0, spaceFactor: 1.0
    }
  ];

  const TIME_STAGES = [
    { pos: 0.00, skyTop: [62, 92, 168],  skyBot: [255, 168, 114], sunY: 0.58, stars: 0.08 },
    { pos: 0.16, skyTop: [52, 148, 235], skyBot: [178, 228, 255], sunY: 0.24, stars: 0.0 },
    { pos: 0.55, skyTop: [38, 132, 228], skyBot: [152, 218, 255], sunY: 0.15, stars: 0.0 },
    { pos: 0.74, skyTop: [68, 118, 204], skyBot: [248, 178, 126], sunY: 0.38, stars: 0.0 },
    { pos: 0.84, skyTop: [58, 44, 108],  skyBot: [246, 116, 86],  sunY: 0.66, stars: 0.18 },
    { pos: 0.92, skyTop: [14, 20, 46],   skyBot: [32, 48, 92],    sunY: 1.15, stars: 0.92 },
    { pos: 1.00, skyTop: [62, 92, 168],  skyBot: [255, 168, 114], sunY: 0.58, stars: 0.08 }
  ];

  function getEnvironment(meters) {
    const rawIdx = Math.floor(meters / BIOME_LENGTH);
    const biomeIdx = Math.min(rawIdx, BIOMES.length - 1);
    const nextBiomeIdx = Math.min(rawIdx + 1, BIOMES.length - 1);
    const biomeProgress = (meters % BIOME_LENGTH) / BIOME_LENGTH;

    const blend = biomeIdx === nextBiomeIdx ? 0 : smoothstep(0.68, 1.0, biomeProgress);
    const b1 = BIOMES[biomeIdx];
    const b2 = BIOMES[nextBiomeIdx];

    const dayProgress = (meters % 2200) / 2200;
    let s1 = TIME_STAGES[0];
    let s2 = TIME_STAGES[1];
    for (let i = 0; i < TIME_STAGES.length - 1; i++) {
      if (dayProgress >= TIME_STAGES[i].pos && dayProgress <= TIME_STAGES[i + 1].pos) {
        s1 = TIME_STAGES[i];
        s2 = TIME_STAGES[i + 1];
        break;
      }
    }
    const t = (dayProgress - s1.pos) / ((s2.pos - s1.pos) || 1);
    let skyTop = lerpRGB(s1.skyTop, s2.skyTop, t);
    let skyBot = lerpRGB(s1.skyBot, s2.skyBot, t);

    const applyBiomeTint = (rgb, biome, weight) => {
      if (!biome.skyTint || weight <= 0) return rgb;
      return lerpRGB(rgb, biome.skyTint, biome.skyTintStrength * weight);
    };
    skyTop = applyBiomeTint(skyTop, b1, 1 - blend);
    skyTop = applyBiomeTint(skyTop, b2, blend);
    skyBot = applyBiomeTint(skyBot, b1, 1 - blend);
    skyBot = applyBiomeTint(skyBot, b2, blend);

    let weatherIntensity = 0;
    if (b1.weather === "rain" || b1.weather === "snow") {
      const fadeIn = smoothstep(0.06, 0.26, biomeProgress);
      const fadeOut = 1 - smoothstep(0.66, 0.90, biomeProgress);
      const wave = 0.72 + 0.28 * Math.sin(biomeProgress * Math.PI * 2.5);
      weatherIntensity = fadeIn * fadeOut * wave;
    }

    const mtn1 = lerpRGB(b1.mtn1, b2.mtn1, blend);
    const mtn2 = lerpRGB(b1.mtn2, b2.mtn2, blend);
    const roadTop = lerpRGB(b1.roadTop, b2.roadTop, blend);
    const roadBody = lerpRGB(b1.roadBody, b2.roadBody, blend);
    const subGround = lerpRGB(b1.subGround, b2.subGround, blend);

    const spaceFactor = lerp(b1.spaceFactor, b2.spaceFactor, blend);
    const starFloor = lerp(b1.starFloor, b2.starFloor, blend);
    const baseStars = lerp(s1.stars, s2.stars, t);
    const starsVisible = Math.max(starFloor, baseStars * (1 - weatherIntensity * 0.65));

    const sunAlpha = Math.max(0, 1 - spaceFactor * 1.45);
    const sunY = lerp(s1.sunY, s2.sunY, t) + spaceFactor * 0.55;

    return {
      biomeIndex: biomeIdx,
      b1Id: b1.id,
      b2Id: b2.id,
      biomeId: blend > 0.5 ? b2.id : b1.id,
      biomeName: blend > 0.5 ? b2.name : b1.name,
      blend,
      weather: b1.weather,
      weatherIntensity,
      spaceFactor,
      sunAlpha,
      skyTop: `rgb(${skyTop[0]},${skyTop[1]},${skyTop[2]})`,
      skyBot: `rgb(${skyBot[0]},${skyBot[1]},${skyBot[2]})`,
      skyBotRGB: skyBot,
      mtn1: `rgb(${mtn1[0]},${mtn1[1]},${mtn1[2]})`,
      mtn2: `rgb(${mtn2[0]},${mtn2[1]},${mtn2[2]})`,
      roadTop: `rgb(${roadTop[0]},${roadTop[1]},${roadTop[2]})`,
      roadBody: `rgb(${roadBody[0]},${roadBody[1]},${roadBody[2]})`,
      subGround: `rgb(${subGround[0]},${subGround[1]},${subGround[2]})`,
      laneColor: blend > 0.5 ? b2.laneColor : b1.laneColor,
      sunY,
      stars: starsVisible
    };
  }

  // ==========================================
  // 5. SPIELZUSTAND, QUERFORMAT-CHECK & PHYSIK
  // ==========================================
  let width = 0;
  let height = 0;
  let dpr = 1;
  let groundY = 0;
  let isPortraitBlocked = false;

  const STATE = { START: 0, PLAYING: 1, GAMEOVER: 2 };
  let gameState = STATE.START;
  let gameOverLockUntil = 0;

  let meters = 0;
  let runCoins = 0;
  let securedCoins = 0;
  let stageCoins = 0;
  let coinStreak = 0;
  let obstaclesCleared = 0;
  let milestonesReached = 0;
  let powerupsCollected = 0;
  let nextMilestone = 250;
  let lastBiomeIndex = 0;
  let hudPulse = 0;

  function addStageCoins(amount) {
    stageCoins += amount;
    runCoins += amount;
  }

  const powerState = {
    turboTimer: 0,
    turboMax: 6.0,
    magnetTimer: 0,
    magnetMax: 8.5,
    hasShield: false,
    graceTimer: 0
  };

  const BASE_SPEED = 435;
  const MAX_SPEED = 1350;
  const RAMP_METERS = 10000;

  let speed = BASE_SPEED;
  let worldOffset = 0;
  let shakeTime = 0;
  let shakeStrength = 0;
  let shootingStar = null;
  let spaceComets = [];

  const player = {
    x: 0,
    y: 0,
    w: 28,
    h: 44,
    vy: 0,
    grounded: true,
    holdingJump: false,
    jumpHoldTimer: 0,
    airTime: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    runCycle: 0,
    flipAngle: 0,
    scaleX: 1,
    scaleY: 1,
    scarfPoints: []
  };

  const GRAVITY = 2850;
  const JUMP_VELOCITY = -625;
  const MAX_HOLD_TIME = 0.19;
  const HOLD_BOOST = -1640;
  const JUMP_CUT_FACTOR = 0.44;

  let obstacles = [];
  let lastObstacleType = null;
  let lastSmallStyle = -1;
  let lastTallStyle = -1;
  let coins = [];
  let powerups = [];
  let nextPowerupMeters = 300;
  let shockwaves = [];
  let nextSpawnDist = 400;
  let particles = [];
  let floatingTexts = [];
  let weatherParticles = [];
  let stars = [];

let safeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

  function readSafeInsets() {
    try {
      const cs = getComputedStyle(document.documentElement);
      safeInsets = {
        top: parseFloat(cs.getPropertyValue("--sat")) || 0,
        right: parseFloat(cs.getPropertyValue("--sar")) || 0,
        bottom: parseFloat(cs.getPropertyValue("--sab")) || 0,
        left: parseFloat(cs.getPropertyValue("--sal")) || 0
      };
    } catch (_) {}
  }

  const isIPhone = /iPhone|iPod/i.test(navigator.userAgent);
  const isIOSDevice = isIPhone || /iPad/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalonePWA = Boolean(
    window.navigator.standalone ||
    (window.matchMedia && window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches)
  );
  const canUseFullscreenAPI = Boolean(
    document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
  );

  let pendingPlayAfterRotate = false;

  if (fullscreenBtn && (!canUseFullscreenAPI || isIPhone)) {
    fullscreenBtn.classList.add("hidden");
  }
  if (iosPwaTip && isIOSDevice && !isStandalonePWA) {
    iosPwaTip.classList.remove("hidden");
  }

  function isMobilePortrait() {
    const isCoarse = Boolean(
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      (navigator.maxTouchPoints > 0 && Math.min(window.screen.width, window.screen.height) <= 960)
    );
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    return Boolean(isCoarse && vh > vw && Math.min(vw, vh) <= 960);
  }

  function nudgeSafariAddressBar() {
    if (!isIPhone || isStandalonePWA || isMobilePortrait()) return;
    try {
      window.scrollTo(0, 90);
      setTimeout(() => { try { window.scrollTo(0, 90); } catch (_) {} }, 120);
      setTimeout(() => { try { window.scrollTo(0, 90); } catch (_) {} }, 350);
    } catch (_) {}
  }

  function updateSafariBarUI(vh, mobilePortrait) {
    const enableSafariScrollHack = Boolean(isIPhone && !isStandalonePWA && !mobilePortrait);
    document.documentElement.classList.toggle("ios-safari-landscape", enableSafariScrollHack);

    if (!safariBarHint) return;
    if (!enableSafariScrollHack) {
      safariBarHint.classList.add("hidden");
      return;
    }
    const physicalShortEdge = Math.min(window.screen.width || 0, window.screen.height || 0);
    const barStillExpanded = physicalShortEdge > 0 && vh < physicalShortEdge - 26 && window.scrollY < 16;
    safariBarHint.classList.toggle("hidden", !barStillExpanded);
  }

  function applyViewportLayout() {
    const vv = window.visualViewport;
    const vw = Math.round(vv ? vv.width : window.innerWidth);
    const vh = Math.round(vv ? vv.height : window.innerHeight);

    const mobilePortrait = isMobilePortrait();
    const wasBlocked = isPortraitBlocked;
    isPortraitBlocked = Boolean(mobilePortrait && (gameState === STATE.PLAYING || pendingPlayAfterRotate));
    rotatePrompt.classList.toggle("hidden", !isPortraitBlocked);

    updateSafariBarUI(vh, mobilePortrait);

    if (isPortraitBlocked) {
      player.holdingJump = false;
    } else if (!mobilePortrait && wasBlocked) {
      nudgeSafariAddressBar();
      requestNativeFullscreen();
    }
    updateMusicVolume();

    readSafeInsets();

    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    width = vw;
    height = vh;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    groundY = Math.round(height * 0.78);
    player.x = Math.max(76 + safeInsets.left, Math.min(195 + safeInsets.left, width * 0.16));

    if (player.grounded || gameState === STATE.START) {
      player.y = groundY;
    }

    if (stars.length === 0) {
      for (let i = 0; i < 105; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random() * 0.72,
          r: Math.random() * 1.6 + 0.4,
          twinkle: Math.random() * Math.PI * 2
        });
      }
    }

    if (!mobilePortrait && pendingPlayAfterRotate) {
      pendingPlayAfterRotate = false;
      setTimeout(() => resetGame(), 90);
    }
  }

  function resize() {
    applyViewportLayout();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", resize, { passive: true });
  window.addEventListener("orientationchange", () => {
    setTimeout(() => {
      resize();
      nudgeSafariAddressBar();
    }, 180);
  });
  document.addEventListener("fullscreenchange", () => setTimeout(resize, 60));
  document.addEventListener("webkitfullscreenchange", () => setTimeout(resize, 60));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resize);
  }
  resize();

  function initScarf() {
    player.scarfPoints = [];
    for (let i = 0; i < 8; i++) {
      player.scarfPoints.push({ x: player.x - i * 6.5, y: player.y - 32 });
    }
  }
  initScarf();

  async function requestNativeFullscreen() {
    if (!canUseFullscreenAPI || isIPhone) return;
    const el = document.documentElement;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (isFs) return;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: "hide" }).catch(() => el.requestFullscreen());
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch (_) {}
  }

  async function toggleFullscreen() {
    initAudio();
    SFX.uiClick();
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    try {
      if (isFs) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        await requestNativeFullscreen();
      }
    } catch (_) {}
  }

  function resetGame() {
    if (isMobilePortrait()) {
      pendingPlayAfterRotate = true;
      applyViewportLayout();
      return;
    }
    pendingPlayAfterRotate = false;
    stopSpectating(true);
    requestNativeFullscreen();
    nudgeSafariAddressBar();
    applyViewportLayout();
    claimDailyReward();
    if (activeChallenge) activeChallenge.beatenThisRun = false;

    gameState = STATE.PLAYING;
    overlay.classList.add("hidden");
    shopModal.classList.add("hidden");
    leaderboardModal.classList.add("hidden");
    settingsModal.classList.add("hidden");
    friendsModal.classList.add("hidden");
    startHostBroadcastChannel();
    updateOnlinePresence(true);

    meters = 0;
    runCoins = 0;
    securedCoins = 0;
    stageCoins = 0;
    coinStreak = 0;
    obstaclesCleared = 0;
    milestonesReached = 0;
    powerupsCollected = 0;
    nextMilestone = 250;
    lastBiomeIndex = 0;
    hudPulse = 0;

    powerState.turboTimer = 0;
    powerState.magnetTimer = 0;
    powerState.hasShield = false;
    powerState.graceTimer = 0;

    speed = BASE_SPEED;
    worldOffset = 0;
    obstacles = [];
    lastObstacleType = null;
    coins = [];
    powerups = [];
    nextPowerupMeters = 280;
    shockwaves = [];
    particles = [];
    floatingTexts = [];
    spaceComets = [];
    nextSpawnDist = 380;

    player.y = groundY;
    player.vy = 0;
    player.grounded = true;
    player.holdingJump = false;
    player.airTime = 0;
    player.flipAngle = 0;
    player.scaleX = 1;
    player.scaleY = 1;
    initScarf();
    prepareRunRivals();
    updateMusicVolume();
  }

  // ==========================================
  // 6. MENÜS: SHOP, BESTENLISTE, EINSTELLUNGEN
  // ==========================================
  let activeShopTab = "characters";

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      activeShopTab = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderShop();
    });
  });

  function renderShop() {
    shopGrid.innerHTML = "";

    let list = [];
    let unlockedKey = "";
    let equippedKey = "";

    if (activeShopTab === "characters") {
      list = CHARACTERS;
      unlockedKey = "unlockedCharacters";
      equippedKey = "equippedCharacter";
    } else if (activeShopTab === "colors") {
      list = COLORS;
      unlockedKey = "unlockedColors";
      equippedKey = "equippedColor";
    } else {
      list = TRAILS;
      unlockedKey = "unlockedTrails";
      equippedKey = "equippedTrail";
    }

    list.forEach((item) => {
      const unlocked = saveData[unlockedKey].includes(item.id);
      const equipped = saveData[equippedKey] === item.id;

      let swatchHTML = "";
      if (activeShopTab === "characters") {
        swatchHTML = `<div class="swatch" style="background: rgba(255,255,255,0.12);">${item.icon}</div>`;
      } else if (activeShopTab === "colors") {
        swatchHTML = `<div class="swatch" style="background: linear-gradient(135deg, ${item.body} 50%, ${item.accent} 50%);"></div>`;
      } else {
        swatchHTML = `<div class="swatch" style="background: ${item.color};"></div>`;
      }

      const card = document.createElement("div");
      card.className = `item-card ${equipped ? "equipped" : ""}`;
      card.innerHTML = `
        <div class="item-top">
          ${swatchHTML}
          <span class="item-status ${unlocked ? "owned" : ""}">
            ${equipped ? "Aktiv" : unlocked ? "Bereit" : `● ${item.cost}`}
          </span>
        </div>
        <div class="item-name">${item.name}</div>
        <div class="item-sub">${item.desc}</div>
      `;

      card.addEventListener("click", (e) => {
        e.stopPropagation();
        initAudio();
        if (unlocked) {
          saveData[equippedKey] = item.id;
          SFX.coin(2);
        } else if (saveData.coins >= item.cost) {
          saveData.coins -= item.cost;
          saveData[unlockedKey].push(item.id);
          saveData[equippedKey] = item.id;
          SFX.newZone();
        } else {
          SFX.slam();
          showToast("Noch nicht genug Münzen.");
          return;
        }
        persistSave();
        renderShop();
      });

      shopGrid.appendChild(card);
    });
  }

  function renderLeaderboard() {
    leaderboardListEl.innerHTML = "";
    const entries = getLeaderboardEntries();

    entries.forEach((entry, idx) => {
      const row = document.createElement("div");
      row.className = `lb-row ${entry.isMe ? "me" : entry.isFriend ? "rival" : ""}`;

      const left = document.createElement("div");
      left.className = "lb-left";

      const rank = document.createElement("span");
      rank.className = "lb-rank";
      rank.textContent = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;

      const nameSpan = document.createElement("span");
      nameSpan.textContent = entry.name;

      left.appendChild(rank);
      left.appendChild(nameSpan);

      if (entry.isMe) {
        const tag = document.createElement("span");
        tag.className = "lb-tag";
        tag.textContent = "DU";
        left.appendChild(tag);
      } else if (entry.isFriend) {
        const tag = document.createElement("span");
        tag.className = "lb-tag";
        tag.textContent = "FREUND";
        left.appendChild(tag);
      }

      const score = document.createElement("span");
      score.className = "lb-score";
      score.textContent = `${entry.meters} m`;

      row.appendChild(left);
      row.appendChild(score);
      leaderboardListEl.appendChild(row);
    });
  }

  function syncSettingsUI() {
    const mVol = getMusicVol();
    const sVol = getSfxVol();

    musicVolumeSlider.value = String(mVol);
    musicVolLabel.textContent = mVol === 0 ? "Aus" : `${mVol}%`;

    sfxVolumeSlider.value = String(sVol);
    sfxVolLabel.textContent = sVol === 0 ? "Aus" : `${sVol}%`;

    if (document.activeElement !== playerNameInput) {
      playerNameInput.value = saveData.playerName || "Spieler";
    }
    updateMusicVolume();
    updateSfxVolume();
  }
  syncSettingsUI();

  async function savePlayerName(showFeedback = true) {
    const clean = sanitizeName(playerNameInput.value);
    const nextName = clean || "Spieler";

    if (sb && navigator.onLine && nextName.toLowerCase() !== "spieler") {
      const res = await syncProfileToCloud(nextName);
      if (res && res.taken) {
        SFX.slam();
        playerNameInput.value = saveData.playerName || "Spieler";
        if (showFeedback) showToast(`"${nextName}" ist leider schon vergeben!`);
        return;
      }
      if (res && !res.ok && !res.offline) {
        SFX.slam();
        if (showFeedback) showToast(`Cloud-Fehler: ${res.error || "Unbekannt"}`);
        return;
      }
    }

    saveData.playerName = nextName;
    playerNameInput.value = nextName;
    persistSave();
    updateOnlinePresence(gameState === STATE.PLAYING);

    if (showFeedback) {
      SFX.coin(3);
      saveNameBtn.textContent = "Gespeichert ✓";
      saveNameBtn.classList.add("saved");
      setTimeout(() => {
        saveNameBtn.textContent = "Speichern";
        saveNameBtn.classList.remove("saved");
      }, 1300);
      showToast(`Username reserviert: ${saveData.playerName}`);
    }
  }

  function shareChallengeLink() {
    initAudio();
    SFX.uiClick();
    const scoreToShare = Math.max(50, saveData.bestMeters, Math.floor(meters));
    const myName = saveData.playerName || "Spieler";
    const safeName = encodeURIComponent(myName);
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const shareUrl = `${baseUrl}?rival=${safeName}:${scoreToShare}`;
    const { rank } = getPlayerRankInfo();

    let shareText = `Ich bin bei HORIZON auf Platz #${rank} mit ${scoreToShare} m! Schlägst du meine Markierung auf der Straße?`;
    if (activeChallenge && scoreToShare > activeChallenge.meters) {
      shareText = `Revanche in HORIZON: Ich habe deine ${activeChallenge.meters} m gerade mit ${scoreToShare} m geschlagen! Hol dir Platz 1 zurück:`;
    }

    if (navigator.share) {
      navigator.share({ title: "HORIZON Duell", text: shareText, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`).then(() => {
        showToast("Duell-Link & Nachricht kopiert!");
      }).catch(() => {
        showToast("Rekord zum Teilen: " + scoreToShare + " m");
      });
    } else {
      showToast("Link bereit: " + shareUrl);
    }
  }

  function openModal(modal, renderFn) {
    return (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      if (renderFn) renderFn();
      modal.classList.remove("hidden");
    };
  }

  function closeModal(modal, onBeforeClose) {
    if (onBeforeClose) onBeforeClose();
    SFX.uiClick();
    modal.classList.add("hidden");
  }

  // Klick auf dunklen Modal-Hintergrund schließt das Fenster
  [shopModal, leaderboardModal, settingsModal, friendsModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal(modal, modal === settingsModal ? () => savePlayerName(false) : null);
      }
    });
  });

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFullscreen();
    });
  }

  if (rotateBackBtn) {
    rotateBackBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      pendingPlayAfterRotate = false;
      if (gameState === STATE.PLAYING) {
        gameState = STATE.START;
        updateOnlinePresence(false);
        startPanel.classList.remove("hidden");
        gameoverPanel.classList.add("hidden");
        overlay.classList.remove("hidden");
      }
      applyViewportLayout();
    });
  }

  openFriendsTopBtn.addEventListener("click", openModal(friendsModal, () => {
    loadCloudSocial();
    renderFriendsModal();
  }));

  document.getElementById("close-friends").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(friendsModal);
  });

  sendFriendReqBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    sendFriendRequestByName();
  });

  onlineFriendInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      sendFriendRequestByName();
    }
  });

  exitSpectateBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    stopSpectating(false);
  });

  document.getElementById("start-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    resetGame();
  });

  document.getElementById("restart-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    if (performance.now() < gameOverLockUntil) return;
    initAudio();
    SFX.uiClick();
    resetGame();
  });

  document.getElementById("open-shop-start").addEventListener("click", openModal(shopModal, renderShop));
  document.getElementById("open-shop-go").addEventListener("click", openModal(shopModal, renderShop));
  document.getElementById("close-shop").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(shopModal);
  });

  document.getElementById("open-leaderboard-top").addEventListener("click", openModal(leaderboardModal, renderLeaderboard));
  document.getElementById("open-lb-start").addEventListener("click", openModal(leaderboardModal, renderLeaderboard));
  document.getElementById("close-leaderboard").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(leaderboardModal);
  });

  document.getElementById("open-settings-top").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("open-set-start").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("close-settings").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(settingsModal, () => savePlayerName(false));
  });

  document.getElementById("share-challenge-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    shareChallengeLink();
  });
  document.getElementById("share-lb-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    shareChallengeLink();
  });

  musicVolumeSlider.addEventListener("input", (e) => {
    e.stopPropagation();
    initAudio();
    const val = Math.max(0, Math.min(100, parseInt(musicVolumeSlider.value, 10) || 0));
    saveData.musicVolume = val;
    saveData.musicEnabled = val > 0;
    musicVolLabel.textContent = val === 0 ? "Aus" : `${val}%`;
    updateMusicVolume();
  });

  musicVolumeSlider.addEventListener("change", (e) => {
    e.stopPropagation();
    persistSave();
  });

  sfxVolumeSlider.addEventListener("input", (e) => {
    e.stopPropagation();
    initAudio();
    const val = Math.max(0, Math.min(100, parseInt(sfxVolumeSlider.value, 10) || 0));
    saveData.sfxVolume = val;
    saveData.sfxEnabled = val > 0;
    sfxVolLabel.textContent = val === 0 ? "Aus" : `${val}%`;
    updateSfxVolume();
  });

  sfxVolumeSlider.addEventListener("change", (e) => {
    e.stopPropagation();
    persistSave();
    if (saveData.sfxVolume > 0) SFX.coin(2);
  });

  saveNameBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    savePlayerName(true);
    playerNameInput.blur();
  });

  playerNameInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      initAudio();
      savePlayerName(true);
      playerNameInput.blur();
    }
  });

  playerNameInput.addEventListener("change", () => {
    savePlayerName(false);
  });

  function addFriendFromInput() {
    initAudio();
    const raw = (friendCodeInput.value || "").trim();
    if (!raw) return;

    // Akzeptiert Link (?rival=Name:Meter) ODER direkt "Name:Meter"
    let payload = raw;
    if (raw.includes("rival=")) {
      try {
        const u = new URL(raw);
        payload = u.searchParams.get("rival") || raw;
      } catch (_) {}
    }

    const idx = payload.lastIndexOf(":");
    if (idx === -1) {
      showToast("Format: Name:Meter (z. B. Max:1450)");
      return;
    }

    const cleanName = sanitizeName(decodeURIComponent(payload.slice(0, idx))) || "Freund";
    const score = Math.max(50, Math.min(999999, parseInt(payload.slice(idx + 1).replace(/\D/g, ""), 10) || 0));
    if (!score) {
      showToast("Ungültige Meterzahl.");
      return;
    }

    const existing = saveData.rivals.find((r) => r.name.toLowerCase() === cleanName.toLowerCase());
    if (existing) existing.meters = Math.max(existing.meters, score);
    else saveData.rivals.push({ name: cleanName, meters: score, isFriend: true });

    friendCodeInput.value = "";
    persistSave();
    renderLeaderboard();
    SFX.coin(4);
    showToast(`${cleanName} (${score} m) hinzugefügt!`);
  }

  addFriendBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    addFriendFromInput();
  });

  friendCodeInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      addFriendFromInput();
    }
  });

  exportSaveBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    try {
      const code = "HZ1-" + btoa(unescape(encodeURIComponent(JSON.stringify(saveData))));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => showToast("Backup-Code kopiert!")).catch(() => window.prompt("Backup-Code kopieren:", code));
      } else {
        window.prompt("Backup-Code kopieren:", code);
      }
    } catch (_) {
      showToast("Backup konnte nicht erstellt werden.");
    }
  });

  importSaveBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    const input = window.prompt("Backup-Code (HZ1-...) hier einfügen:");
    if (!input) return;
    try {
      const clean = input.trim().replace(/^HZ1-/, "");
      const parsed = JSON.parse(decodeURIComponent(escape(atob(clean))));
      if (typeof parsed.coins !== "number" || typeof parsed.bestMeters !== "number") throw new Error("invalid");
      saveData = { ...saveData, ...parsed };
      if (!saveData.playerId) saveData.playerId = createPlayerId();
      if (!Array.isArray(saveData.rivals)) saveData.rivals = [];
      persistSave();
      syncSettingsUI();
      initOnline();
      SFX.newZone();
      showToast(`Spielstand & Freunde geladen: ${saveData.playerName} (${saveData.coins} ●)`);
    } catch (_) {
      SFX.slam();
      showToast("Ungültiger Backup-Code.");
    }
  });

  // ==========================================
  // 7. STEUERUNG (Touch, Maus & Tastatur)
  // ==========================================
  function anyModalOpen() {
    return !shopModal.classList.contains("hidden") ||
           !leaderboardModal.classList.contains("hidden") ||
           !settingsModal.classList.contains("hidden") ||
           !friendsModal.classList.contains("hidden");
  }

  function triggerJumpPress() {
    if (isPortraitBlocked || anyModalOpen()) return;
    initAudio();
    if (gameState !== STATE.PLAYING) return;
    player.jumpBufferTimer = 0.11;
    player.holdingJump = true;
  }

  function triggerJumpRelease() {
    player.holdingJump = false;
    if (gameState === STATE.PLAYING && !player.grounded && player.vy < -150) {
      player.vy *= JUMP_CUT_FACTOR;
    }
  }

  window.addEventListener("keydown", (e) => {
    if (
      document.activeElement === playerNameInput ||
      document.activeElement === friendCodeInput ||
      document.activeElement === onlineFriendInput
    ) return;
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (spectating.active) {
        stopSpectating(false);
        return;
      }
      if (anyModalOpen()) {
        shopModal.classList.add("hidden");
        leaderboardModal.classList.add("hidden");
        friendsModal.classList.add("hidden");
        if (!settingsModal.classList.contains("hidden")) {
          savePlayerName(false);
          settingsModal.classList.add("hidden");
        }
        return;
      }
    }
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Enter") {
      e.preventDefault();
      if (gameState !== STATE.PLAYING && !anyModalOpen() && !isPortraitBlocked) {
        if (performance.now() >= gameOverLockUntil) {
          initAudio();
          resetGame();
        }
      } else if (e.code !== "Enter") {
        triggerJumpPress();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      triggerJumpRelease();
    }
  });

  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (spectating.active) return;
    if (gameState === STATE.PLAYING) requestNativeFullscreen();
    triggerJumpPress();
  }, { passive: false });

  canvas.addEventListener("touchend", (e) => {
    e.preventDefault();
    triggerJumpRelease();
  }, { passive: false });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0) triggerJumpPress();
  });
  window.addEventListener("mouseup", () => triggerJumpRelease());

  // ==========================================
  // 8. PARTIKEL, SCHOCKWELLEN & TEXTE
  // ==========================================
  function spawnDust(x, y, count = 6, color = "rgba(255,255,255,0.48)") {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y,
        vx: -Math.random() * 140 - 40,
        vy: -Math.random() * 90 - 15,
        size: Math.random() * 3.6 + 1.8,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.52,
        color
      });
    }
  }

  function spawnSparks(x, y, count = 12, color = "#ffd166") {
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * 2 * Math.random();
      const spd = 90 + Math.random() * 210;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        size: Math.random() * 3.4 + 1.8,
        life: 0.4 + Math.random() * 0.24,
        maxLife: 0.64,
        color
      });
    }
  }

  function addFloatingText(text, x, y, color = "#ffd166") {
    floatingTexts.push({
      text, x, y,
      vy: -55,
      life: 1.2,
      maxLife: 1.2,
      color
    });
  }

  // ==========================================
  // 9. HINDERNISSE, MÜNZEN & POWER-UPS
  // ==========================================
  function spawnCoinArc(centerX, peakY, count = 3, spreadX = 44, curve = 22) {
    for (let i = 0; i < count; i++) {
      const norm = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      coins.push({
        x: centerX + norm * spreadX,
        y: peakY + norm * norm * curve,
        bob: Math.random() * Math.PI * 2
      });
    }
  }

  function spawnObstacle(env) {
    const x = width + 80;
    const roll = Math.random();
    const seed = Math.random() * 100;

    let type = "small";
    if (meters > 160 && lastObstacleType !== "bird" && roll < 0.28) {
      type = "bird";
    } else if (roll < 0.64) {
      type = "small";
    } else {
      type = "tall";
    }
    lastObstacleType = type;

    if (type === "bird") {
      obstacles.push({
        type: "bird",
        biomeId: env.biomeId,
        seed,
        x, y: groundY - 56, w: 66, h: 86,
        wingPhase: Math.random() * Math.PI * 2,
        extraSpeed: 65,
        whooshed: false,
        cleared: false
      });
      if (Math.random() < 0.85) spawnCoinArc(x + 33, groundY - 18, 3, 42, 0);
      return 25;
    }

    if (type === "small") {
      const smallCount = env.biomeId === "village" ? 5 : env.biomeId === "city" ? 4 : 3;
      let styleIdx = Math.floor(Math.random() * smallCount);
      if (styleIdx === lastSmallStyle) styleIdx = (styleIdx + 1) % smallCount;
      lastSmallStyle = styleIdx;

      obstacles.push({
        type: "small",
        variant: styleIdx,
        biomeId: env.biomeId,
        seed,
        x, y: groundY, w: 46, h: 31,
        cleared: false
      });
      if (Math.random() < 0.68) spawnCoinArc(x + 23, groundY - 64, 3, 40, 20);
      return 0;
    }

    const tallCount = env.biomeId === "village" ? 4 : 3;
    let tallIdx = Math.floor(Math.random() * tallCount);
    if (tallIdx === lastTallStyle) tallIdx = (tallIdx + 1) % tallCount;
    lastTallStyle = tallIdx;

    obstacles.push({
      type: "tall",
      variant: tallIdx,
      biomeId: env.biomeId,
      seed,
      x, y: groundY, w: 36, h: 65,
      cleared: false
    });
    if (Math.random() < 0.72) spawnCoinArc(x + 18, groundY - 104, 3, 46, 24);
    return 75;
  }

  function spawnPowerup(x) {
    const types = ["turbo", "magnet", "shield"];
    const pool = powerState.hasShield ? ["turbo", "magnet"] : types;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    powerups.push({ kind, x, y: groundY - 46, bob: Math.random() * Math.PI * 2 });
  }

  function checkMissionProgress() {
    const m = getCurrentMission();
    let currentVal = 0;
    if (m.type === "obstacles") currentVal = obstaclesCleared;
    else if (m.type === "coins") currentVal = runCoins;
    else if (m.type === "meters") currentVal = Math.floor(meters);
    else if (m.type === "powerups") currentVal = powerupsCollected;

    if (currentVal >= m.target) {
      saveData.missionIndex += 1;
      addStageCoins(m.reward);
      persistSave();
      SFX.newZone();
      addFloatingText(`MISSION ERFÜLLT! +${m.reward} ● (UNGESICHERT)`, width * 0.5, height * 0.24, "#4ade80");
    }
  }

  // ==========================================
  // 10. UPDATE-SCHLEIFE
  // ==========================================
  function update(dt) {
    if (isPortraitBlocked || anyModalOpen()) return;

    if (shakeTime > 0) shakeTime -= dt;
    if (hudPulse > 0) hudPulse = Math.max(0, hudPulse - dt * 2.2);

    const env = getEnvironment(meters);
    updateWeatherParticles(dt, env.weather, env.weatherIntensity);

    if (env.stars > 0.5 && !shootingStar && Math.random() < dt * 0.32) {
      shootingStar = {
        x: width * (0.35 + Math.random() * 0.6),
        y: groundY * (0.06 + Math.random() * 0.24),
        vx: -480, vy: 175, life: 0.6
      };
    }
    if (shootingStar) {
      shootingStar.x += shootingStar.vx * dt;
      shootingStar.y += shootingStar.vy * dt;
      shootingStar.life -= dt;
      if (shootingStar.life <= 0) shootingStar = null;
    }

    if (env.spaceFactor > 0.35 && spaceComets.length < 2 && Math.random() < dt * 0.26 * env.spaceFactor) {
      spaceComets.push({
        x: width + 80, y: groundY * (0.1 + Math.random() * 0.35),
        vx: -(160 + Math.random() * 120), vy: 28 + Math.random() * 25,
        size: 4 + Math.random() * 3,
        hue: Math.random() < 0.5 ? "#7dd3fc" : "#f472b6"
      });
    }
    for (let i = spaceComets.length - 1; i >= 0; i--) {
      const sc = spaceComets[i];
      sc.x += sc.vx * dt;
      sc.y += sc.vy * dt;
      if (sc.x < -160 || sc.y > groundY) spaceComets.splice(i, 1);
    }

    if (spectating.active) {
      worldOffset += speed * dt;
      player.runCycle += dt * (speed * 0.032);
      for (const o of obstacles) o.x -= speed * dt;
      for (const c of coins) c.x -= speed * dt;
      updateScarf(dt, speed);
      return;
    }

    if (gameState !== STATE.PLAYING) {
      player.runCycle += dt * 4.2;
      updateScarf(dt, 190);
      return;
    }

    broadcastAccum += dt;
    if (broadcastAccum >= 0.07) {
      broadcastAccum = 0;
      sendLiveFrame(false);
    }

    if (powerState.turboTimer > 0) {
      powerState.turboTimer -= dt;
      if (powerState.turboTimer <= 0) {
        powerState.turboTimer = 0;
        powerState.graceTimer = 1.05;
        spawnSparks(player.x, player.y - 22, 16, "#38bdf8");
      }
    }
    if (powerState.magnetTimer > 0) powerState.magnetTimer = Math.max(0, powerState.magnetTimer - dt);
    if (powerState.graceTimer > 0) powerState.graceTimer = Math.max(0, powerState.graceTimer - dt);

    const progressRatio = Math.min(1, meters / RAMP_METERS);
    const speedCurve = Math.pow(progressRatio, 1.15);
    const normalSpeed = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * speedCurve;
    speed = powerState.turboTimer > 0 ? normalSpeed * 1.32 : normalSpeed;

    const stepPx = speed * dt;
    worldOffset += stepPx;
    meters += stepPx / 28;

    for (const r of runRivalMarkers) {
      if (!r.passed && meters >= r.meters) {
        r.passed = true;
        const isActiveDuel = activeChallenge && r.isFriend && r.name.toLowerCase() === activeChallenge.name.toLowerCase() && r.meters >= activeChallenge.meters;
        const overtakeBonus = isActiveDuel ? 50 : (r.isFriend ? 30 : 15);
        addStageCoins(overtakeBonus);

        if (isActiveDuel) {
          activeChallenge.beatenThisRun = true;
          SFX.newZone();
          spawnSparks(player.x, player.y - 40, 24, "#4ade80");
          addFloatingText(`⚔️ DUELL GEWONNEN: ${r.name.toUpperCase()}! (+${overtakeBonus} ●)`, width * 0.5, height * 0.24, "#4ade80");
        } else {
          SFX.overtake();
          spawnSparks(player.x, player.y - 40, 14, r.isFriend ? "#38bdf8" : "#ffd166");
          addFloatingText(`ÜBERHOLT: ${r.name.toUpperCase()}! (+${overtakeBonus} ●)`, width * 0.5, height * 0.25, r.isFriend ? "#38bdf8" : "#ffd166");
        }
      }
    }

    const currentBiomeIdx = Math.min(Math.floor(meters / BIOME_LENGTH), BIOMES.length - 1);
    if (currentBiomeIdx > lastBiomeIndex) {
      lastBiomeIndex = currentBiomeIdx;
      SFX.newZone();
      addStageCoins(30);
      addFloatingText(`${BIOMES[currentBiomeIdx].name.toUpperCase()} (+30 ●)`, width * 0.5, height * 0.30, "#ffffff");
    }

    if (meters >= nextMilestone) {
      milestonesReached += 1;
      hudPulse = 1.0;

      const bonus = nextMilestone % 1000 === 0 ? 20 : 10;
      const bankedNow = stageCoins + bonus;
      securedCoins += bankedNow;
      runCoins += bonus;
      saveData.coins += bankedNow;
      stageCoins = 0;
      persistSave();
      updateLiveCoinHUD(true);

      SFX.milestone();
      addFloatingText(`ETAPPE ${nextMilestone} m GESICHERT! +${bankedNow} ●`, width * 0.5, height * 0.36, "#4ade80");
      nextMilestone += 250;
    }

    checkMissionProgress();

    if (player.grounded) player.coyoteTimer = 0.085;
    else player.coyoteTimer -= dt;

    if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;

    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      const cid = getActiveCharacter().id;
      player.vy = JUMP_VELOCITY;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.jumpHoldTimer = 0;
      player.airTime = 0;
      player.flipAngle = 0;
      player.scaleX = cid === "frog" || cid === "kangaroo" ? 0.72 : cid === "cat" ? 0.84 : 0.78;
      player.scaleY = cid === "frog" || cid === "kangaroo" ? 1.32 : cid === "cat" ? 1.18 : 1.24;
      SFX.jump(cid);
      const dustCol = cid === "wizard" ? "#38bdf8" : cid === "phoenix" ? "#fde047" : cid === "dragon" ? "#fb923c" : cid === "cosmic" ? "#c084fc" : "rgba(255,255,255,0.48)";
      spawnDust(player.x, groundY, cid === "cat" || cid === "ghost" ? 3 : 6, dustCol);
    }

    if (player.holdingJump && !player.grounded && player.vy < 0 && player.jumpHoldTimer < MAX_HOLD_TIME) {
      player.vy += HOLD_BOOST * dt;
      player.jumpHoldTimer += dt;
    }

    if (!player.grounded) {
      player.airTime += dt;
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;

      const cid = getActiveCharacter().id;
      if (cid === "ninja") {
        player.flipAngle += dt * 13.5;
      } else if (cid === "panda") {
        player.flipAngle += dt * 15.5;
      } else if (cid === "skater") {
        player.flipAngle += dt * 17.5;
      } else if ((cid === "astro" || cid === "mecha" || cid === "dragon" || cid === "phoenix" || cid === "wizard" || cid === "cosmic") && Math.random() < dt * 28) {
        const sparkCol = cid === "astro" || cid === "mecha" ? "#38bdf8"
          : cid === "phoenix" ? "#ffd166"
          : cid === "dragon" ? "#fb923c"
          : cid === "wizard" ? "#a78bfa"
          : "#e879f9";
        spawnDust(player.x - 10, player.y - 12, 1, sparkCol);
      }

      if (player.y >= groundY) {
        const impactVy = player.vy;
        const cidLand = getActiveCharacter().id;
        player.y = groundY;
        player.vy = 0;
        player.grounded = true;
        player.airTime = 0;
        player.flipAngle = 0;
        player.scaleX = cidLand === "cat" ? 1.16 : 1.24;
        player.scaleY = cidLand === "cat" ? 0.84 : 0.78;
        SFX.land(cidLand);
        spawnDust(player.x, groundY, cidLand === "cat" || cidLand === "ghost" ? 2 : 5);
        if (impactVy > 760 || cidLand === "knight" || cidLand === "mecha") {
          shockwaves.push({ x: player.x, y: groundY, r: 6, maxR: cidLand === "knight" ? 50 : 40, life: 0.24, maxLife: 0.24 });
        }
      }
    } else {
      player.runCycle += dt * (speed * 0.034);
      const activeTrail = getActiveTrail();
      const trailColor = powerState.turboTimer > 0 ? "#38bdf8" : activeTrail.color;
      if (Math.random() < dt * (powerState.turboTimer > 0 ? 32 : 16)) {
        spawnDust(player.x - 14, groundY - 3, 1, trailColor);
      }
    }

    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 18);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 18);

    updateScarf(dt, speed);

    nextSpawnDist -= stepPx;
    if (nextSpawnDist <= 0) {
      const extraRecovery = spawnObstacle(env);
      const minGap = speed * 0.78 + extraRecovery;
      const maxGap = speed * 1.24 + extraRecovery;
      const gap = minGap + Math.random() * (maxGap - minGap);
      nextSpawnDist = gap;

      if (meters >= nextPowerupMeters) {
        spawnPowerup(width + 80 + gap * 0.5);
        nextPowerupMeters = meters + 360 + Math.random() * 140;
      }
    }

    const currentH = player.h;
    const playerCenterY = player.y - currentH * 0.5;

    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      pu.x -= stepPx;
      pu.bob += dt * 5;

      const dist = Math.hypot(player.x - pu.x, playerCenterY - pu.y);
      if (dist < 36) {
        powerupsCollected += 1;
        SFX.powerup();
        if (pu.kind === "turbo") {
          powerState.turboTimer = powerState.turboMax;
          const label = env.spaceFactor > 0.5 ? "RAUMGLEITER • IMMUN!" : "TURBO-AUTO • IMMUN!";
          addFloatingText(label, player.x + 30, player.y - 68, "#38bdf8");
          spawnSparks(pu.x, pu.y, 18, "#38bdf8");
        } else if (pu.kind === "magnet") {
          powerState.magnetTimer = powerState.magnetMax;
          addFloatingText("MÜNZ-MAGNET AKTIV!", player.x + 30, player.y - 68, "#f472b6");
          spawnSparks(pu.x, pu.y, 18, "#f472b6");
        } else {
          powerState.hasShield = true;
          addFloatingText("ENERGIE-SCHILD AKTIV!", player.x + 30, player.y - 68, "#4ade80");
          spawnSparks(pu.x, pu.y, 18, "#4ade80");
        }
        powerups.splice(i, 1);
        continue;
      }
      if (pu.x < -50) powerups.splice(i, 1);
    }

    const magnetRadius = powerState.magnetTimer > 0 ? 340 : 72;
    const magnetPull = powerState.magnetTimer > 0 ? 780 : 380;

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.x -= stepPx;
      c.bob += dt * 6;

      const dx = player.x - c.x;
      const dy = playerCenterY - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRadius) {
        c.x += (dx / (dist || 1)) * magnetPull * dt;
        c.y += (dy / (dist || 1)) * magnetPull * dt;
      }

      if (dist < 28) {
        addStageCoins(1);
        coinStreak += 1;
        SFX.coin(coinStreak);
        spawnSparks(c.x, c.y, 6, "#ffd166");
        coins.splice(i, 1);
        continue;
      }

      if (c.x < -40) {
        coinStreak = 0;
        coins.splice(i, 1);
      }
    }

    const pBox = {
      left: player.x - player.w * 0.32,
      right: player.x + player.w * 0.32,
      top: player.y - currentH + 5,
      bottom: player.y - 2
    };

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      const obsStep = (speed + (obs.extraSpeed || 0)) * dt;
      obs.x -= obsStep;

      if (obs.type === "bird") {
        obs.wingPhase += dt * 14;
        if (!obs.whooshed && obs.x < width * 0.85) {
          obs.whooshed = true;
          SFX.birdWhoosh(obs.biomeId);
        }
      }

      const oBox = {
        left: obs.x + 5,
        right: obs.x + obs.w - 5,
        top: obs.y - obs.h + 4,
        bottom: obs.y - (obs.type === "bird" ? 3 : 0)
      };

      const overlapX = pBox.right > oBox.left && pBox.left < oBox.right;
      const overlapY = pBox.bottom > oBox.top && pBox.top < oBox.bottom;

      if (overlapX && overlapY) {
        if (powerState.turboTimer > 0) {
          SFX.smash();
          shakeTime = 0.14;
          shakeStrength = 6;
          obstaclesCleared += 1;
          addStageCoins(3);
          spawnSparks(obs.x + obs.w * 0.5, obs.y - obs.h * 0.5, 16, "#38bdf8");
          addFloatingText("+3 ●", obs.x + obs.w * 0.5, obs.y - obs.h - 10, "#38bdf8");
          obstacles.splice(i, 1);
          continue;
        }

        if (powerState.hasShield) {
          powerState.hasShield = false;
          powerState.graceTimer = 0.9;
          SFX.shieldBreak();
          shakeTime = 0.2;
          shakeStrength = 8;
          obstaclesCleared += 1;
          spawnSparks(player.x, playerCenterY, 22, "#4ade80");
          addFloatingText("SCHILD RETTET!", player.x + 24, player.y - 54, "#4ade80");
          obstacles.splice(i, 1);
          continue;
        }

        if (powerState.graceTimer > 0) {
          obstacles.splice(i, 1);
          continue;
        }

        triggerGameOver(env);
        return;
      }

      if (!obs.cleared && oBox.right < pBox.left) {
        obs.cleared = true;
        obstaclesCleared += 1;
      }

      if (obs.x + obs.w < -80) obstacles.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 10 * dt;
      sw.life -= dt;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 450 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  function triggerGameOver(env) {
    gameState = STATE.GAMEOVER;
    gameOverLockUntil = performance.now() + 300;
    shakeTime = 0.32;
    shakeStrength = 10;
    SFX.crash();
    updateMusicVolume();

    spawnSparks(player.x, player.y - player.h * 0.5, 24, getActiveColor().accent);

    const finalMeters = Math.floor(meters);
    const isNewBest = finalMeters > saveData.bestMeters;
    if (isNewBest) saveData.bestMeters = finalMeters;
    persistSave();
    sendLiveFrame(true);
    updateOnlinePresence(false);
    if (isNewBest) syncProfileToCloud();

    const { rank, total } = getPlayerRankInfo();
    const wonDuel = activeChallenge && finalMeters > activeChallenge.meters;

    if (wonDuel) {
      goBadge.textContent = `⚔️ DUELL GEWONNEN • RANG #${rank}`;
      goBadge.classList.add("new-record");
      goRecordDiffEl.textContent = `Du hast ${activeChallenge.name} um ${finalMeters - activeChallenge.meters} m geschlagen!`;
      shareChallengeBtn.textContent = "Revanche senden";
    } else if (isNewBest && finalMeters > 0) {
      goBadge.textContent = `NEUER REKORD • RANG #${rank}/${total}`;
      goBadge.classList.add("new-record");
      goRecordDiffEl.textContent = "Neue Bestmarke! Fordere jetzt deine Freunde heraus.";
      shareChallengeBtn.textContent = "Rekord teilen";
    } else {
      goBadge.textContent = `${env.biomeName.toUpperCase()} • RANG #${rank}/${total}`;
      goBadge.classList.remove("new-record");
      const nextRival = runRivalMarkers.find((r) => r.meters > finalMeters);
      if (nextRival && nextRival.meters - finalMeters <= 350) {
        goRecordDiffEl.textContent = `Knapp! Nur noch ${nextRival.meters - finalMeters} m bis ${nextRival.name}`;
      } else {
        const diff = Math.max(0, saveData.bestMeters - finalMeters);
        goRecordDiffEl.textContent = diff > 0 ? `Noch ${diff} m bis zu deinem Rekord` : "Rekord eingestellt!";
      }
      shareChallengeBtn.textContent = "Herausfordern";
    }

    const journeyPct = Math.min(100, Math.round((finalMeters / 10000) * 100));
    journeyFillEl.style.width = `${journeyPct}%`;

    const lostCoins = stageCoins;
    const totalCollected = securedCoins + lostCoins;
    stageCoins = 0;

    goScoreEl.textContent = `${finalMeters} m`;
    statCollectedEl.textContent = `${totalCollected}`;
    statLostEl.textContent = lostCoins > 0 ? `-${lostCoins}` : "0";
    statLostEl.classList.toggle("has-loss", lostCoins > 0);
    statSecuredEl.textContent = `+${securedCoins}`;
    statBestEl.textContent = `${saveData.bestMeters} m`;
    statObstaclesEl.textContent = `${obstaclesCleared}`;
    statMilestonesEl.textContent = `${milestonesReached}`;

    startPanel.classList.add("hidden");
    gameoverPanel.classList.remove("hidden");
    overlay.classList.remove("hidden");
  }

  function updateScarf(dt, currentSpeed) {
    const charId = getActiveCharacter().id;
    const isTailChar = charId === "wolf" || charId === "fox" || charId === "dragon" || charId === "phoenix";
    const currentH = player.h;

    const pounceTailLift = (isTailChar && !player.grounded) ? Math.max(-10, Math.min(12, -player.vy * 0.016)) : 0;
    const anchorX = isTailChar ? player.x - 14 : player.x - 4;
    const anchorY = isTailChar ? player.y - 16 - pounceTailLift * 0.4 : player.y - currentH + 12;

    player.scarfPoints[0].x = anchorX;
    player.scarfPoints[0].y = anchorY;

    for (let i = 1; i < player.scarfPoints.length; i++) {
      const prev = player.scarfPoints[i - 1];
      const curr = player.scarfPoints[i];
      curr.x -= currentSpeed * 0.56 * dt;
      curr.y += (Math.sin(worldOffset * 0.032 + i * 0.85) * 34 - pounceTailLift * 2.5) * dt;

      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      const segLen = isTailChar ? 5.2 : 6.2;
      if (dist > segLen) {
        curr.x = prev.x + (dx / dist) * segLen;
        curr.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  function updateWeatherParticles(dt, weatherId, intensity) {
    if ((weatherId !== "rain" && weatherId !== "snow") || intensity <= 0.01) {
      for (let i = weatherParticles.length - 1; i >= 0; i--) {
        const wp = weatherParticles[i];
        wp.x -= 80 * dt;
        wp.y += wp.speed * dt;
        if (wp.y > height || wp.x < -50) weatherParticles.splice(i, 1);
      }
      return;
    }

    const maxCount = weatherId === "snow" ? 30 : 90;
    const targetCount = Math.round(maxCount * intensity);

    while (weatherParticles.length < targetCount) {
      weatherParticles.push({
        x: Math.random() * (width + 200),
        y: -10 - Math.random() * height * 0.4,
        speed: weatherId === "snow" ? 32 + Math.random() * 22 : 460 + Math.random() * 210,
        len: weatherId === "snow" ? 2.2 + Math.random() * 1.8 : 11 + Math.random() * 9,
        sway: Math.random() * Math.PI * 2
      });
    }

    for (let i = weatherParticles.length - 1; i >= 0; i--) {
      const wp = weatherParticles[i];
      if (weatherId === "snow") {
        wp.sway += dt * 2.2;
        wp.x -= (18 + speed * 0.08 + Math.sin(wp.sway) * 14) * dt;
        wp.y += wp.speed * dt;
      } else {
        wp.x -= (wp.speed * 0.36 + speed * 0.2) * dt;
        wp.y += wp.speed * dt;
      }

      if (wp.y > height || wp.x < -50) {
        if (weatherParticles.length > targetCount) weatherParticles.splice(i, 1);
        else { wp.x = Math.random() * (width + 250); wp.y = -15; }
      }
    }
  }

  // ==========================================
  // 11. HINTERGRUND-WELTEN
  // ==========================================
  function drawBiomeLayer(biomeId, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const now = performance.now();

    if (biomeId === "village") {
      ctx.strokeStyle = "rgba(30, 41, 59, 0.35)";
      ctx.lineWidth = 1.5;
      for (let b = 0; b < 3; b++) {
        const bx = ((width * 0.7 - now * 0.018 + b * 45) % (width + 120) + (width + 120)) % (width + 120) - 60;
        const by = groundY * 0.22 + Math.sin(now * 0.002 + b) * 12 + b * 14;
        const flap = Math.sin(now * 0.007 + b * 2) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 6, by + flap);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 6, by + flap);
        ctx.stroke();
      }

      const slotW = 310;
      const shift = (worldOffset * 0.22) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const idx = Math.floor((worldOffset * 0.22 + x) / slotW);
        const bx = x - shift;
        const r1 = hash(idx);
        const r2 = hash(idx + 99);

        if (r1 < 0.28) {
          ctx.fillStyle = "rgba(153, 27, 27, 0.65)";
          ctx.fillRect(bx + 12, groundY - 36, 48, 36);
          ctx.beginPath();
          ctx.moveTo(bx + 7, groundY - 36);
          ctx.lineTo(bx + 36, groundY - 56);
          ctx.lineTo(bx + 65, groundY - 36);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
          ctx.fillRect(bx + 64, groundY - 46, 14, 46);
          ctx.beginPath();
          ctx.arc(bx + 71, groundY - 46, 7, Math.PI, 0);
          ctx.fill();

          ctx.fillStyle = "rgba(248, 250, 252, 0.78)";
          ctx.fillRect(bx + 105, groundY - 12, 16, 8);
          ctx.fillRect(bx + 107, groundY - 4, 2, 4);
          ctx.fillRect(bx + 117, groundY - 4, 2, 4);
          ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
          ctx.fillRect(bx + 110, groundY - 11, 5, 4);
        } else if (r1 < 0.56) {
          ctx.fillStyle = "rgba(30, 41, 59, 0.56)";
          ctx.fillRect(bx + 24, groundY - 42, 18, 42);
          ctx.beginPath();
          ctx.moveTo(bx + 21, groundY - 42);
          ctx.lineTo(bx + 33, groundY - 72);
          ctx.lineTo(bx + 45, groundY - 42);
          ctx.closePath();
          ctx.fill();

          const vx = bx + 95 + r2 * 40;
          ctx.fillStyle = "rgba(248, 250, 252, 0.75)";
          ctx.beginPath();
          ctx.arc(vx, groundY - 22, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(vx - 3, groundY - 18, 6, 11);
          const wave = Math.sin(now * 0.008 + idx) * 4;
          ctx.strokeStyle = "rgba(248, 250, 252, 0.75)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(vx + 2, groundY - 16);
          ctx.lineTo(vx + 8, groundY - 22 + wave);
          ctx.stroke();
        } else if (r1 < 0.8) {
          const h1 = 26 + Math.round(r2 * 12);
          ctx.fillStyle = "rgba(30, 41, 59, 0.54)";
          ctx.fillRect(bx + 18, groundY - h1, 32, h1);
          ctx.beginPath();
          ctx.moveTo(bx + 14, groundY - h1);
          ctx.lineTo(bx + 34, groundY - h1 - 14);
          ctx.lineTo(bx + 54, groundY - h1);
          ctx.closePath();
          ctx.fill();

          const puff = (now * 0.02 + idx * 17) % 24;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.35 * (1 - puff / 24)})`;
          ctx.beginPath();
          ctx.arc(bx + 44 + puff * 0.3, groundY - h1 - 16 - puff, 3 + puff * 0.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "rgba(22, 101, 52, 0.45)";
          ctx.beginPath();
          ctx.arc(bx + 92, groundY - 16, 14, 0, Math.PI * 2);
          ctx.arc(bx + 108, groundY - 13, 11, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const wx = bx + 65;
          const wy = groundY - 62;
          ctx.strokeStyle = "rgba(226, 232, 240, 0.48)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(wx, groundY);
          ctx.lineTo(wx, wy);
          ctx.stroke();

          ctx.save();
          ctx.translate(wx, wy);
          ctx.rotate(now * 0.0018 + idx);
          ctx.lineWidth = 1.6;
          for (let b = 0; b < 3; b++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -20);
            ctx.stroke();
          }
          ctx.restore();

          ctx.fillStyle = "rgba(185, 28, 28, 0.55)";
          ctx.fillRect(bx + 145, groundY - 11, 14, 7);
          ctx.fillRect(bx + 151, groundY - 16, 7, 5);
        }
      }
    } else if (biomeId === "city") {
      const slotW = 260;
      const shift = (worldOffset * 0.2) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const idx = Math.floor((worldOffset * 0.2 + x) / slotW);
        const bx = x - shift;
        const r1 = hash(idx + 200);
        const r2 = hash(idx + 300);
        const hA = 52 + r1 * 62;
        const hB = 44 + r2 * 70;

        ctx.fillStyle = "rgba(15, 23, 42, 0.62)";
        ctx.fillRect(bx + 14, groundY - hA, 40, hA);
        ctx.fillRect(bx + 68, groundY - hB, 46, hB);

        if (idx % 4 === 0) {
          ctx.strokeStyle = "rgba(234, 179, 8, 0.42)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx + 135, groundY);
          ctx.lineTo(bx + 135, groundY - 96);
          ctx.lineTo(bx + 168, groundY - 96);
          ctx.stroke();
        }

        ctx.fillStyle = "rgba(253, 224, 71, 0.32)";
        for (let wy = groundY - hA + 10; wy < groundY - 14; wy += 13) {
          ctx.fillRect(bx + 21, wy, 4, 5);
          ctx.fillRect(bx + 34, wy, 4, 5);
        }
      }

      const bridgeY = groundY - 22;
      ctx.fillStyle = "rgba(30, 41, 59, 0.48)";
      ctx.fillRect(0, bridgeY, width, 4);
      for (let c = 0; c < 4; c++) {
        const carX = ((now * 0.06 + c * 280) % (width + 160)) - 80;
        ctx.fillStyle = c % 2 === 0 ? "rgba(248, 250, 252, 0.55)" : "rgba(239, 68, 68, 0.55)";
        ctx.fillRect(carX, bridgeY - 4, 12, 4);
      }
    } else if (biomeId === "coast") {
      ctx.fillStyle = "rgba(14, 116, 144, 0.42)";
      ctx.fillRect(0, groundY - 38, width, 24);

      ctx.strokeStyle = "rgba(224, 242, 254, 0.45)";
      ctx.lineWidth = 1.5;
      const waveShift = (now * 0.03 + worldOffset * 0.15) % 90;
      ctx.beginPath();
      for (let wx = -90; wx <= width + 90; wx += 90) {
        ctx.moveTo(wx - waveShift, groundY - 26);
        ctx.quadraticCurveTo(wx - waveShift + 22, groundY - 29, wx - waveShift + 45, groundY - 26);
      }
      ctx.stroke();

      ctx.fillStyle = "rgba(253, 230, 138, 0.34)";
      ctx.fillRect(0, groundY - 14, width, 14);

      const slotW = 520;
      const shift = (worldOffset * 0.18) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const idx = Math.floor((worldOffset * 0.18 + x) / slotW);
        const lx = x - shift + 110;

        if (idx % 2 === 0) {
          ctx.fillStyle = "rgba(248, 250, 252, 0.55)";
          ctx.beginPath();
          ctx.moveTo(lx - 7, groundY - 14);
          ctx.lineTo(lx - 4, groundY - 76);
          ctx.lineTo(lx + 4, groundY - 76);
          ctx.lineTo(lx + 7, groundY - 14);
          ctx.closePath();
          ctx.fill();

          const beamGrad = ctx.createLinearGradient(lx, groundY - 74, lx + 150, groundY - 105);
          beamGrad.addColorStop(0, "rgba(255, 243, 176, 0.38)");
          beamGrad.addColorStop(1, "rgba(255, 243, 176, 0)");
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(lx, groundY - 74);
          ctx.lineTo(lx + 155, groundY - 116);
          ctx.lineTo(lx + 155, groundY - 58);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
          ctx.beginPath();
          ctx.moveTo(lx, groundY - 38);
          ctx.lineTo(lx + 46, groundY - 38);
          ctx.lineTo(lx + 40, groundY - 31);
          ctx.lineTo(lx + 4, groundY - 31);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "rgba(248, 250, 252, 0.48)";
          ctx.fillRect(lx + 10, groundY - 45, 22, 7);
        }

        const sx = lx + 230;
        ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
        ctx.beginPath();
        ctx.moveTo(sx, groundY - 36);
        ctx.lineTo(sx, groundY - 58);
        ctx.lineTo(sx + 14, groundY - 36);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biomeId === "mountains") {
      const slotW = 580;
      const shift = (worldOffset * 0.2) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const gx = x - shift + 180;
        const gy = groundY - 96;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx - 180, gy - 18);
        ctx.lineTo(gx + 180, gy + 18);
        ctx.stroke();

        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.roundRect(gx - 9, gy + 4, 18, 11, 3);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy + 4);
        ctx.stroke();
      }
    } else if (biomeId === "stratosphere" || biomeId === "space") {
      ctx.fillStyle = "rgba(186, 210, 255, 0.14)";
      const cStep = 140;
      const cShift = (worldOffset * 0.14) % cStep;
      for (let x = -cStep; x <= width + cStep * 2; x += cStep) {
        const idx = Math.floor((worldOffset * 0.14 + x) / cStep);
        const r = 46 + Math.abs(Math.sin(idx * 2.1)) * 28;
        ctx.beginPath();
        ctx.arc(x - cShift, groundY - 14, r, Math.PI, 0);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawHorizonScenery(env) {
    if (env.spaceFactor < 0.85) {
      ctx.save();
      ctx.globalAlpha = 1 - env.spaceFactor;
      ctx.fillStyle = env.mtn1;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      const step = 95;
      const shift = (worldOffset * 0.06) % step;
      const jagged = env.biomeId === "mountains" ? 1.5 : env.biomeId === "city" ? 0.45 : 0.85;

      for (let x = -step; x <= width + step * 2; x += step) {
        const idx = Math.floor((worldOffset * 0.06 + x) / step);
        const h1 = (Math.sin(idx * 1.7) * 40 + Math.cos(idx * 0.65) * 20) * jagged;
        ctx.lineTo(x - shift, groundY - 122 - h1);
      }
      ctx.lineTo(width + step, groundY);
      ctx.closePath();
      ctx.fill();

      if (env.biomeId === "mountains") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
        for (let x = -step; x <= width + step * 2; x += step) {
          const idx = Math.floor((worldOffset * 0.06 + x) / step);
          const h1 = (Math.sin(idx * 1.7) * 40 + Math.cos(idx * 0.65) * 20) * jagged;
          if (h1 > 20) {
            const px = x - shift;
            const py = groundY - 122 - h1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - 22, py + 24);
            ctx.lineTo(px + 22, py + 24);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    if (env.spaceFactor < 0.5) {
      ctx.save();
      ctx.globalAlpha = 1 - env.spaceFactor * 2;
      ctx.fillStyle = env.mtn2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      const step = 80;
      const shift = (worldOffset * 0.14) % step;
      for (let x = -step; x <= width + step * 2; x += step) {
        const idx = Math.floor((worldOffset * 0.14 + x) / step);
        const h2 = Math.sin(idx * 1.5) * 20 + Math.cos(idx * 0.8) * 12;
        ctx.lineTo(x - shift, groundY - 58 - h2);
      }
      ctx.lineTo(width + step, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawBiomeLayer(env.b1Id, 1 - env.blend);
    if (env.blend > 0.01) drawBiomeLayer(env.b2Id, env.blend);

    const [r, g, b] = env.skyBotRGB;
    const hazeGrad = ctx.createLinearGradient(0, groundY - 75, 0, groundY);
    hazeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
    hazeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.34)`);
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, groundY - 75, width, 75);
  }

  function drawRoad(env) {
    const roadHeight = 34;

    ctx.fillStyle = env.subGround;
    ctx.fillRect(0, groundY + roadHeight, width, height - (groundY + roadHeight));

    ctx.fillStyle = env.roadBody;
    ctx.fillRect(0, groundY, width, roadHeight);

    ctx.fillStyle = env.roadTop;
    ctx.fillRect(0, groundY, width, 6);

    ctx.fillStyle = env.spaceFactor > 0.5 ? "rgba(125, 211, 252, 0.85)" : "rgba(255, 255, 255, 0.42)";
    ctx.fillRect(0, groundY, width, 2);

    const dashStep = 95;
    const dashShift = worldOffset % dashStep;
    ctx.fillStyle = env.laneColor;
    for (let x = -dashStep; x <= width + dashStep; x += dashStep) {
      ctx.beginPath();
      ctx.roundRect(x - dashShift, groundY + 16, 42, 3.5, 1.5);
      ctx.fill();
    }

    const postStep = 280;
    const postShift = (worldOffset * 1.05) % postStep;
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    for (let x = -postStep; x <= width + postStep; x += postStep) {
      ctx.fillRect(x - postShift, groundY + roadHeight - 8, 3, 8);
    }
  }

  // ==========================================
  // 12. IN-WORLD RIVALEN-MARKER
  // ==========================================
  function drawRivalMarkers() {
    if (gameState !== STATE.PLAYING) return;

    if (saveData.bestMeters > 20) {
      const bestX = player.x + (saveData.bestMeters - meters) * 28;
      if (bestX > -60 && bestX < width + 60) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 209, 102, 0.8)";
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bestX, groundY - 142);
        ctx.lineTo(bestX, groundY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        ctx.beginPath();
        ctx.roundRect(bestX - 54, groundY - 164, 108, 22, 6);
        ctx.fill();
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#ffd166";
        ctx.font = "800 10.5px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`★ REKORD ${saveData.bestMeters}m`, bestX, groundY - 149);
        ctx.restore();
      }
    }

    for (const r of runRivalMarkers) {
      const rx = player.x + (r.meters - meters) * 28;
      if (rx < -80 || rx > width + 80) continue;

      ctx.save();
      const accent = r.isFriend ? "#38bdf8" : "#f472b6";

      ctx.strokeStyle = r.passed ? "rgba(74, 222, 128, 0.65)" : accent;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx, groundY - 110);
      ctx.lineTo(rx, groundY);
      ctx.stroke();
      ctx.setLineDash([]);

      const label = `✕ ${r.name} • ${r.meters}m`;
      ctx.font = "800 10px -apple-system, sans-serif";
      const tw = ctx.measureText(label).width + 18;

      ctx.fillStyle = "rgba(12, 18, 34, 0.84)";
      ctx.beginPath();
      ctx.roundRect(rx - tw * 0.5, groundY - 130, tw, 21, 6);
      ctx.fill();

      ctx.strokeStyle = r.passed ? "#4ade80" : accent;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = r.passed ? "#4ade80" : "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(label, rx, groundY - 116);
      ctx.restore();
    }
  }

  function drawPowerups() {
    for (const pu of powerups) {
      const yOff = Math.sin(pu.bob) * 4;
      ctx.save();
      ctx.translate(pu.x, pu.y + yOff);

      const colors = {
        turbo:  { bg: "rgba(56, 189, 248, 0.28)", main: "#38bdf8", icon: "⚡" },
        magnet: { bg: "rgba(244, 114, 182, 0.28)", main: "#f472b6", icon: "🧲" },
        shield: { bg: "rgba(74, 222, 128, 0.28)", main: "#4ade80", icon: "🛡️" }
      };
      const cfg = colors[pu.kind];

      ctx.fillStyle = cfg.bg;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = cfg.main;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cfg.icon, 0, 1);
      ctx.restore();
    }
  }

  function drawCoins() {
    for (const c of coins) {
      const yOff = Math.sin(c.bob) * 3;
      ctx.save();
      ctx.translate(c.x, c.y + yOff);

      ctx.fillStyle = "rgba(255, 209, 102, 0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fff8dc";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ==========================================
  // 13. DETAILLIERTE FIGUREN & FAHRZEUGE
  // ==========================================
  function drawPlayer(env) {
    const charId = getActiveCharacter().id;
    const col = getActiveColor();
    const currentH = player.ducking ? 22 : player.h;

    ctx.save();
    if (powerState.graceTimer > 0 && Math.floor(performance.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    if (powerState.magnetTimer > 0) {
      ctx.strokeStyle = "rgba(244, 114, 182, 0.48)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(player.x, player.y - currentH * 0.5, 29 + Math.sin(performance.now() * 0.01) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (powerState.hasShield) {
      ctx.fillStyle = "rgba(74, 222, 128, 0.16)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(player.x, player.y - currentH * 0.5, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (powerState.turboTimer > 0) {
      ctx.save();
      ctx.translate(player.x, player.y);

      if (env.spaceFactor > 0.5) {
        ctx.fillStyle = "#0284c7";
        ctx.beginPath();
        ctx.moveTo(30, -11);
        ctx.lineTo(-22, -23);
        ctx.lineTo(-15, -11);
        ctx.lineTo(-22, -1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(30, -11);
        ctx.lineTo(-14, -18);
        ctx.lineTo(-10, -11);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath();
        ctx.arc(4, -15, 7, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.moveTo(-17, -15);
        ctx.lineTo(-38 - Math.random() * 12, -11);
        ctx.lineTo(-17, -7);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.ellipse(2, 2, 27, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createLinearGradient(26, -12, 95, -12);
        headGrad.addColorStop(0, "rgba(255, 250, 205, 0.6)");
        headGrad.addColorStop(1, "rgba(255, 250, 205, 0)");
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.moveTo(26, -15);
        ctx.lineTo(95, -26);
        ctx.lineTo(95, -1);
        ctx.lineTo(26, -9);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(-25, -22, 8, 3);
        ctx.fillRect(-22, -19, 3, 5);

        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.roundRect(-24, -18, 52, 13, [5, 11, 3, 3]);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(-18, -16, 40, 3);

        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.arc(-2, -23, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col.visor;
        ctx.fillRect(0, -25, 4.5, 2.2);

        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(8, -18);
        ctx.lineTo(14, -26);
        ctx.stroke();

        ctx.fillStyle = "#fef08a";
        ctx.fillRect(24, -14, 4, 4);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-24, -14, 3, 4);

        const drawWheel = (wx) => {
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(wx, -5, 6.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.arc(wx, -5, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#475569";
          ctx.beginPath();
          ctx.arc(wx, -5, 1.3, 0, Math.PI * 2);
          ctx.fill();
        };
        drawWheel(-14);
        drawWheel(15);
      }

      ctx.restore();
      ctx.restore();
      return;
    }

    const noScarfIds = ["mecha", "ghost", "astro", "frog", "panda", "owl", "penguin"];
    if (!noScarfIds.includes(charId)) {
      ctx.strokeStyle = charId === "phoenix" ? "#f97316" : col.accent;
      ctx.lineWidth = charId === "fox" ? 9 : charId === "wolf" ? 7 : charId === "cat" ? 4.2 : charId === "kangaroo" ? 6.5 : 5.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      player.scarfPoints.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      if ((charId === "fox" || charId === "phoenix") && player.scarfPoints.length > 2) {
        const tip = player.scarfPoints[player.scarfPoints.length - 1];
        ctx.fillStyle = charId === "phoenix" ? "#fde047" : "#ffffff";
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const distFromGround = Math.max(0, groundY - player.y);
    const shadowScale = Math.max(0.28, 1 - distFromGround / 210);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(player.x, groundY + 2, 16 * shadowScale, 3.8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(player.x, player.y);
    if (col.glow) {
      ctx.shadowColor = col.glow;
      ctx.shadowBlur = 10;
    }

    const now = performance.now();
    const isAir = !player.grounded;

    if (charId === "wolf" || charId === "fox" || charId === "cat") {
      const isCat = charId === "cat";
      const airPitch = isAir ? Math.max(-0.54, Math.min(0.48, player.vy * 0.00078)) : 0.04;
      const archLift = isAir ? Math.max(0, 1 - Math.abs(player.vy) / 480) * (isCat ? 7.5 : 5) : Math.abs(Math.sin(player.runCycle)) * (isCat ? 3 : 2);

      ctx.rotate(airPitch);
      ctx.scale(player.scaleX, player.scaleY);

      ctx.lineWidth = isCat ? 3.2 : 3.8;
      ctx.lineCap = "round";
      const drawLimb = (x1, y1, x2, y2, strokeCol) => {
        ctx.strokeStyle = strokeCol;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };

      if (isAir) {
        const reach = player.vy < 0 ? (isCat ? 14 : 12) : 7;
        drawLimb(11, -13 - archLift * 0.4, 11 + reach - 2, -4, "rgba(100,116,139,0.7)");
        drawLimb(-9, -12 - archLift * 0.4, -18, -3, "rgba(100,116,139,0.7)");
        drawLimb(10, -13 - archLift * 0.4, 10 + reach, -7, col.body);
        drawLimb(-11, -12 - archLift * 0.4, -21, -5, col.body);
      } else {
        const fPhase = Math.sin(player.runCycle);
        const hPhase = Math.sin(player.runCycle + 1.4);
        drawLimb(12, -11, 12 + Math.sin(player.runCycle + 0.8) * 8, -2, "rgba(148,163,184,0.85)");
        drawLimb(-6, -11, -6 - Math.sin(player.runCycle + 2.2) * 8, -2, "rgba(148,163,184,0.85)");
        drawLimb(9, -11, 9 + fPhase * 9.5, -2, col.body);
        drawLimb(-10, -11, -10 - hPhase * 9.5, -2, col.body);
      }

      ctx.fillStyle = col.body;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.5)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-16, -14);
      ctx.quadraticCurveTo(0, (isCat ? -24 : -26) - archLift, 15, -16);
      ctx.quadraticCurveTo(16, -10, 0, -10 - archLift * 0.4);
      ctx.quadraticCurveTo(-15, -10, -16, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isCat) {
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.ellipse(11, -16 - archLift * 0.2, 6, 4.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = col.accent;
        ctx.fillRect(9, -19 - archLift * 0.2, 5.5, 2.6);
      }

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(14, -24 - archLift * 0.3, isCat ? 6.8 : 7.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isCat) {
        ctx.beginPath();
        ctx.moveTo(18, -26 - archLift * 0.3);
        ctx.lineTo(27, -22 - archLift * 0.3);
        ctx.lineTo(18, -19.5 - archLift * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(26.5, -22 - archLift * 0.3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(19, -22.5 - archLift * 0.3); ctx.lineTo(25, -23.5 - archLift * 0.3);
        ctx.moveTo(19, -21 - archLift * 0.3); ctx.lineTo(25, -20.5 - archLift * 0.3);
        ctx.stroke();
      }

      const earH = charId === "fox" ? 11.5 : isCat ? 8.5 : 9.5;
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.moveTo(9.5, -29 - archLift * 0.3);
      ctx.lineTo(12, -29 - earH - archLift * 0.3);
      ctx.lineTo(16.5, -29 - archLift * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.moveTo(11, -29.5 - archLift * 0.3);
      ctx.lineTo(12.2, -29 - earH * 0.62 - archLift * 0.3);
      ctx.lineTo(14.5, -29.5 - archLift * 0.3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = col.visor;
      ctx.beginPath();
      ctx.ellipse(17.5, -24.5 - archLift * 0.3, 2.3, isCat ? 1.8 : 1.4, -0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (charId === "kangaroo") {
      const hop = player.grounded ? Math.abs(Math.sin(player.runCycle * 0.9)) * 7 : 0;
      ctx.translate(0, -hop);
      ctx.rotate(isAir ? Math.max(-0.35, Math.min(0.35, player.vy * 0.0005)) : 0.14);
      ctx.scale(player.scaleX, player.scaleY);

      ctx.strokeStyle = col.body;
      ctx.lineWidth = 4.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-2, -13); ctx.lineTo(-9, -6); ctx.lineTo(6, -2);
      ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.strokeStyle = "rgba(15,23,42,0.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -21, 10, 13, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.arc(10, -24, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(6, -36, 6.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(3, -45, 2.4, 6.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(7, -45, 2.4, 6.2, 0.15, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.visor;
      ctx.beginPath();
      ctx.arc(9, -37, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (charId === "frog") {
      const hop = player.grounded ? Math.abs(Math.sin(player.runCycle * 1.1)) * 5 : 0;
      ctx.translate(0, -hop);
      ctx.rotate(isAir ? Math.max(-0.45, Math.min(0.45, player.vy * 0.00065)) : 0);
      ctx.scale(player.scaleX, player.scaleY);

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (isAir) {
        ctx.moveTo(-8, -10); ctx.lineTo(-22, -2);
        ctx.moveTo(8, -11); ctx.lineTo(17, -6);
      } else {
        ctx.moveTo(-6, -10); ctx.lineTo(-14, -12); ctx.lineTo(-10, -2);
        ctx.moveTo(8, -10); ctx.lineTo(13, -2);
      }
      ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.strokeStyle = "rgba(15,23,42,0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(1, -13, 14, 9.5, -0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.ellipse(3, -10, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      [4, 11].forEach((ex) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex, -22, 4.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(ex + 1.2, -22, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (charId === "panda") {
      if (isAir) {
        ctx.translate(0, -18);
        ctx.rotate(player.flipAngle);
        ctx.translate(0, 18);
      }
      ctx.scale(player.scaleX, player.scaleY);
      const swing = player.grounded ? Math.sin(player.runCycle) * 7 : 4;

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(-6 - swing * 0.6, -5, 4.5, 0, Math.PI * 2);
      ctx.arc(6 + swing * 0.6, -5, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col.body;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -18, 12.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.accent;
      ctx.fillRect(-12, -21, 24, 4.5);

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(-6, -37, 4, 0, Math.PI * 2);
      ctx.arc(7, -37, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(1, -31, 9.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.ellipse(5, -32, 3, 2.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col.visor;
      ctx.beginPath();
      ctx.arc(5.5, -32, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (charId === "owl" || charId === "dragon" || charId === "phoenix") {
      const hover = Math.sin(now * 0.009) * 3.5 - 6;
      const flap = Math.sin(now * (isAir ? 0.024 : 0.015)) * (charId === "owl" ? 11 : 14);
      ctx.translate(0, hover);
      ctx.rotate(isAir ? Math.max(-0.28, Math.min(0.28, player.vy * 0.0004)) : 0.08);
      ctx.scale(player.scaleX, player.scaleY);

      // Hinterflügel
      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.moveTo(-2, -19);
      ctx.quadraticCurveTo(-16, -28 - flap, -24, -14 - flap * 0.7);
      ctx.lineTo(-4, -14);
      ctx.closePath();
      ctx.fill();

      if (charId === "owl") {
        ctx.fillStyle = col.body;
        ctx.strokeStyle = "rgba(15,23,42,0.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, -17, 11, 13.5, 0.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.moveTo(-7, -28); ctx.lineTo(-9, -35); ctx.lineTo(-2, -29);
        ctx.moveTo(3, -29); ctx.lineTo(8, -35); ctx.lineTo(8, -27);
        ctx.fill();

        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(5, -21, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(6, -21, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(9, -19); ctx.lineTo(14, -17); ctx.lineTo(9, -15.5);
        ctx.closePath();
        ctx.fill();
      } else {
        const isPhoenix = charId === "phoenix";
        ctx.fillStyle = isPhoenix ? "#f97316" : col.body;
        ctx.strokeStyle = "rgba(15,23,42,0.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, -16, 15, 8.5, -0.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = isPhoenix ? "#fde047" : col.body;
        ctx.beginPath();
        ctx.arc(14, -22, 6.8, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = isPhoenix ? "#ef4444" : col.accent;
        ctx.beginPath();
        ctx.moveTo(9, -27); ctx.lineTo(4, -36); ctx.lineTo(14, -28);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = isPhoenix ? "#fef08a" : col.visor;
        ctx.beginPath();
        ctx.arc(16.5, -23, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vorderflügel
      ctx.fillStyle = charId === "phoenix" ? "#fde047" : col.body;
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.quadraticCurveTo(-10, -30 + flap, -22, -16 + flap);
      ctx.lineTo(-3, -12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (charId === "penguin") {
      ctx.scale(player.scaleX, player.scaleY);
      if (player.ducking) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.ellipse(0, -8, 17, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.ellipse(0, -5, 13, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(15, -9); ctx.lineTo(22, -7); ctx.lineTo(15, -5);
        ctx.closePath();
        ctx.fill();
      } else {
        const waddle = player.grounded ? Math.sin(player.runCycle * 1.3) * 0.14 : 0.18;
        ctx.rotate(waddle);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(-6, -4, 7, 4);
        ctx.fillRect(2, -4, 7, 4);

        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.ellipse(0, -19, 11, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.ellipse(3, -18, 7.5, 12.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = col.accent;
        ctx.fillRect(-9, -27, 18, 3.5);

        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(8, -31); ctx.lineTo(16, -29); ctx.lineTo(8, -26.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(5, -31, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(5.6, -31, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (charId === "ghost") {
      const hover = Math.sin(now * 0.007) * 3.8 - 6;
      ctx.translate(0, hover);
      ctx.rotate(0.1);
      ctx.scale(player.scaleX, player.scaleY);

      ctx.globalAlpha *= 0.86;
      ctx.fillStyle = col.body;
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -25, 12, Math.PI, 0);
      ctx.lineTo(12, -8);
      for (let wx = 12; wx >= -12; wx -= 6) {
        ctx.lineTo(wx - 3, -5 + Math.sin(now * 0.012 + wx) * 2.5);
        ctx.lineTo(wx - 6, -9);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.visor;
      ctx.beginPath();
      ctx.ellipse(2, -25, 2.4, 3.2, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -25, 2.4, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (charId === "mecha" || charId === "wizard" || charId === "astro" || charId === "cosmic") {
      const hover = Math.sin(now * 0.008) * 2.8 - (charId === "cosmic" ? 6 : 2);
      const tilt = isAir ? Math.max(-0.22, Math.min(0.22, player.vy * 0.0003)) : 0.13;
      ctx.rotate(tilt);
      ctx.scale(player.scaleX, player.scaleY);

      if (charId === "mecha") {
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -10 + hover, 9, 2.8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.moveTo(-4.5, -9 + hover);
        ctx.lineTo(0, -1 + hover + Math.random() * 5);
        ctx.lineTo(4.5, -9 + hover);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = col.body;
        ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-10.5, -currentH + 11 + hover, 21, currentH * 0.56, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.arc(2, -currentH + 22 + hover, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.roundRect(-8.5, -currentH - 1 + hover, 17, 11, 3.5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col.visor;
        ctx.fillRect(1, -currentH + 3 + hover, 7, 3);
      } else if (charId === "wizard") {
        ctx.fillStyle = col.body;
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -currentH + 12 + hover);
        ctx.lineTo(-13, -4 + hover);
        ctx.lineTo(13, -4 + hover);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.arc(1, -currentH + 7 + hover, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col.visor;
        ctx.fillRect(3, -currentH + 5 + hover, 4.5, 2.4);

        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.moveTo(-12, -currentH + 3 + hover);
        ctx.lineTo(14, -currentH + 3 + hover);
        ctx.lineTo(1, -currentH - 13 + hover);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(9, -12 + hover); ctx.lineTo(16, -currentH + 8 + hover);
        ctx.stroke();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(16.5, -currentH + 6 + hover, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (charId === "astro") {
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath();
        ctx.roundRect(-14, -currentH + 14 + hover, 7, 15, 2);
        ctx.fill();
        if (isAir) {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(-13, -currentH + 29 + hover);
          ctx.lineTo(-10.5, -currentH + 40 + hover + Math.random() * 6);
          ctx.lineTo(-8, -currentH + 29 + hover);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = col.body;
        ctx.strokeStyle = "rgba(15,23,42,0.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-8.5, -currentH + 12 + hover, 18, currentH * 0.56, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col.accent;
        ctx.fillRect(-4, -currentH + 18 + hover, 10, 6);

        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.arc(1, -currentH + 5 + hover, 9.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(4, -currentH + 5 + hover, 5.8, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.fill();
      } else {
        // Galaxie-Titan
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -currentH * 0.52 + hover, 20, 6, 0.3 + Math.sin(now * 0.004) * 0.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = col.body;
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -currentH + 10 + hover);
        ctx.lineTo(11, -currentH * 0.5 + hover);
        ctx.lineTo(0, -6 + hover);
        ctx.lineTo(-11, -currentH * 0.5 + hover);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.visor;
        ctx.beginPath();
        ctx.arc(0, -currentH * 0.54 + hover, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.moveTo(-6, -currentH + 6 + hover);
        ctx.lineTo(-4, -currentH - 2 + hover);
        ctx.lineTo(0, -currentH + 3 + hover);
        ctx.lineTo(4, -currentH - 2 + hover);
        ctx.lineTo(6, -currentH + 6 + hover);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Humanoide Läufer: runner, skater, ninja, samurai, knight
      const isNinja = charId === "ninja";
      const isSkater = charId === "skater";
      const isSamurai = charId === "samurai";
      const isKnight = charId === "knight";

      if (isNinja && isAir && player.flipAngle > 0) {
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -currentH * 0.5, 22, player.flipAngle - 1.5, player.flipAngle);
        ctx.stroke();
        ctx.translate(0, -currentH * 0.5);
        ctx.rotate(player.flipAngle);
        ctx.translate(0, currentH * 0.5);
      } else {
        const lean = (isNinja || isSamurai) ? 0.24 : isSkater ? 0.12 : (gameState === STATE.PLAYING ? Math.min(0.14, (speed - 380) * 0.00022) : 0.05);
        ctx.rotate(lean);
      }
      ctx.scale(player.scaleX, player.scaleY);

      if (isSkater) {
        ctx.save();
        if (isAir) {
          ctx.translate(0, -4);
          ctx.rotate(Math.sin(player.flipAngle) * 0.55);
          ctx.translate(0, 4);
        }
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.roundRect(-16, -6, 32, 4, 2);
        ctx.fill();
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.arc(-10, -2, 2.8, 0, Math.PI * 2);
        ctx.arc(10, -2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const swing = (player.grounded && !isSkater) ? Math.sin(player.runCycle) : 0.5;
      const hipY = -currentH * 0.36;

      if (isNinja || isSamurai) {
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        if (isSamurai) {
          ctx.moveTo(4, -currentH + 22); ctx.lineTo(24, -currentH + 14);
        } else {
          ctx.moveTo(-12, -currentH + 30); ctx.lineTo(4, -currentH + 6);
        }
        ctx.stroke();
      }

      ctx.lineCap = "round";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(100, 116, 139, 0.78)";
      ctx.beginPath();
      ctx.moveTo(-1, hipY);
      ctx.lineTo(-1 - (isSkater ? 6 : swing * 11), isSkater ? -6 : -2);
      ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-9.5, -currentH + 11, 19, currentH * 0.55, 6);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.accent;
      ctx.fillRect(-9.5, -currentH + 24, 19, 3.2);

      ctx.strokeStyle = col.body;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(2, hipY);
      if (isSkater) {
        ctx.lineTo(8, -6);
      } else {
        ctx.lineTo(2 + swing * 6, hipY + 8);
        ctx.lineTo(2 + swing * 11, -2);
      }
      ctx.stroke();

      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(2, -currentH + 17);
      ctx.lineTo(2 - swing * 8, -currentH + 26);
      ctx.stroke();

      if (isKnight) {
        ctx.fillStyle = col.accent;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(4, -currentH + 15, 11, 15, [2, 2, 6, 6]);
        ctx.fill(); ctx.stroke();
      }

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(1, -currentH + 6.5, 7.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      if (isNinja) {
        ctx.fillStyle = col.accent;
        ctx.fillRect(-6.5, -currentH + 3.2, 15.2, 3.4);
      } else if (isSkater) {
        ctx.fillStyle = col.accent;
        ctx.fillRect(-7, -currentH + 1, 13, 3.5);
        ctx.fillRect(-12, -currentH + 3, 7, 2);
      } else if (isSamurai) {
        ctx.fillStyle = "#d97706";
        ctx.strokeStyle = "#78350f";
        ctx.beginPath();
        ctx.moveTo(-14, -currentH + 2);
        ctx.lineTo(1, -currentH - 7);
        ctx.lineTo(16, -currentH + 2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (isKnight) {
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.moveTo(-1, -currentH - 1);
        ctx.quadraticCurveTo(-12, -currentH - 8, -14, -currentH + 2);
        ctx.lineTo(-4, -currentH + 1);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = col.visor;
      ctx.fillRect(3, -currentH + 4.5, 5.4, 2.6);
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ==========================================
  // 14. HOCHWERTIGE HINDERNISSE
  // ==========================================
  function drawObstacles(env) {
    const now = performance.now();
    const blinkOn = Math.floor(now / 340) % 2 === 0;
    const blueRedBlink = Math.floor(now / 190) % 2 === 0;

    for (const obs of obstacles) {
      ctx.save();
      const b = obs.biomeId;
      const seed = obs.seed || 0;

      if (obs.type !== "bird") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.beginPath();
        ctx.ellipse(obs.x + obs.w * 0.5, obs.y + 1.5, obs.w * 0.54, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
      ctx.lineWidth = 1.3;

      if (obs.type === "small") {
        if (b === "village") {
          if (obs.variant === 0) {
            // Kuhfladen mit ruhig kreisenden Fliegen
            ctx.fillStyle = "#4a2c16";
            ctx.beginPath();
            ctx.ellipse(obs.x + 15, obs.y - 6, 12, 6.8, 0, Math.PI, 0);
            ctx.ellipse(obs.x + 30, obs.y - 7, 12.5, 7.5, 0, Math.PI, 0);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#6b4020";
            ctx.beginPath();
            ctx.ellipse(obs.x + 23, obs.y - 12.5, 11.5, 6.8, 0, Math.PI, 0);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#85522b";
            ctx.beginPath();
            ctx.ellipse(obs.x + 23, obs.y - 18.5, 6.2, 4.8, 0, Math.PI, 0);
            ctx.fill(); ctx.stroke();

            for (let f = 0; f < 3; f++) {
              const fx = obs.x + 14 + f * 9 + Math.sin(now * 0.008 + seed + f * 2) * 4;
              const fy = obs.y - 25 - (f % 2) * 5 + Math.cos(now * 0.011 + seed + f) * 2;
              ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
              ctx.fillRect(fx - 2.2, fy - 1.5, 4.4, 1.2);
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(fx, fy, 1.4, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (obs.variant === 1) {
            // Heuballen
            const cx = obs.x + 23;
            const cy = obs.y - 15.5;
            const hayGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 16);
            hayGrad.addColorStop(0, "#fde047");
            hayGrad.addColorStop(0.7, "#eab308");
            hayGrad.addColorStop(1, "#a16207");
            ctx.fillStyle = hayGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, 15.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "rgba(133, 77, 14, 0.6)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, cy, 10.5, 0.2, Math.PI * 1.85);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, 5.5, 0.6, Math.PI * 1.9);
            ctx.stroke();
          } else if (obs.variant === 2) {
            // Holzzaun
            ctx.fillStyle = "#78350f";
            ctx.fillRect(obs.x + 5, obs.y - 30, 6, 30);
            ctx.fillRect(obs.x + 35, obs.y - 30, 6, 30);
            ctx.strokeRect(obs.x + 5, obs.y - 30, 6, 30);
            ctx.strokeRect(obs.x + 35, obs.y - 30, 6, 30);

            [obs.y - 25, obs.y - 13].forEach((py) => {
              ctx.fillStyle = "#b45309";
              ctx.fillRect(obs.x, py, 46, 6);
              ctx.fillStyle = "#d97706";
              ctx.fillRect(obs.x + 1, py + 1, 44, 2);
              ctx.strokeRect(obs.x, py, 46, 6);
            });
          } else if (obs.variant === 3) {
            // Bauernhof-Schwein
            const px = obs.x + 23;
            ctx.fillStyle = "#f472b6";
            ctx.fillRect(obs.x + 11, obs.y - 9, 4.5, 9);
            ctx.fillRect(obs.x + 29, obs.y - 9, 4.5, 9);
            ctx.fillStyle = "#451a03";
            ctx.fillRect(obs.x + 11, obs.y - 2.5, 4.5, 2.5);
            ctx.fillRect(obs.x + 29, obs.y - 2.5, 4.5, 2.5);

            ctx.fillStyle = "#f9a8d4";
            ctx.beginPath();
            ctx.ellipse(px + 2, obs.y - 16, 15.5, 10.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Ringelschwänzchen
            ctx.strokeStyle = "#ec4899";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(obs.x + 41, obs.y - 17, 3.2, 0.3, Math.PI * 1.85);
            ctx.stroke();

            // Kopf & Rüssel (links nach vorne zum Spieler)
            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#f9a8d4";
            ctx.beginPath();
            ctx.arc(obs.x + 10, obs.y - 19, 7.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#f472b6";
            ctx.beginPath();
            ctx.ellipse(obs.x + 3.5, obs.y - 18, 3.6, 4.6, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#831843";
            ctx.fillRect(obs.x + 2.2, obs.y - 19.5, 1.3, 2);
            ctx.fillRect(obs.x + 4.2, obs.y - 19.5, 1.3, 2);

            // Ohr & Auge
            ctx.fillStyle = "#f472b6";
            ctx.beginPath();
            ctx.moveTo(obs.x + 10, obs.y - 25);
            ctx.lineTo(obs.x + 14, obs.y - 31);
            ctx.lineTo(obs.x + 16, obs.y - 24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(obs.x + 8, obs.y - 21, 1.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Flauschiges Schaf
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(obs.x + 13, obs.y - 10, 3.8, 10);
            ctx.fillRect(obs.x + 29, obs.y - 10, 3.8, 10);

            // Wolle aus Kreisen
            ctx.fillStyle = "#f8fafc";
            [[16, -18, 8.5], [24, -21, 9], [32, -18, 8], [20, -13, 7.5], [29, -13, 7.5]].forEach(([dx, dy, r]) => {
              ctx.beginPath();
              ctx.arc(obs.x + dx, obs.y + dy, r, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.strokeStyle = "rgba(100,116,139,0.5)";
            ctx.beginPath();
            ctx.ellipse(obs.x + 24, obs.y - 17, 15, 10.5, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Schwarzer Schafskopf
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.ellipse(obs.x + 8.5, obs.y - 19, 6.2, 5.5, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(obs.x + 13, obs.y - 22, 3.8, 1.8, 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(obs.x + 7, obs.y - 20, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b === "city") {
          if (obs.variant === 0) {
            // Baustellen-Absperrung mit Blinklicht
            ctx.fillStyle = "#475569";
            ctx.fillRect(obs.x + 5, obs.y - 23, 4, 23);
            ctx.fillRect(obs.x + 37, obs.y - 23, 4, 23);
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(obs.x + 2, obs.y - 4, 10, 4);
            ctx.fillRect(obs.x + 34, obs.y - 4, 10, 4);

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(obs.x, obs.y - 24, 46, 12, 3);
            ctx.clip();
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(obs.x, obs.y - 24, 46, 12);
            ctx.fillStyle = "#ef4444";
            for (let sx = -6; sx < 50; sx += 14) {
              ctx.beginPath();
              ctx.moveTo(obs.x + sx, obs.y - 12);
              ctx.lineTo(obs.x + sx + 6, obs.y - 24);
              ctx.lineTo(obs.x + sx + 12, obs.y - 24);
              ctx.lineTo(obs.x + sx + 6, obs.y - 12);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
            ctx.beginPath();
            ctx.roundRect(obs.x, obs.y - 24, 46, 12, 3);
            ctx.stroke();

            const lx = obs.x + 23;
            const ly = obs.y - 28;
            if (blinkOn) {
              const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, 14);
              halo.addColorStop(0, "rgba(255, 209, 102, 0.9)");
              halo.addColorStop(1, "rgba(255, 209, 102, 0)");
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(lx, ly, 14, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = blinkOn ? "#fef08a" : "#b45309";
            ctx.beginPath();
            ctx.arc(lx, ly, 3.8, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 1) {
            // Doppel-Leitkegel
            [obs.x + 12, obs.x + 34].forEach((cx) => {
              ctx.fillStyle = "#1e293b";
              ctx.beginPath();
              ctx.roundRect(cx - 9, obs.y - 4, 18, 4, 1.5);
              ctx.fill();
              ctx.fillStyle = "#f97316";
              ctx.beginPath();
              ctx.moveTo(cx - 7, obs.y - 3);
              ctx.lineTo(cx - 2, obs.y - 29);
              ctx.lineTo(cx + 2, obs.y - 29);
              ctx.lineTo(cx + 7, obs.y - 3);
              ctx.closePath();
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(cx - 4.8, obs.y - 13, 9.6, 4);
              ctx.fillRect(cx - 3.4, obs.y - 22, 6.8, 3.5);
            });
          } else if (obs.variant === 2) {
            // Klimakleber auf dem Asphalt (politischer Witz)
            const kx = obs.x + 23;
            // Klebe-Fleck auf der Straße
            ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
            ctx.beginPath();
            ctx.ellipse(kx - 10, obs.y - 1.5, 6, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Sitzende Beine (Jeans)
            ctx.fillStyle = "#1d4ed8";
            ctx.beginPath();
            ctx.roundRect(kx - 13, obs.y - 7, 25, 6.5, 3);
            ctx.fill(); ctx.stroke();

            // Oberkörper mit oranger Warnweste + Reflexstreifen
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.roundRect(kx - 6, obs.y - 20, 14, 14, 4);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#e2e8f0";
            ctx.fillRect(kx - 6, obs.y - 14, 14, 2.2);
            ctx.fillRect(kx - 6, obs.y - 10, 14, 2.2);

            // Festgeklebter Arm am Asphalt
            ctx.strokeStyle = "#f97316";
            ctx.lineWidth = 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(kx - 4, obs.y - 16);
            ctx.lineTo(kx - 10, obs.y - 2.5);
            ctx.stroke();

            // Kopf + Mütze
            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#fed7aa";
            ctx.beginPath();
            ctx.arc(kx + 1, obs.y - 25, 5.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#16a34a";
            ctx.beginPath();
            ctx.arc(kx + 1, obs.y - 26.5, 5.4, Math.PI, 0);
            ctx.fill();

            // Kleines gelbes Protest-Pappschild
            const wobble = Math.sin(now * 0.005 + seed) * 1.4;
            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(kx + 11, obs.y - 12);
            ctx.lineTo(kx + 13, obs.y - 27 + wobble);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.roundRect(kx + 5, obs.y - 36 + wobble, 17, 10, 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.font = "900 6px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("CO2!", kx + 13.5, obs.y - 29 + wobble);
          } else {
            // Roter Hydrant
            const cx = obs.x + 23;
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.roundRect(cx - 8, obs.y - 26, 16, 26, [7, 7, 1, 1]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(cx - 11, obs.y - 18, 22, 4.5);
            ctx.strokeRect(cx - 11, obs.y - 18, 22, 4.5);
            ctx.fillStyle = "#991b1b";
            ctx.fillRect(cx - 3, obs.y - 29, 6, 3.5);
          }
        } else if (b === "coast") {
          if (obs.variant === 0) {
            // Strandkorb (blau-weiß gestreift)
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.roundRect(obs.x + 6, obs.y - 30, 34, 30, [14, 14, 2, 2]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0284c7";
            ctx.fillRect(obs.x + 12, obs.y - 29, 6, 16);
            ctx.fillRect(obs.x + 26, obs.y - 29, 6, 16);
            ctx.fillStyle = "#d97706";
            ctx.fillRect(obs.x + 6, obs.y - 12, 34, 12);
            ctx.strokeRect(obs.x + 6, obs.y - 12, 34, 12);
          } else if (obs.variant === 1) {
            // Sandburg mit roter Fahne
            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(obs.x + 5, obs.y - 16, 36, 16);
            ctx.strokeRect(obs.x + 5, obs.y - 16, 36, 16);

            // Seitentürme + Mittelturm
            ctx.fillStyle = "#fbbf24";
            ctx.fillRect(obs.x + 4, obs.y - 24, 10, 24);
            ctx.strokeRect(obs.x + 4, obs.y - 24, 10, 24);
            ctx.fillRect(obs.x + 32, obs.y - 24, 10, 24);
            ctx.strokeRect(obs.x + 32, obs.y - 24, 10, 24);
            ctx.fillRect(obs.x + 17, obs.y - 28, 12, 28);
            ctx.strokeRect(obs.x + 17, obs.y - 28, 12, 28);

            // Zinnen
            [4, 10, 17, 25, 32, 38].forEach((zx) => {
              const zy = zx >= 17 && zx <= 25 ? obs.y - 31 : obs.y - 27;
              ctx.fillRect(obs.x + zx, zy, 4, 3.5);
              ctx.strokeRect(obs.x + zx, zy, 4, 3.5);
            });

            // Burgtor
            ctx.fillStyle = "#78350f";
            ctx.beginPath();
            ctx.roundRect(obs.x + 19, obs.y - 11, 8, 11, [4, 4, 0, 0]);
            ctx.fill();

            // Fahnenmast & wehende rote Fahne
            const flutter = Math.sin(now * 0.01 + seed) * 1.8;
            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(obs.x + 23, obs.y - 28);
            ctx.lineTo(obs.x + 23, obs.y - 40);
            ctx.stroke();

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(obs.x + 23, obs.y - 40);
            ctx.lineTo(obs.x + 34, obs.y - 37 + flutter);
            ctx.lineTo(obs.x + 23, obs.y - 33);
            ctx.closePath();
            ctx.fill();
          } else if (obs.variant === 2) {
            // Strandkrabbe mit schnappenden Scheren
            const cx = obs.x + 23;
            const pinch = Math.sin(now * 0.012 + seed) * 2.5;

            // Beinchen
            ctx.strokeStyle = "#b91c1c";
            ctx.lineWidth = 2;
            [-1, 1].forEach((dir) => {
              for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(cx + dir * 9, obs.y - 8 + i * 2);
                ctx.lineTo(cx + dir * (16 + i * 2), obs.y - 4 + i * 1.5);
                ctx.lineTo(cx + dir * (18 + i * 2), obs.y);
                ctx.stroke();
              }
            });

            // Scherenarme & Scheren
            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.3;
            [-1, 1].forEach((dir) => {
              ctx.fillStyle = "#ef4444";
              ctx.beginPath();
              ctx.arc(cx + dir * 14, obs.y - 18 - pinch * dir * 0.4, 5.2, 0.3, Math.PI * 1.75);
              ctx.lineTo(cx + dir * 14, obs.y - 18 - pinch * dir * 0.4);
              ctx.closePath();
              ctx.fill(); ctx.stroke();
            });

            // Panzer
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 10, 12.5, 7.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Stielaugen
            [-4.5, 4.5].forEach((ex) => {
              ctx.strokeStyle = "#b91c1c";
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(cx + ex, obs.y - 16);
              ctx.lineTo(cx + ex, obs.y - 21);
              ctx.stroke();
              ctx.fillStyle = "#ffffff";
              ctx.beginPath();
              ctx.arc(cx + ex, obs.y - 22, 2.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(cx + ex, obs.y - 22, 1.2, 0, Math.PI * 2);
              ctx.fill();
            });
          } else {
            // Holzpoller mit Rettungsring
            ctx.fillStyle = "#78350f";
            ctx.beginPath();
            ctx.roundRect(obs.x + 17, obs.y - 30, 12, 30, [4, 4, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Rettungsring
            const rx = obs.x + 23;
            const ry = obs.y - 13;
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(rx, ry, 11.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 4.2;
            [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
              ctx.beginPath();
              ctx.arc(rx, ry, 8.6, a - 0.28, a + 0.28);
              ctx.stroke();
            });

            ctx.fillStyle = "#78350f";
            ctx.beginPath();
            ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Fallback für weitere Biome (z. B. Berge / Wald / Autobahn)
          if (obs.variant === 0) {
            // Felsblock mit Schneekappe
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.moveTo(obs.x + 3, obs.y);
            ctx.lineTo(obs.x + 10, obs.y - 22);
            ctx.lineTo(obs.x + 24, obs.y - 29);
            ctx.lineTo(obs.x + 39, obs.y - 18);
            ctx.lineTo(obs.x + 44, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.moveTo(obs.x + 14, obs.y - 21);
            ctx.lineTo(obs.x + 24, obs.y - 29);
            ctx.lineTo(obs.x + 33, obs.y - 20);
            ctx.lineTo(obs.x + 27, obs.y - 17);
            ctx.lineTo(obs.x + 21, obs.y - 20);
            ctx.closePath();
            ctx.fill();
          } else {
            // Holzstapel
            [[14, -7], [25, -7], [36, -7], [19, -16], [30, -16], [24.5, -24]].forEach(([dx, dy]) => {
              ctx.fillStyle = "#92400e";
              ctx.beginPath();
              ctx.arc(obs.x + dx, obs.y + dy, 6, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#fde68a";
              ctx.beginPath();
              ctx.arc(obs.x + dx, obs.y + dy, 4, 0, Math.PI * 2);
              ctx.fill();
            });
          }
        }
      } else if (obs.type === "bird") {
        // Fliegende Hindernisse je Biom
        const w = obs.w || 42;
        const h = obs.h || 24;
        const cx = obs.x + w * 0.5;
        const cy = obs.y - h * 0.5 + Math.sin(now * 0.008 + seed) * 2.5;
        const wing = Math.sin(now * 0.018 + seed) * 9;

        if (b === "city") {
          // Liefer-Drohne mit Blink-LED
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx - 17, cy - 3);
          ctx.lineTo(cx + 17, cy - 3);
          ctx.stroke();

          // Rotoren
          const rotorBlur = Math.sin(now * 0.06 + seed) * 4;
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 2;
          [-16, 16].forEach((rx) => {
            ctx.beginPath();
            ctx.moveTo(cx + rx - 7 + rotorBlur * 0.3, cy - 7);
            ctx.lineTo(cx + rx + 7 - rotorBlur * 0.3, cy - 7);
            ctx.stroke();
          });

          // Drohnen-Gehäuse + Paket
          ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
          ctx.lineWidth = 1.3;
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath();
          ctx.roundRect(cx - 10, cy - 6, 20, 7, 3);
          ctx.fill(); ctx.stroke();

          ctx.fillStyle = "#b45309";
          ctx.fillRect(cx - 6, cy + 1, 12, 9);
          ctx.strokeRect(cx - 6, cy + 1, 12, 9);

          // Blink-LED
          ctx.fillStyle = blinkOn ? "#ef4444" : "#22c55e";
          ctx.beginPath();
          ctx.arc(cx - 6, cy - 2.5, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (b === "coast") {
          // Möwe (mit Pommes im Schnabel)
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 13, 6.5, -0.05, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          // Flügel
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy - 2);
          ctx.quadraticCurveTo(cx + 4, cy - 14 + wing, cx + 15, cy - 4 + wing * 0.8);
          ctx.lineTo(cx + 6, cy + 1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Schnabel & Pommes
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy - 1.5);
          ctx.lineTo(cx - 20, cy + 0.5);
          ctx.lineTo(cx - 12, cy + 2.5);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "#fde047";
          ctx.fillRect(cx - 23, cy + 1, 6, 2.2);

          // Auge
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(cx - 9, cy - 2, 1.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Krähe / Raubvogel (Dorf & Fallback)
          ctx.fillStyle = b === "village" ? "#1e293b" : "#78350f";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 12.5, 6, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          // Flügel
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy - 2);
          ctx.quadraticCurveTo(cx + 3, cy - 15 + wing, cx + 14, cy - 5 + wing * 0.8);
          ctx.lineTo(cx + 5, cy + 1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Schnabel & Auge
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy - 1);
          ctx.lineTo(cx - 19, cy + 1);
          ctx.lineTo(cx - 12, cy + 3);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(cx - 8.5, cy - 1.8, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Große / hohe Boden-Hindernisse (z. B. "big", "tall", "large")
        const w = obs.w || 66;
        const h = obs.h || 46;
        const cx = obs.x + w * 0.5;

        if (b === "city") {
          if (obs.variant === 0) {
            // Polizeiauto mit Blau-/Rot-Blinklicht
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + 2, obs.y - 24, w - 4, 18, [6, 6, 2, 2]);
            ctx.fill(); ctx.stroke();

            // Blaue Seitenstreifen & Dachkabine
            ctx.fillStyle = "#1d4ed8";
            ctx.fillRect(obs.x + 3, obs.y - 15, w - 6, 6);

            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + w * 0.22, obs.y - 38, w * 0.54, 15, [7, 7, 0, 0]);
            ctx.fill(); ctx.stroke();

            // Fenster
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.roundRect(obs.x + w * 0.27, obs.y - 35, w * 0.2, 10, 2);
            ctx.roundRect(obs.x + w * 0.51, obs.y - 35, w * 0.2, 10, 2);
            ctx.fill();

            // Blaulicht-Balken mit Schein
            const sirenX = cx;
            const sirenY = obs.y - 41;
            const glowColor = blueRedBlink ? "rgba(59, 130, 246, 0.85)" : "rgba(239, 68, 68, 0.85)";
            const sirenGlow = ctx.createRadialGradient(sirenX, sirenY, 1, sirenX, sirenY, 18);
            sirenGlow.addColorStop(0, glowColor);
            sirenGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = sirenGlow;
            ctx.beginPath();
            ctx.arc(sirenX, sirenY, 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = blueRedBlink ? "#3b82f6" : "#1e3a8a";
            ctx.fillRect(sirenX - 7, sirenY - 3, 7, 5);
            ctx.fillStyle = blueRedBlink ? "#7f1d1d" : "#ef4444";
            ctx.fillRect(sirenX, sirenY - 3, 7, 5);
            ctx.strokeRect(sirenX - 7, sirenY - 3, 14, 5);

            // Scheinwerfer (links Richtung Spieler)
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(obs.x + 2, obs.y - 20, 4, 5);

            // Räder
            [obs.x + 15, obs.x + w - 15].forEach((wx) => {
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(wx, obs.y - 6.5, 6.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#cbd5e1";
              ctx.beginPath();
              ctx.arc(wx, obs.y - 6.5, 2.8, 0, Math.PI * 2);
              ctx.fill();
            });
          } else {
            // Großer Baustellen-Container mit Warnblinkern
            ctx.fillStyle = "#0f766e";
            ctx.beginPath();
            ctx.roundRect(obs.x + 3, obs.y - h + 6, w - 6, h - 6, [3, 3, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Deckel & Rippen
            ctx.fillStyle = "#115e59";
            ctx.fillRect(obs.x + 1, obs.y - h + 3, w - 2, 6);
            ctx.strokeRect(obs.x + 1, obs.y - h + 3, w - 2, 6);
            for (let rx = obs.x + 12; rx < obs.x + w - 10; rx += 12) {
              ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
              ctx.fillRect(rx, obs.y - h + 12, 3, h - 18);
            }

            // Warnstreifen
            ctx.fillStyle = blinkOn ? "#fde047" : "#f59e0b";
            ctx.fillRect(obs.x + 6, obs.y - 12, w - 12, 5);
          }
        } else if (b === "village") {
          if (obs.variant === 0) {
            // Traktor mit kleinem Auspuff-Wölkchen
            const puff = (now * 0.02 + seed * 10) % 14;
            ctx.fillStyle = `rgba(226, 232, 240, ${0.65 - puff / 22})`;
            ctx.beginPath();
            ctx.arc(obs.x + 14 + puff * 0.4, obs.y - 38 - puff, 3 + puff * 0.25, 0, Math.PI * 2);
            ctx.fill();

            // Auspuff
            ctx.fillStyle = "#334155";
            ctx.fillRect(obs.x + 12, obs.y - 36, 3.5, 14);

            // Motorhaube & Kabine
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.roundRect(obs.x + 6, obs.y - 25, w * 0.46, 15, [4, 2, 2, 2]);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#b91c1c";
            ctx.beginPath();
            ctx.roundRect(obs.x + w * 0.46, obs.y - 42, w * 0.44, 30, [4, 4, 2, 2]);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#bae6fd";
            ctx.fillRect(obs.x + w * 0.52, obs.y - 38, w * 0.32, 13);
            ctx.strokeRect(obs.x + w * 0.52, obs.y - 38, w * 0.32, 13);

            // Großes Hinterrad & kleines Vorderrad
            const drawWheel = (wx, wy, r) => {
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(wx, wy, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#facc15";
              ctx.beginPath();
              ctx.arc(wx, wy, r * 0.48, 0, Math.PI * 2);
              ctx.fill();
            };
            drawWheel(obs.x + 15, obs.y - 7, 7);
            drawWheel(obs.x + w - 16, obs.y - 11.5, 11.5);
          } else {
            // Schwarz-weiße Milchkuh
            ctx.fillStyle = "#f8fafc";
            [14, 22, w - 22, w - 14].forEach((lx) => {
              ctx.fillRect(obs.x + lx, obs.y - 15, 4.5, 15);
              ctx.strokeRect(obs.x + lx, obs.y - 15, 4.5, 15);
            });

            // Körper + Flecken
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + 12, obs.y - 34, w - 20, 22, 8);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.ellipse(obs.x + 26, obs.y - 26, 6.5, 5, 0.2, 0, Math.PI * 2);
            ctx.ellipse(obs.x + w - 21, obs.y - 21, 5.5, 4.5, -0.3, 0, Math.PI * 2);
            ctx.fill();

            // Kopf, Schnauze & Glocke
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + 2, obs.y - 38, 15, 14, 5);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fbcfe8";
            ctx.beginPath();
            ctx.roundRect(obs.x + 1, obs.y - 30, 12, 7, 3);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.arc(obs.x + 14, obs.y - 21, 3.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(obs.x + 7, obs.y - 33, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b === "coast") {
          if (obs.variant === 0) {
            // Surfer-Bulli mit Surfbrett auf dem Dach
            ctx.fillStyle = "#0ea5e9";
            ctx.beginPath();
            ctx.roundRect(obs.x + 3, obs.y - 36, w - 6, 30, [9, 6, 2, 2]);
            ctx.fill(); ctx.stroke();

            // Weißes Oberteil
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + 3, obs.y - 36, w - 6, 15, [9, 6, 0, 0]);
            ctx.fill(); ctx.stroke();

            // Fenster
            ctx.fillStyle = "#bae6fd";
            ctx.fillRect(obs.x + 8, obs.y - 33, 12, 9);
            ctx.fillRect(obs.x + 24, obs.y - 33, 14, 9);
            ctx.fillRect(obs.x + 42, obs.y - 33, 13, 9);

            // Surfbrett auf dem Dach
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 40, w * 0.44, 3.6, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Räder
            [obs.x + 15, obs.x + w - 15].forEach((wx) => {
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(wx, obs.y - 6.5, 6.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#f8fafc";
              ctx.beginPath();
              ctx.arc(wx, obs.y - 6.5, 2.8, 0, Math.PI * 2);
              ctx.fill();
            });
          } else {
            // Rot-weiße Seeboje mit Blinklicht
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(cx - 18, obs.y);
            ctx.lineTo(cx - 10, obs.y - h + 10);
            ctx.lineTo(cx + 10, obs.y - h + 10);
            ctx.lineTo(cx + 18, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(cx - 12, obs.y - h * 0.55, 24, 9);

            const by = obs.y - h + 6;
            if (blinkOn) {
              const halo = ctx.createRadialGradient(cx, by, 1, cx, by, 15);
              halo.addColorStop(0, "rgba(254, 240, 138, 0.95)");
              halo.addColorStop(1, "rgba(254, 240, 138, 0)");
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(cx, by, 15, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = blinkOn ? "#fef08a" : "#b45309";
            ctx.beginPath();
            ctx.arc(cx, by, 4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
        } else {
          // Fallback: Große Tanne / Felsen
          ctx.fillStyle = "#78350f";
          ctx.fillRect(cx - 5, obs.y - 12, 10, 12);
          ctx.fillStyle = "#15803d";
          [[0, -10, 22, -28], [0, -22, 18, -38], [0, -33, 13, -48]].forEach(([_, yBase, halfW, yTop]) => {
            ctx.beginPath();
            ctx.moveTo(cx - halfW, obs.y + yBase);
            ctx.lineTo(cx, obs.y + yTop);
            ctx.lineTo(cx + halfW, obs.y + yBase);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          });
        }
      }

      ctx.restore();
    }
  }

  function drawHUD(env) {
    if (gameState !== STATE.PLAYING) return;

    const topSafe = Math.max(18, safeInsets.top + 8);
    const leftPad = Math.max(20, safeInsets.left + 14);
    const currentMeters = Math.floor(meters);
    const milestoneProgress = (meters % 250) / 250;

    const barW = Math.min(220, width * 0.34);
    const barX = width * 0.5 - barW * 0.5;
    const barY = topSafe + 8;

    ctx.fillStyle = "rgba(15, 23, 42, 0.38)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 6, 3);
    ctx.fill();

    ctx.fillStyle = hudPulse > 0 ? "#ffd166" : "#ffffff";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * milestoneProgress, 6, 3);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 4;
    ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${env.biomeName.toUpperCase()} • ZIEL ${nextMilestone} m`, width * 0.5, barY + 20);

    const mission = getCurrentMission();
    ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
    ctx.font = "600 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`MISSION: ${mission.label}`, width * 0.5, barY + 34);

    if (stageCoins > 0) {
      ctx.fillStyle = "#ffd166";
      ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`ETAPPEN-BEUTE: +${stageCoins} ● (UNGESICHERT)`, width * 0.5, barY + 48);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 26px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${currentMeters} m`, leftPad, topSafe + 22);

    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    ctx.font = "700 12px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`REKORD ${saveData.bestMeters} m`, leftPad, topSafe + 40);

    const nextRival = runRivalMarkers.find((r) => !r.passed);
    if (nextRival) {
      const gapM = Math.max(1, Math.ceil(nextRival.meters - meters));
      ctx.fillStyle = nextRival.isFriend ? "#38bdf8" : "#ffd166";
      ctx.font = "800 11px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`ZIEL: ${nextRival.name.toUpperCase()} (${gapM} m)`, leftPad, topSafe + 56);
    } else {
      ctx.fillStyle = "#4ade80";
      ctx.font = "800 11px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("★ PLATZ 1 • UNANGEFOCHTEN", leftPad, topSafe + 56);
    }
    ctx.shadowBlur = 0;

    let puY = topSafe + 74;
    const drawPowerBar = (label, ratio, color) => {
      ctx.fillStyle = color;
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText(label, leftPad, puY);
      ctx.fillStyle = "rgba(15, 23, 42, 0.4)";
      ctx.beginPath();
      ctx.roundRect(leftPad, puY + 4, 86, 4.5, 2.25);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(leftPad, puY + 4, 86 * Math.max(0, ratio), 4.5, 2.25);
      ctx.fill();
      puY += 22;
    };

    if (powerState.turboTimer > 0) {
      drawPowerBar(env.spaceFactor > 0.5 ? "GLEITER" : "TURBO-AUTO", powerState.turboTimer / powerState.turboMax, "#38bdf8");
    }
    if (powerState.magnetTimer > 0) {
      drawPowerBar("MAGNET", powerState.magnetTimer / powerState.magnetMax, "#f472b6");
    }
    if (powerState.hasShield) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText("SCHILD BEREIT", leftPad, puY);
      puY += 18;
    }
    if (spectatorCount > 0) {
      ctx.fillStyle = "#f87171";
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText(`● ${spectatorCount} SCHAUT LIVE ZU`, leftPad, puY);
    }
  }

  function render() {
    const env = getEnvironment(meters);

    ctx.save();
    if (shakeTime > 0) {
      const dx = (Math.random() - 0.5) * shakeStrength;
      const dy = (Math.random() - 0.5) * shakeStrength;
      ctx.translate(dx, dy);
    }

    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, env.skyTop);
    skyGrad.addColorStop(1, env.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    if (env.spaceFactor > 0.05) {
      ctx.save();
      ctx.globalAlpha = env.spaceFactor * 0.9;

      const neb = ctx.createRadialGradient(width * 0.32, groundY * 0.28, 10, width * 0.32, groundY * 0.28, 260);
      neb.addColorStop(0, "rgba(139, 92, 246, 0.32)");
      neb.addColorStop(0.5, "rgba(56, 189, 248, 0.14)");
      neb.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, width, groundY);

      const px = width * 0.78;
      const py = groundY * 0.24;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(224, 242, 254, 0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, 44, 9, -0.25, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(244, 114, 182, 0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(width * 0.2, groundY * 0.18, 24, 7, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (env.biomeId === "stratosphere") {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const auroraGrad = ctx.createLinearGradient(0, groundY * 0.1, width, groundY * 0.45);
      auroraGrad.addColorStop(0, "rgba(0, 245, 212, 0)");
      auroraGrad.addColorStop(0.5, "rgba(0, 245, 212, 0.85)");
      auroraGrad.addColorStop(1, "rgba(192, 132, 252, 0)");
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY * 0.25);
      ctx.quadraticCurveTo(width * 0.5, groundY * 0.08, width, groundY * 0.3);
      ctx.lineTo(width, groundY * 0.45);
      ctx.quadraticCurveTo(width * 0.5, groundY * 0.24, 0, groundY * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (env.stars > 0.02) {
      for (const s of stars) {
        const alpha = env.stars * (0.45 + 0.55 * Math.sin(performance.now() * 0.003 + s.twinkle));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * groundY, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (env.stars > 0.55 && env.spaceFactor < 0.65) {
        const moonAlpha = (env.stars - 0.55) * 2.0 * (1 - env.spaceFactor);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(0.9, moonAlpha));
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(width * 0.22, groundY * 0.22, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = env.skyTop;
        ctx.beginPath();
        ctx.arc(width * 0.22 + 7, groundY * 0.22 - 4, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (shootingStar) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, shootingStar.life * 2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shootingStar.x, shootingStar.y);
      ctx.lineTo(shootingStar.x + 44, shootingStar.y - 16);
      ctx.stroke();
    }

    for (const sc of spaceComets) {
      const cGrad = ctx.createLinearGradient(sc.x, sc.y, sc.x + 95, sc.y - 16);
      cGrad.addColorStop(0, sc.hue);
      cGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = cGrad;
      ctx.lineWidth = sc.size * 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sc.x, sc.y);
      ctx.lineTo(sc.x + 95, sc.y - 16);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, sc.size, 0, Math.PI * 2);
      ctx.fill();
    }

    if (env.sunAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = env.sunAlpha;
      const sunX = width * 0.76;
      const sunPosY = groundY * env.sunY;
      const sunGlow = ctx.createRadialGradient(sunX, sunPosY, 8, sunX, sunPosY, 130);
      sunGlow.addColorStop(0, "rgba(255, 248, 220, 0.95)");
      sunGlow.addColorStop(0.32, "rgba(255, 220, 150, 0.35)");
      sunGlow.addColorStop(1, "rgba(255, 220, 150, 0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunPosY, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawHorizonScenery(env);
    drawRivalMarkers();
    drawRoad(env);

    for (const sw of shockwaves) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(sw.life / sw.maxLife) * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.25, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawPowerups();
    drawCoins();
    drawObstacles(env);
    drawPlayer(env);

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (weatherParticles.length > 0) {
      const particleAlpha = env.weather === "snow" ? 0.68 : 0.42;
      if (env.weather === "rain") {
        ctx.strokeStyle = `rgba(200, 225, 255, ${particleAlpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const wp of weatherParticles) {
          ctx.moveTo(wp.x, wp.y);
          ctx.lineTo(wp.x - 4.5, wp.y + wp.len);
        }
        ctx.stroke();
      } else if (env.weather === "snow") {
        ctx.fillStyle = `rgba(255, 255, 255, ${particleAlpha})`;
        for (const wp of weatherParticles) {
          ctx.beginPath();
          ctx.arc(wp.x, wp.y, wp.len * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "800 14px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    drawHUD(env);
    ctx.restore();
  }

  // ==========================================
  // 15. HAUPTSCHLEIFE
  // ==========================================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener("online", () => initOnline());
  initOnline();
  requestAnimationFrame(loop);
})();
