(() => {
  "use strict";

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

  // ==========================================
  // 0. UI-ELEMENTE
  // ==========================================
  const rotatePrompt = document.getElementById("rotate-prompt");
  const coinPill = document.getElementById("coin-pill");
  const coinCountEl = document.getElementById("coin-count");
  const overlay = document.getElementById("overlay");
  const startPanel = document.getElementById("start-panel");
  const gameoverPanel = document.getElementById("gameover-panel");
  const seasonBanner = document.getElementById("season-banner");
  const rankPill = document.getElementById("rank-pill");
  const challengeBanner = document.getElementById("challenge-banner");
  const quickNameBox = document.getElementById("quick-name-box");
  const quickNameInput = document.getElementById("quick-name-input");

  const shareChallengeBtn = document.getElementById("share-challenge-btn");
  const openShopStartBtn = document.getElementById("open-shop-start");
  const openShopGoBtn = document.getElementById("open-shop-go");
  const goBadge = document.getElementById("go-badge");
  const goScoreEl = document.getElementById("go-score");
  const goRecordDiffEl = document.getElementById("go-record-diff");
  const goSeasonStatus = document.getElementById("go-season-status");
  const journeyFillEl = document.getElementById("journey-fill");
  const statBestEl = document.getElementById("stat-best");
  const statObstaclesEl = document.getElementById("stat-obstacles");
  const statCollectedEl = document.getElementById("stat-collected");
  const statLostEl = document.getElementById("stat-lost");
  const statSecuredEl = document.getElementById("stat-secured");
  const statMilestonesEl = document.getElementById("stat-milestones");

  const shopModal = document.getElementById("shop-modal");
  const shopGrid = document.getElementById("shop-grid");
  const shopTabBtns = document.querySelectorAll("#shop-modal .tab-btn[data-tab]");

  const leaderboardModal = document.getElementById("leaderboard-modal");
  const lbSeasonSub = document.getElementById("lb-season-sub");
  const lbTabBtns = document.querySelectorAll(".lb-tab-btn[data-lb-tab]");
  const lbSearchRow = document.getElementById("lb-search-row");
  const lbSearchInput = document.getElementById("lb-search-input");
  const lbMyRankBtn = document.getElementById("lb-my-rank-btn");
  const lbMySummary = document.getElementById("lb-my-summary");
  const leaderboardListEl = document.getElementById("leaderboard-list");
  const lbPagination = document.getElementById("lb-pagination");
  const lbPrevBtn = document.getElementById("lb-prev-btn");
  const lbPageInfo = document.getElementById("lb-page-info");
  const lbNextBtn = document.getElementById("lb-next-btn");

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
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }

  function safeWriteStorage(key, value) {
    try { window.localStorage.setItem(key, value); } catch (_) {}
  }

  const IDB_NAME = "horizon_lpswim_idb_v1";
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
      } catch (_) { resolve(null); }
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
      } catch (_) { resolve(null); }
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
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }

  // ==========================================
  // 1. SPEICHER, 6 BODEN-TIERE, FARBEN & SPUREN
  // ==========================================
  const SAVE_KEY = "horizon_lpswim_save_v1";

  const CHARACTERS = [
    { id: "otter",     name: "Fluss-Otter",        desc: "Delfinbogen-Sprung & Brille",  cost: 0,    icon: "🦦" },
    { id: "frog",      name: "Laub-Frosch",        desc: "Explosiver Strecksprung",      cost: 250,  icon: "🐸" },
    { id: "crab",      name: "Strand-Krabbe",      desc: "Tippelgang & Scheren-Klick",   cost: 600,  icon: "🦀" },
    { id: "turtle",    name: "Panzer-Schildkröte", desc: "Panzer-Rolle im Sprung",       cost: 1100, icon: "🐢" },
    { id: "polarbear", name: "Eisbär-Jungtier",    desc: "Wuchtiger Satz & Druckwelle",  cost: 1900, icon: "🐻‍❄️" },
    { id: "axolotl",   name: "Tiefsee-Axolotl",    desc: "Leuchtkiemen & Wellen-Sprung", cost: 3200, icon: "🦎" }
  ];

  const COLORS = [
    { id: "lpswim",  name: "LP-SWIM Cyan",    desc: "Weiß & Himmelblau",      cost: 0,    body: "#f8fafc", accent: "#38bdf8", visor: "#0284c7", glow: "#38bdf8" },
    { id: "coral",   name: "Korallen-Rot",    desc: "Warmes Riff-Korall",     cost: 180,  body: "#fff1f2", accent: "#fb7185", visor: "#e11d48", glow: "#fb7185" },
    { id: "gold",    name: "Tiefsee-Gold",    desc: "Perlen-Gold & Marine",   cost: 420,  body: "#fef3c7", accent: "#f59e0b", visor: "#0f172a", glow: "#ffd166" },
    { id: "glacier", name: "Gletscher-Eis",   desc: "Kristallweiß & Eisblau", cost: 750,  body: "#f0f9ff", accent: "#7dd3fc", visor: "#0369a1", glow: "#bae6fd" },
    { id: "abyss",   name: "Abgrund-Obsidian",desc: "Tiefschwarz & Neon-Mint",cost: 1400, body: "#0f172a", accent: "#2dd4bf", visor: "#5eead4", glow: "#2dd4bf" },
    { id: "biolum",  name: "Biolumineszenz",  desc: "Animiertes Tiefseelicht",cost: 2600, body: "#e0f2fe", accent: "#38bdf8", visor: "#ffffff", glow: "#c084fc", animated: true }
  ];

  const TRAILS = [
    { id: "bubbles",      name: "Luftblasen",       desc: "Feine Wasserbläschen",   cost: 0,    color: "rgba(224,242,254,0.65)" },
    { id: "sunspark",     name: "Sonnenfunken",     desc: "Goldene Lichtreflexe",   cost: 160,  color: "#ffd166" },
    { id: "coralshimmer", name: "Korallenschimmer", desc: "Warmer Korallen-Nebel",  cost: 380,  color: "#fb7185" },
    { id: "plankton",     name: "Tiefsee-Plankton", desc: "Leuchtendes Türkis",     cost: 700,  color: "#2dd4bf" },
    { id: "vortex",       name: "Strömungs-Wirbel", desc: "Elektrisches Ozeanblau", cost: 1300, color: "#38bdf8" },
    { id: "prism",        name: "Prisma-Welle",     desc: "Animiertes Spektrum",    cost: 2400, color: "#38bdf8", animated: true }
  ];

  let saveData = {
    version: 1,
    playerName: "Spieler",
    bestMeters: 0,
    seasonId: "",
    coins: 0,
    missionIndex: 0,
    dailyStreak: 0,
    lastPlayDate: "",
    musicVolume: 50,
    sfxVolume: 50,
    unlockedCharacters: ["otter"],
    equippedCharacter: "otter",
    unlockedColors: ["lpswim"],
    equippedColor: "lpswim",
    unlockedTrails: ["bubbles"],
    equippedTrail: "bubbles"
  };

  let activeChallenge = null;

  try {
    const raw = safeReadStorage(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      saveData = { ...saveData, ...parsed };
      if (!CHARACTERS.some((c) => c.id === saveData.equippedCharacter)) saveData.equippedCharacter = "otter";
      if (!COLORS.some((c) => c.id === saveData.equippedColor)) saveData.equippedColor = "lpswim";
      if (!TRAILS.some((t) => t.id === saveData.equippedTrail)) saveData.equippedTrail = "bubbles";
    }
  } catch (_) {}

  function sanitizeName(raw) {
    return String(raw || "")
      .replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, "")
      .trim()
      .slice(0, 14);
  }

  function hasCustomName() {
    const n = (saveData.playerName || "").trim();
    return n.length >= 2 && n.toLowerCase() !== "spieler";
  }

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

  function persistSave() {
    const serialized = JSON.stringify(saveData);
    safeWriteStorage(SAVE_KEY, serialized);
    writeIDB(SAVE_KEY, serialized);
    updateLiveCoinHUD(false);
    updateMetaUI();
  }

  readIDB(SAVE_KEY).then((rawIdb) => {
    if (!rawIdb) return;
    try {
      const parsed = JSON.parse(rawIdb);
      const idbVal = (parsed.coins || 0) + (parsed.unlockedCharacters?.length || 0) * 100;
      const curVal = (saveData.coins || 0) + (saveData.unlockedCharacters?.length || 0) * 100;
      if (idbVal > curVal) {
        saveData = { ...saveData, ...parsed };
        persistSave();
        syncSettingsUI();
      }
    } catch (_) {}
  });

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
    showToast(`🔥 Tag ${saveData.dailyStreak} Bonus: +${bonus} Perlen!`);
  }

  function parseIncomingChallenge() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawRival = params.get("rival");
      if (!rawRival) return;

      const splitIdx = rawRival.lastIndexOf(":");
      if (splitIdx === -1) return;

      const cleanName = sanitizeName(rawRival.slice(0, splitIdx)) || "Rivale";
      const score = Math.max(50, Math.min(250000, parseInt(rawRival.slice(splitIdx + 1).replace(/\D/g, ""), 10) || 0));
      if (!score) return;

      activeChallenge = { name: cleanName, meters: score, beatenThisRun: false };
      challengeBanner.textContent = `⚔️ Duell: Schlage ${cleanName} (${score} m) für +50 Bonus-Perlen!`;
      challengeBanner.classList.remove("hidden");
    } catch (_) {}
  }

  // ==========================================
  // 1B. SUPABASE: ANONYMOUS AUTH, SEASONS, ANTI-CHEAT & UNENDLICHE RANGLISTE
  // ==========================================
  const SUPABASE_URL = "https://zaemooqoutyugaamifoa.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_9L6t5j3KJ60rOwWxUibqRw_KN8JcrON";

  let sb = null;
  let authUserId = null;
  let activeSeason = null;
  let myGlobalRank = null; // { rank, best_meters, total_players }
  let topRivalsCache = [];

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

  // Paginierungs-Status der globalen Rangliste
  const LB_PAGE_SIZE = 15;
  let activeLbTab = "global";
  let lbPage = 1;
  let lbTotalPages = 1;
  let lbSearchQuery = "";
  let lbSearchTimer = null;

  const spectating = {
    active: false,
    friend: null,
    charId: "otter",
    colorId: "lpswim",
    trailId: "bubbles"
  };

  function isCloudReady() {
    return Boolean(navigator.onLine && window.supabase && SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY);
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

  function getActiveCharacter() {
    const cid = spectating.active ? spectating.charId : saveData.equippedCharacter;
    return CHARACTERS.find((c) => c.id === cid) || CHARACTERS[0];
  }

  function getActiveColor() {
    const colId = spectating.active ? spectating.colorId : saveData.equippedColor;
    const c = COLORS.find((item) => item.id === colId) || COLORS[0];
    if (c.animated) {
      const hue = (performance.now() * 0.1) % 360;
      return {
        ...c,
        accent: `hsl(${hue}, 90%, 62%)`,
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
      const hue = (performance.now() * 0.16) % 360;
      return { ...t, color: `hsl(${hue}, 95%, 64%)` };
    }
    return t;
  }

  function updateSeasonUI() {
    if (activeSeason && activeSeason.target_meters) {
      const goalTxt = activeSeason.reward_text
        ? `🎯 Aktion: ${activeSeason.target_meters.toLocaleString("de-DE")} m = ${activeSeason.reward_text}`
        : `🎯 ${activeSeason.title}: Ziel ${activeSeason.target_meters.toLocaleString("de-DE")} m`;
      seasonBanner.textContent = goalTxt;
      seasonBanner.classList.remove("hidden");
      lbSeasonSub.textContent = `${activeSeason.title} · Ziel: ${activeSeason.target_meters.toLocaleString("de-DE")} m`;
    } else if (activeSeason) {
      seasonBanner.classList.add("hidden");
      lbSeasonSub.textContent = `${activeSeason.title} · Alle Spieler weltweit`;
    } else {
      seasonBanner.classList.add("hidden");
      lbSeasonSub.textContent = "Offline-Modus · Verbinde dich für die globale Rangliste.";
    }
  }

  function updateMetaUI() {
    const canBuy = hasAffordableShopItem();
    openShopStartBtn.classList.toggle("has-unlock", canBuy);
    openShopGoBtn.classList.toggle("has-unlock", canBuy);

    quickNameBox.classList.toggle("hidden", hasCustomName());

    const parts = [];
    if (myGlobalRank && myGlobalRank.rank) {
      parts.push(`🏆 Platz #${myGlobalRank.rank} von ${myGlobalRank.total_players}`);
    } else if (saveData.bestMeters > 0) {
      parts.push(`🏆 Rekord ${saveData.bestMeters} m`);
    }
    if (saveData.dailyStreak > 0) parts.push(`🔥 ${saveData.dailyStreak}T Serie`);

    if (parts.length > 0) {
      rankPill.textContent = parts.join("  ·  ");
      rankPill.classList.remove("hidden");
    } else {
      rankPill.classList.add("hidden");
    }
  }

  async function ensureAnonymousAuth() {
    if (!sb) return null;
    const { data: sessData } = await sb.auth.getSession();
    if (sessData && sessData.session && sessData.session.user) {
      authUserId = sessData.session.user.id;
      return authUserId;
    }
    const { data, error } = await sb.auth.signInAnonymously();
    if (error || !data || !data.user) return null;
    authUserId = data.user.id;
    return authUserId;
  }

  async function loadActiveSeason() {
    if (!sb) return null;
    const { data } = await sb
      .from("seasons")
      .select("id, slug, title, target_meters, reward_text, ends_at")
      .eq("is_active", true)
      .maybeSingle();

    if (data) {
      activeSeason = data;
      // Wenn eine neue Aktion gestartet wurde, lokalen Saison-Rekord sauber auf 0 setzen
      if (saveData.seasonId && saveData.seasonId !== data.id) {
        saveData.bestMeters = 0;
        saveData.seasonId = data.id;
        persistSave();
      } else if (!saveData.seasonId) {
        saveData.seasonId = data.id;
        persistSave();
      }
      updateSeasonUI();
    }
    return activeSeason;
  }

  async function syncProfileToCloud(explicitName = null) {
    if (!sb || !navigator.onLine) return { ok: false, offline: true };
    const uid = await ensureAnonymousAuth();
    if (!uid) return { ok: false, error: "Auth fehlgeschlagen" };

    const desiredName = sanitizeName(explicitName || saveData.playerName || "");
    if (!desiredName || desiredName.length < 2 || desiredName.toLowerCase() === "spieler") {
      return { ok: true, skippedDefault: true };
    }

    const { data, error } = await sb.rpc("upsert_player_profile", {
      p_username: desiredName,
      p_char: saveData.equippedCharacter,
      p_color: saveData.equippedColor,
      p_trail: saveData.equippedTrail
    });

    if (error) return { ok: false, error: error.message };
    return data || { ok: false };
  }

  async function refreshMyRankAndRivals() {
    if (!sb || !activeSeason) return;
    if (authUserId) {
      const { data: rankRows } = await sb.rpc("get_my_rank", { p_season_id: activeSeason.id });
      if (rankRows && rankRows.length > 0) {
        myGlobalRank = rankRows[0];
        if (myGlobalRank.best_meters > saveData.bestMeters) {
          saveData.bestMeters = myGlobalRank.best_meters;
          persistSave();
        }
      } else {
        myGlobalRank = null;
      }
    }

    const { data: topRows } = await sb.rpc("get_leaderboard_page", {
      p_season_id: activeSeason.id,
      p_page: 1,
      p_page_size: 12,
      p_search: ""
    });
    topRivalsCache = Array.isArray(topRows) ? topRows : [];
    updateMetaUI();
  }

  let runRivalMarkers = [];
  function prepareRunRivals() {
    const map = new Map();

    // Top-Spieler & LP-SWIM-Admin-Benchmark als Markierungen im Wasser
    topRivalsCache.forEach((r) => {
      if (r.player_id === authUserId || !r.best_meters) return;
      map.set(r.username.toLowerCase(), {
        name: r.username,
        meters: r.best_meters,
        isFriend: false,
        isAdmin: Boolean(r.is_admin),
        passed: false
      });
    });

    cloudFriends.forEach((f) => {
      if (!f.best_meters) return;
      map.set(f.username.toLowerCase(), {
        name: f.username,
        meters: f.best_meters,
        isFriend: true,
        isAdmin: Boolean(f.is_admin),
        passed: false
      });
    });

    if (activeChallenge) {
      map.set(activeChallenge.name.toLowerCase(), {
        name: activeChallenge.name,
        meters: activeChallenge.meters,
        isFriend: true,
        isAdmin: false,
        passed: false
      });
    }

    runRivalMarkers = Array.from(map.values()).sort((a, b) => a.meters - b.meters);
  }

  async function loadCloudSocial() {
    if (!sb || !navigator.onLine || !authUserId) return;
    try {
      const { data: rows, error } = await sb
        .from("friendships")
        .select("id, requester_id, addressee_id, status")
        .or(`requester_id.eq.${authUserId},addressee_id.eq.${authUserId}`);

      if (error || !rows) return;

      const otherIds = new Set();
      rows.forEach((r) => otherIds.add(r.requester_id === authUserId ? r.addressee_id : r.requester_id));

      const profilesById = new Map();
      const scoresById = new Map();

      if (otherIds.size > 0) {
        const idArr = Array.from(otherIds);
        const { data: profs } = await sb
          .from("players")
          .select("player_id, username, is_admin, equipped_character, equipped_color, equipped_trail")
          .in("player_id", idArr);
        (profs || []).forEach((p) => profilesById.set(p.player_id, p));

        if (activeSeason) {
          const { data: scs } = await sb
            .from("season_scores")
            .select("player_id, best_meters")
            .eq("season_id", activeSeason.id)
            .in("player_id", idArr);
          (scs || []).forEach((s) => scoresById.set(s.player_id, s.best_meters || 0));
        }
      }

      const nextFriends = [];
      const nextPending = [];

      rows.forEach((r) => {
        const isIncoming = r.addressee_id === authUserId;
        const otherId = isIncoming ? r.requester_id : r.addressee_id;
        const prof = profilesById.get(otherId);
        if (!prof) return;

        const enriched = { ...prof, best_meters: scoresById.get(otherId) || 0, friendshipId: r.id };
        if (r.status === "accepted") nextFriends.push(enriched);
        else if (r.status === "pending" && isIncoming) nextPending.push(enriched);
      });

      cloudFriends = nextFriends.sort((a, b) => (b.best_meters || 0) - (a.best_meters || 0));
      pendingRequests = nextPending;
      updateFriendsBadge();
      if (!friendsModal.classList.contains("hidden")) renderFriendsModal();
      if (!leaderboardModal.classList.contains("hidden") && activeLbTab === "friends") renderLeaderboard();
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
    if (!sb || !navigator.onLine || !authUserId) {
      showToast("Nur mit Internetverbindung möglich.");
      return;
    }
    if (!hasCustomName()) {
      showToast("Bitte zuerst eigenen Namen speichern.");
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
      .from("players")
      .select("player_id, username")
      .eq("username_lower", targetRaw.toLowerCase())
      .maybeSingle();

    if (lookupErr) {
      SFX.slam();
      showToast("Verbindungsfehler bei der Suche.");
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
      .or(`and(requester_id.eq.${authUserId},addressee_id.eq.${targetProf.player_id}),and(requester_id.eq.${targetProf.player_id},addressee_id.eq.${authUserId})`)
      .maybeSingle();

    if (existing) {
      if (existing.status === "accepted") showToast(`Ihr seid bereits mit ${targetProf.username} befreundet.`);
      else if (existing.requester_id === targetProf.player_id) await respondFriendRequest(existing.id, true);
      else showToast(`Anfrage an ${targetProf.username} ist schon raus.`);
      onlineFriendInput.value = "";
      return;
    }

    const { error } = await sb.from("friendships").insert({
      requester_id: authUserId,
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
    if (!presenceChannel || !sb || !authUserId) return;
    try {
      presenceChannel.track({
        player_id: authUserId,
        username: saveData.playerName || "Spieler",
        playing: isPlaying,
        meters: Math.floor(meters)
      });
    } catch (_) {}
  }

  function startHostBroadcastChannel() {
    if (!sb || !navigator.onLine || !authUserId || broadcastChannel) return;
    broadcastChannel = sb.channel(`live:${authUserId}`, {
      config: { presence: { key: authUserId } }
    });
    broadcastChannel.on("presence", { event: "sync" }, () => {
      const state = broadcastChannel.presenceState();
      let watchers = 0;
      Object.values(state).forEach((arr) => {
        arr.forEach((item) => { if (item.role === "spectator") watchers += 1; });
      });
      spectatorCount = watchers;
    });
    broadcastChannel.subscribe();
  }

  function sendLiveFrame(ended = false) {
    if (!broadcastChannel || spectatorCount <= 0) return;
    if (ended) {
      broadcastChannel.send({ type: "broadcast", event: "frame", payload: { ended: true, finalMeters: Math.floor(meters) } });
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
          t: o.type, v: o.variant || 0, b: o.biomeId,
          x: Math.round(o.x - player.x), y: Math.round(o.y - groundY), w: o.w, h: o.h
        })),
        cns: coins.slice(0, 14).map((c) => ({ x: Math.round(c.x - player.x), y: Math.round(c.y - groundY) }))
      }
    });
  }

  function startSpectating(friend) {
    if (!sb || !navigator.onLine || !authUserId) {
      showToast("Keine Internetverbindung.");
      return;
    }
    stopSpectating(true);
    initAudio();
    SFX.uiClick();

    spectating.active = true;
    spectating.friend = friend;
    spectating.charId = friend.equipped_character || "otter";
    spectating.colorId = friend.equipped_color || "lpswim";
    spectating.trailId = friend.equipped_trail || "bubbles";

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
      config: { presence: { key: `spec-${authUserId}` } }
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
      spectating.charId = payload.ch || "otter";
      spectating.colorId = payload.co || "lpswim";
      spectating.trailId = payload.tr || "bubbles";
      if (payload.pw) {
        powerState.turboTimer = payload.pw.t || 0;
        powerState.magnetTimer = payload.pw.mg || 0;
        powerState.hasShield = Boolean(payload.pw.sh);
      }
      obstacles = (payload.obs || []).map((o) => ({
        type: o.t, variant: o.v, biomeId: o.b,
        x: player.x + o.x, y: groundY + o.y, w: o.w, h: o.h, seed: 1
      }));
      coins = (payload.cns || []).map((c) => ({
        x: player.x + c.x, y: groundY + c.y, bob: performance.now() * 0.006
      }));
      spectateLabel.textContent = `LIVE · ${friend.username} · ${payload.m} m`;
    });

    spectateChannel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await spectateChannel.track({ role: "spectator", player_id: authUserId });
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

  // XSS-sicheres Rendering (nur textContent)
  function renderFriendsModal() {
    if (!isCloudReady()) {
      friendsStatusSub.textContent = "Offline – Freunde & Live-View sind mit Internetverbindung verfügbar.";
    } else {
      friendsStatusSub.textContent = `Angemeldet als "${saveData.playerName}" · Freunde erscheinen als Markierung im Wasser.`;
    }

    friendRequestsListEl.innerHTML = "";
    friendRequestsSection.classList.toggle("hidden", pendingRequests.length === 0);
    pendingRequests.forEach((req) => {
      const row = document.createElement("div");
      row.className = "lb-row rival";

      const meta = document.createElement("div");
      meta.className = "friend-meta";
      const nameEl = document.createElement("span");
      nameEl.textContent = req.username;
      const subEl = document.createElement("span");
      subEl.className = "friend-subline";
      subEl.textContent = `Rekord: ${req.best_meters || 0} m`;
      meta.append(nameEl, subEl);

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

      acts.append(acc, dec);
      row.append(meta, acts);
      friendRequestsListEl.appendChild(row);
    });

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
      const nameEl = document.createElement("span");
      nameEl.textContent = f.username;

      const subEl = document.createElement("span");
      subEl.className = "friend-subline";
      const dot = document.createElement("span");
      dot.className = `status-dot ${isPlaying ? "playing" : isOnline ? "online" : ""}`;
      const statusTxt = document.createTextNode(
        isPlaying ? `Spielt gerade · ${pres.meters || 0} m`
        : isOnline ? `Online · Rekord ${f.best_meters || 0} m`
        : `Rekord: ${f.best_meters || 0} m`
      );
      subEl.append(dot, statusTxt);
      meta.append(nameEl, subEl);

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

      row.append(meta, acts);
      friendsListEl.appendChild(row);
    });
  }

  async function initOnline() {
    if (!isCloudReady()) {
      updateSeasonUI();
      return;
    }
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
    await ensureAnonymousAuth();
    await loadActiveSeason();
    if (hasCustomName()) await syncProfileToCloud();
    await refreshMyRankAndRivals();
    await loadCloudSocial();

    if (!authUserId) return;

    presenceChannel = sb.channel("horizon_presence", {
      config: { presence: { key: authUserId } }
    });
    presenceChannel.on("presence", { event: "sync" }, () => {
      const state = presenceChannel.presenceState();
      const nextMap = new Map();
      Object.values(state).forEach((entries) => {
        entries.forEach((item) => { if (item.player_id) nextMap.set(item.player_id, item); });
      });
      presenceMap = nextMap;
      if (!friendsModal.classList.contains("hidden")) renderFriendsModal();
    });
    presenceChannel.subscribe((status) => {
      if (status === "SUBSCRIBED") updateOnlinePresence(gameState === STATE.PLAYING);
    });

    socialSubChannel = sb
      .channel(`social:${authUserId}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "friendships",
        filter: `addressee_id=eq.${authUserId}`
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
        event: "UPDATE", schema: "public", table: "friendships",
        filter: `requester_id=eq.${authUserId}`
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
    { type: "coins",     target: 25,    reward: 35,  label: "25 Perlen in einer Runde" },
    { type: "meters",    target: 2000,  reward: 50,  label: "Sonnen-Sandbank erreichen" },
    { type: "powerups",  target: 2,     reward: 55,  label: "2 Power-Ups einsammeln" },
    { type: "meters",    target: 4000,  reward: 75,  label: "Korallenriff erreichen" },
    { type: "obstacles", target: 35,    reward: 90,  label: "35 Hindernisse in einer Runde" },
    { type: "meters",    target: 6000,  reward: 110, label: "Wrack-Graben erreichen" },
    { type: "meters",    target: 11000, reward: 250, label: "11 km Challenger-Tief knacken" }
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
        ? `${target} ${base.type === "coins" ? "Perlen" : base.type === "powerups" ? "Power-Ups" : "Hindernisse"} sammeln`
        : base.label
    };
  }

  // ==========================================
  // 3. AUDIO ENGINE: UNTERWASSER-ATMOSPHÄRE + TIER-SFX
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

  function getMusicVol() { return typeof saveData.musicVolume === "number" ? saveData.musicVolume : 50; }
  function getSfxVol() { return typeof saveData.sfxVolume === "number" ? saveData.sfxVolume : 50; }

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
        musicCompressor = createLimiter(audioCtx);
        sfxCompressor = createLimiter(audioCtx);

        musicFilter = audioCtx.createBiquadFilter();
        musicFilter.type = "lowpass";
        musicFilter.frequency.value = 2400;

        musicGain = audioCtx.createGain();
        musicFilter.connect(musicGain);
        musicGain.connect(musicCompressor);

        sfxGain = audioCtx.createGain();
        sfxGain.connect(sfxCompressor);

        updateMusicVolume();
        updateSfxVolume();
        startMusicLoop();
      }
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    } catch (_) {}
  }

  function updateMusicVolume() {
    try {
      if (!audioCtx || !musicGain || !musicFilter) return;
      const now = audioCtx.currentTime;
      const ratio = Math.max(0, Math.min(1, getMusicVol() / 100));
      const maxGain = gameState === STATE.PLAYING ? 3.0 : 2.4;
      const depthDamp = Math.min(1, meters / 10000);
      const targetFreq = gameState === STATE.PLAYING ? (2800 - depthDamp * 1500) : 1800;
      musicGain.gain.setTargetAtTime(ratio > 0 ? ratio * maxGain : 0, now, 0.08);
      musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.2);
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
      osc.frequency.setValueAtTime(112, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
      g.gain.setValueAtTime(0.32, now);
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
      const inDeep = meters >= 8000;

      if (stepInChord === 0 || stepInChord === 4) {
        playMusicNote(CHORD_BASS[chordIdx] * (inDeep ? 0.75 : 1), "triangle", 0.44, 0.34);
        if (gameState === STATE.PLAYING) playSoftKick();
      }
      const arpFreq = CHORD_ARPS[chordIdx][stepInChord] * (inDeep ? 0.5 : 1);
      playMusicNote(arpFreq, "sine", 0.26, gameState === STATE.PLAYING ? 0.22 : 0.18);
      if (stepInChord === 0) playMusicNote(CHORD_ARPS[chordIdx][2] * 0.5, "sine", 1.2, 0.16);
      musicStep = (musicStep + 1) % 32;
    }, 240);
  }

  function haptic(ms) {
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (_) {} }
  }

  function playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.12, volume = 0.14, delay = 0 }) {
    if (getSfxVol() <= 0 || !audioCtx || !sfxGain) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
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
    uiClick() { playTone({ freq: 520, endFreq: 660, type: "sine", duration: 0.055, volume: 0.09 }); },
    jump(charId = "otter") {
      switch (charId) {
        case "frog":
          playTone({ freq: 155, endFreq: 420, type: "triangle", duration: 0.085, volume: 0.14 });
          playTone({ freq: 320, endFreq: 580, type: "sine", duration: 0.08, volume: 0.11, delay: 0.05 });
          break;
        case "crab":
          playTone({ freq: 720, endFreq: 980, type: "square", duration: 0.035, volume: 0.07 });
          playTone({ freq: 860, endFreq: 1120, type: "square", duration: 0.035, volume: 0.06, delay: 0.045 });
          break;
        case "turtle":
          playTone({ freq: 190, endFreq: 380, type: "sine", duration: 0.1, volume: 0.13 });
          playTone({ freq: 310, endFreq: 490, type: "triangle", duration: 0.09, volume: 0.09, delay: 0.06 });
          break;
        case "polarbear":
          playTone({ freq: 135, endFreq: 290, type: "triangle", duration: 0.13, volume: 0.15 });
          break;
        case "axolotl":
          playTone({ freq: 440, endFreq: 880, type: "sine", duration: 0.14, volume: 0.1 });
          playTone({ freq: 660, endFreq: 1180, type: "sine", duration: 0.12, volume: 0.08, delay: 0.04 });
          break;
        default: // otter
          playTone({ freq: 280, endFreq: 620, type: "sine", duration: 0.11, volume: 0.13 });
      }
      haptic(8);
    },
    land(charId = "otter") {
      if (charId === "polarbear" || charId === "turtle") {
        playTone({ freq: 92, endFreq: 36, type: "triangle", duration: 0.1, volume: 0.14 });
      } else if (charId === "axolotl") {
        playTone({ freq: 260, endFreq: 180, type: "sine", duration: 0.05, volume: 0.05 });
      } else {
        playTone({ freq: 130, endFreq: 55, type: "triangle", duration: 0.07, volume: 0.1 });
      }
    },
    slam() { playTone({ freq: 380, endFreq: 90, type: "sawtooth", duration: 0.1, volume: 0.09 }); haptic(10); },
    upperWhoosh() { playTone({ freq: 320, endFreq: 170, type: "sine", duration: 0.18, volume: 0.06 }); },
    coin(streak) {
      const f = PENTATONIC[streak % PENTATONIC.length];
      playTone({ freq: f, endFreq: f * 1.12, type: "sine", duration: 0.15, volume: 0.13 });
      haptic(5);
    },
    overtake() {
      [659.25, 880, 1174.66].forEach((f, i) => playTone({ freq: f, type: "triangle", duration: 0.2, volume: 0.14, delay: i * 0.055 }));
      haptic(15);
    },
    powerup() {
      [440, 554.37, 659.25, 880].forEach((f, i) => playTone({ freq: f, type: "triangle", duration: 0.18, volume: 0.14, delay: i * 0.045 }));
      haptic(18);
    },
    smash() { playTone({ freq: 220, endFreq: 65, type: "sawtooth", duration: 0.18, volume: 0.16 }); haptic(14); },
    shieldBreak() { playTone({ freq: 620, endFreq: 180, type: "triangle", duration: 0.28, volume: 0.18 }); haptic(22); },
    milestone() {
      [587.33, 783.99, 1046.5].forEach((f, i) => playTone({ freq: f, type: "triangle", duration: 0.24, volume: 0.12, delay: i * 0.06 }));
      haptic(14);
    },
    newZone() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone({ freq: f, type: "sine", duration: 0.36, volume: 0.13, delay: i * 0.065 }));
      haptic(18);
    },
    crash() {
      playTone({ freq: 150, endFreq: 35, type: "sawtooth", duration: 0.32, volume: 0.2 });
      playTone({ freq: 95, endFreq: 28, type: "square", duration: 0.28, volume: 0.13 });
      haptic(28);
    }
  };

  // ==========================================
  // 4. TIEFSEE-REISE: 6 ZONEN (0 m BIS 11.000 m+)
  //    Realistisches Sonnenlicht: verschwindet in der Tiefe!
  // ==========================================
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  function lerpRGB(c1, c2, t) {
    return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))];
  }

  const BIOME_LENGTH = 2000;

  const BIOMES = [
    {
      id: "pool", name: "Freibad & Becken",
      waterTop: [56, 189, 248], waterBot: [14, 116, 144],
      bg1: [2, 132, 199], bg2: [3, 105, 161],
      floorTop: [224, 242, 254], floorBody: [14, 116, 144], subFloor: [12, 74, 110],
      laneColor: "rgba(255, 255, 255, 0.72)",
      sunStrength: 1.0, bioStrength: 0.0, deepFactor: 0.0
    },
    {
      id: "sandbank", name: "Sonnen-Sandbank",
      waterTop: [14, 165, 233], waterBot: [15, 118, 110],
      bg1: [13, 148, 136], bg2: [17, 94, 89],
      floorTop: [253, 230, 138], floorBody: [217, 167, 74], subFloor: [146, 103, 38],
      laneColor: "rgba(254, 243, 199, 0.55)",
      sunStrength: 0.68, bioStrength: 0.0, deepFactor: 0.1
    },
    {
      id: "reef", name: "Korallenriff",
      waterTop: [3, 105, 161], waterBot: [12, 74, 110],
      bg1: [15, 76, 129], bg2: [30, 58, 138],
      floorTop: [244, 114, 182], floorBody: [109, 40, 88], subFloor: [59, 21, 56],
      laneColor: "rgba(251, 207, 232, 0.45)",
      sunStrength: 0.25, bioStrength: 0.15, deepFactor: 0.28
    },
    {
      id: "wrecks", name: "Wrack-Graben",
      waterTop: [15, 36, 74], waterBot: [12, 24, 52],
      bg1: [18, 38, 72], bg2: [12, 26, 54],
      floorTop: [71, 85, 105], floorBody: [30, 41, 59], subFloor: [15, 23, 42],
      laneColor: "rgba(148, 163, 184, 0.42)",
      sunStrength: 0.0, bioStrength: 0.42, deepFactor: 0.58
    },
    {
      id: "midnight", name: "Mitternachtszone",
      waterTop: [6, 14, 34], waterBot: [4, 9, 24],
      bg1: [10, 22, 48], bg2: [6, 14, 34],
      floorTop: [45, 212, 191], floorBody: [15, 23, 42], subFloor: [6, 11, 24],
      laneColor: "rgba(45, 212, 191, 0.65)",
      sunStrength: 0.0, bioStrength: 0.85, deepFactor: 0.85
    },
    {
      id: "mariana", name: "Marianengraben",
      waterTop: [2, 6, 18], waterBot: [3, 5, 14],
      bg1: [8, 12, 28], bg2: [4, 7, 18],
      floorTop: [249, 115, 22], floorBody: [23, 20, 28], subFloor: [7, 6, 12],
      laneColor: "rgba(56, 189, 248, 0.72)",
      sunStrength: 0.0, bioStrength: 1.0, deepFactor: 1.0
    }
  ];

  function getEnvironment(m) {
    const rawIdx = Math.floor(m / BIOME_LENGTH);
    const biomeIdx = Math.min(rawIdx, BIOMES.length - 1);
    const nextBiomeIdx = Math.min(rawIdx + 1, BIOMES.length - 1);
    const biomeProgress = (m % BIOME_LENGTH) / BIOME_LENGTH;
    const blend = biomeIdx === nextBiomeIdx ? 0 : smoothstep(0.68, 1.0, biomeProgress);

    const b1 = BIOMES[biomeIdx];
    const b2 = BIOMES[nextBiomeIdx];

    const waterTop = lerpRGB(b1.waterTop, b2.waterTop, blend);
    const waterBot = lerpRGB(b1.waterBot, b2.waterBot, blend);
    const bg1 = lerpRGB(b1.bg1, b2.bg1, blend);
    const bg2 = lerpRGB(b1.bg2, b2.bg2, blend);
    const floorTop = lerpRGB(b1.floorTop, b2.floorTop, blend);
    const floorBody = lerpRGB(b1.floorBody, b2.floorBody, blend);
    const subFloor = lerpRGB(b1.subFloor, b2.subFloor, blend);

    return {
      biomeIndex: biomeIdx,
      b1Id: b1.id,
      b2Id: b2.id,
      biomeId: blend > 0.5 ? b2.id : b1.id,
      biomeName: blend > 0.5 ? b2.name : b1.name,
      blend,
      sunStrength: lerp(b1.sunStrength, b2.sunStrength, blend),
      bioStrength: lerp(b1.bioStrength, b2.bioStrength, blend),
      deepFactor: lerp(b1.deepFactor, b2.deepFactor, blend),
      waterTop: `rgb(${waterTop[0]},${waterTop[1]},${waterTop[2]})`,
      waterBot: `rgb(${waterBot[0]},${waterBot[1]},${waterBot[2]})`,
      waterBotRGB: waterBot,
      bg1: `rgb(${bg1[0]},${bg1[1]},${bg1[2]})`,
      bg2: `rgb(${bg2[0]},${bg2[1]},${bg2[2]})`,
      floorTop: `rgb(${floorTop[0]},${floorTop[1]},${floorTop[2]})`,
      floorBody: `rgb(${floorBody[0]},${floorBody[1]},${floorBody[2]})`,
      subFloor: `rgb(${subFloor[0]},${subFloor[1]},${subFloor[2]})`,
      laneColor: blend > 0.5 ? b2.laneColor : b1.laneColor
    };
  }

  // ==========================================
  // 5. SPIELZUSTAND, VIEWPORT & PHYSIK
  // ==========================================
  let width = 0, height = 0, dpr = 1, groundY = 0;
  let isPortraitBlocked = false;

  const STATE = { START: 0, PLAYING: 1, GAMEOVER: 2 };
  let gameState = STATE.START;
  let gameOverLockUntil = 0;

  let meters = 0;
  let runStartPerf = 0;
  let runCoins = 0;
  let securedCoins = 0;
  let stageCoins = 0;
  let coinStreak = 0;
  let obstaclesCleared = 0;
  let milestonesReached = 0;
  let powerupsCollected = 0;
  let nextMilestone = 250;
  let lastBiomeIndex = 0;
  let reachedChallenger = false;
  let hudPulse = 0;

  function addStageCoins(amount) {
    stageCoins += amount;
    runCoins += amount;
  }

  const powerState = {
    turboTimer: 0, turboMax: 6.0,
    magnetTimer: 0, magnetMax: 8.5,
    hasShield: false, graceTimer: 0
  };

  const BASE_SPEED = 435;
  const MAX_SPEED = 1350;
  const RAMP_METERS = 10000;

  let speed = BASE_SPEED;
  let worldOffset = 0;
  let shakeTime = 0;
  let shakeStrength = 0;

  const player = {
    x: 0, y: 0, w: 28, h: 42, vy: 0,
    grounded: true, holdingJump: false, jumpHoldTimer: 0,
    airTime: 0, coyoteTimer: 0, jumpBufferTimer: 0,
    runCycle: 0, flipAngle: 0, scaleX: 1, scaleY: 1,
    tailPoints: []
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
  let nextPowerupMeters = 280;
  let shockwaves = [];
  let nextSpawnDist = 400;
  let particles = [];
  let floatingTexts = [];
  let ambientBubbles = [];
  let bioPlankton = [];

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

  if (fullscreenBtn && (!canUseFullscreenAPI || isIPhone)) fullscreenBtn.classList.add("hidden");
  if (iosPwaTip && isIOSDevice && !isStandalonePWA) iosPwaTip.classList.remove("hidden");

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
    const enableHack = Boolean(isIPhone && !isStandalonePWA && !mobilePortrait);
    document.documentElement.classList.toggle("ios-safari-landscape", enableHack);
    if (!safariBarHint) return;
    if (!enableHack) { safariBarHint.classList.add("hidden"); return; }
    const shortEdge = Math.min(window.screen.width || 0, window.screen.height || 0);
    const expanded = shortEdge > 0 && vh < shortEdge - 26 && window.scrollY < 16;
    safariBarHint.classList.toggle("hidden", !expanded);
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

    if (player.grounded || gameState === STATE.START) player.y = groundY;

    if (ambientBubbles.length === 0) {
      for (let i = 0; i < 36; i++) {
        ambientBubbles.push({
          x: Math.random() * vw,
          y: Math.random() * vh,
          r: 1.4 + Math.random() * 3.2,
          vy: 18 + Math.random() * 32,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    if (bioPlankton.length === 0) {
      for (let i = 0; i < 65; i++) {
        bioPlankton.push({
          x: Math.random(),
          y: Math.random() * 0.76,
          r: 1 + Math.random() * 2,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() < 0.5 ? "45,212,191" : Math.random() < 0.5 ? "56,189,248" : "192,132,252"
        });
      }
    }

    if (!mobilePortrait && pendingPlayAfterRotate) {
      pendingPlayAfterRotate = false;
      setTimeout(() => resetGame(), 90);
    }
  }

  window.addEventListener("resize", applyViewportLayout);
  window.addEventListener("scroll", applyViewportLayout, { passive: true });
  window.addEventListener("orientationchange", () => setTimeout(() => { applyViewportLayout(); nudgeSafariAddressBar(); }, 180));
  document.addEventListener("fullscreenchange", () => setTimeout(applyViewportLayout, 60));
  document.addEventListener("webkitfullscreenchange", () => setTimeout(applyViewportLayout, 60));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", applyViewportLayout);
  applyViewportLayout();

  function initTail() {
    player.tailPoints = [];
    for (let i = 0; i < 7; i++) player.tailPoints.push({ x: player.x - 12 - i * 5, y: player.y - 16 });
  }
  initTail();

  async function requestNativeFullscreen() {
    if (!canUseFullscreenAPI || isIPhone) return;
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" }).catch(() => el.requestFullscreen());
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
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

  async function resetGame() {
    // Schnell-Namensfeld aus Startmenü automatisch übernehmen, falls ausgefüllt
    if (!hasCustomName() && quickNameInput && quickNameInput.value.trim().length >= 2) {
      playerNameInput.value = quickNameInput.value.trim();
      await savePlayerName(false);
    }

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

    // Serverseitigen Lauf-Zeitstempel für Anti-Cheat starten
    runStartPerf = performance.now();
    if (sb && activeSeason && authUserId && hasCustomName()) {
      sb.rpc("start_run", { p_season_id: activeSeason.id }).catch(() => {});
    }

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
    reachedChallenger = false;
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
    nextSpawnDist = 380;

    player.y = groundY;
    player.vy = 0;
    player.grounded = true;
    player.holdingJump = false;
    player.airTime = 0;
    player.flipAngle = 0;
    player.scaleX = 1;
    player.scaleY = 1;
    initTail();
    prepareRunRivals();
    updateMusicVolume();
  }

  // ==========================================
  // 6. MENÜS: SHOP, UNENDLICHE RANGLISTE, EINSTELLUNGEN
  // ==========================================
  let activeShopTab = "characters";

  shopTabBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      activeShopTab = btn.dataset.tab;
      shopTabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderShop();
    });
  });

  function renderShop() {
    shopGrid.innerHTML = "";
    const list = activeShopTab === "characters" ? CHARACTERS : activeShopTab === "colors" ? COLORS : TRAILS;
    const unlockedKey = activeShopTab === "characters" ? "unlockedCharacters" : activeShopTab === "colors" ? "unlockedColors" : "unlockedTrails";
    const equippedKey = activeShopTab === "characters" ? "equippedCharacter" : activeShopTab === "colors" ? "equippedColor" : "equippedTrail";

    list.forEach((item) => {
      const unlocked = saveData[unlockedKey].includes(item.id);
      const equipped = saveData[equippedKey] === item.id;

      const card = document.createElement("div");
      card.className = `item-card ${equipped ? "equipped" : ""}`;

      const top = document.createElement("div");
      top.className = "item-top";

      const swatch = document.createElement("div");
      swatch.className = "swatch";
      if (activeShopTab === "characters") {
        swatch.style.background = "rgba(255,255,255,0.12)";
        swatch.textContent = item.icon;
      } else if (activeShopTab === "colors") {
        swatch.style.background = `linear-gradient(135deg, ${item.body} 50%, ${item.accent} 50%)`;
      } else {
        swatch.style.background = item.color;
      }

      const status = document.createElement("span");
      status.className = `item-status ${unlocked ? "owned" : ""}`;
      status.textContent = equipped ? "Aktiv" : unlocked ? "Bereit" : `● ${item.cost}`;
      top.append(swatch, status);

      const nameEl = document.createElement("div");
      nameEl.className = "item-name";
      nameEl.textContent = item.name;

      const subEl = document.createElement("div");
      subEl.className = "item-sub";
      subEl.textContent = item.desc;

      card.append(top, nameEl, subEl);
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
          showToast("Noch nicht genug Perlen.");
          return;
        }
        persistSave();
        if (hasCustomName()) syncProfileToCloud();
        renderShop();
      });

      shopGrid.appendChild(card);
    });
  }

  function createLeaderboardRow({ rank, name, metersVal, isMe, isAdmin, isFriend, goalReached }) {
    const row = document.createElement("div");
    row.className = `lb-row ${isMe ? "me" : isAdmin ? "admin" : isFriend ? "rival" : ""}`;

    const left = document.createElement("div");
    left.className = "lb-left";

    const rankEl = document.createElement("span");
    rankEl.className = "lb-rank";
    rankEl.textContent = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `${rank}.`;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = name;
    left.append(rankEl, nameSpan);

    if (isAdmin) {
      const tag = document.createElement("span");
      tag.className = "lb-tag admin";
      tag.textContent = "LP-SWIM";
      left.appendChild(tag);
    }
    if (isMe) {
      const tag = document.createElement("span");
      tag.className = "lb-tag";
      tag.textContent = "DU";
      left.appendChild(tag);
    } else if (isFriend) {
      const tag = document.createElement("span");
      tag.className = "lb-tag";
      tag.textContent = "FREUND";
      left.appendChild(tag);
    }
    if (goalReached) {
      const tag = document.createElement("span");
      tag.className = "lb-tag goal";
      tag.textContent = "ZIEL ✓";
      left.appendChild(tag);
    }

    const scoreEl = document.createElement("span");
    scoreEl.className = "lb-score";
    scoreEl.textContent = `${metersVal.toLocaleString("de-DE")} m`;

    row.append(left, scoreEl);
    return row;
  }

  async function renderLeaderboard() {
    leaderboardListEl.innerHTML = "";
    lbSearchRow.classList.toggle("hidden", activeLbTab !== "global");

    if (activeLbTab === "friends") {
      lbPagination.classList.add("hidden");
      lbMySummary.classList.add("hidden");

      const list = cloudFriends.map((f) => ({
        name: f.username, meters: f.best_meters || 0, isFriend: true, isAdmin: Boolean(f.is_admin)
      }));
      list.push({ name: saveData.playerName || "Spieler", meters: saveData.bestMeters, isMe: true });
      list.sort((a, b) => b.meters - a.meters);

      list.forEach((entry, idx) => {
        leaderboardListEl.appendChild(createLeaderboardRow({
          rank: idx + 1,
          name: entry.name,
          metersVal: entry.meters,
          isMe: entry.isMe,
          isAdmin: entry.isAdmin,
          isFriend: entry.isFriend,
          goalReached: activeSeason && activeSeason.target_meters && entry.meters >= activeSeason.target_meters
        }));
      });
      return;
    }

    // GLOBAL (unendliche Seiten aus Supabase)
    if (!sb || !activeSeason || !navigator.onLine) {
      lbPagination.classList.add("hidden");
      lbMySummary.classList.add("hidden");
      const empty = document.createElement("div");
      empty.className = "friends-empty";
      empty.textContent = "Offline – verbinde dich mit dem Internet, um die globale Rangliste zu laden.";
      leaderboardListEl.appendChild(empty);
      return;
    }

    const loading = document.createElement("div");
    loading.className = "friends-empty";
    loading.textContent = "Lade Rangliste...";
    leaderboardListEl.appendChild(loading);

    const { data, error } = await sb.rpc("get_leaderboard_page", {
      p_season_id: activeSeason.id,
      p_page: lbPage,
      p_page_size: LB_PAGE_SIZE,
      p_search: lbSearchQuery
    });

    leaderboardListEl.innerHTML = "";

    if (myGlobalRank && myGlobalRank.rank) {
      lbMySummary.textContent = `Dein Platz: #${myGlobalRank.rank} von ${myGlobalRank.total_players} · ${myGlobalRank.best_meters.toLocaleString("de-DE")} m`;
      lbMySummary.classList.remove("hidden");
    } else if (!hasCustomName()) {
      lbMySummary.textContent = "Vergib einen Spielernamen, damit dein Rekord hier gelistet wird.";
      lbMySummary.classList.remove("hidden");
    } else {
      lbMySummary.classList.add("hidden");
    }

    if (error || !data || data.length === 0) {
      lbPagination.classList.add("hidden");
      const empty = document.createElement("div");
      empty.className = "friends-empty";
      empty.textContent = lbSearchQuery
        ? `Kein Spieler für "${lbSearchQuery}" gefunden.`
        : "Noch keine Einträge in dieser Runde – leg direkt den ersten Rekord vor!";
      leaderboardListEl.appendChild(empty);
      return;
    }

    const totalCount = Number(data[0].total_count || data.length);
    lbTotalPages = Math.max(1, Math.ceil(totalCount / LB_PAGE_SIZE));

    const friendIds = new Set(cloudFriends.map((f) => f.player_id));
    data.forEach((row) => {
      leaderboardListEl.appendChild(createLeaderboardRow({
        rank: Number(row.rank),
        name: row.username,
        metersVal: row.best_meters,
        isMe: row.player_id === authUserId,
        isAdmin: Boolean(row.is_admin),
        isFriend: friendIds.has(row.player_id),
        goalReached: Boolean(row.goal_reached_at)
      }));
    });

    lbPageInfo.textContent = `Seite ${lbPage} / ${lbTotalPages} (${totalCount} Spieler)`;
    lbPrevBtn.disabled = lbPage <= 1;
    lbNextBtn.disabled = lbPage >= lbTotalPages;
    lbPagination.classList.toggle("hidden", lbTotalPages <= 1);
  }

  lbTabBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      activeLbTab = btn.dataset.lbTab;
      lbTabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      lbPage = 1;
      renderLeaderboard();
    });
  });

  lbPrevBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (lbPage > 1) { lbPage -= 1; SFX.uiClick(); renderLeaderboard(); }
  });

  lbNextBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (lbPage < lbTotalPages) { lbPage += 1; SFX.uiClick(); renderLeaderboard(); }
  });

  lbSearchInput.addEventListener("input", () => {
    clearTimeout(lbSearchTimer);
    lbSearchTimer = setTimeout(() => {
      lbSearchQuery = sanitizeName(lbSearchInput.value);
      lbPage = 1;
      renderLeaderboard();
    }, 260);
  });

  lbMyRankBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    await refreshMyRankAndRivals();
    if (!myGlobalRank || !myGlobalRank.rank) {
      showToast("Noch kein gewerteter Lauf in dieser Runde.");
      return;
    }
    lbSearchInput.value = "";
    lbSearchQuery = "";
    lbPage = Math.max(1, Math.ceil(Number(myGlobalRank.rank) / LB_PAGE_SIZE));
    renderLeaderboard();
  });

  function syncSettingsUI() {
    const mVol = getMusicVol();
    const sVol = getSfxVol();
    musicVolumeSlider.value = String(mVol);
    musicVolLabel.textContent = mVol === 0 ? "Aus" : `${mVol}%`;
    sfxVolumeSlider.value = String(sVol);
    sfxVolLabel.textContent = sVol === 0 ? "Aus" : `${sVol}%`;
    if (document.activeElement !== playerNameInput) playerNameInput.value = saveData.playerName || "Spieler";
    updateMusicVolume();
    updateSfxVolume();
  }
  syncSettingsUI();

  async function savePlayerName(showFeedback = true) {
    const clean = sanitizeName(playerNameInput.value);
    const nextName = clean || "Spieler";

    if (sb && navigator.onLine && nextName.length >= 2 && nextName.toLowerCase() !== "spieler") {
      const res = await syncProfileToCloud(nextName);
      if (res && res.taken) {
        SFX.slam();
        playerNameInput.value = saveData.playerName || "Spieler";
        if (showFeedback) showToast(`"${nextName}" ist leider schon vergeben!`);
        return;
      }
      if (res && res.error === "blocked_name") {
        SFX.slam();
        if (showFeedback) showToast("Dieser Name ist nicht zulässig.");
        return;
      }
      if (res && !res.ok && !res.offline) {
        SFX.slam();
        if (showFeedback) showToast("Name konnte gerade nicht gespeichert werden.");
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
      showToast(`Username aktiv: ${saveData.playerName}`);
    }
  }

  function shareChallengeLink() {
    initAudio();
    SFX.uiClick();
    const scoreToShare = Math.max(50, saveData.bestMeters, Math.floor(meters));
    const myName = saveData.playerName || "Spieler";
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const shareUrl = `${baseUrl}?rival=${encodeURIComponent(myName)}:${scoreToShare}`;
    const shareText = `Ich habe bei HORIZON (LP-SWIM) ${scoreToShare} m Tiefe geschafft! Schlägst du meine Markierung?`;

    if (navigator.share) {
      navigator.share({ title: "HORIZON · LP-SWIM Duell", text: shareText, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`).then(() => showToast("Duell-Link kopiert!")).catch(() => showToast(`Rekord: ${scoreToShare} m`));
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

  [shopModal, leaderboardModal, settingsModal, friendsModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modal, modal === settingsModal ? () => savePlayerName(false) : null);
    });
  });

  if (fullscreenBtn) fullscreenBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleFullscreen(); });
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

  openFriendsTopBtn.addEventListener("click", openModal(friendsModal, () => { loadCloudSocial(); renderFriendsModal(); }));
  document.getElementById("close-friends").addEventListener("click", (e) => { e.stopPropagation(); closeModal(friendsModal); });
  sendFriendReqBtn.addEventListener("click", (e) => { e.stopPropagation(); sendFriendRequestByName(); });
  onlineFriendInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); sendFriendRequestByName(); }
  });
  exitSpectateBtn.addEventListener("click", (e) => { e.stopPropagation(); initAudio(); SFX.uiClick(); stopSpectating(false); });

  document.getElementById("start-btn").addEventListener("click", (e) => { e.stopPropagation(); initAudio(); SFX.uiClick(); resetGame(); });
  document.getElementById("restart-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    if (performance.now() < gameOverLockUntil) return;
    initAudio();
    SFX.uiClick();
    resetGame();
  });

  document.getElementById("open-shop-start").addEventListener("click", openModal(shopModal, renderShop));
  document.getElementById("open-shop-go").addEventListener("click", openModal(shopModal, renderShop));
  document.getElementById("close-shop").addEventListener("click", (e) => { e.stopPropagation(); closeModal(shopModal); });

  const openLbAction = openModal(leaderboardModal, async () => {
    lbPage = 1;
    await refreshMyRankAndRivals();
    renderLeaderboard();
  });
  document.getElementById("open-leaderboard-top").addEventListener("click", openLbAction);
  document.getElementById("open-lb-start").addEventListener("click", openLbAction);
  document.getElementById("open-lb-go").addEventListener("click", openLbAction);
  document.getElementById("close-leaderboard").addEventListener("click", (e) => { e.stopPropagation(); closeModal(leaderboardModal); });

  document.getElementById("open-settings-top").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("open-set-start").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("close-settings").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(settingsModal, () => savePlayerName(false));
  });

  shareChallengeBtn.addEventListener("click", (e) => { e.stopPropagation(); shareChallengeLink(); });
  document.getElementById("share-lb-btn").addEventListener("click", (e) => { e.stopPropagation(); shareChallengeLink(); });

  musicVolumeSlider.addEventListener("input", (e) => {
    e.stopPropagation();
    initAudio();
    const val = Math.max(0, Math.min(100, parseInt(musicVolumeSlider.value, 10) || 0));
    saveData.musicVolume = val;
    musicVolLabel.textContent = val === 0 ? "Aus" : `${val}%`;
    updateMusicVolume();
  });
  musicVolumeSlider.addEventListener("change", (e) => { e.stopPropagation(); persistSave(); });

  sfxVolumeSlider.addEventListener("input", (e) => {
    e.stopPropagation();
    initAudio();
    const val = Math.max(0, Math.min(100, parseInt(sfxVolumeSlider.value, 10) || 0));
    saveData.sfxVolume = val;
    sfxVolLabel.textContent = val === 0 ? "Aus" : `${val}%`;
    updateSfxVolume();
  });
  sfxVolumeSlider.addEventListener("change", (e) => {
    e.stopPropagation();
    persistSave();
    if (saveData.sfxVolume > 0) SFX.coin(2);
  });

  saveNameBtn.addEventListener("click", (e) => { e.stopPropagation(); initAudio(); savePlayerName(true); playerNameInput.blur(); });
  playerNameInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); initAudio(); savePlayerName(true); playerNameInput.blur(); }
  });
  playerNameInput.addEventListener("change", () => savePlayerName(false));
  quickNameInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); initAudio(); resetGame(); }
  });

  // ==========================================
  // 7. STEUERUNG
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
    const ae = document.activeElement;
    if (ae === playerNameInput || ae === lbSearchInput || ae === onlineFriendInput || ae === quickNameInput) return;
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (spectating.active) { stopSpectating(false); return; }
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
        if (performance.now() >= gameOverLockUntil) { initAudio(); resetGame(); }
      } else if (e.code !== "Enter") {
        triggerJumpPress();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") triggerJumpRelease();
  });

  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (spectating.active) return;
    if (gameState === STATE.PLAYING) requestNativeFullscreen();
    triggerJumpPress();
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => { e.preventDefault(); triggerJumpRelease(); }, { passive: false });
  canvas.addEventListener("mousedown", (e) => { if (e.button === 0) triggerJumpPress(); });
  window.addEventListener("mouseup", () => triggerJumpRelease());

  // ==========================================
  // 8. PARTIKEL & TEXTE
  // ==========================================
  function spawnBubbles(x, y, count = 6, color = "rgba(224,242,254,0.62)") {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y,
        vx: -Math.random() * 130 - 30,
        vy: -Math.random() * 95 - 20,
        size: Math.random() * 3.4 + 1.6,
        life: 0.34 + Math.random() * 0.24,
        maxLife: 0.58,
        color,
        isBubble: true
      });
    }
  }

  function spawnSparks(x, y, count = 12, color = "#ffd166") {
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 2 * Math.random();
      const s = 90 + Math.random() * 200;
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 35,
        size: Math.random() * 3.2 + 1.6,
        life: 0.38 + Math.random() * 0.24, maxLife: 0.62,
        color, isBubble: false
      });
    }
  }

  function addFloatingText(text, x, y, color = "#ffd166") {
    floatingTexts.push({ text, x, y, vy: -52, life: 1.25, maxLife: 1.25, color });
  }

  // ==========================================
  // 9. HINDERNISSE (KORRIGIERTE HITBOXEN!), PERLEN & POWER-UPS
  // ==========================================
  function spawnCoinArc(centerX, peakY, count = 3, spreadX = 44, curve = 22) {
    for (let i = 0; i < count; i++) {
      const norm = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      coins.push({ x: centerX + norm * spreadX, y: peakY + norm * norm * curve, bob: Math.random() * Math.PI * 2 });
    }
  }

  function spawnObstacle(env) {
    const x = width + 80;
    const roll = Math.random();
    const seed = Math.random() * 100;

    let type = "small";
    if (meters > 160 && lastObstacleType !== "upper" && roll < 0.28) type = "upper";
    else if (roll < 0.64) type = "small";
    else type = "tall";
    lastObstacleType = type;

    if (type === "upper") {
      // Korrekte obere Hitbox: Spieler am Boden (h=42) läuft sauber drunter durch!
      obstacles.push({
        type: "upper",
        biomeId: env.biomeId,
        seed,
        x, y: groundY - 56, w: 54, h: 30,
        extraSpeed: 65,
        whooshed: false,
        cleared: false
      });
      if (Math.random() < 0.85) spawnCoinArc(x + 27, groundY - 18, 3, 42, 0);
      return 25;
    }

    if (type === "small") {
      let styleIdx = Math.floor(Math.random() * 3);
      if (styleIdx === lastSmallStyle) styleIdx = (styleIdx + 1) % 3;
      lastSmallStyle = styleIdx;

      obstacles.push({
        type: "small", variant: styleIdx, biomeId: env.biomeId, seed,
        x, y: groundY, w: 46, h: 30, cleared: false
      });
      if (Math.random() < 0.68) spawnCoinArc(x + 23, groundY - 64, 3, 40, 20);
      return 0;
    }

    let tallIdx = Math.floor(Math.random() * 2);
    if (tallIdx === lastTallStyle) tallIdx = (tallIdx + 1) % 2;
    lastTallStyle = tallIdx;

    obstacles.push({
      type: "tall", variant: tallIdx, biomeId: env.biomeId, seed,
      x, y: groundY, w: 40, h: 58, cleared: false
    });
    if (Math.random() < 0.72) spawnCoinArc(x + 20, groundY - 102, 3, 46, 24);
    return 75;
  }

  function spawnPowerup(x) {
    const pool = powerState.hasShield ? ["turbo", "magnet"] : ["turbo", "magnet", "shield"];
    const kind = pool[Math.floor(Math.random() * pool.length)];
    powerups.push({ kind, x, y: groundY - 46, bob: Math.random() * Math.PI * 2 });
  }

  function checkMissionProgress() {
    const m = getCurrentMission();
    const cur = m.type === "obstacles" ? obstaclesCleared
      : m.type === "coins" ? runCoins
      : m.type === "meters" ? Math.floor(meters)
      : powerupsCollected;

    if (cur >= m.target) {
      saveData.missionIndex += 1;
      addStageCoins(m.reward);
      persistSave();
      SFX.newZone();
      addFloatingText(`MISSION ERFÜLLT! +${m.reward} ●`, width * 0.5, height * 0.24, "#4ade80");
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

    for (const b of ambientBubbles) {
      b.y -= b.vy * dt;
      b.x -= (gameState === STATE.PLAYING ? speed * 0.14 : 20) * dt;
      b.phase += dt * 2.4;
      if (b.y < -10) { b.y = groundY + 10; b.x = Math.random() * (width + 120); }
      if (b.x < -10) b.x = width + 10;
    }

    if (spectating.active) {
      worldOffset += speed * dt;
      player.runCycle += dt * (speed * 0.032);
      for (const o of obstacles) o.x -= speed * dt;
      for (const c of coins) c.x -= speed * dt;
      updateTail(dt, speed);
      return;
    }

    if (gameState !== STATE.PLAYING) {
      player.runCycle += dt * 4.2;
      updateTail(dt, 180);
      return;
    }

    broadcastAccum += dt;
    if (broadcastAccum >= 0.07) { broadcastAccum = 0; sendLiveFrame(false); }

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
    const normalSpeed = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * Math.pow(progressRatio, 1.15);
    speed = powerState.turboTimer > 0 ? normalSpeed * 1.32 : normalSpeed;

    const stepPx = speed * dt;
    worldOffset += stepPx;
    meters += stepPx / 28;
    updateMusicVolume();

    // 11-km-Challenger-Tief Meilenstein
    if (!reachedChallenger && meters >= 11000) {
      reachedChallenger = true;
      SFX.newZone();
      addStageCoins(100);
      spawnSparks(player.x, player.y - 30, 32, "#38bdf8");
      addFloatingText("🌊 11 KM · MARIANENGRABEN ERREICHT! (+100 ●)", width * 0.5, height * 0.22, "#38bdf8");
    }

    for (const r of runRivalMarkers) {
      if (!r.passed && meters >= r.meters) {
        r.passed = true;
        const isDuel = activeChallenge && r.isFriend && r.name.toLowerCase() === activeChallenge.name.toLowerCase();
        const bonus = isDuel ? 50 : (r.isAdmin ? 40 : r.isFriend ? 30 : 15);
        addStageCoins(bonus);
        if (isDuel) {
          activeChallenge.beatenThisRun = true;
          SFX.newZone();
          spawnSparks(player.x, player.y - 40, 24, "#4ade80");
          addFloatingText(`⚔️ DUELL GEWONNEN: ${r.name.toUpperCase()}! (+${bonus} ●)`, width * 0.5, height * 0.24, "#4ade80");
        } else {
          SFX.overtake();
          spawnSparks(player.x, player.y - 40, 14, r.isAdmin ? "#38bdf8" : "#ffd166");
          addFloatingText(`ÜBERHOLT: ${r.name.toUpperCase()}! (+${bonus} ●)`, width * 0.5, height * 0.26, r.isAdmin ? "#38bdf8" : "#ffd166");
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
      player.scaleX = cid === "frog" ? 0.72 : cid === "polarbear" ? 0.86 : 0.8;
      player.scaleY = cid === "frog" ? 1.32 : cid === "polarbear" ? 1.18 : 1.22;
      SFX.jump(cid);
      const bCol = cid === "axolotl" ? "#2dd4bf" : cid === "crab" ? "#fb7185" : "rgba(224,242,254,0.7)";
      spawnBubbles(player.x, groundY - 4, cid === "polarbear" ? 9 : 6, bCol);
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
      if (cid === "turtle") player.flipAngle += dt * 15.0;
      if (cid === "axolotl" && Math.random() < dt * 26) spawnBubbles(player.x - 10, player.y - 14, 1, "#2dd4bf");

      if (player.y >= groundY) {
        const impactVy = player.vy;
        const cidLand = getActiveCharacter().id;
        player.y = groundY;
        player.vy = 0;
        player.grounded = true;
        player.airTime = 0;
        player.flipAngle = 0;
        player.scaleX = cidLand === "polarbear" ? 1.28 : 1.22;
        player.scaleY = cidLand === "polarbear" ? 0.74 : 0.8;
        SFX.land(cidLand);
        spawnBubbles(player.x, groundY - 2, cidLand === "polarbear" ? 8 : 4);
        if (impactVy > 760 || cidLand === "polarbear") {
          shockwaves.push({ x: player.x, y: groundY, r: 6, maxR: cidLand === "polarbear" ? 56 : 40, life: 0.26, maxLife: 0.26 });
        }
      }
    } else {
      player.runCycle += dt * (speed * 0.034);
      const trailCol = powerState.turboTimer > 0 ? "#38bdf8" : getActiveTrail().color;
      if (Math.random() < dt * (powerState.turboTimer > 0 ? 30 : 15)) {
        spawnBubbles(player.x - 14, groundY - 4, 1, trailCol);
      }
    }

    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 18);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 18);
    updateTail(dt, speed);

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

    const playerCenterY = player.y - player.h * 0.5;

    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      pu.x -= stepPx;
      pu.bob += dt * 5;
      if (Math.hypot(player.x - pu.x, playerCenterY - pu.y) < 36) {
        powerupsCollected += 1;
        SFX.powerup();
        if (pu.kind === "turbo") {
          powerState.turboTimer = powerState.turboMax;
          addFloatingText(env.deepFactor > 0.5 ? "MINI-U-BOOT • IMMUN!" : "TAUCH-SCOOTER • IMMUN!", player.x + 30, player.y - 68, "#38bdf8");
          spawnSparks(pu.x, pu.y, 18, "#38bdf8");
        } else if (pu.kind === "magnet") {
          powerState.magnetTimer = powerState.magnetMax;
          addFloatingText("PERLEN-MAGNET AKTIV!", player.x + 30, player.y - 68, "#f472b6");
          spawnSparks(pu.x, pu.y, 18, "#f472b6");
        } else {
          powerState.hasShield = true;
          addFloatingText("LUFTBLASEN-SCHILD!", player.x + 30, player.y - 68, "#4ade80");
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
      if (c.x < -40) { coinStreak = 0; coins.splice(i, 1); }
    }

    const pBox = {
      left: player.x - player.w * 0.34,
      right: player.x + player.w * 0.34,
      top: player.y - player.h + 5,
      bottom: player.y - 2
    };

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.x -= (speed + (obs.extraSpeed || 0)) * dt;

      if (obs.type === "upper" && !obs.whooshed && obs.x < width * 0.85) {
        obs.whooshed = true;
        SFX.upperWhoosh();
      }

      const oBox = {
        left: obs.x + 5,
        right: obs.x + obs.w - 5,
        top: obs.y - obs.h + 4,
        bottom: obs.y - (obs.type === "upper" ? 2 : 0)
      };

      if (pBox.right > oBox.left && pBox.left < oBox.right && pBox.bottom > oBox.top && pBox.top < oBox.bottom) {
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
        if (powerState.graceTimer > 0) { obstacles.splice(i, 1); continue; }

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
      p.vy += (p.isBubble ? -90 : 420) * dt;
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

  async function triggerGameOver(env) {
    gameState = STATE.GAMEOVER;
    gameOverLockUntil = performance.now() + 300;
    shakeTime = 0.32;
    shakeStrength = 10;
    SFX.crash();
    updateMusicVolume();

    spawnSparks(player.x, player.y - player.h * 0.5, 24, getActiveColor().accent);

    const finalMeters = Math.floor(meters);
    const durationMs = Math.max(0, Math.round(performance.now() - runStartPerf));
    const isNewBest = finalMeters > saveData.bestMeters;
    if (isNewBest) saveData.bestMeters = finalMeters;
    persistSave();
    sendLiveFrame(true);
    updateOnlinePresence(false);

    // Serverseitige Anti-Cheat-Prüfung & Eintrag in globale Rangliste
    if (sb && activeSeason && authUserId && hasCustomName() && finalMeters > 0) {
      sb.rpc("submit_run", {
        p_season_id: activeSeason.id,
        p_meters: finalMeters,
        p_duration_ms: durationMs,
        p_obstacles: obstaclesCleared,
        p_checkpoints: milestonesReached
      }).then(async ({ data }) => {
        if (data && data.ok) {
          await refreshMyRankAndRivals();
          if (data.goal_reached && activeSeason.target_meters) {
            goSeasonStatus.textContent = `🎉 Aktionsziel (${activeSeason.target_meters.toLocaleString("de-DE")} m) erreicht & verifiziert!`;
            goSeasonStatus.classList.remove("hidden");
          }
        }
      }).catch(() => {});
    }

    const wonDuel = activeChallenge && finalMeters > activeChallenge.meters;
    if (wonDuel) {
      goBadge.textContent = "⚔️ DUELL GEWONNEN";
      goBadge.classList.add("new-record");
      goRecordDiffEl.textContent = `Du hast ${activeChallenge.name} um ${finalMeters - activeChallenge.meters} m geschlagen!`;
      shareChallengeBtn.textContent = "Revanche senden";
    } else if (isNewBest && finalMeters > 0) {
      goBadge.textContent = `NEUER REKORD · ${env.biomeName.toUpperCase()}`;
      goBadge.classList.add("new-record");
      goRecordDiffEl.textContent = hasCustomName()
        ? "Neue Bestmarke! Fordere jetzt deine Freunde heraus."
        : "Tipp: Vergib in den Einstellungen einen Namen für die Rangliste.";
      shareChallengeBtn.textContent = "Rekord teilen";
    } else {
      goBadge.textContent = env.biomeName.toUpperCase();
      goBadge.classList.remove("new-record");
      const diff = Math.max(0, saveData.bestMeters - finalMeters);
      goRecordDiffEl.textContent = diff > 0 ? `Noch ${diff} m bis zu deinem Rekord` : "Rekord eingestellt!";
      shareChallengeBtn.textContent = "Herausfordern";
    }

    if (activeSeason && activeSeason.target_meters && finalMeters < activeSeason.target_meters) {
      goSeasonStatus.textContent = `🎯 Noch ${(activeSeason.target_meters - finalMeters).toLocaleString("de-DE")} m bis zum Aktionsziel`;
      goSeasonStatus.classList.remove("hidden");
    } else if (!activeSeason || !activeSeason.target_meters) {
      goSeasonStatus.classList.add("hidden");
    }

    journeyFillEl.style.width = `${Math.min(100, Math.round((finalMeters / 11000) * 100))}%`;

    const lostCoins = stageCoins;
    const totalCollected = securedCoins + lostCoins;
    stageCoins = 0;

    goScoreEl.textContent = `${finalMeters.toLocaleString("de-DE")} m`;
    statCollectedEl.textContent = `${totalCollected}`;
    statLostEl.textContent = lostCoins > 0 ? `-${lostCoins}` : "0";
    statLostEl.classList.toggle("has-loss", lostCoins > 0);
    statSecuredEl.textContent = `+${securedCoins}`;
    statBestEl.textContent = `${saveData.bestMeters.toLocaleString("de-DE")} m`;
    statObstaclesEl.textContent = `${obstaclesCleared}`;
    statMilestonesEl.textContent = `${milestonesReached}`;

    startPanel.classList.add("hidden");
    gameoverPanel.classList.remove("hidden");
    overlay.classList.remove("hidden");
  }

  function updateTail(dt, currentSpeed) {
    const anchorX = player.x - 14;
    const anchorY = player.y - 16;
    player.tailPoints[0].x = anchorX;
    player.tailPoints[0].y = anchorY;
    for (let i = 1; i < player.tailPoints.length; i++) {
      const prev = player.tailPoints[i - 1];
      const curr = player.tailPoints[i];
      curr.x -= currentSpeed * 0.52 * dt;
      curr.y += Math.sin(worldOffset * 0.03 + i * 0.85) * 28 * dt;
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 5.0) {
        curr.x = prev.x + (dx / dist) * 5.0;
        curr.y = prev.y + (dy / dist) * 5.0;
      }
    }
  }

  // ==========================================
  // 11. HINTERGRUND-SZENERIE & REALISTISCHES LICHT
  // ==========================================
  function drawSunlightAndSurface(env) {
    if (env.sunStrength <= 0.01) return;
    const now = performance.now();
    ctx.save();
    ctx.globalAlpha = env.sunStrength;

    // Schimmernde Wasseroberfläche (der Horizont ganz oben!)
    const surfGrad = ctx.createLinearGradient(0, 0, 0, 38);
    surfGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    surfGrad.addColorStop(1, "rgba(224, 242, 254, 0)");
    ctx.fillStyle = surfGrad;
    ctx.fillRect(0, 0, width, 38);

    // Schräge Sonnenstrahlen (Kaustiken), die ins Wasser brechen
    for (let i = 0; i < 6; i++) {
      const rx = ((i * 260 - worldOffset * 0.05) % (width + 260) + (width + 260)) % (width + 260) - 100;
      const sway = Math.sin(now * 0.0012 + i * 1.4) * 24;
      const rayW = 48 + (i % 3) * 22;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + 70 + sway, groundY * 0.88);
      rayGrad.addColorStop(0, "rgba(255, 253, 235, 0.24)");
      rayGrad.addColorStop(0.6, "rgba(186, 230, 253, 0.07)");
      rayGrad.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + rayW, 0);
      ctx.lineTo(rx + rayW + 110 + sway, groundY * 0.9);
      ctx.lineTo(rx + 40 + sway, groundY * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBiomeScenery(biomeId, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const now = performance.now();

    if (biomeId === "pool") {
      // Schwimmleinen an der Oberfläche + Becken-Kacheln im Hintergrund
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.lineTo(width, 22);
      ctx.stroke();

      const buoyStep = 44;
      const bShift = (worldOffset * 0.16) % buoyStep;
      for (let x = -buoyStep; x <= width + buoyStep; x += buoyStep) {
        const idx = Math.floor((worldOffset * 0.16 + x) / buoyStep);
        ctx.fillStyle = idx % 2 === 0 ? "rgba(255,255,255,0.75)" : "rgba(56,189,248,0.85)";
        ctx.beginPath();
        ctx.roundRect(x - bShift, 18, 16, 8, 4);
        ctx.fill();
      }

      // Dezente Beckenwand-Kacheln + Leiter-Silhouetten
      const tileStep = 280;
      const tShift = (worldOffset * 0.18) % tileStep;
      ctx.strokeStyle = "rgba(224, 242, 254, 0.16)";
      ctx.lineWidth = 1.5;
      for (let x = -tileStep; x <= width + tileStep; x += tileStep) {
        const lx = x - tShift + 90;
        ctx.beginPath();
        ctx.moveTo(lx, 26); ctx.lineTo(lx, groundY - 30);
        ctx.moveTo(lx + 24, 26); ctx.lineTo(lx + 24, groundY - 30);
        for (let ry = 60; ry < groundY - 36; ry += 32) {
          ctx.moveTo(lx, ry); ctx.lineTo(lx + 24, ry);
        }
        ctx.stroke();
      }
    } else if (biomeId === "sandbank") {
      // Sanfte Seegras-Wiesen im Hintergrund
      const step = 120;
      const shift = (worldOffset * 0.2) % step;
      ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (let x = -step; x <= width + step; x += step) {
        const idx = Math.floor((worldOffset * 0.2 + x) / step);
        const bx = x - shift + 30;
        const h = 36 + hash(idx) * 34;
        const sway = Math.sin(now * 0.002 + idx) * 10;
        ctx.beginPath();
        ctx.moveTo(bx, groundY);
        ctx.quadraticCurveTo(bx + sway, groundY - h * 0.5, bx + sway * 1.4, groundY - h);
        ctx.stroke();
      }
    } else if (biomeId === "reef") {
      // Korallen-Silhouetten + vorbeiziehende kleine Fische
      const step = 220;
      const shift = (worldOffset * 0.18) % step;
      for (let x = -step; x <= width + step; x += step) {
        const idx = Math.floor((worldOffset * 0.18 + x) / step);
        const cx = x - shift + 80;
        ctx.fillStyle = idx % 2 === 0 ? "rgba(244, 114, 182, 0.26)" : "rgba(251, 146, 60, 0.24)";
        ctx.beginPath();
        ctx.arc(cx, groundY - 18, 28, Math.PI, 0);
        ctx.arc(cx + 26, groundY - 14, 20, Math.PI, 0);
        ctx.fill();
      }
    } else if (biomeId === "wrecks") {
      // Gesunkene Schiffs- & Mast-Silhouetten in der Dämmerung
      const step = 540;
      const shift = (worldOffset * 0.14) % step;
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      for (let x = -step; x <= width + step; x += step) {
        const wx = x - shift + 160;
        ctx.beginPath();
        ctx.moveTo(wx, groundY);
        ctx.lineTo(wx + 18, groundY - 46);
        ctx.lineTo(wx + 130, groundY - 36);
        ctx.lineTo(wx + 145, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(wx + 68, groundY - 110, 6, 74);
        ctx.fillRect(wx + 44, groundY - 86, 54, 4);
      }
    } else if (biomeId === "midnight" || biomeId === "mariana") {
      // Hydrothermale Black-Smoker-Schlote mit aufsteigendem Glühen
      const step = 420;
      const shift = (worldOffset * 0.16) % step;
      for (let x = -step; x <= width + step; x += step) {
        const vx = x - shift + 150;
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.beginPath();
        ctx.moveTo(vx - 26, groundY);
        ctx.lineTo(vx - 10, groundY - 78);
        ctx.lineTo(vx + 10, groundY - 78);
        ctx.lineTo(vx + 26, groundY);
        ctx.closePath();
        ctx.fill();

        const glow = ctx.createRadialGradient(vx, groundY - 78, 2, vx, groundY - 78, 42);
        glow.addColorStop(0, biomeId === "mariana" ? "rgba(249, 115, 22, 0.5)" : "rgba(45, 212, 191, 0.35)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(vx, groundY - 78, 42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawUnderwaterBackground(env) {
    // Ferne Unterwasser-Rücken (2 Parallax-Ebenen)
    ctx.fillStyle = env.bg1;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    const step1 = 100;
    const shift1 = (worldOffset * 0.06) % step1;
    for (let x = -step1; x <= width + step1 * 2; x += step1) {
      const idx = Math.floor((worldOffset * 0.06 + x) / step1);
      const h1 = Math.sin(idx * 1.5) * 32 + Math.cos(idx * 0.7) * 18;
      ctx.lineTo(x - shift1, groundY - 108 - h1);
    }
    ctx.lineTo(width + step1, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = env.bg2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    const step2 = 84;
    const shift2 = (worldOffset * 0.12) % step2;
    for (let x = -step2; x <= width + step2 * 2; x += step2) {
      const idx = Math.floor((worldOffset * 0.12 + x) / step2);
      const h2 = Math.sin(idx * 1.4) * 18 + Math.cos(idx * 0.85) * 10;
      ctx.lineTo(x - shift2, groundY - 52 - h2);
    }
    ctx.lineTo(width + step2, groundY);
    ctx.closePath();
    ctx.fill();

    drawBiomeScenery(env.b1Id, 1 - env.blend);
    if (env.blend > 0.01) drawBiomeScenery(env.b2Id, env.blend);

    // Leuchtendes Tiefsee-Plankton ab Korallenriff/Dämmerung
    if (env.bioStrength > 0.02) {
      const now = performance.now();
      for (const p of bioPlankton) {
        const a = env.bioStrength * (0.3 + 0.7 * Math.abs(Math.sin(now * 0.002 + p.phase)));
        ctx.fillStyle = `rgba(${p.color}, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * groundY, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFloor(env) {
    const floorH = 34;
    ctx.fillStyle = env.subFloor;
    ctx.fillRect(0, groundY + floorH, width, height - (groundY + floorH));

    ctx.fillStyle = env.floorBody;
    ctx.fillRect(0, groundY, width, floorH);

    ctx.fillStyle = env.floorTop;
    ctx.fillRect(0, groundY, width, 5);

    const dashStep = 95;
    const dashShift = worldOffset % dashStep;
    ctx.fillStyle = env.laneColor;
    for (let x = -dashStep; x <= width + dashStep; x += dashStep) {
      ctx.beginPath();
      ctx.roundRect(x - dashShift, groundY + 15, 38, 3.5, 1.5);
      ctx.fill();
    }
  }

  // ==========================================
  // 12. RIVALEN- & AKTIONSZIEL-MARKIERUNGEN
  // ==========================================
  function drawRivalMarkers() {
    if (gameState !== STATE.PLAYING) return;

    const drawFlag = (targetM, label, color, yTop) => {
      const rx = player.x + (targetM - meters) * 28;
      if (rx < -90 || rx > width + 90) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, yTop);
      ctx.lineTo(rx, groundY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "800 10.5px -apple-system, sans-serif";
      const tw = ctx.measureText(label).width + 18;
      ctx.fillStyle = "rgba(8, 15, 30, 0.88)";
      ctx.beginPath();
      ctx.roundRect(rx - tw * 0.5, yTop - 22, tw, 22, 6);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.fillText(label, rx, yTop - 7);
      ctx.restore();
    };

    if (activeSeason && activeSeason.target_meters) {
      drawFlag(activeSeason.target_meters, `🎯 AKTIONSZIEL ${activeSeason.target_meters}m`, "#4ade80", groundY - 172);
    }
    if (saveData.bestMeters > 20) {
      drawFlag(saveData.bestMeters, `★ REKORD ${saveData.bestMeters}m`, "#ffd166", groundY - 144);
    }
    for (const r of runRivalMarkers) {
      const col = r.passed ? "#4ade80" : r.isAdmin ? "#38bdf8" : r.isFriend ? "#60a5fa" : "#f472b6";
      const prefix = r.isAdmin ? "LP-SWIM " : "";
      drawFlag(r.meters, `${prefix}${r.name} • ${r.meters}m`, col, groundY - 112);
    }
  }

  function drawPowerups() {
    for (const pu of powerups) {
      const yOff = Math.sin(pu.bob) * 4;
      ctx.save();
      ctx.translate(pu.x, pu.y + yOff);
      const cfg = pu.kind === "turbo"
        ? { bg: "rgba(56,189,248,0.28)", main: "#38bdf8", icon: "⚡" }
        : pu.kind === "magnet"
          ? { bg: "rgba(244,114,182,0.28)", main: "#f472b6", icon: "🧲" }
          : { bg: "rgba(74,222,128,0.28)", main: "#4ade80", icon: "🫧" };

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
      ctx.fillStyle = "rgba(255, 209, 102, 0.28)";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-2, -2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ==========================================
  // 13. DIE 6 DETAILLIERTEN BODEN-TIERE & MINI-U-BOOT
  // ==========================================
  function drawPlayer(env) {
    const charId = getActiveCharacter().id;
    const col = getActiveColor();
    const now = performance.now();
    const isAir = !player.grounded;

    ctx.save();
    if (powerState.graceTimer > 0 && Math.floor(now / 80) % 2 === 0) ctx.globalAlpha = 0.45;

    if (powerState.magnetTimer > 0) {
      ctx.strokeStyle = "rgba(244, 114, 182, 0.5)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(player.x, player.y - player.h * 0.5, 29 + Math.sin(now * 0.01) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (powerState.hasShield) {
      ctx.fillStyle = "rgba(186, 230, 253, 0.16)";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(player.x, player.y - player.h * 0.5, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Power-Up: Tauch-Scooter / Mini-U-Boot (mit Scheinwerferkegel in der Tiefe!)
    if (powerState.turboTimer > 0) {
      ctx.save();
      ctx.translate(player.x, player.y);

      const beamLen = env.deepFactor > 0.4 ? 170 : 95;
      const beamGrad = ctx.createLinearGradient(24, -18, 24 + beamLen, -18);
      beamGrad.addColorStop(0, "rgba(254, 249, 195, 0.55)");
      beamGrad.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(24, -22);
      ctx.lineTo(24 + beamLen, -52);
      ctx.lineTo(24 + beamLen, 8);
      ctx.lineTo(24, -12);
      ctx.closePath();
      ctx.fill();

      // U-Boot-Rumpf
      ctx.fillStyle = col.accent;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -18, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Turm & Periskop
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.roundRect(-8, -36, 16, 10, [5, 5, 0, 0]);
      ctx.fill(); ctx.stroke();

      // Bullauge
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(9, -18, 6.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Propeller hinten
      const prop = Math.sin(now * 0.05) * 6;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-27, -18 - prop);
      ctx.lineTo(-27, -18 + prop);
      ctx.stroke();

      ctx.restore();
      ctx.restore();
      return;
    }

    // Bodenschatten
    const distFromGround = Math.max(0, groundY - player.y);
    const shadowScale = Math.max(0.25, 1 - distFromGround / 210);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(player.x, groundY + 2, 16 * shadowScale, 3.8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wehender Schwanz bei Otter & Axolotl
    if (charId === "otter" || charId === "axolotl") {
      ctx.strokeStyle = charId === "axolotl" ? col.accent : col.body;
      ctx.lineWidth = charId === "otter" ? 6.5 : 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      player.tailPoints.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    ctx.translate(player.x, player.y);
    if (col.glow) { ctx.shadowColor = col.glow; ctx.shadowBlur = env.deepFactor > 0.4 ? 14 : 8; }

    ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
    ctx.lineWidth = 1.2;

    if (charId === "otter") {
      // 1. FLUSS-OTTER (Delfinbogen-Sprung + Schwimmbrille)
      const pitch = isAir ? Math.max(-0.5, Math.min(0.45, player.vy * 0.00075)) : 0.04;
      const arch = isAir ? Math.max(0, 1 - Math.abs(player.vy) / 480) * 6 : Math.abs(Math.sin(player.runCycle)) * 2.5;
      ctx.rotate(pitch);
      ctx.scale(player.scaleX, player.scaleY);

      const swing = player.grounded ? Math.sin(player.runCycle) * 9 : 8;
      ctx.lineCap = "round";
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = "rgba(100,116,139,0.8)";
      ctx.beginPath();
      ctx.moveTo(10, -10); ctx.lineTo(10 - swing * 0.7, -2);
      ctx.moveTo(-9, -10); ctx.lineTo(-9 + swing * 0.7, -2);
      ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.moveTo(-16, -13);
      ctx.quadraticCurveTo(0, -25 - arch, 15, -16);
      ctx.quadraticCurveTo(16, -9, 0, -9 - arch * 0.3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = col.body;
      ctx.beginPath();
      ctx.moveTo(9, -10); ctx.lineTo(9 + swing, -2);
      ctx.moveTo(-10, -10); ctx.lineTo(-10 - swing, -2);
      ctx.stroke();

      // Kopf + runde Öhrchen + LP-SWIM-Schwimmbrille
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(15, -22 - arch * 0.3, 7.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -28 - arch * 0.3, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Schwimmbrille auf der Stirn
      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.roundRect(12, -28 - arch * 0.3, 9, 4.2, 2);
      ctx.fill();
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(15, -27 - arch * 0.3, 4.5, 2.2);

      // Auge & Nase
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(18.5, -22 - arch * 0.3, 1.5, 0, Math.PI * 2);
      ctx.arc(22.5, -20.5 - arch * 0.3, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (charId === "frog") {
      // 2. LAUB-FROSCH (Explosiver Strecksprung)
      const hop = player.grounded ? Math.abs(Math.sin(player.runCycle * 1.1)) * 5 : 0;
      ctx.translate(0, -hop);
      ctx.rotate(isAir ? Math.max(-0.46, Math.min(0.46, player.vy * 0.00068)) : 0);
      ctx.scale(player.scaleX, player.scaleY);

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (isAir) {
        ctx.moveTo(-7, -10); ctx.lineTo(-24, -1);
        ctx.moveTo(8, -11); ctx.lineTo(18, -5);
      } else {
        ctx.moveTo(-6, -10); ctx.lineTo(-15, -13); ctx.lineTo(-10, -2);
        ctx.moveTo(8, -10); ctx.lineTo(13, -2);
      }
      ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.ellipse(1, -13, 14.5, 9.8, -0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.ellipse(3, -9.5, 9.5, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();

      [4, 11.5].forEach((ex) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex, -22.5, 4.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(ex + 1.2, -22.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (charId === "crab") {
      // 3. STRAND-KRABBE (6 Beinchen + Scheren-Klick-Sprung)
      ctx.scale(player.scaleX, player.scaleY);
      const step = player.grounded ? Math.sin(player.runCycle * 1.6) * 4 : 0;
      const clawLift = isAir ? -8 + Math.sin(now * 0.03) * 3 : Math.sin(player.runCycle) * 2;

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      [-1, 1].forEach((dir) => {
        for (let i = 0; i < 3; i++) {
          const s = (i % 2 === 0 ? step : -step);
          ctx.beginPath();
          ctx.moveTo(dir * 9, -9 + i * 2);
          ctx.lineTo(dir * (16 + i * 2), -5 + s * 0.4);
          ctx.lineTo(dir * (18 + i * 2), -1 + s * 0.3);
          ctx.stroke();
        }
      });

      // Schnappende Scheren
      [-1, 1].forEach((dir) => {
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.arc(dir * 14, -22 + clawLift, 5.8, 0.35, Math.PI * 1.72);
        ctx.lineTo(dir * 14, -22 + clawLift);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });

      // Panzer
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.ellipse(0, -13, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Stielaugen
      [-5, 5].forEach((ex) => {
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex, -20); ctx.lineTo(ex, -27);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex, -28, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(ex + 0.8, -28, 1.4, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (charId === "turtle") {
      // 4. PANZER-SCHILDKRÖTE (Panzer-Rolle im Sprung)
      if (isAir) {
        ctx.translate(0, -16);
        ctx.rotate(player.flipAngle);
        ctx.translate(0, 16);
      }
      ctx.scale(player.scaleX, player.scaleY);

      if (!isAir) {
        const w = Math.sin(player.runCycle) * 5;
        ctx.fillStyle = col.body;
        ctx.beginPath();
        ctx.ellipse(-8 - w * 0.5, -5, 4.5, 3.5, 0, 0, Math.PI * 2);
        ctx.ellipse(8 + w * 0.5, -5, 4.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Kopf
        ctx.beginPath();
        ctx.arc(17, -14, 6.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(19.5, -15, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gewölbter Panzer
      ctx.fillStyle = col.accent;
      ctx.beginPath();
      ctx.arc(0, -10, 14.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.fillRect(-15, -11, 30, 4);
      ctx.strokeRect(-15, -11, 30, 4);

      // Panzer-Muster
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -15, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (charId === "polarbear") {
      // 5. EISBÄR-JUNGTIER (Wuchtiger Galopp & Druckwelle)
      const pitch = isAir ? Math.max(-0.34, Math.min(0.34, player.vy * 0.0005)) : 0.03;
      ctx.rotate(pitch);
      ctx.scale(player.scaleX, player.scaleY);
      const swing = player.grounded ? Math.sin(player.runCycle) * 8 : 6;

      ctx.fillStyle = "rgba(148,163,184,0.85)";
      ctx.beginPath();
      ctx.roundRect(-12 - swing * 0.6, -11, 7, 10, 3);
      ctx.roundRect(6 + swing * 0.6, -11, 7, 10, 3);
      ctx.fill();

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.ellipse(0, -18, 16, 11.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Schal / Band in Akzentfarbe
      ctx.fillStyle = col.accent;
      ctx.fillRect(8, -23, 5, 10);

      // Kopf + runde Bärenohren + Schnauze
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(14, -24, 8.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(9.5, -31.5, 3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(18, -25, 1.5, 0, Math.PI * 2);
      ctx.arc(22, -22.5, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 6. TIEFSEE-AXOLOTL (Leuchtkiemen & Wellen-Sprung)
      const wave = Math.sin(now * 0.01) * 2.5;
      const pitch = isAir ? Math.max(-0.4, Math.min(0.4, player.vy * 0.0006)) : 0;
      ctx.rotate(pitch);
      ctx.scale(player.scaleX, player.scaleY);
      const swing = player.grounded ? Math.sin(player.runCycle) * 7 : 5;

      ctx.strokeStyle = col.body;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(8, -10); ctx.lineTo(8 + swing, -2);
      ctx.moveTo(-8, -10); ctx.lineTo(-8 - swing, -2);
      ctx.stroke();

      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.ellipse(0, -14 + wave * 0.3, 15, 8.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Leuchtende Kiemenbüschel
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.6;
      [-7, -2, 3].forEach((dy) => {
        ctx.beginPath();
        ctx.moveTo(9, -19 + dy * 0.5);
        ctx.lineTo(3, -25 + dy + wave * 0.4);
        ctx.stroke();
      });

      // Kopf + freundliches Lächeln
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(14, -18, 7.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = col.visor;
      ctx.beginPath();
      ctx.arc(17.5, -19, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ==========================================
  // 14. HINDERNISSE FÜR ALLE 6 UNTERWASSER-ZONEN
  // ==========================================
  function drawObstacles() {
    const now = performance.now();
    const blinkOn = Math.floor(now / 320) % 2 === 0;

    for (const obs of obstacles) {
      ctx.save();
      const b = obs.biomeId;
      const seed = obs.seed || 0;
      const cx = obs.x + obs.w * 0.5;

      if (obs.type !== "upper") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
        ctx.beginPath();
        ctx.ellipse(cx, obs.y + 1.5, obs.w * 0.52, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(8, 15, 30, 0.65)";
      ctx.lineWidth = 1.3;

      if (obs.type === "upper") {
        // Obere Schwimm-Hindernisse (drunter durchlaufen!)
        const cy = obs.y - obs.h * 0.5 + Math.sin(now * 0.008 + seed) * 3;
        if (b === "pool") {
          // Schwimmring
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 24, 10, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(cx - 12, cy - 9, 6, 18);
          ctx.fillRect(cx + 6, cy - 9, 6, 18);
        } else if (b === "sandbank" || b === "reef") {
          // Stachelrochen / Barrakuda
          const wing = Math.sin(now * 0.012 + seed) * 6;
          ctx.fillStyle = b === "sandbank" ? "#475569" : "#0284c7";
          ctx.beginPath();
          ctx.moveTo(cx - 24, cy);
          ctx.quadraticCurveTo(cx, cy - 13 + wing, cx + 22, cy);
          ctx.quadraticCurveTo(cx, cy + 12 - wing, cx - 24, cy);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(cx - 12, cy - 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (b === "wrecks" || b === "midnight") {
          // Leuchtqualle
          const pulse = Math.sin(now * 0.01 + seed) * 2.5;
          ctx.fillStyle = b === "midnight" ? "rgba(192, 132, 252, 0.85)" : "rgba(56, 189, 248, 0.8)";
          ctx.beginPath();
          ctx.arc(cx, cy - 2, 14 + pulse * 0.4, Math.PI, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.strokeStyle = b === "midnight" ? "#e879f9" : "#bae6fd";
          ctx.lineWidth = 1.6;
          for (let t = -8; t <= 8; t += 4) {
            ctx.beginPath();
            ctx.moveTo(cx + t, cy - 2);
            ctx.lineTo(cx + t + Math.sin(now * 0.012 + t) * 3, cy + 12);
            ctx.stroke();
          }
        } else {
          // Forschungs-Drohne im Marianengraben
          ctx.fillStyle = "#eab308";
          ctx.beginPath();
          ctx.roundRect(cx - 20, cy - 10, 40, 20, 8);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = blinkOn ? "#ef4444" : "#38bdf8";
          ctx.beginPath();
          ctx.arc(cx - 10, cy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (obs.type === "small") {
        // Kleine Boden-Hindernisse
        if (b === "pool") {
          if (obs.variant === 0) {
            // Schwimmbrett
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.roundRect(obs.x + 4, obs.y - 24, 38, 24, [12, 12, 3, 3]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#e0f2fe";
            ctx.beginPath();
            ctx.roundRect(obs.x + 14, obs.y - 18, 18, 6, 3);
            ctx.fill();
          } else if (obs.variant === 1) {
            // Wasserball
            const cy = obs.y - 14;
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(cx, cy, 14, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.arc(cx, cy, 14, -0.6, 0.6);
            ctx.lineTo(cx, cy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx, cy, 14, Math.PI - 0.6, Math.PI + 0.6);
            ctx.lineTo(cx, cy);
            ctx.closePath();
            ctx.fill();
          } else {
            // Bojen-Kegel
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(cx - 14, obs.y);
            ctx.lineTo(cx - 4, obs.y - 28);
            ctx.lineTo(cx + 4, obs.y - 28);
            ctx.lineTo(cx + 14, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(cx - 9, obs.y - 14, 18, 4.5);
          }
        } else if (b === "sandbank" || b === "reef") {
          // Seeigel / Muschel / Hirnkoralle
          if (obs.variant === 0) {
            ctx.fillStyle = "#581c87";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 12, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#a855f7";
            ctx.lineWidth = 2;
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * 9, obs.y - 12 + Math.sin(a) * 9);
              ctx.lineTo(cx + Math.cos(a) * 16, obs.y - 12 + Math.sin(a) * 16);
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = b === "reef" ? "#fb7185" : "#f59e0b";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 2, 18, Math.PI, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fef3c7";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 12, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b === "wrecks") {
          // Schatztruhe / Holzfass
          ctx.fillStyle = "#92400e";
          ctx.beginPath();
          ctx.roundRect(obs.x + 5, obs.y - 26, 36, 26, [6, 6, 2, 2]);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(obs.x + 5, obs.y - 16, 36, 4);
          ctx.fillRect(cx - 3, obs.y - 18, 6, 8);
        } else {
          // Tiefsee-Kristall / Leucht-Schwamm
          ctx.fillStyle = b === "mariana" ? "#f97316" : "#2dd4bf";
          ctx.beginPath();
          ctx.moveTo(cx - 14, obs.y);
          ctx.lineTo(cx - 6, obs.y - 28);
          ctx.lineTo(cx + 4, obs.y - 22);
          ctx.lineTo(cx + 14, obs.y);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      } else {
        // Große Boden-Hindernisse (tall)
        if (b === "pool") {
          // Startblock
          ctx.fillStyle = "#e2e8f0";
          ctx.fillRect(cx - 10, obs.y - 44, 20, 44);
          ctx.strokeRect(cx - 10, obs.y - 44, 20, 44);
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(obs.x + 2, obs.y - 44);
          ctx.lineTo(obs.x + obs.w - 2, obs.y - 54);
          ctx.lineTo(obs.x + obs.w - 2, obs.y - 42);
          ctx.lineTo(obs.x + 2, obs.y - 38);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (b === "sandbank" || b === "reef") {
          // Hoher Korallenturm / Seeanemone
          ctx.fillStyle = b === "reef" ? "#ec4899" : "#14b8a6";
          ctx.beginPath();
          ctx.roundRect(cx - 9, obs.y - 54, 18, 54, [9, 9, 2, 2]);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(cx - 18, obs.y - 38, 12, 24, 6);
          ctx.roundRect(cx + 6, obs.y - 44, 12, 26, 6);
          ctx.fill(); ctx.stroke();
        } else if (b === "wrecks") {
          // Rostiger Anker
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 4.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx, obs.y - 52); ctx.lineTo(cx, obs.y - 8);
          ctx.moveTo(cx - 12, obs.y - 40); ctx.lineTo(cx + 12, obs.y - 40);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, obs.y - 18, 14, 0.25, Math.PI - 0.25);
          ctx.stroke();
        } else {
          // Glühender Black Smoker / Tiefsee-Mine
          ctx.fillStyle = "#1e293b";
          ctx.beginPath();
          ctx.moveTo(cx - 16, obs.y);
          ctx.lineTo(cx - 8, obs.y - 52);
          ctx.lineTo(cx + 8, obs.y - 52);
          ctx.lineTo(cx + 16, obs.y);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = blinkOn ? "#f97316" : "#2dd4bf";
          ctx.beginPath();
          ctx.arc(cx, obs.y - 52, 6, 0, Math.PI * 2);
          ctx.fill();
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

    ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 6, 3);
    ctx.fill();

    ctx.fillStyle = hudPulse > 0 ? "#ffd166" : "#ffffff";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * milestoneProgress, 6, 3);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 4;
    ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${env.biomeName.toUpperCase()} • ETAPPE ${nextMilestone} m`, width * 0.5, barY + 20);

    const mission = getCurrentMission();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.font = "600 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`MISSION: ${mission.label}`, width * 0.5, barY + 34);

    if (stageCoins > 0) {
      ctx.fillStyle = "#ffd166";
      ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`ETAPPEN-PERLEN: +${stageCoins} ● (UNGESICHERT)`, width * 0.5, barY + 48);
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
      ctx.fillStyle = nextRival.isAdmin ? "#38bdf8" : "#ffd166";
      ctx.font = "800 11px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`ZIEL: ${nextRival.name.toUpperCase()} (${gapM} m)`, leftPad, topSafe + 56);
    }
    ctx.shadowBlur = 0;

    let puY = topSafe + 74;
    const drawPowerBar = (label, ratio, color) => {
      ctx.fillStyle = color;
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText(label, leftPad, puY);
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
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
      drawPowerBar(env.deepFactor > 0.5 ? "MINI-U-BOOT" : "TAUCH-SCOOTER", powerState.turboTimer / powerState.turboMax, "#38bdf8");
    }
    if (powerState.magnetTimer > 0) drawPowerBar("PERLEN-MAGNET", powerState.magnetTimer / powerState.magnetMax, "#f472b6");
    if (powerState.hasShield) {
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText("BLASEN-SCHILD BEREIT", leftPad, puY);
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
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeStrength, (Math.random() - 0.5) * shakeStrength);

    const waterGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    waterGrad.addColorStop(0, env.waterTop);
    waterGrad.addColorStop(1, env.waterBot);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, width, height);

    drawSunlightAndSurface(env);
    drawUnderwaterBackground(env);

    // Aufsteigende Wasserblasen
    ctx.strokeStyle = "rgba(224, 242, 254, 0.35)";
    ctx.lineWidth = 1.2;
    for (const b of ambientBubbles) {
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(b.phase) * 3, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawRivalMarkers();
    drawFloor(env);

    for (const sw of shockwaves) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${(sw.life / sw.maxLife) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.25, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawPowerups();
    drawCoins();
    drawObstacles();
    drawPlayer(env);

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.isBubble) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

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
