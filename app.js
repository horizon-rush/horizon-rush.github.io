(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false }) || canvas.getContext("2d");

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
  // 0. ZENTRALE KONFIGURATION & AKTIONSZEITRAUM
  // ==========================================
  const SUPABASE_URL = "https://zaemooqoutyugaamifoa.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_9L6t5j3KJ60rOwWxUibqRw_KN8JcrON";

  const STAGE_STEP_METERS = 500;
  const BIOME_LENGTH = 2000;
  const BASE_SPEED = 435;
  const MAX_SPEED = 1350;
  const RAMP_METERS = 10000;
  const BUBBLE_UNLOCK_METERS = 5000;
  const BIOME_BONUS_CENTS = [0, 20, 40, 60, 80, 100];

  const DEFAULT_ACTION_TEXT =
    "Herzlichen Glückwunsch zu deinem Run! Trage bei der Buchung deiner nächsten Trainerstunde deine persönliche Kontroll-ID im Feld „Sonstige Fragen“ ein. Nach Ende des Aktionszeitraums werten wir aus und erstatten deinen selbst erspielten Nachlass zurück.";

  // Aktionszeitraum (wird live aus Supabase synchronisiert)
  let activeCampaign = {
    enabled: false,
    id: "horizon-lp-swim-main",
    title: "LP-SWIM Aktions-Challenge",
    targetMeters: 10000,
    discountPercent: 10,
    actionText: DEFAULT_ACTION_TEXT,
    bookingUrl: "https://calendly.com/lp-swim",
    websiteUrl: "https://lp-swim.github.io/"
  };

  // ==========================================
  // 1. UI-ELEMENTE & HILFSFUNKTIONEN
  // ==========================================
  const appSplash = document.getElementById("app-splash");
  const rotatePrompt = document.getElementById("rotate-prompt");
  const rotateBackBtn = document.getElementById("rotate-back-btn");
  const iosPwaTip = document.getElementById("ios-pwa-tip");
  const readyPrompt = document.getElementById("ready-prompt");
  const readyBadge = document.getElementById("ready-badge");
  const readyTitle = document.getElementById("ready-title");
  const readySub = document.getElementById("ready-sub");
  const readyIosGuide = document.getElementById("ready-ios-guide");
  const readyIosStatus = document.getElementById("ready-ios-status");
  const readyStartBtn = document.getElementById("ready-start-btn");
  const readyBackBtn = document.getElementById("ready-back-btn");

  const openAdminTopBtn = document.getElementById("open-admin-top");
  const piggyPill = document.getElementById("piggy-pill");
  const piggyAmountEl = document.getElementById("piggy-amount");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const openFriendsTopBtn = document.getElementById("open-friends-top");
  const friendsBadgeEl = document.getElementById("friends-badge");

  const socialPopup = document.getElementById("social-popup");
  const socialPopupText = document.getElementById("social-popup-text");
  const socialPopupActions = document.getElementById("social-popup-actions");
  const spectateBar = document.getElementById("spectate-bar");
  const spectateLabel = document.getElementById("spectate-label");
  const exitSpectateBtn = document.getElementById("exit-spectate-btn");
  const topBarEl = document.querySelector(".top-bar");

  const overlay = document.getElementById("overlay");
  const startPanel = document.getElementById("start-panel");
  const gameoverPanel = document.getElementById("gameover-panel");
  const rankPill = document.getElementById("rank-pill");
  const startNetPill = document.getElementById("start-net-pill");
  const startNetText = document.getElementById("start-net-text");
  const campaignBanner = document.getElementById("campaign-banner");
  const challengeBanner = document.getElementById("challenge-banner");
  const startNameInput = document.getElementById("start-name-input");
  const startSaveNameBtn = document.getElementById("start-save-name-btn");
  const startBackupLink = document.getElementById("start-backup-link");

  const goBadge = document.getElementById("go-badge");
  const goScoreEl = document.getElementById("go-score");
  const goRecordDiffEl = document.getElementById("go-record-diff");
  const journeyProgressEl = document.getElementById("journey-progress");
  const statCollectedEl = document.getElementById("stat-collected");
  const statLostEl = document.getElementById("stat-lost");
  const statSecuredEl = document.getElementById("stat-secured");
  const statBestEl = document.getElementById("stat-best");
  const statMilestonesEl = document.getElementById("stat-milestones");
  const statObstaclesEl = document.getElementById("stat-obstacles");
  const shareChallengeBtn = document.getElementById("share-challenge-btn");

  const rewardModal = document.getElementById("reward-modal");
  const rewardAmountEl = document.getElementById("reward-amount");
  const rewardMetaEl = document.getElementById("reward-meta");
  const campaignCardEl = document.getElementById("campaign-card");
  const campaignTitleEl = document.getElementById("campaign-title");
  const campaignPillEl = document.getElementById("campaign-pill");
  const campaignDescEl = document.getElementById("campaign-desc");
  const campaignProgressEl = document.getElementById("campaign-progress");
  const calendlyBoxEl = document.getElementById("calendly-box");
  const calendlyActionTextEl = document.getElementById("calendly-action-text");
  const calendlyIdCodeEl = document.getElementById("calendly-id-code");
  const copyCalendlyIdBtn = document.getElementById("copy-calendly-id-btn");
  const rewardInactiveBoxEl = document.getElementById("reward-inactive-box");
  const lpBookingLink = document.getElementById("lp-booking-link");

  const leaderboardModal = document.getElementById("leaderboard-modal");
  const lbModalSubEl = document.getElementById("lb-modal-sub");
  const lbTabsEl = document.getElementById("lb-tabs");
  const lbTabGeneralBtn = document.getElementById("lb-tab-general");
  const lbTabEventBtn = document.getElementById("lb-tab-event");
  const lbNetPill = document.getElementById("lb-net-pill");
  const lbNetText = document.getElementById("lb-net-text");
  const lbCountEl = document.getElementById("lb-count");
  const leaderboardListEl = document.getElementById("leaderboard-list");
  const friendCodeInput = document.getElementById("friend-code-input");
  const addFriendBtn = document.getElementById("add-friend-btn");

  const friendsModal = document.getElementById("friends-modal");
  const friendsStatusSub = document.getElementById("friends-status-sub");
  const onlineFriendInput = document.getElementById("online-friend-input");
  const sendFriendReqBtn = document.getElementById("send-friend-req-btn");
  const friendRequestsSection = document.getElementById("friend-requests-section");
  const friendRequestsListEl = document.getElementById("friend-requests-list");
  const friendsListEl = document.getElementById("friends-list");

  const settingsModal = document.getElementById("settings-modal");
  const musicVolumeSlider = document.getElementById("music-volume");
  const musicVolLabel = document.getElementById("music-vol-label");
  const sfxVolumeSlider = document.getElementById("sfx-volume");
  const sfxVolLabel = document.getElementById("sfx-vol-label");
  const playerNameInput = document.getElementById("player-name-input");
  const saveNameBtn = document.getElementById("save-name-btn");
  const createBackupBtn = document.getElementById("create-backup-btn");
  const backupCodeBox = document.getElementById("backup-code-box");
  const backupCodeOutput = document.getElementById("backup-code-output");
  const copyBackupBtn = document.getElementById("copy-backup-btn");
  const backupCodeInput = document.getElementById("backup-code-input");
  const restoreBackupBtn = document.getElementById("restore-backup-btn");
  const settingsTabProfileBtn = document.getElementById("settings-tab-profile");
  const settingsTabStatsBtn = document.getElementById("settings-tab-stats");
  const settingsTabRulesBtn = document.getElementById("settings-tab-rules");
  const settingsPaneProfile = document.getElementById("settings-pane-profile");
  const settingsPaneStats = document.getElementById("settings-pane-stats");
  const settingsPaneRules = document.getElementById("settings-pane-rules");
  const settingsModalScroll = document.getElementById("settings-modal-scroll");
  const myStatRunsEl = document.getElementById("my-stat-runs");
  const myStatLongestEl = document.getElementById("my-stat-longest");
  const myStatAvgMetersEl = document.getElementById("my-stat-avg-meters");
  const myStatAvgTimeEl = document.getElementById("my-stat-avg-time");
  const myStatTotalMetersEl = document.getElementById("my-stat-total-meters");
  const myStatCoinsEl = document.getElementById("my-stat-coins");
  const myStatObstaclesEl = document.getElementById("my-stat-obstacles");
  const myStatMilestonesEl = document.getElementById("my-stat-milestones");
  const myStatStageEl = document.getElementById("my-stat-stage");
  const personalGoalInput = document.getElementById("personal-goal-input");
  const saveGoalBtn = document.getElementById("save-goal-btn");
  const personalGoalStatusEl = document.getElementById("personal-goal-status");

  const adminModal = document.getElementById("admin-modal");
  const adminAuthView = document.getElementById("admin-auth-view");
  const adminDashboardView = document.getElementById("admin-dashboard-view");
  const adminPasswordInput = document.getElementById("admin-password-input");
  const adminLoginBtn = document.getElementById("admin-login-btn");
  const adminCampaignEnabled = document.getElementById("admin-campaign-enabled");
  const adminCampaignTitle = document.getElementById("admin-campaign-title");
  const adminTargetMeters = document.getElementById("admin-target-meters");
  const adminDiscountPercent = document.getElementById("admin-discount-percent");
  const adminActionText = document.getElementById("admin-action-text");
  const adminBookingUrl = document.getElementById("admin-booking-url");
  const adminSaveCampaignBtn = document.getElementById("admin-save-campaign-btn");
  const adminMainTabCampaignBtn = document.getElementById("admin-main-tab-campaign");
  const adminMainTabListsBtn = document.getElementById("admin-main-tab-lists");
  const adminPaneCampaign = document.getElementById("admin-pane-campaign");
  const adminPaneLists = document.getElementById("admin-pane-lists");
  const adminModalScroll = document.getElementById("admin-modal-scroll");
  const adminListTabGeneralBtn = document.getElementById("admin-list-tab-general");
  const adminListTabEventBtn = document.getElementById("admin-list-tab-event");
  const adminSelectAllBtn = document.getElementById("admin-select-all-btn");
  const adminDeleteSelectedBtn = document.getElementById("admin-delete-selected-btn");
  const adminResetGeneralBtn = document.getElementById("admin-reset-general-btn");
  const adminResetEventBtn = document.getElementById("admin-reset-event-btn");
  const adminVerifySearch = document.getElementById("admin-verify-search");
  const adminRefreshListBtn = document.getElementById("admin-refresh-list-btn");
  const adminVerifyListEl = document.getElementById("admin-verify-list");
  const adminLogoutBtn = document.getElementById("admin-logout-btn");

  const toastEl = document.getElementById("toast");

  function setHidden(el, hidden) {
    if (!el) return;
    el.classList.toggle("is-hidden", Boolean(hidden));
  }

  function isHidden(el) {
    return !el || el.classList.contains("is-hidden");
  }

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function formatEuro(cents) {
    const safe = Math.max(0, Math.round(Number(cents) || 0));
    const euros = Math.floor(safe / 100);
    const rem = safe % 100;
    return `${euros},${String(rem).padStart(2, "0")} €`;
  }

  function formatMeters(m) {
    const safe = Math.max(0, Math.floor(Number(m) || 0));
    return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function formatDuration(totalSec) {
    const safe = Math.max(0, Math.round(Number(totalSec) || 0));
    if (safe < 60) return `${safe} s`;
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${String(secs).padStart(2, "0")} min`;
  }

  function isCampaignCurrentlyActive() {
    return Boolean(activeCampaign && activeCampaign.enabled);
  }

  function sanitizeName(raw) {
    return String(raw || "")
      .replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 14);
  }

  function isDefaultName(name) {
    const clean = sanitizeName(name);
    return !clean || clean.toLowerCase() === "spieler";
  }

  function generateControlId() {
    try {
      if (window.crypto && crypto.getRandomValues) {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        return String(1000 + (arr[0] % 9000));
      }
    } catch (_) {}
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function sanitizeControlId(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 4) return digits;
    return generateControlId();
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

  // Doppelte lokale Sicherung (localStorage + IndexedDB) für stabile Geräte-ID & Statistiken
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
    setHidden(toastEl, false);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => setHidden(toastEl, true), 2800);
  }

  // ==========================================
  // 2. PERSISTENTER SPEICHER (LOKALE STATISTIKEN & BESTWERTE)
  // ==========================================
  const SAVE_KEY = "horizon_lpswim_save_v1";
  const LEGACY_SAVE_KEY = "horizon_runner_save_v4";

  function createPlayerId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "hz-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function createDefaultStats() {
    return {
      totalRuns: 0,
      longestMeters: 0,
      totalMeters: 0,
      totalPlaySeconds: 0,
      totalCoins: 0,
      totalObstacles: 0,
      totalMilestones: 0,
      lastFailBiome: "",
      lastFailMeters: 0,
      personalGoalMeters: 0
    };
  }

  function sanitizeStats(raw) {
    const base = createDefaultStats();
    if (!raw || typeof raw !== "object") return base;
    return {
      totalRuns: Math.max(0, Math.floor(Number(raw.totalRuns) || 0)),
      longestMeters: Math.max(0, Math.floor(Number(raw.longestMeters) || 0)),
      totalMeters: Math.max(0, Math.floor(Number(raw.totalMeters) || 0)),
      totalPlaySeconds: Math.max(0, Math.floor(Number(raw.totalPlaySeconds) || 0)),
      totalCoins: Math.max(0, Math.floor(Number(raw.totalCoins) || 0)),
      totalObstacles: Math.max(0, Math.floor(Number(raw.totalObstacles) || 0)),
      totalMilestones: Math.max(0, Math.floor(Number(raw.totalMilestones) || 0)),
      lastFailBiome: String(raw.lastFailBiome || "").slice(0, 40),
      lastFailMeters: Math.max(0, Math.floor(Number(raw.lastFailMeters) || 0)),
      personalGoalMeters: Math.max(0, Math.min(500000, Math.floor(Number(raw.personalGoalMeters) || 0)))
    };
  }

  function mergeStatsPreferHigher(a, b) {
    const sa = sanitizeStats(a);
    const sbStats = sanitizeStats(b);
    return {
      totalRuns: Math.max(sa.totalRuns, sbStats.totalRuns),
      longestMeters: Math.max(sa.longestMeters, sbStats.longestMeters),
      totalMeters: Math.max(sa.totalMeters, sbStats.totalMeters),
      totalPlaySeconds: Math.max(sa.totalPlaySeconds, sbStats.totalPlaySeconds),
      totalCoins: Math.max(sa.totalCoins, sbStats.totalCoins),
      totalObstacles: Math.max(sa.totalObstacles, sbStats.totalObstacles),
      totalMilestones: Math.max(sa.totalMilestones, sbStats.totalMilestones),
      lastFailBiome: sa.lastFailBiome || sbStats.lastFailBiome,
      lastFailMeters: sa.lastFailBiome ? sa.lastFailMeters : sbStats.lastFailMeters,
      personalGoalMeters: sa.personalGoalMeters || sbStats.personalGoalMeters
    };
  }

  let saveData = {
    version: 3,
    playerId: createPlayerId(),
    playerName: "Spieler",
    controlId: generateControlId(),
    bestMeters: 0,
    bestCents: 0,
    eventBestMeters: 0,
    eventBestCents: 0,
    musicVolume: 50,
    sfxVolume: 50,
    rivals: [],
    stats: createDefaultStats(),
    pendingOnlineRun: null
  };

  let activeChallenge = null;

  try {
    const raw = safeReadStorage(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const parsedStats = sanitizeStats(parsed.stats);
      const legacyBest = Math.max(0, Math.floor(Number(parsed.bestMeters) || 0));
      if (legacyBest > parsedStats.longestMeters) {
        parsedStats.longestMeters = legacyBest;
      }
      saveData = {
        ...saveData,
        ...parsed,
        version: 3,
        playerName: sanitizeName(parsed.playerName) || "Spieler",
        controlId: sanitizeControlId(parsed.controlId),
        bestMeters: legacyBest,
        bestCents: Math.max(0, Math.floor(Number(parsed.bestCents) || 0)),
        eventBestMeters: Math.max(0, Math.floor(Number(parsed.eventBestMeters) || 0)),
        eventBestCents: Math.max(0, Math.floor(Number(parsed.eventBestCents) || 0)),
        rivals: Array.isArray(parsed.rivals) ? parsed.rivals : [],
        stats: parsedStats
      };
      delete saveData.lastVoucher;
      delete saveData.seasonId;
      if (!saveData.playerId) saveData.playerId = createPlayerId();
    } else {
      const legacyRaw = safeReadStorage(LEGACY_SAVE_KEY);
      if (legacyRaw) {
        const leg = JSON.parse(legacyRaw);
        if (leg.playerId) saveData.playerId = leg.playerId;
        if (leg.playerName) saveData.playerName = sanitizeName(leg.playerName) || "Spieler";
        if (typeof leg.musicVolume === "number") saveData.musicVolume = leg.musicVolume;
        if (typeof leg.sfxVolume === "number") saveData.sfxVolume = leg.sfxVolume;
        if (Array.isArray(leg.rivals)) saveData.rivals = leg.rivals;
      }
    }
  } catch (_) {}

  function getActivePiggyCents() {
    return isCampaignCurrentlyActive() ? saveData.eventBestCents : saveData.bestCents;
  }

  let piggyPopTimer = null;
  function updatePiggyHUD(centsToDisplay, animate = false) {
    piggyAmountEl.textContent = formatEuro(centsToDisplay);
    if (animate) {
      piggyPill.classList.add("pop");
      clearTimeout(piggyPopTimer);
      piggyPopTimer = setTimeout(() => piggyPill.classList.remove("pop"), 170);
    }
  }

  function getPlayerRankInfo(board = "general") {
    const entries = getLeaderboardEntries(board);
    const idx = entries.findIndex((e) => e.isMe);
    return {
      rank: idx >= 0 ? idx + 1 : 0,
      total: entries.length
    };
  }

  function updateNetworkStatusUI() {
    const online = Boolean(navigator.onLine);
    const connected = Boolean(online && sb && cloudConnected);

    const pills = [
      { pill: startNetPill, text: startNetText },
      { pill: lbNetPill, text: lbNetText }
    ];

    pills.forEach(({ pill, text }) => {
      if (!pill || !text) return;
      pill.classList.remove("is-online", "is-offline");
      if (!online || cloudFailed) {
        pill.classList.add("is-offline");
        text.textContent = "Offline";
      } else if (connected) {
        pill.classList.add("is-online");
        text.textContent = "Online";
      } else {
        text.textContent = "Verbinde...";
      }
    });
  }

  function updateMetaUI() {
    const boardForStart = isCampaignCurrentlyActive() ? "event" : "general";
    let shownBoard = boardForStart;
    let rankInfo = getPlayerRankInfo(boardForStart);
    if (rankInfo.rank === 0 && boardForStart === "event") {
      shownBoard = "general";
      rankInfo = getPlayerRankInfo("general");
    }

    if (cloudConnected && navigator.onLine && rankInfo.rank > 0) {
      const isEventRank = shownBoard === "event";
      const rankLabel = isEventRank ? "Aktions-Rang" : "Allgemein-Rang";
      rankPill.textContent = `🏆 ${rankLabel} #${rankInfo.rank} / ${rankInfo.total}`;
      rankPill.classList.toggle("is-event", isEventRank);
      setHidden(rankPill, false);
    } else {
      rankPill.classList.remove("is-event");
      setHidden(rankPill, true);
    }

    if (cloudConnected && navigator.onLine && isCampaignCurrentlyActive()) {
      const unlocked = saveData.eventBestMeters >= activeCampaign.targetMeters;
      const pctPart = activeCampaign.discountPercent > 0
        ? `${activeCampaign.discountPercent} % Rabatt`
        : "Aktions-Bonus";
      campaignBanner.textContent = unlocked
        ? `🎉 ${activeCampaign.title}: Ziel erreicht (${pctPart})! Öffne das Sparschwein für deine Calendly-ID.`
        : `🏊 ${activeCampaign.title}: Erreiche ${formatMeters(activeCampaign.targetMeters)} m für ${pctPart} oder sammle echte Cents!`;
      setHidden(campaignBanner, false);
    } else {
      setHidden(campaignBanner, true);
    }

    updateNetworkStatusUI();
  }

  function persistSave() {
    const serialized = JSON.stringify(saveData);
    safeWriteStorage(SAVE_KEY, serialized);
    writeIDB(SAVE_KEY, serialized);
    if (gameState !== STATE.PLAYING) {
      updatePiggyHUD(getActivePiggyCents(), false);
    }
    updateMetaUI();
  }

  // Beim Start IndexedDB abgleichen (sichert stabile playerId, controlId & lokale Statistiken)
  readIDB(SAVE_KEY).then((rawIdb) => {
    if (!rawIdb) return;
    try {
      const parsed = JSON.parse(rawIdb);
      let changed = false;

      if (parsed.playerId && isDefaultName(saveData.playerName) && saveData.stats.totalRuns === 0) {
        saveData.playerId = parsed.playerId;
        if (parsed.playerName) saveData.playerName = sanitizeName(parsed.playerName) || saveData.playerName;
        if (parsed.controlId) saveData.controlId = sanitizeControlId(parsed.controlId);
        changed = true;
      }

      if (parsed.stats) {
        const merged = mergeStatsPreferHigher(saveData.stats, parsed.stats);
        if (JSON.stringify(merged) !== JSON.stringify(saveData.stats)) {
          saveData.stats = merged;
          changed = true;
        }
      }

      if (changed) {
        persistSave();
        syncSettingsUI();
      }
    } catch (_) {}
  });

  // Herausforderungs-Link (?rival=Name:Meter) & Admin-Parameter (?admin=1) prüfen
  function parseUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("admin") === "1") {
        setHidden(openAdminTopBtn, false);
      }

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
        saveData.rivals.push({ name: cleanName, meters: score, cents: 0, isFriend: true });
      }
      activeChallenge = { name: cleanName, meters: score, beatenThisRun: false };
      persistSave();

      challengeBanner.textContent = `⚔️ Duell: Schlage ${cleanName} (${formatMeters(score)} m) auf der Strecke!`;
      setHidden(challengeBanner, false);
    } catch (_) {}
  }

  // ==========================================
  // 3. ONLINE-MODUL: ZWEI BESTENLISTEN, FREUNDE & ADMIN
  // ==========================================
  let sb = null;
  let cloudConnected = false;
  let cloudFailed = false;
  let presenceChannel = null;
  let socialSubChannel = null;
  let configSubChannel = null;
  let broadcastChannel = null;
  let spectateChannel = null;
  let cloudFriends = [];
  let cloudGeneralLeaderboard = [];
  let cloudEventLeaderboard = [];
  let activeLeaderboardTab = "general";
  let pendingRequests = [];
  let presenceMap = new Map();
  let spectatorCount = 0;
  let broadcastAccum = 0;
  let socialPopupTimer = null;

  // Admin-Sitzung (Passwort bleibt ausschließlich im Arbeitsspeicher)
  let adminPassword = null;
  let adminActiveList = "general";
  let adminGeneralRows = [];
  let adminEventRows = [];
  let adminSelectedIds = new Set();

  // Lauf-Sitzung (nur online gestartete Läufe zählen für Bestenlisten)
  let runIsOnline = false;
  let runStartedAtMs = 0;
  let runSessionPromise = null;
  let currentRunSession = {
    id: null,
    startedAtMs: 0,
    campaignActiveAtStart: false,
    normalCoins: 0,
    doubleCoins: 0
  };

  const spectating = {
    active: false,
    friend: null
  };

  function isCloudReady() {
    return Boolean(
      navigator.onLine &&
      window.supabase &&
      SUPABASE_URL.startsWith("https://") &&
      SUPABASE_ANON_KEY
    );
  }

  function showSocialPopup(text, buttons = [], durationMs = 6500) {
    socialPopupText.textContent = text;
    socialPopupActions.replaceChildren();
    buttons.forEach((cfg) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cfg.cls ? `mini-action-btn ${cfg.cls}` : "mini-action-btn";
      b.textContent = cfg.label;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        setHidden(socialPopup, true);
        cfg.onClick();
      });
      socialPopupActions.appendChild(b);
    });
    setHidden(socialPopup, false);
    clearTimeout(socialPopupTimer);
    socialPopupTimer = setTimeout(() => setHidden(socialPopup, true), durationMs);
  }

  function updateFriendsBadge() {
    const count = pendingRequests.length;
    friendsBadgeEl.textContent = count > 9 ? "9+" : String(count);
    setHidden(friendsBadgeEl, count === 0);
  }

  // Zwei strikt getrennte Bestenlisten ("general" dauerhaft, "event" nur bei aktiver Aktion)
  function getLeaderboardEntries(board = activeLeaderboardTab) {
    const targetBoard = board === "event" && isCampaignCurrentlyActive() ? "event" : "general";
    const sourceRows = targetBoard === "event" ? cloudEventLeaderboard : cloudGeneralLeaderboard;
    const friendIds = new Set(cloudFriends.map((f) => f.player_id));
    const byKey = new Map();

    sourceRows.forEach((row) => {
      if (!row || !row.player_id || !row.username) return;
      const key = `id:${row.player_id}`;
      byKey.set(key, {
        playerId: row.player_id,
        name: row.username,
        meters: Math.max(0, Math.floor(Number(row.best_meters) || 0)),
        cents: Math.max(0, Math.floor(Number(row.best_cents) || 0)),
        isMe: row.player_id === saveData.playerId,
        isFriend: row.player_id !== saveData.playerId && friendIds.has(row.player_id),
        isCloud: true
      });
    });

    // Lokale Link-Freunde nur in der allgemeinen Liste ergänzen (nie in der Aktions-Bestenliste)
    if (targetBoard === "general") {
      saveData.rivals.forEach((f) => {
        if (!f || !f.name) return;
        const lower = f.name.toLowerCase();
        const exists = Array.from(byKey.values()).some((e) => e.name.toLowerCase() === lower);
        if (!exists) {
          byKey.set(`local:${lower}`, {
            name: f.name,
            meters: Math.max(0, Math.floor(Number(f.meters) || 0)),
            cents: Math.max(0, Math.floor(Number(f.cents) || 0)),
            isMe: false,
            isFriend: true,
            isCloud: false
          });
        }
      });
    }

    return Array.from(byKey.values()).sort((a, b) => {
      if (b.meters !== a.meters) return b.meters - a.meters;
      if ((b.cents || 0) !== (a.cents || 0)) return (b.cents || 0) - (a.cents || 0);
      return a.name.localeCompare(b.name, "de");
    });
  }

  let runRivalMarkers = [];
  function prepareRunRivals() {
    const list = [];
    if (!runIsOnline) {
      runRivalMarkers = [];
      return;
    }

    const seenNames = new Set();
    const myLower = (saveData.playerName || "").toLowerCase();
    const boardForTrack = isCampaignCurrentlyActive() ? "event" : "general";

    getLeaderboardEntries(boardForTrack).forEach((e) => {
      if (e.isMe || !e.meters) return;
      const key = e.name.toLowerCase();
      if (key === myLower || seenNames.has(key)) return;
      seenNames.add(key);
      list.push({
        name: e.name,
        meters: e.meters,
        isFriend: Boolean(e.isFriend),
        passed: false
      });
    });

    runRivalMarkers = list.sort((a, b) => a.meters - b.meters);
  }

  async function ensureCloudControlId() {
    if (!sb || !navigator.onLine) return;
    try {
      const { data, error } = await sb.rpc("ensure_horizon_control_id", {
        p_player_id: saveData.playerId,
        p_fallback_code: saveData.controlId
      });
      if (!error && data && data.control_id) {
        const synced = sanitizeControlId(data.control_id);
        if (synced !== saveData.controlId) {
          saveData.controlId = synced;
          persistSave();
          if (!isHidden(rewardModal)) renderRewardModal();
        }
      }
    } catch (_) {}
  }

  // Registriert oder überschreibt den Spielernamen (legt KEINEN 0-m-Eintrag in Bestenlisten an!)
  async function syncProfileToCloud(explicitName = null) {
    if (!sb || !navigator.onLine) return { ok: false, offline: true };
    const desiredName = sanitizeName(explicitName !== null ? explicitName : saveData.playerName);
    if (isDefaultName(desiredName)) {
      return { ok: true, skippedDefault: true };
    }

    try {
      const { data: rpcData, error: rpcErr } = await sb.rpc("register_horizon_username", {
        p_player_id: saveData.playerId,
        p_username: desiredName,
        p_fallback_code: saveData.controlId
      });
      if (rpcErr) {
        return { ok: false, error: rpcErr.message };
      }
      if (rpcData) {
        if (rpcData.taken) return { ok: false, taken: true };
        if (rpcData.control_id) {
          saveData.controlId = sanitizeControlId(rpcData.control_id);
        }
        return { ok: true };
      }
      return { ok: false, error: "Unbekannte Server-Antwort" };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : "Netzwerkfehler" };
    }
  }

  function startCloudRunSession() {
    currentRunSession = {
      id: null,
      startedAtMs: Date.now(),
      campaignActiveAtStart: isCampaignCurrentlyActive(),
      normalCoins: 0,
      doubleCoins: 0
    };
    if (!runIsOnline || !sb || !navigator.onLine) {
      runSessionPromise = null;
      return Promise.resolve(false);
    }

    const sessionRef = currentRunSession;
    runSessionPromise = (async () => {
      try {
        const { data, error } = await sb.rpc("start_horizon_run", {
          p_player_id: saveData.playerId,
          p_username: saveData.playerName,
          p_fallback_code: saveData.controlId
        });
        if (!error && data && data.session_id) {
          sessionRef.id = data.session_id;
          sessionRef.campaignActiveAtStart = Boolean(data.campaign_active);
          return true;
        }
        if (error) console.warn("start_horizon_run error:", error.message);
        else if (data && data.taken) showToast(`Name "${saveData.playerName}" ist schon vergeben – bitte ändern.`);
      } catch (err) {
        console.warn("start_horizon_run exception:", err);
      }
      return false;
    })();
    return runSessionPromise;
  }

  function queuePendingRun(payload) {
    if (!payload || payload.meters <= 0 || isDefaultName(payload.playerName)) return;
    const prev = saveData.pendingOnlineRun;
    if (!prev || payload.meters > prev.meters || (payload.meters === prev.meters && payload.securedCents > prev.securedCents)) {
      saveData.pendingOnlineRun = payload;
      persistSave();
    }
  }

  async function flushPendingOnlineRun() {
    const pending = saveData.pendingOnlineRun;
    if (!pending || !sb || !navigator.onLine || !cloudConnected) return false;
    if (pending.playerId !== saveData.playerId || isDefaultName(saveData.playerName)) {
      saveData.pendingOnlineRun = null;
      persistSave();
      return false;
    }

    try {
      const { data: startData, error: startErr } = await sb.rpc("start_horizon_run", {
        p_player_id: saveData.playerId,
        p_username: saveData.playerName,
        p_fallback_code: saveData.controlId
      });
      if (startErr || !startData || !startData.session_id) return false;

      const { data, error } = await sb.rpc("submit_horizon_run", {
        p_player_id: saveData.playerId,
        p_session_id: startData.session_id,
        p_meters: pending.meters,
        p_secured_cents: pending.securedCents,
        p_normal_coins: pending.normalCoins,
        p_double_coins: pending.doubleCoins,
        p_duration_ms: pending.durationMs
      });

      if (error) return false;
      if (data && data.rejected) {
        saveData.pendingOnlineRun = null;
        persistSave();
        return false;
      }
      if (data && data.ok) {
        saveData.pendingOnlineRun = null;
        saveData.bestMeters = Math.max(0, Math.floor(Number(data.general_meters) || 0));
        saveData.bestCents = Math.max(0, Math.floor(Number(data.general_cents) || 0));
        if (data.counted_for_event) {
          saveData.eventBestMeters = Math.max(0, Math.floor(Number(data.event_meters) || 0));
          saveData.eventBestCents = Math.max(0, Math.floor(Number(data.event_cents) || 0));
        }
        persistSave();
        updatePiggyHUD(getActivePiggyCents(), false);
        await loadCloudLeaderboard();
        showToast(`Lauf (${formatMeters(pending.meters)} m) nachträglich in die Bestenliste übernommen!`);
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function submitCloudRunResult(finalMeters, finalSecuredCents, attempt = 0) {
    if (!runIsOnline || isDefaultName(saveData.playerName) || finalMeters <= 0) return null;

    const durationMs = Math.max(1000, Date.now() - (currentRunSession.startedAtMs || Date.now()));
    const snapshot = {
      playerId: saveData.playerId,
      playerName: saveData.playerName,
      meters: finalMeters,
      securedCents: finalSecuredCents,
      normalCoins: currentRunSession.normalCoins,
      doubleCoins: currentRunSession.doubleCoins,
      durationMs
    };

    if (!sb || !navigator.onLine) {
      queuePendingRun(snapshot);
      return null;
    }

    if (runSessionPromise) {
      await runSessionPromise;
    }
    if (!currentRunSession.id) {
      await startCloudRunSession();
    }
    if (!currentRunSession.id) {
      queuePendingRun(snapshot);
      if (attempt < 2) {
        setTimeout(() => submitCloudRunResult(finalMeters, finalSecuredCents, attempt + 1), 1500 * (attempt + 1));
      }
      return null;
    }

    try {
      const { data, error } = await sb.rpc("submit_horizon_run", {
        p_player_id: saveData.playerId,
        p_session_id: currentRunSession.id,
        p_meters: finalMeters,
        p_secured_cents: finalSecuredCents,
        p_normal_coins: currentRunSession.normalCoins,
        p_double_coins: currentRunSession.doubleCoins,
        p_duration_ms: durationMs
      });

      if (error) {
        queuePendingRun(snapshot);
        if (attempt < 2) {
          setTimeout(() => submitCloudRunResult(finalMeters, finalSecuredCents, attempt + 1), 1500 * (attempt + 1));
        } else {
          showToast("Netz-Wackler – Lauf wird automatisch nachgesendet, sobald Verbindung steht.");
        }
        return null;
      }

      if (data && data.rejected) {
        saveData.pendingOnlineRun = null;
        persistSave();
        console.warn("submit_horizon_run rejected:", data.reason);
        showToast(`Lauf nicht gewertet (${data.reason || "unbekannt"}).`);
        return data;
      }

      if (data && data.ok) {
        saveData.pendingOnlineRun = null;
        saveData.bestMeters = Math.max(0, Math.floor(Number(data.general_meters) || 0));
        saveData.bestCents = Math.max(0, Math.floor(Number(data.general_cents) || 0));
        if (data.counted_for_event) {
          saveData.eventBestMeters = Math.max(0, Math.floor(Number(data.event_meters) || 0));
          saveData.eventBestCents = Math.max(0, Math.floor(Number(data.event_cents) || 0));
        }
        persistSave();
        updatePiggyHUD(getActivePiggyCents(), false);
        await loadCloudLeaderboard();
        return data;
      }
    } catch (err) {
      console.warn("submit_horizon_run exception:", err);
      queuePendingRun(snapshot);
      if (attempt < 2) {
        setTimeout(() => submitCloudRunResult(finalMeters, finalSecuredCents, attempt + 1), 1500 * (attempt + 1));
      }
    }
    return null;
  }

  async function fetchPaginatedView(viewName) {
    const pageSize = 1000;
    const allRows = [];
    let offset = 0;

    while (offset < 50000) {
      const { data, error } = await sb
        .from(viewName)
        .select("player_id, username, best_meters, best_cents")
        .order("best_meters", { ascending: false })
        .order("best_cents", { ascending: false })
        .range(offset, offset + pageSize - 1);

      if (error) return null;
      if (!Array.isArray(data) || data.length === 0) break;
      allRows.push(...data);
      if (data.length < pageSize) break;
      offset += pageSize;
    }
    return allRows;
  }

  let leaderboardLoadSeq = 0;
  async function loadCloudLeaderboard() {
    if (!sb || !navigator.onLine) return;
    const seq = ++leaderboardLoadSeq;

    try {
      const generalRows = await fetchPaginatedView("v_leaderboard_general");
      let eventRows = [];
      if (isCampaignCurrentlyActive()) {
        const fetchedEvent = await fetchPaginatedView("v_leaderboard_event");
        if (fetchedEvent) eventRows = fetchedEvent;
      }

      if (seq !== leaderboardLoadSeq) return;
      if (generalRows === null) {
        cloudConnected = false;
        cloudFailed = true;
        updateNetworkStatusUI();
        return;
      }

      cloudGeneralLeaderboard = generalRows;
      cloudEventLeaderboard = eventRows;
      cloudConnected = true;
      cloudFailed = false;

      // Eigenen Online-Stand exakt an den Server angleichen (Admin-Löschung/Reset wirkt sofort!)
      const myGeneral = generalRows.find((r) => r.player_id === saveData.playerId);
      const nextGeneralM = myGeneral ? Math.max(0, Math.floor(Number(myGeneral.best_meters) || 0)) : 0;
      const nextGeneralC = myGeneral ? Math.max(0, Math.floor(Number(myGeneral.best_cents) || 0)) : 0;

      const myEvent = eventRows.find((r) => r.player_id === saveData.playerId);
      const nextEventM = myEvent ? Math.max(0, Math.floor(Number(myEvent.best_meters) || 0)) : 0;
      const nextEventC = myEvent ? Math.max(0, Math.floor(Number(myEvent.best_cents) || 0)) : 0;

      const changed =
        saveData.bestMeters !== nextGeneralM ||
        saveData.bestCents !== nextGeneralC ||
        saveData.eventBestMeters !== nextEventM ||
        saveData.eventBestCents !== nextEventC;

      if (changed) {
        saveData.bestMeters = nextGeneralM;
        saveData.bestCents = nextGeneralC;
        saveData.eventBestMeters = nextEventM;
        saveData.eventBestCents = nextEventC;
        persistSave();
      } else {
        updateMetaUI();
      }

      if (!isHidden(leaderboardModal)) renderLeaderboard();
      if (!isHidden(rewardModal)) renderRewardModal();
    } catch (_) {
      cloudConnected = false;
      cloudFailed = true;
      updateNetworkStatusUI();
    }
  }

  async function loadActiveCampaignFromCloud() {
    if (!sb || !navigator.onLine) return;
    try {
      const { data, error } = await sb
        .from("campaigns")
        .select("id, title, target_meters, discount_percent, action_text, booking_url, is_active")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        cloudFailed = false;
        activeCampaign = {
          enabled: Boolean(data.is_active),
          id: data.id || activeCampaign.id,
          title: data.title || "LP-SWIM Aktions-Challenge",
          targetMeters: Math.max(500, Number(data.target_meters) || 10000),
          discountPercent: Math.max(0, Number(data.discount_percent) || 0),
          actionText: (data.action_text || "").trim() || DEFAULT_ACTION_TEXT,
          bookingUrl: (data.booking_url || "").trim() || "https://calendly.com/lp-swim",
          websiteUrl: activeCampaign.websiteUrl
        };

        if (!activeCampaign.enabled && activeLeaderboardTab === "event") {
          activeLeaderboardTab = "general";
        }
        updateMetaUI();
        if (gameState !== STATE.PLAYING) {
          updatePiggyHUD(getActivePiggyCents(), false);
        }
        if (!isHidden(rewardModal)) renderRewardModal();
        if (!isHidden(leaderboardModal)) renderLeaderboard();
      }
    } catch (_) {}
  }

  async function loadCloudSocial() {
    if (!sb || !navigator.onLine || isDefaultName(saveData.playerName)) return;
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

      const profilesById = new Map();
      if (otherIds.size > 0) {
        const idList = Array.from(otherIds);
        const [profRes, scoreRes] = await Promise.all([
          sb.from("profiles").select("player_id, username").in("player_id", idList),
          sb.from("v_leaderboard_general").select("player_id, best_meters, best_cents").in("player_id", idList)
        ]);

        const scoresById = new Map();
        (scoreRes.data || []).forEach((s) => scoresById.set(s.player_id, s));

        (profRes.data || []).forEach((p) => {
          const sc = scoresById.get(p.player_id);
          profilesById.set(p.player_id, {
            player_id: p.player_id,
            username: p.username,
            best_meters: sc ? Math.floor(Number(sc.best_meters) || 0) : 0,
            best_cents: sc ? Math.floor(Number(sc.best_cents) || 0) : 0
          });
        });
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
      updateMetaUI();
      if (!isHidden(friendsModal)) renderFriendsModal();
      if (!isHidden(leaderboardModal)) renderLeaderboard();
    } catch (_) {}
  }

  async function respondFriendRequest(friendshipId, accept) {
    if (!sb || !navigator.onLine) {
      showToast("Keine Internetverbindung.");
      return;
    }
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
    if (!sb || !navigator.onLine) {
      showToast("Keine Internetverbindung.");
      return;
    }
    initAudio();
    await sb.from("friendships").delete().eq("id", friendshipId);
    SFX.uiClick();
    showToast(`${name} entfernt.`);
    await loadCloudSocial();
  }

  async function sendFriendRequestByName() {
    initAudio();
    if (!sb || !navigator.onLine || !cloudConnected) {
      showToast("Nur mit Internetverbindung möglich.");
      return;
    }
    if (isDefaultName(saveData.playerName)) {
      showToast("Bitte zuerst deinen Spielernamen speichern.");
      return;
    }
    const targetRaw = sanitizeName(onlineFriendInput.value);
    if (!targetRaw) {
      SFX.slam();
      showToast("Bitte gib zuerst einen Benutzernamen ein.");
      onlineFriendInput.focus();
      return;
    }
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
      showToast("Verbindungsfehler bei der Spielersuche.");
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
    if (!presenceChannel || !sb || !navigator.onLine || !cloudConnected || isDefaultName(saveData.playerName)) return;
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
    if (!sb || !navigator.onLine || !cloudConnected || broadcastChannel) return;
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
    if (!broadcastChannel || spectatorCount <= 0 || !navigator.onLine) return;
    if (ended) {
      broadcastChannel.send({
        type: "broadcast",
        event: "frame",
        payload: { ended: true, finalMeters: Math.floor(meters), securedCents }
      });
      return;
    }
    broadcastChannel.send({
      type: "broadcast",
      event: "frame",
      payload: {
        m: Math.round(meters),
        sc: securedCents,
        spd: Math.round(speed),
        wo: Math.round(worldOffset),
        py: Math.round(player.y - groundY),
        vy: Math.round(player.vy),
        gr: player.grounded,
        rc: Number(player.runCycle.toFixed(2)),
        pw: {
          t: Number(powerState.turboTimer.toFixed(1)),
          mg: Number(powerState.magnetTimer.toFixed(1)),
          b2: Number(powerState.bubbleTimer.toFixed(1)),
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
    if (!sb || !navigator.onLine || !cloudConnected) {
      showToast("Keine Internetverbindung.");
      return;
    }
    stopSpectating(true);
    initAudio();
    SFX.uiClick();

    spectating.active = true;
    spectating.friend = friend;

    setHidden(friendsModal, true);
    setHidden(overlay, true);
    spectateLabel.textContent = `LIVE · ${friend.username} · Verbinde...`;
    setHidden(spectateBar, false);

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
        showToast(`${friend.username} hat bei ${formatMeters(payload.finalMeters)} m (${formatEuro(payload.securedCents || 0)}) beendet.`);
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
      if (payload.pw) {
        powerState.turboTimer = payload.pw.t || 0;
        powerState.magnetTimer = payload.pw.mg || 0;
        powerState.bubbleTimer = payload.pw.b2 || 0;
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
      spectateLabel.textContent = `LIVE · ${friend.username} · ${formatMeters(payload.m)} m · ${formatEuro(payload.sc || 0)}`;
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
    setHidden(spectateBar, true);
    obstacles = [];
    coins = [];
    powerState.turboTimer = 0;
    powerState.magnetTimer = 0;
    powerState.bubbleTimer = 0;
    powerState.hasShield = false;
    player.y = groundY;
    player.grounded = true;
    meters = 0;
    if (!silent) {
      setHidden(startPanel, false);
      setHidden(gameoverPanel, true);
      setHidden(overlay, false);
      updatePiggyHUD(getActivePiggyCents(), false);
    }
  }

  function teardownRealtimeChannels() {
    if (!sb) return;
    try {
      if (presenceChannel) sb.removeChannel(presenceChannel);
      if (socialSubChannel) sb.removeChannel(socialSubChannel);
      if (configSubChannel) sb.removeChannel(configSubChannel);
      if (broadcastChannel) sb.removeChannel(broadcastChannel);
    } catch (_) {}
    presenceChannel = null;
    socialSubChannel = null;
    configSubChannel = null;
    broadcastChannel = null;
    presenceMap = new Map();
    spectatorCount = 0;
  }

  let onlineInitSeq = 0;
  let connectionProbeInFlight = false;

  function withTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), ms);
      promise.then(
        (val) => { clearTimeout(timer); resolve(val); },
        (err) => { clearTimeout(timer); reject(err); }
      );
    });
  }

  async function probeInternetConnection(timeoutMs = 2200) {
    if (!navigator.onLine) return false;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/campaigns?select=id&limit=1`, {
        method: "GET",
        cache: "no-store",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        signal: controller ? controller.signal : undefined
      });
      return Boolean(res && res.ok);
    } catch (_) {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function handleOfflineEvent(showNotification = true) {
    const wasOnline = cloudConnected;
    cloudConnected = false;
    cloudFailed = true;
    teardownRealtimeChannels();
    if (spectating.active) stopSpectating(false);
    updateMetaUI();
    if (!isHidden(friendsModal)) renderFriendsModal();
    if (!isHidden(leaderboardModal)) renderLeaderboard();
    if (showNotification && wasOnline) {
      showToast("Offline – Läufe zählen nur für deine lokalen Statistiken.");
    }
  }

  async function checkRealConnection() {
    if (document.hidden || connectionProbeInFlight || gameState === STATE.PLAYING) return;
    connectionProbeInFlight = true;
    try {
      const reachable = await probeInternetConnection(2200);
      if (!reachable) {
        if (cloudConnected || !cloudFailed) {
          handleOfflineEvent(cloudConnected);
        }
      } else if (!cloudConnected) {
        const res = await initOnline();
        if (res && res.ok) {
          showToast("Wieder online – Ranglisten synchronisiert.");
        }
      }
    } finally {
      connectionProbeInFlight = false;
    }
  }

  function startPersonalRealtimeChannels() {
    if (!sb || !navigator.onLine || !cloudConnected || isDefaultName(saveData.playerName)) return;

    if (!presenceChannel) {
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
        if (!isHidden(friendsModal)) renderFriendsModal();
      });
      presenceChannel.subscribe((status) => {
        if (status === "SUBSCRIBED") updateOnlinePresence(gameState === STATE.PLAYING && runIsOnline);
      });
    }

    if (!socialSubChannel) {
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
  }

  async function initOnline(suppressConflictToast = false) {
    const seq = ++onlineInitSeq;

    if (!isCloudReady()) {
      cloudConnected = false;
      cloudFailed = true;
      updateMetaUI();
      return { ok: false, nameReassignedFrom: null };
    }

    if (!cloudConnected) {
      cloudFailed = false;
      updateNetworkStatusUI();
    }

    const reachable = await probeInternetConnection(2200);
    if (seq !== onlineInitSeq) return { ok: false, nameReassignedFrom: null };

    if (!reachable) {
      cloudConnected = false;
      cloudFailed = true;
      updateMetaUI();
      return { ok: false, nameReassignedFrom: null };
    }

    teardownRealtimeChannels();
    if (!sb) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }

    let nameReassignedFrom = null;
    try {
      await withTimeout(loadActiveCampaignFromCloud(), 4500);
      if (seq !== onlineInitSeq) return { ok: false, nameReassignedFrom: null };

      if (!isDefaultName(saveData.playerName)) {
        await withTimeout(ensureCloudControlId(), 4000).catch(() => {});
        const nameSyncRes = await withTimeout(syncProfileToCloud(), 4500).catch(() => null);
        if (nameSyncRes && nameSyncRes.taken) {
          nameReassignedFrom = saveData.playerName;
          saveData.playerName = "Spieler";
          syncNameInputs("Spieler");
          persistSave();
        }
      }

      await withTimeout(
        Promise.all([
          !isDefaultName(saveData.playerName) ? loadCloudSocial() : Promise.resolve(),
          loadCloudLeaderboard()
        ]),
        5000
      );
    } catch (_) {
      if (seq !== onlineInitSeq) return { ok: false, nameReassignedFrom: null };
      cloudConnected = false;
      cloudFailed = true;
      updateMetaUI();
      return { ok: false, nameReassignedFrom: null };
    }

    if (seq !== onlineInitSeq) return { ok: false, nameReassignedFrom: null };
    if (!cloudConnected) {
      cloudFailed = true;
      updateMetaUI();
      return { ok: false, nameReassignedFrom };
    }

    if (nameReassignedFrom) {
      highlightNameRequired();
      if (!suppressConflictToast) {
        showToast(`Dein früherer Name „${nameReassignedFrom}“ ist inzwischen vergeben. Statistiken & Freunde sind sicher – bitte neuen Namen wählen.`);
      }
    }

    if (!isDefaultName(saveData.playerName)) {
      startPersonalRealtimeChannels();
      if (saveData.pendingOnlineRun) {
        await flushPendingOnlineRun();
      }
    }

    // Live-Erkennung von Admin-Änderungen (Aktions-Status & Bestenlisten-Resets)
    configSubChannel = sb
      .channel("horizon_live_updates")
      .on("postgres_changes", { event: "*", schema: "public", table: "campaigns" }, async () => {
        await loadActiveCampaignFromCloud();
        await loadCloudLeaderboard();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "leaderboard_general" }, async () => {
        await loadCloudLeaderboard();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "leaderboard_event" }, async () => {
        await loadCloudLeaderboard();
      })
      .subscribe();

    return { ok: true, nameReassignedFrom };
  }

  // ==========================================
  // 3B. VERSTECKTES ADMIN-STEUERPULT (?admin=1)
  // ==========================================
  function getCurrentAdminRows() {
    return adminActiveList === "event" ? adminEventRows : adminGeneralRows;
  }

  function updateAdminSelectionUI() {
    if (!adminDeleteSelectedBtn) return;
    const count = adminSelectedIds.size;
    adminDeleteSelectedBtn.disabled = count === 0;
    adminDeleteSelectedBtn.textContent = count > 0
      ? `Ausgewählte aus Liste löschen (${count})`
      : "Ausgewählte aus Liste löschen";

    if (adminSelectAllBtn) {
      const visibleRows = getFilteredAdminRows();
      const allSelected = visibleRows.length > 0 && visibleRows.every((r) => adminSelectedIds.has(r.player_id));
      adminSelectAllBtn.textContent = allSelected ? "Auswahl aufheben" : "Alle auswählen";
    }
  }

  function getFilteredAdminRows() {
    const q = (adminVerifySearch ? adminVerifySearch.value : "").trim().toLowerCase();
    return getCurrentAdminRows().filter((row) => {
      if (!q) return true;
      const nameMatch = String(row.username || "").toLowerCase().includes(q);
      const codeMatch = String(row.control_id || "").toLowerCase().includes(q.replace("#", ""));
      return nameMatch || codeMatch;
    });
  }

  function renderAdminVerifyList() {
    if (!adminVerifyListEl) return;
    adminVerifyListEl.replaceChildren();

    if (adminListTabGeneralBtn) {
      adminListTabGeneralBtn.classList.toggle("is-active", adminActiveList === "general");
      adminListTabGeneralBtn.textContent = `Allgemein (${adminGeneralRows.length})`;
    }
    if (adminListTabEventBtn) {
      adminListTabEventBtn.classList.toggle("is-active", adminActiveList === "event");
      adminListTabEventBtn.textContent = `Aktion (${adminEventRows.length})`;
    }

    const filtered = getFilteredAdminRows();
    updateAdminSelectionUI();

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "lb-empty";
      empty.textContent = getCurrentAdminRows().length === 0
        ? (adminActiveList === "event"
            ? "Keine Einträge in der Aktions-Bestenliste."
            : "Keine Einträge in der allgemeinen Bestenliste.")
        : "Kein Eintrag passt zu deiner Suche.";
      adminVerifyListEl.appendChild(empty);
      return;
    }

    filtered.forEach((row, idx) => {
      const item = document.createElement("label");
      item.className = "admin-verify-row";

      const left = document.createElement("div");
      left.className = "lb-left";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "admin-row-check";
      cb.checked = adminSelectedIds.has(row.player_id);
      cb.addEventListener("change", (e) => {
        e.stopPropagation();
        if (cb.checked) adminSelectedIds.add(row.player_id);
        else adminSelectedIds.delete(row.player_id);
        updateAdminSelectionUI();
      });

      const rankSpan = document.createElement("span");
      rankSpan.className = "lb-rank";
      rankSpan.textContent = `${idx + 1}.`;

      const nameSpan = document.createElement("span");
      nameSpan.className = "lb-name";
      nameSpan.textContent = row.username || "Spieler";

      const codeChip = document.createElement("span");
      codeChip.className = "admin-code-chip";
      codeChip.textContent = `#${row.control_id || "----"}`;

      left.appendChild(cb);
      left.appendChild(rankSpan);
      left.appendChild(nameSpan);
      left.appendChild(codeChip);

      const right = document.createElement("div");
      right.className = "lb-right";

      const scoreSpan = document.createElement("span");
      scoreSpan.className = "lb-score";
      scoreSpan.textContent = `${formatMeters(row.best_meters || 0)} m`;

      const euroSpan = document.createElement("span");
      euroSpan.className = "lb-euro";
      euroSpan.textContent = formatEuro(row.best_cents || 0);

      right.appendChild(scoreSpan);
      right.appendChild(euroSpan);

      item.appendChild(left);
      item.appendChild(right);
      adminVerifyListEl.appendChild(item);
    });
  }

  function populateAdminFields(campaignObj) {
    if (!campaignObj) return;
    adminCampaignEnabled.checked = Boolean(campaignObj.is_active);
    adminCampaignTitle.value = campaignObj.title || "LP-SWIM Aktions-Challenge";
    adminTargetMeters.value = String(campaignObj.target_meters || 10000);
    adminDiscountPercent.value = String(campaignObj.discount_percent ?? 10);
    adminActionText.value = campaignObj.action_text || DEFAULT_ACTION_TEXT;
    adminBookingUrl.value = campaignObj.booking_url || "https://calendly.com/lp-swim";
  }

  async function loadAdminDashboard(passwordToUse) {
    if (!sb || !navigator.onLine) {
      showToast("Für das Admin-Steuerpult ist Internet erforderlich.");
      return false;
    }

    const { data, error } = await sb.rpc("admin_get_dashboard", {
      p_password: passwordToUse
    });

    if (error) {
      SFX.slam();
      showToast("Admin-RPC noch nicht eingerichtet (SQL folgt in Schritt 5).");
      return false;
    }

    if (!data || !data.ok) {
      SFX.slam();
      showToast("Falsches Admin-Passwort.");
      return false;
    }

    adminPassword = passwordToUse;
    adminPasswordInput.value = "";
    adminSelectedIds.clear();
    setHidden(adminAuthView, true);
    setHidden(adminDashboardView, false);

    if (data.campaign) populateAdminFields(data.campaign);
    adminGeneralRows = Array.isArray(data.general_players) ? data.general_players : [];
    adminEventRows = Array.isArray(data.event_players) ? data.event_players : [];
    renderAdminVerifyList();
    return true;
  }

  function lockAdminSession() {
    adminPassword = null;
    adminGeneralRows = [];
    adminEventRows = [];
    adminSelectedIds.clear();
    adminPasswordInput.value = "";
    setHidden(adminDashboardView, true);
    setHidden(adminAuthView, false);
  }

  async function handleAdminSaveCampaign() {
    if (!adminPassword || !sb || !navigator.onLine) {
      SFX.slam();
      showToast("Keine Internetverbindung oder Admin-Sitzung abgelaufen.");
      return;
    }
    initAudio();
    adminSaveCampaignBtn.disabled = true;
    adminSaveCampaignBtn.textContent = "Speichere...";

    try {
      const payload = {
        p_password: adminPassword,
        p_is_active: Boolean(adminCampaignEnabled.checked),
        p_title: (adminCampaignTitle.value || "").trim().slice(0, 60) || "LP-SWIM Aktions-Challenge",
        p_target_meters: Math.max(500, parseInt(adminTargetMeters.value, 10) || 10000),
        p_discount_percent: Math.max(0, Math.min(100, parseInt(adminDiscountPercent.value, 10) || 0)),
        p_action_text: (adminActionText.value || "").trim().slice(0, 400) || DEFAULT_ACTION_TEXT,
        p_booking_url: (adminBookingUrl.value || "").trim() || "https://calendly.com/lp-swim"
      };

      const { data, error } = await sb.rpc("admin_update_campaign", payload);
      if (error || !data || !data.ok) {
        SFX.slam();
        showToast("Speichern fehlgeschlagen – bitte erneut prüfen.");
        return;
      }

      SFX.newZone();
      await loadActiveCampaignFromCloud();
      await loadCloudLeaderboard();
      if (data.campaign) populateAdminFields(data.campaign);
      showToast("Aktionseinstellungen live aktualisiert!");
    } catch (_) {
      SFX.slam();
      showToast("Verbindungsfehler beim Speichern.");
    } finally {
      adminSaveCampaignBtn.disabled = false;
      adminSaveCampaignBtn.textContent = "Aktionseinstellungen speichern";
    }
  }

  async function handleAdminDeleteSelected() {
    if (!adminPassword || !sb || !navigator.onLine) {
      SFX.slam();
      showToast("Keine Internetverbindung oder Admin-Sitzung abgelaufen.");
      return;
    }
    const ids = Array.from(adminSelectedIds);
    if (ids.length === 0) return;

    const boardLabel = adminActiveList === "event" ? "Aktions-Bestenliste" : "Allgemeinen Bestenliste";
    const confirmed = window.confirm(
      `${ids.length} ausgewählte(n) Spieler wirklich komplett aus der ${boardLabel} entfernen?\n\nNamen, Kontroll-IDs, Freunde und lokale Statistiken bleiben unberührt.`
    );
    if (!confirmed) return;

    initAudio();
    adminDeleteSelectedBtn.disabled = true;

    try {
      const { data, error } = await sb.rpc("admin_delete_leaderboard_entries", {
        p_password: adminPassword,
        p_board: adminActiveList,
        p_player_ids: ids
      });

      if (error || !data || !data.ok) {
        SFX.slam();
        showToast("Löschen fehlgeschlagen.");
        return;
      }

      SFX.milestone();
      adminSelectedIds.clear();
      await loadCloudLeaderboard();
      await loadAdminDashboard(adminPassword);
      showToast(`${data.deleted_count || ids.length} Eintrag/Einträge aus der ${boardLabel} entfernt.`);
    } catch (_) {
      SFX.slam();
      showToast("Verbindungsfehler beim Löschen.");
    } finally {
      updateAdminSelectionUI();
    }
  }

  async function handleAdminResetLeaderboard(board) {
    if (!adminPassword || !sb || !navigator.onLine) {
      SFX.slam();
      showToast("Keine Internetverbindung oder Admin-Sitzung abgelaufen.");
      return;
    }
    initAudio();

    const isEvent = board === "event";
    const boardLabel = isEvent ? "Aktions-Bestenliste" : "Allgemeine Bestenliste";
    const confirmed = window.confirm(
      `Wirklich die komplette ${boardLabel} leeren?\n\nAlle Einträge werden sauber aus dieser Liste entfernt (keine 0-Meter-Reste). Die andere Liste, Spielernamen, Freunde, Kontroll-IDs und lokale Statistiken bleiben erhalten.`
    );
    if (!confirmed) return;

    const btn = isEvent ? adminResetEventBtn : adminResetGeneralBtn;
    const origLabel = btn ? btn.textContent : "";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Leere Liste...";
    }

    try {
      const { data, error } = await sb.rpc("admin_reset_leaderboard", {
        p_password: adminPassword,
        p_board: board
      });

      if (error || !data || !data.ok) {
        SFX.slam();
        showToast("Zurücksetzen fehlgeschlagen.");
        return;
      }

      SFX.milestone();
      await loadCloudLeaderboard();
      await loadAdminDashboard(adminPassword);
      showToast(`${boardLabel} komplett geleert!`);
    } catch (_) {
      SFX.slam();
      showToast("Verbindungsfehler beim Zurücksetzen.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    }
  }

  // ==========================================
  // 4. AUDIO ENGINE: DYNAMISCHE SPIELMUSIK + SFX
  // ==========================================
  let audioCtx = null;
  let musicCompressor = null;
  let sfxCompressor = null;
  let musicGain = null;
  let musicFilter = null;
  let sfxGain = null;
  let musicStep = 0;
  let musicInterval = null;
  let isAppInBackground = false;

  const CHORD_BASS = [110.0, 87.31, 130.81, 98.0];
  const CHORD_ARPS = [
    [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 440.0, 329.63],
    [174.61, 220.0, 261.63, 349.23, 261.63, 220.0, 329.63, 261.63],
    [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 493.88, 392.0],
    [196.0, 246.94, 293.66, 392.0, 293.66, 246.94, 440.0, 293.66]
  ];

  function getMusicVol() {
    return typeof saveData.musicVolume === "number" ? saveData.musicVolume : 50;
  }

  function getSfxVol() {
    return typeof saveData.sfxVolume === "number" ? saveData.sfxVolume : 50;
  }

  function createLimiter(ctxAudio) {
    const comp = ctxAudio.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 10;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;
    comp.connect(ctxAudio.destination);
    return comp;
  }

  function initAudio() {
    try {
      isAppInBackground = false;
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        audioCtx = new AudioContextClass();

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
        audioCtx.resume().then(() => {
          updateMusicVolume();
          updateSfxVolume();
        }).catch(() => {});
      } else {
        updateMusicVolume();
        updateSfxVolume();
      }
    } catch (_) {}
  }

  function isMusicAllowedNow() {
    return Boolean(
      audioCtx &&
      audioCtx.state === "running" &&
      gameState === STATE.PLAYING &&
      getMusicVol() > 0 &&
      !isPortraitBlocked &&
      !waitingForReadyStart &&
      !anyModalOpen() &&
      !document.hidden &&
      !isAppInBackground
    );
  }

  function updateMusicVolume() {
    try {
      if (!audioCtx || !musicGain || !musicFilter) return;
      const now = audioCtx.currentTime;
      if (!isMusicAllowedNow()) {
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setTargetAtTime(0, now, 0.03);
        return;
      }
      const ratio = Math.max(0, Math.min(1, getMusicVol() / 100));
      const targetVol = ratio * 3.2;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(targetVol, now, 0.08);
      musicFilter.frequency.setTargetAtTime(3000, now, 0.18);
    } catch (_) {}
  }

  function updateSfxVolume() {
    try {
      if (!audioCtx || !sfxGain || isAppInBackground || document.hidden) return;
      const ratio = Math.max(0, Math.min(1, getSfxVol() / 100));
      sfxGain.gain.setTargetAtTime(ratio * 0.78, audioCtx.currentTime, 0.04);
    } catch (_) {}
  }

  function pauseAudioForBackground() {
    isAppInBackground = true;
    player.holdingJump = false;
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      if (musicGain) {
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setValueAtTime(0, now);
      }
      if (sfxGain) {
        sfxGain.gain.cancelScheduledValues(now);
        sfxGain.gain.setValueAtTime(0, now);
      }
      if (audioCtx.state === "running") {
        audioCtx.suspend().catch(() => {});
      }
    } catch (_) {}
  }

  function resumeAudioFromBackground() {
    if (document.hidden) return;
    isAppInBackground = false;
    if (!audioCtx) return;
    try {
      const restoreGains = () => {
        if (isAppInBackground || document.hidden) return;
        updateMusicVolume();
        updateSfxVolume();
      };
      if (audioCtx.state === "suspended") {
        audioCtx.resume().then(restoreGains).catch(() => {});
      } else {
        restoreGains();
      }
    } catch (_) {}
  }

  function playMusicNote(freq, type, duration, vol, delay = 0) {
    if (!isMusicAllowedNow()) return;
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
    if (!isMusicAllowedNow()) return;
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
      if (!isMusicAllowedNow()) return;

      const chordIdx = Math.floor(musicStep / 8) % 4;
      const stepInChord = musicStep % 8;
      const inSpace = meters >= 8000;
      const inHarbor = meters >= 4000 && meters < 6000;

      if (stepInChord === 0 || stepInChord === 4) {
        const bassFreq = CHORD_BASS[chordIdx];
        playMusicNote(bassFreq, inHarbor ? "sawtooth" : "triangle", 0.42, 0.36);
        if (gameState === STATE.PLAYING) playSoftKick();
      }

      const arpFreq = CHORD_ARPS[chordIdx][stepInChord] * (inSpace ? 2 : 1);
      const arpWave = inSpace ? "sine" : inHarbor ? "triangle" : "sine";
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
    if (getSfxVol() <= 0 || !audioCtx || !sfxGain || document.hidden || isAppInBackground) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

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
    jump() {
      playTone({ freq: 260, endFreq: 590, type: "sine", duration: 0.11, volume: 0.13 });
      haptic(8);
    },
    land() {
      playTone({ freq: 130, endFreq: 56, type: "triangle", duration: 0.07, volume: 0.1 });
    },
    slam() {
      playTone({ freq: 400, endFreq: 90, type: "sawtooth", duration: 0.1, volume: 0.09 });
      haptic(10);
    },
    airWhoosh(biomeId = "pool") {
      if (biomeId === "harbor" || biomeId === "stratosphere") {
        playTone({ freq: 230, endFreq: 110, type: "sawtooth", duration: 0.22, volume: 0.055 });
      } else if (biomeId === "space") {
        playTone({ freq: 165, endFreq: 70, type: "triangle", duration: 0.26, volume: 0.075 });
      } else if (biomeId === "coast") {
        playTone({ freq: 720, endFreq: 540, type: "sine", duration: 0.14, volume: 0.055 });
      } else {
        playTone({ freq: 340, endFreq: 210, type: "sine", duration: 0.16, volume: 0.06 });
      }
    },
    coin(streak, isDouble = false) {
      const f = PENTATONIC[streak % PENTATONIC.length];
      playTone({ freq: f, endFreq: f * 1.14, type: "sine", duration: 0.14, volume: 0.13 });
      if (isDouble) {
        playTone({ freq: f * 1.5, endFreq: f * 1.7, type: "triangle", duration: 0.13, volume: 0.1, delay: 0.04 });
      }
      haptic(5);
    },
    overtake() {
      [659.25, 880, 1174.66].forEach((f, i) => {
        playTone({ freq: f, type: "triangle", duration: 0.2, volume: 0.13, delay: i * 0.055 });
      });
      haptic(14);
    },
    powerup() {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        playTone({ freq: f, type: "triangle", duration: 0.18, volume: 0.14, delay: i * 0.045 });
      });
      haptic(18);
    },
    bubblePowerup() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        playTone({ freq: f, endFreq: f * 1.08, type: "sine", duration: 0.18, volume: 0.13, delay: i * 0.04 });
      });
      haptic(20);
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
        playTone({ freq: f, type: "triangle", duration: 0.25, volume: 0.14, delay: i * 0.06 });
      });
      haptic(16);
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
  // 5. WELTEN-REISE (6 ETAPPEN-THEMEN, JE 2000m)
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

  const BIOMES = [
    {
      id: "pool", name: "Freibad & Beckenrand", weather: "clear",
      mtn1: [84, 162, 198], mtn2: [52, 132, 166], mtnJagged: 0.72,
      roadTop: [148, 212, 232], roadBody: [42, 74, 104], subGround: [16, 48, 76],
      laneColor: "rgba(224, 242, 254, 0.78)", starFloor: 0.0, spaceFactor: 0.0
    },
    {
      id: "coast", name: "Küstenstraße & Strand", weather: "rain",
      mtn1: [34, 58, 86], mtn2: [20, 38, 62], mtnJagged: 0.62,
      roadTop: [62, 76, 94], roadBody: [26, 34, 48], subGround: [12, 34, 56],
      laneColor: "rgba(255, 255, 255, 0.62)", starFloor: 0.0, spaceFactor: 0.0
    },
    {
      id: "harbor", name: "Hafen & Skyline-Brücke", weather: "clear",
      mtn1: [42, 52, 78], mtn2: [26, 34, 56], mtnJagged: 0.42,
      roadTop: [58, 64, 78], roadBody: [28, 32, 42], subGround: [16, 20, 30],
      laneColor: "rgba(255, 255, 255, 0.72)", starFloor: 0.0, spaceFactor: 0.0
    },
    {
      id: "mountains", name: "Bergsee & Hochgebirge", weather: "snow",
      mtn1: [86, 112, 146], mtn2: [56, 76, 106], mtnJagged: 1.55,
      roadTop: [74, 84, 102], roadBody: [38, 44, 56], subGround: [22, 30, 44],
      laneColor: "rgba(255, 224, 130, 0.72)", starFloor: 0.12, spaceFactor: 0.0
    },
    {
      id: "stratosphere", name: "Stratosphäre", weather: "aurora",
      mtn1: [32, 46, 86], mtn2: [20, 30, 62], mtnJagged: 0.65,
      roadTop: [62, 78, 126], roadBody: [30, 40, 74], subGround: [14, 20, 44],
      laneColor: "rgba(45, 212, 191, 0.75)", starFloor: 0.72, spaceFactor: 0.45
    },
    {
      id: "space", name: "Horizont & Kosmos", weather: "cosmos",
      mtn1: [12, 16, 34], mtn2: [6, 10, 22], mtnJagged: 0.4,
      roadTop: [56, 84, 152], roadBody: [18, 26, 58], subGround: [4, 7, 20],
      laneColor: "rgba(125, 211, 252, 0.88)", starFloor: 1.0, spaceFactor: 1.0
    }
  ];

  // Biom-gekoppelte Licht- & Tageszeit-Dramaturgie (in Metern)
  const SKY_TIMELINE = [
    { m: 0,     skyTop: [36, 138, 232], skyBot: [164, 224, 255], sunY: 0.20, sunAlpha: 1.00, stars: 0.00, night: 0.00 },
    { m: 1500,  skyTop: [42, 132, 224], skyBot: [162, 218, 252], sunY: 0.26, sunAlpha: 1.00, stars: 0.00, night: 0.00 },
    { m: 1800,  skyTop: [62, 92, 168],  skyBot: [244, 152, 104], sunY: 0.62, sunAlpha: 0.90, stars: 0.06, night: 0.22 },
    { m: 1980,  skyTop: [30, 38, 82],   skyBot: [168, 84, 76],   sunY: 0.98, sunAlpha: 0.35, stars: 0.22, night: 0.68 },
    { m: 2120,  skyTop: [11, 20, 42],   skyBot: [26, 46, 78],    sunY: 1.26, sunAlpha: 0.00, stars: 0.42, night: 1.00 },
    { m: 3720,  skyTop: [12, 21, 44],   skyBot: [28, 48, 80],    sunY: 1.26, sunAlpha: 0.00, stars: 0.42, night: 1.00 },
    { m: 4050,  skyTop: [16, 24, 54],   skyBot: [42, 54, 92],    sunY: 1.26, sunAlpha: 0.00, stars: 0.56, night: 0.92 },
    { m: 5620,  skyTop: [20, 30, 62],   skyBot: [48, 62, 102],   sunY: 1.22, sunAlpha: 0.00, stars: 0.48, night: 0.85 },
    { m: 6040,  skyTop: [40, 68, 110],  skyBot: [106, 140, 180], sunY: 0.36, sunAlpha: 0.42, stars: 0.14, night: 0.18 },
    { m: 7580,  skyTop: [36, 62, 104],  skyBot: [98, 132, 174],  sunY: 0.46, sunAlpha: 0.34, stars: 0.18, night: 0.26 },
    { m: 8040,  skyTop: [10, 18, 48],   skyBot: [26, 46, 94],    sunY: 1.24, sunAlpha: 0.00, stars: 0.78, night: 1.00 },
    { m: 9580,  skyTop: [6, 12, 34],    skyBot: [18, 34, 74],    sunY: 1.32, sunAlpha: 0.00, stars: 0.90, night: 1.00 },
    { m: 10040, skyTop: [2, 4, 14],     skyBot: [8, 15, 36],     sunY: 1.40, sunAlpha: 0.00, stars: 1.00, night: 1.00 }
  ];

  function getEnvironment(distMeters) {
    const rawIdx = Math.floor(distMeters / BIOME_LENGTH);
    const biomeIdx = Math.min(rawIdx, BIOMES.length - 1);
    const nextBiomeIdx = Math.min(rawIdx + 1, BIOMES.length - 1);
    const biomeProgress = (distMeters % BIOME_LENGTH) / BIOME_LENGTH;

    // Knackiger, weicher 400-m-Übergang (80 % bis 100 % eines Bioms)
    const blend = biomeIdx === nextBiomeIdx ? 0 : smoothstep(0.80, 1.0, biomeProgress);
    const b1 = BIOMES[biomeIdx];
    const b2 = BIOMES[nextBiomeIdx];

    const lastStage = SKY_TIMELINE[SKY_TIMELINE.length - 1];
    const clampedM = Math.max(0, Math.min(lastStage.m, distMeters));
    let s1 = SKY_TIMELINE[0];
    let s2 = lastStage;
    for (let i = 0; i < SKY_TIMELINE.length - 1; i++) {
      if (clampedM >= SKY_TIMELINE[i].m && clampedM <= SKY_TIMELINE[i + 1].m) {
        s1 = SKY_TIMELINE[i];
        s2 = SKY_TIMELINE[i + 1];
        break;
      }
    }
    const rawT = (clampedM - s1.m) / ((s2.m - s1.m) || 1);
    const t = rawT * rawT * (3 - 2 * rawT);

    const skyTop = lerpRGB(s1.skyTop, s2.skyTop, t);
    const skyBot = lerpRGB(s1.skyBot, s2.skyBot, t);

    let weatherIntensity = 0;
    if (b1.weather === "rain" || b1.weather === "snow") {
      const fadeIn = smoothstep(0.05, 0.18, biomeProgress);
      const fadeOut = 1 - smoothstep(0.78, 0.94, biomeProgress);
      const wave = 0.78 + 0.22 * Math.sin(biomeProgress * Math.PI * 2.5);
      weatherIntensity = fadeIn * fadeOut * wave;
    }

    const mtn1 = lerpRGB(b1.mtn1, b2.mtn1, blend);
    const mtn2 = lerpRGB(b1.mtn2, b2.mtn2, blend);
    const mtnJagged = lerp(b1.mtnJagged, b2.mtnJagged, blend);
    const roadTop = lerpRGB(b1.roadTop, b2.roadTop, blend);
    const roadBody = lerpRGB(b1.roadBody, b2.roadBody, blend);
    const subGround = lerpRGB(b1.subGround, b2.subGround, blend);

    const spaceFactor = lerp(b1.spaceFactor, b2.spaceFactor, blend);
    const starFloor = lerp(b1.starFloor, b2.starFloor, blend);
    const baseStars = lerp(s1.stars, s2.stars, t);
    const rainStarDim = b1.weather === "rain" ? (1 - weatherIntensity * 0.78) : 1;
    const starsVisible = Math.max(starFloor, baseStars * rainStarDim);

    const nightFactor = lerp(s1.night, s2.night, t);
    const sunY = lerp(s1.sunY, s2.sunY, t);
    const sunAlpha = lerp(s1.sunAlpha, s2.sunAlpha, t) * Math.max(0, 1 - spaceFactor * 1.45);

    // Leuchtturm schaltet sich erst ein, wenn die Sonne komplett unter dem Horizont und es dunkel ist
    const lighthouseBeam = smoothstep(0.90, 1.0, nightFactor) * (1 - smoothstep(0.01, 0.08, sunAlpha));

    const snowCapAlpha =
      (b1.id === "mountains" ? (1 - blend) : 0) +
      (b2.id === "mountains" ? blend : 0);

    const auroraAlpha =
      (b1.id === "stratosphere" ? (1 - blend) : 0) +
      (b2.id === "stratosphere" ? blend : 0);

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
      nightFactor,
      lighthouseBeam,
      snowCapAlpha,
      auroraAlpha,
      mtnJagged,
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
  // 6. SPIELZUSTAND, QUERFORMAT & PHYSIK
  // ==========================================
  let width = 0;
  let height = 0;
  let viewWidth = 0;
  let viewHeight = 0;
  let worldScale = 1;
  let dpr = 1;
  let groundY = 0;
  let isPortraitBlocked = false;
  let cachedTopBarLeft = 0;

  function updateTopBarBounds() {
    if (!topBarEl) return;
    const rect = topBarEl.getBoundingClientRect();
    cachedTopBarLeft = rect && rect.width > 0 ? rect.left : 0;
  }

  const STATE = { START: 0, PLAYING: 1, GAMEOVER: 2 };
  let gameState = STATE.START;
  let gameOverLockUntil = 0;

  let meters = 0;
  let securedCents = 0;
  let stageCents = 0;
  let coinStreak = 0;
  let obstaclesCleared = 0;
  let milestonesReached = 0;
  let nextMilestone = STAGE_STEP_METERS;
  let lastBiomeIndex = 0;
  let maxSpeedAnnounced = false;
  let hudPulse = 0;

  const powerState = {
    turboTimer: 0,
    turboMax: 6.0,
    magnetTimer: 0,
    magnetMax: 8.5,
    bubbleTimer: 0,
    bubbleMax: 7.5,
    hasShield: false,
    graceTimer: 0
  };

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
    scaleX: 1,
    scaleY: 1,
    ribbonPoints: []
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
  let poolLifeguardShown = 0;
  let poolObstaclesSpawned = 0;
  let poolFirstSignAt = 5;
  let poolObstaclesUntilSecondSign = 0;
  let coins = [];
  let powerups = [];
  let nextPowerupMeters = 320;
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
  const canUseFullscreenAPI = Boolean(
    document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
  );

  let pendingPlayAfterRotate = false;
  let waitingForReadyStart = false;
  let readyMode = "start";
  let iosToolbarHintSeen = false;

  if (fullscreenBtn && (!canUseFullscreenAPI || isIOSDevice)) {
    setHidden(fullscreenBtn, true);
  }
  if (iosPwaTip && isIOSDevice) {
    setHidden(iosPwaTip, false);
  }

  function isCoarseMobile() {
    return Boolean(
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      (navigator.maxTouchPoints > 0 && Math.min(window.screen.width, window.screen.height) <= 960)
    );
  }

  function isMobilePortrait() {
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    return Boolean(isCoarseMobile() && vh > vw && Math.min(vw, vh) <= 960);
  }

  function isNativeFullscreenNow() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function isIOSFullscreenNow() {
    if (!isIOSDevice) return true;
    const vv = window.visualViewport;
    const vw = Math.round(vv ? vv.width : window.innerWidth);
    const vh = Math.round(vv ? vv.height : window.innerHeight);
    const shortEdge = Math.min(window.screen.width || 0, window.screen.height || 0);
    const longEdge = Math.max(window.screen.width || 0, window.screen.height || 0);
    if (!shortEdge) return true;
    if (!isIPhone && longEdge > 0 && vw < longEdge - 120) return true;
    const tolerance = isIPhone ? 32 : 44;
    return vh >= shortEdge - tolerance;
  }

  function hideReadyPrompt() {
    waitingForReadyStart = false;
    setHidden(readyPrompt, true);
  }

  function updateReadyPromptUI() {
    if (!readyPrompt || !waitingForReadyStart) return;
    const isResume = readyMode === "resume";

    if (isIOSDevice) {
      const fsActive = isIOSFullscreenNow();
      if (readyBadge) readyBadge.textContent = fsActive ? "VOLLBILD AKTIV · iOS" : "QUERFORMAT BEREIT · SAFARI";
      if (readyTitle) readyTitle.textContent = isResume ? "Bereit weiterzuspielen?" : "Bereit zum Start!";
      if (readySub) {
        readySub.textContent = fsActive
          ? "Die Safari-Leiste ist ausgeblendet – du hast volle Sicht."
          : "Für volles Bild ohne Suchleiste kurz die Safari-Leiste ausblenden oder direkt starten.";
      }
      if (readyIosGuide) {
        setHidden(readyIosGuide, false);
        readyIosGuide.classList.toggle("is-fullscreen", fsActive);
      }
      if (readyIosStatus) {
        readyIosStatus.textContent = fsActive
          ? "✓ Safari-Leiste ausgeblendet – perfektes Vollbild aktiv"
          : "Tipp: So verschwindet die Safari-Suchleiste";
      }
      if (readyStartBtn) {
        readyStartBtn.textContent = isResume ? "WEITERSPIELEN" : "JETZT STARTEN";
      }
    } else {
      const fsActive = isNativeFullscreenNow();
      if (readyBadge) readyBadge.textContent = fsActive ? "VOLLBILD AKTIV" : "QUERFORMAT BEREIT";
      if (readyTitle) readyTitle.textContent = isResume ? "Bereit weiterzuspielen?" : "Alles bereit!";
      if (readySub) {
        readySub.textContent = fsActive
          ? "Kurz tippen für flache Sprünge, gedrückt halten für hohe."
          : "Tippe unten auf Start – HORIZON wechselt ruhig ins Vollbild und legt dann los.";
      }
      if (readyIosGuide) setHidden(readyIosGuide, true);
      if (readyStartBtn) {
        if (isResume) readyStartBtn.textContent = fsActive ? "WEITERSPIELEN" : "VOLLBILD & WEITER";
        else readyStartBtn.textContent = fsActive ? "JETZT STARTEN" : "IM VOLLBILD STARTEN";
      }
    }
  }

  function showReadyPrompt(mode = "start") {
    readyMode = mode;
    waitingForReadyStart = true;
    updateReadyPromptUI();
    setHidden(readyPrompt, false);
    updateMusicVolume();
  }

  function applyViewportLayout() {
    const vv = window.visualViewport;
    const vw = Math.round(vv ? vv.width : window.innerWidth);
    const vh = Math.round(vv ? vv.height : window.innerHeight);

    const mobilePortrait = isMobilePortrait();
    const wasBlocked = isPortraitBlocked;
    isPortraitBlocked = Boolean(mobilePortrait && (gameState === STATE.PLAYING || pendingPlayAfterRotate || waitingForReadyStart));
    setHidden(rotatePrompt, !isPortraitBlocked);

    if (isPortraitBlocked) {
      if (waitingForReadyStart) {
        if (readyMode === "start") pendingPlayAfterRotate = true;
        hideReadyPrompt();
      }
      player.holdingJump = false;
    }

    if (waitingForReadyStart && !mobilePortrait) {
      updateReadyPromptUI();
    }

    updateMusicVolume();
    readSafeInsets();

    const maxDpr = isCoarseMobile() ? 1.75 : 2;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    viewWidth = vw;
    viewHeight = vh;
    worldScale = vw < 1120 ? Math.max(0.76, vw / 1120) : 1;
    width = Math.ceil(vw / worldScale);
    height = Math.ceil(vh / worldScale);
    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    ctx.setTransform(dpr * worldScale, 0, 0, dpr * worldScale, 0, 0);
    updateTopBarBounds();

    groundY = Math.round(height * 0.78);
    const leftSafeWorld = safeInsets.left / worldScale;
    player.x = Math.max(76 + leftSafeWorld, Math.min(195 + leftSafeWorld, width * 0.16));

    if (player.grounded || gameState === STATE.START) {
      player.y = groundY;
    }

    if (stars.length === 0) {
      const palette = ["#ffffff", "#ffffff", "#e0f2fe", "#bae6fd", "#fef3c7"];
      for (let i = 0; i < 165; i++) {
        const tier = i < 95 ? 0 : i < 145 ? 1 : 2;
        stars.push({
          x: Math.random(),
          y: Math.random() * (tier === 0 ? 0.84 : 0.72),
          r: tier === 0 ? 0.45 + Math.random() * 0.7 : tier === 1 ? 1.0 + Math.random() * 0.85 : 1.7 + Math.random() * 0.9,
          tier,
          parallax: tier === 0 ? 0.008 : tier === 1 ? 0.018 : 0.032,
          color: palette[Math.floor(Math.random() * palette.length)],
          twinkle: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.0018 + Math.random() * 0.0028,
          sparkle: tier === 2 && Math.random() < 0.65
        });
      }
    }

    if (!mobilePortrait && pendingPlayAfterRotate) {
      pendingPlayAfterRotate = false;
      showReadyPrompt("start");
    } else if (!mobilePortrait && wasBlocked && gameState === STATE.PLAYING) {
      showReadyPrompt("resume");
    }
  }

  function resize() {
    applyViewportLayout();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => {
    setTimeout(resize, 180);
  });
  document.addEventListener("fullscreenchange", () => setTimeout(resize, 60));
  document.addEventListener("webkitfullscreenchange", () => setTimeout(resize, 60));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resize);
  }
  resize();

  function initRibbon() {
    player.ribbonPoints = [];
    for (let i = 0; i < 8; i++) {
      player.ribbonPoints.push({ x: player.x - i * 6, y: player.y - 36 });
    }
  }
  initRibbon();

  function requestNativeFullscreen(lockLandscape = false) {
    if (!canUseFullscreenAPI || isIOSDevice) return;
    const el = document.documentElement;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);

    const tryLock = () => {
      if (lockLandscape && screen.orientation && typeof screen.orientation.lock === "function") {
        screen.orientation.lock("landscape").catch(() => {});
      }
    };

    if (isFs) {
      tryLock();
      return;
    }

    try {
      if (el.requestFullscreen) {
        const p = el.requestFullscreen({ navigationUI: "hide" });
        if (p && typeof p.then === "function") {
          p.then(tryLock).catch(() => {
            const p2 = el.requestFullscreen();
            if (p2 && typeof p2.then === "function") p2.then(tryLock).catch(() => {});
          });
        }
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
        tryLock();
      }
    } catch (_) {}
  }

  async function toggleFullscreen() {
    initAudio();
    SFX.uiClick();
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    try {
      if (isFs) {
        unlockOrientationOnly();
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        requestNativeFullscreen(isCoarseMobile() && gameState === STATE.PLAYING);
      }
    } catch (_) {
      showToast("Vollbild wird von diesem Browser gerade blockiert.");
    }
  }

  function resetGame(fromReadyButton = false) {
    if (isMobilePortrait()) {
      pendingPlayAfterRotate = true;
      applyViewportLayout();
      return;
    }
    if (!fromReadyButton && isCoarseMobile()) {
      const needsIOSHint = isIOSDevice && !isIOSFullscreenNow() && !iosToolbarHintSeen;
      const needsAndroidFs = !isIOSDevice && canUseFullscreenAPI && !isNativeFullscreenNow();
      if (needsIOSHint || needsAndroidFs) {
        showReadyPrompt("start");
        return;
      }
    }

    pendingPlayAfterRotate = false;
    hideReadyPrompt();
    stopSpectating(true);
    applyViewportLayout();
    if (activeChallenge) activeChallenge.beatenThisRun = false;

    runIsOnline = Boolean(navigator.onLine && sb && cloudConnected && !isDefaultName(saveData.playerName));
    runStartedAtMs = Date.now();

    gameState = STATE.PLAYING;
    document.body.classList.add("is-playing");
    updateTopBarBounds();
    setHidden(overlay, true);
    setHidden(rewardModal, true);
    setHidden(leaderboardModal, true);
    setHidden(settingsModal, true);
    setHidden(friendsModal, true);
    setHidden(adminModal, true);

    if (runIsOnline) {
      startHostBroadcastChannel();
      updateOnlinePresence(true);
      startCloudRunSession();
    } else {
      currentRunSession = {
        id: null,
        startedAtMs: runStartedAtMs,
        campaignActiveAtStart: false,
        normalCoins: 0,
        doubleCoins: 0
      };
    }

    // Jeder Run beginnt frisch bei 0 m und 0,00 €
    meters = 0;
    securedCents = 0;
    stageCents = 0;
    coinStreak = 0;
    obstaclesCleared = 0;
    milestonesReached = 0;
    nextMilestone = STAGE_STEP_METERS;
    lastBiomeIndex = 0;
    maxSpeedAnnounced = false;
    hudPulse = 0;

    updatePiggyHUD(0, false);

    powerState.turboTimer = 0;
    powerState.magnetTimer = 0;
    powerState.bubbleTimer = 0;
    powerState.hasShield = false;
    powerState.graceTimer = 0;

    speed = BASE_SPEED;
    worldOffset = 0;
    obstacles = [];
    lastObstacleType = null;
    poolLifeguardShown = 0;
    poolObstaclesSpawned = 0;
    poolFirstSignAt = 4 + Math.floor(Math.random() * 3);
    poolObstaclesUntilSecondSign = 0;
    coins = [];
    powerups = [];
    nextPowerupMeters = 320;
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
    player.scaleX = 1;
    player.scaleY = 1;
    initRibbon();
    prepareRunRivals();
    musicStep = 0;
    initAudio();
    updateMusicVolume();
  }

  // ==========================================
  // 7. MODALS, STATISTIKEN, ZWEI BESTENLISTEN & BACKUP
  // ==========================================
  function getFormattedControlTag() {
    const displayName = !isDefaultName(saveData.playerName) ? saveData.playerName : "Spieler";
    return `${displayName} #${saveData.controlId}`;
  }

  function renderRewardModal() {
    const campaignActive = isCampaignCurrentlyActive();
    const displayCents = campaignActive ? saveData.eventBestCents : saveData.bestCents;
    const displayMeters = campaignActive ? saveData.eventBestMeters : saveData.bestMeters;

    rewardAmountEl.textContent = formatEuro(displayCents);
    rewardMetaEl.textContent = campaignActive
      ? `Dein bester Aktions-Lauf: ${formatMeters(displayMeters)} m · Ungedeckelt`
      : `Dein bester Online-Lauf: ${formatMeters(displayMeters)} m · Ungedeckelt`;

    if (lpBookingLink && activeCampaign.bookingUrl) {
      lpBookingLink.href = activeCampaign.bookingUrl;
    }

    setHidden(campaignCardEl, !campaignActive);
    setHidden(calendlyBoxEl, !campaignActive);
    setHidden(rewardInactiveBoxEl, campaignActive);

    if (campaignActive) {
      const unlocked = saveData.eventBestMeters >= activeCampaign.targetMeters;
      const remaining = Math.max(0, activeCampaign.targetMeters - saveData.eventBestMeters);
      campaignTitleEl.textContent = activeCampaign.title;

      if (activeCampaign.discountPercent > 0) {
        campaignPillEl.textContent = unlocked
          ? `${activeCampaign.discountPercent} % FREIGESCHALTET`
          : `${activeCampaign.discountPercent} % RABATT`;
      } else {
        campaignPillEl.textContent = unlocked ? "ZIEL ERREICHT" : "AKTIONSZEITRAUM";
      }
      campaignPillEl.classList.toggle("unlocked", unlocked);

      campaignDescEl.textContent = unlocked
        ? `Stark! Du hast ${formatMeters(activeCampaign.targetMeters)} m in einem Aktions-Lauf geknackt.`
        : `Erreiche ${formatMeters(activeCampaign.targetMeters)} m in einem Lauf (noch ${formatMeters(remaining)} m) oder sichere echte Cents im Sparschwein.`;

      campaignProgressEl.max = activeCampaign.targetMeters;
      campaignProgressEl.value = Math.min(activeCampaign.targetMeters, saveData.eventBestMeters);

      calendlyActionTextEl.textContent = isDefaultName(saveData.playerName)
        ? `${activeCampaign.actionText} (Tipp: Speichere zuerst deinen Spielernamen, damit dein Name in der Prüfliste eindeutig zugeordnet wird.)`
        : activeCampaign.actionText;

      calendlyIdCodeEl.textContent = getFormattedControlTag();
    }
  }

  function renderLeaderboard() {
    leaderboardListEl.replaceChildren();
    updateNetworkStatusUI();

    const campaignActive = isCampaignCurrentlyActive() && navigator.onLine && cloudConnected;
    if (!campaignActive) {
      activeLeaderboardTab = "general";
    }

    if (lbTabsEl) {
      setHidden(lbTabsEl, !campaignActive);
    }
    if (lbTabGeneralBtn) {
      lbTabGeneralBtn.classList.toggle("is-active", activeLeaderboardTab === "general");
    }
    if (lbTabEventBtn) {
      lbTabEventBtn.classList.toggle("is-active", activeLeaderboardTab === "event");
      lbTabEventBtn.textContent = activeCampaign.title ? `Aktion` : "Aktions-Liste";
    }
    if (lbModalSubEl) {
      lbModalSubEl.textContent = activeLeaderboardTab === "event"
        ? `Online-Aktionsliste (${activeCampaign.title}) – bester Lauf im Aktionszeitraum.`
        : "Online-Bestenliste – es zählt dein bester Lauf.";
    }

    if (!navigator.onLine || !cloudConnected) {
      if (lbCountEl) lbCountEl.textContent = "Offline";
      const empty = document.createElement("div");
      empty.className = "lb-empty";
      empty.textContent = "Offline-Modus aktiv – Bestenlisten sind nur mit Internetverbindung sichtbar. Offline-Läufe zählen ausschließlich für deine lokalen Statistiken in den Einstellungen.";
      leaderboardListEl.appendChild(empty);
      return;
    }

    const entries = getLeaderboardEntries(activeLeaderboardTab);

    if (lbCountEl) {
      lbCountEl.textContent = entries.length === 1 ? "1 Spieler" : `${entries.length} Spieler`;
    }

    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "lb-empty";
      empty.textContent = activeLeaderboardTab === "event"
        ? "Noch keine Einträge in der Aktions-Bestenliste. Starte jetzt den ersten Aktions-Lauf!"
        : "Noch keine Spieler in der Bestenliste. Gib im Startmenü deinen Namen ein und leg den ersten Lauf hin!";
      leaderboardListEl.appendChild(empty);
      return;
    }

    entries.forEach((entry, idx) => {
      const row = document.createElement("div");
      row.className = `lb-row${entry.isMe ? " me" : entry.isFriend ? " rival" : ""}`;

      const left = document.createElement("div");
      left.className = "lb-left";

      const rank = document.createElement("span");
      rank.className = "lb-rank";
      rank.textContent = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;

      const nameSpan = document.createElement("span");
      nameSpan.className = "lb-name";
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

      const right = document.createElement("div");
      right.className = "lb-right";

      const score = document.createElement("span");
      score.className = "lb-score";
      score.textContent = `${formatMeters(entry.meters)} m`;

      right.appendChild(score);

      const showEventPrices = activeLeaderboardTab === "event" && isCampaignCurrentlyActive();
      if (showEventPrices && (entry.cents || 0) > 0) {
        const euroSpan = document.createElement("span");
        euroSpan.className = "lb-euro";
        euroSpan.textContent = formatEuro(entry.cents);
        right.appendChild(euroSpan);
      }

      row.appendChild(left);
      row.appendChild(right);
      leaderboardListEl.appendChild(row);
    });
  }

  function renderFriendsModal() {
    if (!isCloudReady() || !cloudConnected) {
      friendsStatusSub.textContent = "Offline – Freunde & Live-View sind mit Internetverbindung verfügbar.";
    } else if (isDefaultName(saveData.playerName)) {
      friendsStatusSub.textContent = "Speichere zuerst deinen Spielernamen, damit dich Freunde finden können.";
    } else {
      friendsStatusSub.textContent = `Angemeldet als "${saveData.playerName}" · Freunde erscheinen automatisch auf deiner Strecke.`;
    }

    friendRequestsListEl.replaceChildren();
    setHidden(friendRequestsSection, pendingRequests.length === 0);

    pendingRequests.forEach((req) => {
      const row = document.createElement("div");
      row.className = "lb-row rival";

      const meta = document.createElement("div");
      meta.className = "friend-meta";

      const titleSpan = document.createElement("span");
      titleSpan.textContent = req.username;
      const subSpan = document.createElement("span");
      subSpan.className = "friend-subline";
      subSpan.textContent = `Rekord: ${formatMeters(req.best_meters || 0)} m`;

      meta.appendChild(titleSpan);
      meta.appendChild(subSpan);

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

    friendsListEl.replaceChildren();
    if (cloudFriends.length === 0) {
      const empty = document.createElement("div");
      empty.className = "friends-empty";
      empty.textContent = isCloudReady() && cloudConnected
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
      row.className = isPlaying ? "lb-row rival" : "lb-row";

      const meta = document.createElement("div");
      meta.className = "friend-meta";

      const nameEl = document.createElement("span");
      nameEl.textContent = f.username;

      const subline = document.createElement("span");
      subline.className = "friend-subline";

      const dot = document.createElement("span");
      dot.className = isPlaying ? "status-dot playing" : isOnline ? "status-dot online" : "status-dot";

      const statusText = document.createTextNode(
        isPlaying
          ? `Spielt gerade · ${formatMeters(pres.meters || 0)} m`
          : isOnline
            ? `Online · Rekord ${formatMeters(f.best_meters || 0)} m`
            : `Rekord: ${formatMeters(f.best_meters || 0)} m`
      );

      subline.appendChild(dot);
      subline.appendChild(statusText);
      meta.appendChild(nameEl);
      meta.appendChild(subline);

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

  function renderPersonalStats() {
    const s = saveData.stats || createDefaultStats();
    const avgMeters = s.totalRuns > 0 ? Math.round(s.totalMeters / s.totalRuns) : 0;
    const avgSec = s.totalRuns > 0 ? Math.round(s.totalPlaySeconds / s.totalRuns) : 0;

    if (myStatRunsEl) myStatRunsEl.textContent = formatMeters(s.totalRuns);
    if (myStatLongestEl) myStatLongestEl.textContent = `${formatMeters(s.longestMeters)} m`;
    if (myStatAvgMetersEl) myStatAvgMetersEl.textContent = `${formatMeters(avgMeters)} m`;
    if (myStatAvgTimeEl) myStatAvgTimeEl.textContent = formatDuration(avgSec);
    if (myStatTotalMetersEl) {
      myStatTotalMetersEl.textContent = s.totalMeters >= 10000
        ? `${(s.totalMeters / 1000).toFixed(1).replace(".", ",")} km`
        : `${formatMeters(s.totalMeters)} m`;
    }
    if (myStatCoinsEl) myStatCoinsEl.textContent = formatMeters(s.totalCoins);
    if (myStatObstaclesEl) myStatObstaclesEl.textContent = formatMeters(s.totalObstacles);
    if (myStatMilestonesEl) myStatMilestonesEl.textContent = formatMeters(s.totalMilestones);

    if (myStatStageEl) {
      myStatStageEl.textContent = s.lastFailBiome
        ? `Letzter Lauf beendet in: ${s.lastFailBiome} (${formatMeters(s.lastFailMeters)} m)`
        : "Noch kein abgeschlossener Lauf gespeichert.";
    }

    if (personalGoalInput && document.activeElement !== personalGoalInput) {
      personalGoalInput.value = s.personalGoalMeters > 0 ? String(s.personalGoalMeters) : "";
    }

    if (personalGoalStatusEl) {
      if (s.personalGoalMeters > 0) {
        if (s.longestMeters >= s.personalGoalMeters) {
          personalGoalStatusEl.textContent = `🎉 Ziel von ${formatMeters(s.personalGoalMeters)} m bereits erreicht!`;
        } else {
          const rest = s.personalGoalMeters - s.longestMeters;
          personalGoalStatusEl.textContent = `Noch ${formatMeters(rest)} m bis zu deinem Ziel (${formatMeters(s.personalGoalMeters)} m).`;
        }
      } else {
        personalGoalStatusEl.textContent = "Kein eigenes Ziel gesetzt.";
      }
    }
  }

  function syncNameInputs(valueToSet, skipEl = null) {
    const displayVal = isDefaultName(valueToSet) ? "" : valueToSet;
    if (startNameInput && skipEl !== startNameInput && document.activeElement !== startNameInput) {
      startNameInput.value = displayVal;
    }
    if (playerNameInput && skipEl !== playerNameInput && document.activeElement !== playerNameInput) {
      playerNameInput.value = displayVal;
    }
  }

  function syncSettingsUI() {
    const mVol = getMusicVol();
    const sVol = getSfxVol();

    musicVolumeSlider.value = String(mVol);
    musicVolLabel.textContent = mVol === 0 ? "Aus" : `${mVol}%`;

    sfxVolumeSlider.value = String(sVol);
    sfxVolLabel.textContent = sVol === 0 ? "Aus" : `${sVol}%`;

    syncNameInputs(saveData.playerName);
    renderPersonalStats();
    setHidden(backupCodeBox, true);
    updateMusicVolume();
    updateSfxVolume();
  }
  syncSettingsUI();

  let nameSaveSeq = 0;
  let nameFeedbackTimer = null;

  function flashSaveButtons(success) {
    const btns = [startSaveNameBtn, saveNameBtn].filter(Boolean);
    clearTimeout(nameFeedbackTimer);
    btns.forEach((btn) => {
      if (success) {
        btn.textContent = "Gespeichert ✓";
        btn.classList.add("saved");
      } else {
        btn.textContent = "Speichern";
        btn.classList.remove("saved");
      }
    });
    if (success) {
      nameFeedbackTimer = setTimeout(() => {
        btns.forEach((btn) => {
          btn.textContent = "Speichern";
          btn.classList.remove("saved");
        });
      }, 1400);
    }
  }

  async function savePlayerName(sourceInput, showFeedback = true) {
    const rawVal = sourceInput ? sourceInput.value : (startNameInput.value || playerNameInput.value);
    const clean = sanitizeName(rawVal);

    if (isDefaultName(clean)) {
      if (showFeedback) {
        SFX.slam();
        showToast("Bitte gib zuerst einen gültigen Spielernamen ein.");
        highlightNameRequired();
      }
      return false;
    }

    const previousName = saveData.playerName;
    const isUnchanged = clean === previousName;

    saveData.playerName = clean;
    if (startNameInput) startNameInput.value = clean;
    if (playerNameInput) playerNameInput.value = clean;
    persistSave();
    updateOnlinePresence(gameState === STATE.PLAYING && runIsOnline);
    if (!isHidden(rewardModal)) renderRewardModal();
    if (!isHidden(leaderboardModal)) renderLeaderboard();

    if (showFeedback) {
      SFX.coin(3);
      flashSaveButtons(true);
    }

    if (!sb || !navigator.onLine || !cloudConnected) {
      if (showFeedback) showToast(`Name lokal gespeichert: ${clean} (Abgleich sobald online)`);
      return true;
    }

    const mySeq = ++nameSaveSeq;
    const res = await syncProfileToCloud(clean);
    if (mySeq !== nameSaveSeq) return true;

    if (res && res.taken) {
      SFX.slam();
      flashSaveButtons(false);
      saveData.playerName = previousName;
      syncNameInputs(previousName);
      persistSave();
      showToast(`"${clean}" ist leider schon vergeben! Wähle einen anderen Namen.`);
      return false;
    }

    if (res && !res.ok && !res.offline) {
      if (showFeedback) showToast(`Name lokal gespeichert (${clean}) – Online-Abgleich folgt.`);
      return true;
    }

    persistSave();
    startPersonalRealtimeChannels();
    await Promise.all([loadCloudLeaderboard(), loadCloudSocial()]);
    updateOnlinePresence(gameState === STATE.PLAYING && runIsOnline);
    if (showFeedback && !isUnchanged) {
      showToast(`Spielername aktualisiert: ${clean}`);
    } else if (showFeedback) {
      showToast(`Spielername aktiv: ${clean}`);
    }
    return true;
  }

  let nameShakeTimer = null;
  function highlightNameRequired() {
    const box = startNameInput ? startNameInput.closest(".quick-name-box") : null;
    if (box) {
      box.classList.remove("needs-attention");
      void box.offsetWidth;
      box.classList.add("needs-attention");
      clearTimeout(nameShakeTimer);
      nameShakeTimer = setTimeout(() => box.classList.remove("needs-attention"), 900);
    }
    if (!isHidden(settingsModal) && playerNameInput) {
      switchSettingsTab("profile");
      playerNameInput.focus();
    } else if (startNameInput && !isHidden(startPanel)) {
      startNameInput.focus();
    }
  }

  async function tryStartGame() {
    const isCurrentlyOnline = Boolean(navigator.onLine && sb && cloudConnected);

    // Offline-Modus (wie Chrome Dino): direkt startbar ohne Namenszwang!
    if (!isCurrentlyOnline) {
      resetGame();
      return;
    }

    const typedStart = sanitizeName(startNameInput ? startNameInput.value : "");
    const typedSettings = sanitizeName(playerNameInput ? playerNameInput.value : "");
    const candidate = typedStart || typedSettings;

    if (isDefaultName(saveData.playerName)) {
      if (isDefaultName(candidate)) {
        SFX.slam();
        showToast("Bitte gib zuerst deinen Spielernamen ein.");
        highlightNameRequired();
        return;
      }
      const ok = await savePlayerName(typedStart ? startNameInput : playerNameInput, false);
      if (!ok) {
        highlightNameRequired();
        return;
      }
      resetGame();
      return;
    }

    if (candidate && candidate !== saveData.playerName && !isDefaultName(candidate)) {
      const ok = await savePlayerName(typedStart ? startNameInput : playerNameInput, false);
      if (!ok) {
        highlightNameRequired();
        return;
      }
    }

    resetGame();
  }

  // Backup-Code für Gerätewechsel (inkl. aller 8 lokalen Statistiken, kompatibel mit HZ1 & HZ2)
  function encodeBase64UrlUtf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeBase64UrlUtf8(b64url) {
    const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function computeBackupChecksum(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 1679616).toString(36).toUpperCase().padStart(4, "0");
  }

  function copyBackupCodeText(code) {
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code)
        .then(() => showToast("Backup-Code kopiert! Sicher aufbewahren."))
        .catch(() => showToast("Backup-Code erstellt – bitte manuell kopieren."));
    } else {
      showToast("Backup-Code erstellt – bitte manuell kopieren.");
    }
  }

  function createBackupCode() {
    initAudio();
    const s = sanitizeStats(saveData.stats);

    try {
      const payload = JSON.stringify([
        2,
        saveData.playerId,
        saveData.playerName,
        saveData.controlId,
        getMusicVol(),
        getSfxVol(),
        [
          s.totalRuns,
          s.longestMeters,
          s.totalMeters,
          s.totalPlaySeconds,
          s.totalCoins,
          s.totalObstacles,
          s.totalMilestones,
          s.lastFailBiome,
          s.lastFailMeters,
          s.personalGoalMeters
        ]
      ]);
      const encoded = encodeBase64UrlUtf8(payload);
      const checksum = computeBackupChecksum(encoded);
      const code = `HZ2-${encoded}-${checksum}`;

      if (backupCodeOutput) backupCodeOutput.textContent = code;
      setHidden(backupCodeBox, false);
      SFX.coin(3);
      copyBackupCodeText(code);
    } catch (_) {
      SFX.slam();
      showToast("Backup-Code konnte nicht erstellt werden.");
    }
  }

  async function restoreBackupCode() {
    initAudio();
    if (gameState === STATE.PLAYING) {
      SFX.slam();
      showToast("Beende zuerst den laufenden Lauf, um ein Profil zu laden.");
      return;
    }

    const raw = (backupCodeInput ? backupCodeInput.value : "").replace(/\s+/g, "");
    if (!raw) {
      SFX.slam();
      showToast("Bitte gib zuerst einen Backup-Code ein.");
      if (backupCodeInput) backupCodeInput.focus();
      return;
    }

    const isV2 = raw.startsWith("HZ2-");
    const isV1 = raw.startsWith("HZ1-");
    if (!isV2 && !isV1) {
      SFX.slam();
      showToast("Ungültiger Backup-Code (muss mit HZ2- oder HZ1- beginnen).");
      return;
    }

    const lastDash = raw.lastIndexOf("-");
    if (lastDash <= 4) {
      SFX.slam();
      showToast("Ungültiger oder unvollständiger Backup-Code.");
      return;
    }

    const encoded = raw.slice(4, lastDash);
    const check = raw.slice(lastDash + 1).toUpperCase();
    if (computeBackupChecksum(encoded) !== check) {
      SFX.slam();
      showToast("Backup-Code beschädigt oder fehlerhaft kopiert.");
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(decodeBase64UrlUtf8(encoded));
    } catch (_) {
      SFX.slam();
      showToast("Backup-Code konnte nicht gelesen werden.");
      return;
    }

    if (
      !Array.isArray(parsed) ||
      (parsed[0] !== 1 && parsed[0] !== 2) ||
      typeof parsed[1] !== "string" ||
      parsed[1].length < 8 ||
      parsed[1].length > 64
    ) {
      SFX.slam();
      showToast("Ungültiges Backup-Format.");
      return;
    }

    const nextPlayerId = parsed[1];
    let nextName = sanitizeName(parsed[2]) || "Spieler";
    const nextControlId = sanitizeControlId(parsed[3]);
    let nextMusic = saveData.musicVolume;
    let nextSfx = saveData.sfxVolume;
    let nextStats = createDefaultStats();

    if (parsed[0] === 2) {
      nextMusic = typeof parsed[4] === "number" ? Math.max(0, Math.min(100, Math.floor(parsed[4]))) : nextMusic;
      nextSfx = typeof parsed[5] === "number" ? Math.max(0, Math.min(100, Math.floor(parsed[5]))) : nextSfx;
      const st = Array.isArray(parsed[6]) ? parsed[6] : [];
      nextStats = sanitizeStats({
        totalRuns: st[0],
        longestMeters: st[1],
        totalMeters: st[2],
        totalPlaySeconds: st[3],
        totalCoins: st[4],
        totalObstacles: st[5],
        totalMilestones: st[6],
        lastFailBiome: st[7],
        lastFailMeters: st[8],
        personalGoalMeters: st[9]
      });
    } else {
      nextStats.longestMeters = Math.max(0, Math.floor(Number(parsed[5]) || 0));
      nextMusic = typeof parsed[7] === "number" ? Math.max(0, Math.min(100, Math.floor(parsed[7]))) : nextMusic;
      nextSfx = typeof parsed[8] === "number" ? Math.max(0, Math.min(100, Math.floor(parsed[8]))) : nextSfx;
    }

    const confirmed = window.confirm(
      `Profil „${nextName}“ (inkl. persönlicher Statistiken) auf diesem Gerät laden?\n\nDer aktuell lokal gespeicherte Stand wird dadurch ersetzt.`
    );
    if (!confirmed) return;

    if (restoreBackupBtn) {
      restoreBackupBtn.disabled = true;
      restoreBackupBtn.textContent = "Lädt...";
    }

    try {
      saveData.playerId = nextPlayerId;
      saveData.playerName = nextName;
      saveData.controlId = nextControlId;
      saveData.bestMeters = 0;
      saveData.bestCents = 0;
      saveData.eventBestMeters = 0;
      saveData.eventBestCents = 0;
      saveData.musicVolume = nextMusic;
      saveData.sfxVolume = nextSfx;
      saveData.rivals = [];
      saveData.stats = nextStats;

      persistSave();
      syncSettingsUI();
      if (backupCodeInput) backupCodeInput.value = "";
      setHidden(backupCodeBox, true);

      const onlineRes = await initOnline(true);
      if (!isHidden(rewardModal)) renderRewardModal();
      if (!isHidden(leaderboardModal)) renderLeaderboard();
      if (!isHidden(friendsModal)) renderFriendsModal();

      if (onlineRes && onlineRes.nameReassignedFrom) {
        SFX.slam();
        showToast(`Statistiken & Freunde geladen! Dein alter Name „${onlineRes.nameReassignedFrom}“ ist vergeben – bitte neuen Namen wählen.`);
      } else {
        SFX.newZone();
        showToast(`Profil „${saveData.playerName}“ & Statistiken erfolgreich geladen!`);
      }
    } finally {
      if (restoreBackupBtn) {
        restoreBackupBtn.disabled = false;
        restoreBackupBtn.textContent = "Laden";
      }
    }
  }

  function shareChallengeLink() {
    initAudio();
    SFX.uiClick();
    const scoreToShare = Math.max(50, saveData.bestMeters, Math.floor(meters));
    const euroText = formatEuro(Math.max(saveData.bestCents, securedCents));
    const myName = saveData.playerName || "Spieler";
    const safeName = encodeURIComponent(myName);
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const shareUrl = `${baseUrl}?rival=${safeName}:${scoreToShare}`;
    const { rank } = getPlayerRankInfo();
    const rankPart = rank > 0 ? ` auf Platz #${rank}` : "";

    let shareText = `Ich bin bei HORIZON × LP SWIM${rankPart} mit ${formatMeters(scoreToShare)} m (${euroText} im Sparschwein)! Schlägst du meine Markierung?`;
    if (activeChallenge && scoreToShare > activeChallenge.meters) {
      shareText = `Revanche in HORIZON: Ich habe deine ${formatMeters(activeChallenge.meters)} m mit ${formatMeters(scoreToShare)} m geschlagen!`;
    }

    if (navigator.share) {
      navigator.share({ title: "HORIZON × LP SWIM Duell", text: shareText, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`).then(() => {
        showToast("Duell-Link & Nachricht kopiert!");
      }).catch(() => {
        showToast(`Rekord zum Teilen: ${formatMeters(scoreToShare)} m`);
      });
    } else {
      showToast(`Link bereit: ${shareUrl}`);
    }
  }

  function openModal(modal, renderFn) {
    return (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      if (renderFn) renderFn();
      setHidden(modal, false);
      updateMusicVolume();
    };
  }

  function closeModal(modal, onBeforeClose) {
    if (onBeforeClose) onBeforeClose();
    SFX.uiClick();
    setHidden(modal, true);
    updateMusicVolume();
  }

  [rewardModal, leaderboardModal, settingsModal, friendsModal, adminModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal(modal, modal === settingsModal ? () => {
          const typed = sanitizeName(playerNameInput.value);
          if (typed && typed !== saveData.playerName) savePlayerName(playerNameInput, false);
        } : null);
      }
    });
  });

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFullscreen();
    });
  }

  function unlockOrientationOnly() {
    try {
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        screen.orientation.unlock();
      }
    } catch (_) {}
  }

  function returnToStartMenuFromGate() {
    initAudio();
    SFX.uiClick();
    pendingPlayAfterRotate = false;
    hideReadyPrompt();
    if (gameState === STATE.PLAYING) {
      gameState = STATE.START;
      document.body.classList.remove("is-playing");
      unlockOrientationOnly();
      updateOnlinePresence(false);
      updatePiggyHUD(getActivePiggyCents(), false);
      setHidden(startPanel, false);
      setHidden(gameoverPanel, true);
      setHidden(overlay, false);
    }
    applyViewportLayout();
  }

  if (rotateBackBtn) {
    rotateBackBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      returnToStartMenuFromGate();
    });
  }

  if (readyBackBtn) {
    readyBackBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      returnToStartMenuFromGate();
    });
  }

  if (readyStartBtn) {
    readyStartBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      if (isIOSDevice) {
        iosToolbarHintSeen = true;
      } else {
        requestNativeFullscreen(true);
      }
      const mode = readyMode;
      hideReadyPrompt();
      if (mode === "resume" && gameState === STATE.PLAYING) {
        powerState.graceTimer = Math.max(powerState.graceTimer, 0.9);
        updateMusicVolume();
      } else {
        resetGame(true);
      }
    });
  }

  piggyPill.addEventListener("click", (e) => {
    e.stopPropagation();
    if (gameState === STATE.PLAYING) return;
    initAudio();
    SFX.uiClick();
    loadActiveCampaignFromCloud();
    renderRewardModal();
    setHidden(rewardModal, false);
  });

  document.getElementById("open-reward-start").addEventListener("click", openModal(rewardModal, () => {
    loadActiveCampaignFromCloud();
    renderRewardModal();
  }));
  const goMenuBtn = document.getElementById("go-menu-btn");
  if (goMenuBtn) {
    goMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      pendingPlayAfterRotate = false;
      hideReadyPrompt();
      gameState = STATE.START;
      document.body.classList.remove("is-playing");
      unlockOrientationOnly();
      meters = 0;
      obstacles = [];
      coins = [];
      powerups = [];
      particles = [];
      floatingTexts = [];
      player.y = groundY;
      player.vy = 0;
      player.grounded = true;
      setHidden(gameoverPanel, true);
      setHidden(startPanel, false);
      setHidden(overlay, false);
      updatePiggyHUD(getActivePiggyCents(), false);
      updateMetaUI();
      updateMusicVolume();
      setTimeout(resize, 80);
    });
  }
  document.getElementById("close-reward").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(rewardModal);
  });

  if (copyCalendlyIdBtn) {
    copyCalendlyIdBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      const tag = getFormattedControlTag();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tag)
          .then(() => showToast(`Kontroll-ID kopiert: ${tag}`))
          .catch(() => showToast(`Deine Kontroll-ID: ${tag}`));
      } else {
        showToast(`Deine Kontroll-ID: ${tag}`);
      }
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

  function canRequestFullscreenOnStart() {
    const isCurrentlyOnline = Boolean(navigator.onLine && sb && cloudConnected);
    if (!isCurrentlyOnline) return true;
    if (!isDefaultName(saveData.playerName)) return true;
    const typedStart = sanitizeName(startNameInput ? startNameInput.value : "");
    const typedSettings = sanitizeName(playerNameInput ? playerNameInput.value : "");
    return Boolean(typedStart || typedSettings);
  }

  document.getElementById("start-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    if (!isMobilePortrait() && canRequestFullscreenOnStart()) {
      requestNativeFullscreen(isCoarseMobile());
    }
    tryStartGame();
  });

  document.getElementById("restart-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    if (performance.now() < gameOverLockUntil) return;
    initAudio();
    SFX.uiClick();
    if (!isMobilePortrait() && canRequestFullscreenOnStart()) {
      requestNativeFullscreen(isCoarseMobile());
    }
    tryStartGame();
  });

  document.getElementById("open-leaderboard-top").addEventListener("click", openModal(leaderboardModal, () => {
    renderLeaderboard();
    loadActiveCampaignFromCloud();
    loadCloudLeaderboard();
  }));
  document.getElementById("open-lb-start").addEventListener("click", openModal(leaderboardModal, () => {
    renderLeaderboard();
    loadActiveCampaignFromCloud();
    loadCloudLeaderboard();
  }));
  document.getElementById("close-leaderboard").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(leaderboardModal);
  });

  document.getElementById("open-settings-top").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("close-settings").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(settingsModal, () => {
      const typed = sanitizeName(playerNameInput.value);
      if (typed && typed !== saveData.playerName) savePlayerName(playerNameInput, false);
    });
  });

  // Bestenlisten-Tabs (Allgemein / Aktion)
  if (lbTabGeneralBtn) {
    lbTabGeneralBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      activeLeaderboardTab = "general";
      renderLeaderboard();
    });
  }

  if (lbTabEventBtn) {
    lbTabEventBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      if (isCampaignCurrentlyActive()) {
        activeLeaderboardTab = "event";
        renderLeaderboard();
      }
    });
  }

  // Einstellungen: App-Tabs (Profil / Statistik / Regeln)
  function switchSettingsTab(tab) {
    const isProfile = tab === "profile";
    const isStats = tab === "stats";
    const isRules = tab === "rules";

    setHidden(settingsPaneProfile, !isProfile);
    setHidden(settingsPaneStats, !isStats);
    setHidden(settingsPaneRules, !isRules);

    if (settingsTabProfileBtn) {
      settingsTabProfileBtn.classList.toggle("is-active", isProfile);
      settingsTabProfileBtn.setAttribute("aria-selected", String(isProfile));
    }
    if (settingsTabStatsBtn) {
      settingsTabStatsBtn.classList.toggle("is-active", isStats);
      settingsTabStatsBtn.setAttribute("aria-selected", String(isStats));
    }
    if (settingsTabRulesBtn) {
      settingsTabRulesBtn.classList.toggle("is-active", isRules);
      settingsTabRulesBtn.setAttribute("aria-selected", String(isRules));
    }

    if (isStats) renderPersonalStats();
    if (settingsModalScroll) settingsModalScroll.scrollTop = 0;
  }

  [
    [settingsTabProfileBtn, "profile"],
    [settingsTabStatsBtn, "stats"],
    [settingsTabRulesBtn, "rules"]
  ].forEach(([btn, tab]) => {
    if (!btn) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      switchSettingsTab(tab);
    });
  });

  // Admin: App-Tabs (Aktion / Listen & IDs)
  function switchAdminMainTab(tab) {
    const isCampaign = tab === "campaign";
    setHidden(adminPaneCampaign, !isCampaign);
    setHidden(adminPaneLists, isCampaign);
    if (adminMainTabCampaignBtn) adminMainTabCampaignBtn.classList.toggle("is-active", isCampaign);
    if (adminMainTabListsBtn) adminMainTabListsBtn.classList.toggle("is-active", !isCampaign);
    if (adminModalScroll) adminModalScroll.scrollTop = 0;
  }

  if (adminMainTabCampaignBtn) {
    adminMainTabCampaignBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      switchAdminMainTab("campaign");
    });
  }

  if (adminMainTabListsBtn) {
    adminMainTabListsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      switchAdminMainTab("lists");
    });
  }

  function savePersonalGoal() {
    initAudio();
    const raw = personalGoalInput ? personalGoalInput.value.trim() : "";
    if (!raw) {
      saveData.stats.personalGoalMeters = 0;
      persistSave();
      renderPersonalStats();
      SFX.uiClick();
      showToast("Persönliches Ziel entfernt.");
      return;
    }
    const val = Math.max(100, Math.min(500000, parseInt(raw, 10) || 0));
    saveData.stats.personalGoalMeters = val;
    persistSave();
    renderPersonalStats();
    SFX.coin(3);
    showToast(`Eigenes Ziel gespeichert: ${formatMeters(val)} m`);
  }

  if (saveGoalBtn) {
    saveGoalBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      savePersonalGoal();
    });
  }

  if (personalGoalInput) {
    personalGoalInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        savePersonalGoal();
        personalGoalInput.blur();
      }
    });
  }

  // Verstecktes Admin-Steuerpult Events
  if (openAdminTopBtn) {
    openAdminTopBtn.addEventListener("click", openModal(adminModal, () => {
      if (adminPassword) {
        loadAdminDashboard(adminPassword);
      } else {
        setHidden(adminDashboardView, true);
        setHidden(adminAuthView, false);
        setTimeout(() => adminPasswordInput && adminPasswordInput.focus(), 50);
      }
    }));
  }

  document.getElementById("close-admin").addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal(adminModal);
  });

  adminLoginBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    const pw = (adminPasswordInput.value || "").trim();
    if (!pw) {
      showToast("Bitte Admin-Passwort eingeben.");
      return;
    }
    loadAdminDashboard(pw);
  });

  adminPasswordInput.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      adminLoginBtn.click();
    }
  });

  adminSaveCampaignBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleAdminSaveCampaign();
  });

  if (adminListTabGeneralBtn) {
    adminListTabGeneralBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      adminActiveList = "general";
      adminSelectedIds.clear();
      renderAdminVerifyList();
    });
  }

  if (adminListTabEventBtn) {
    adminListTabEventBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      adminActiveList = "event";
      adminSelectedIds.clear();
      renderAdminVerifyList();
    });
  }

  if (adminSelectAllBtn) {
    adminSelectAllBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      const visibleRows = getFilteredAdminRows();
      const allSelected = visibleRows.length > 0 && visibleRows.every((r) => adminSelectedIds.has(r.player_id));
      if (allSelected) {
        visibleRows.forEach((r) => adminSelectedIds.delete(r.player_id));
      } else {
        visibleRows.forEach((r) => adminSelectedIds.add(r.player_id));
      }
      renderAdminVerifyList();
    });
  }

  if (adminDeleteSelectedBtn) {
    adminDeleteSelectedBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleAdminDeleteSelected();
    });
  }

  if (adminResetGeneralBtn) {
    adminResetGeneralBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleAdminResetLeaderboard("general");
    });
  }

  if (adminResetEventBtn) {
    adminResetEventBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleAdminResetLeaderboard("event");
    });
  }

  adminRefreshListBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    if (adminPassword) loadAdminDashboard(adminPassword);
  });

  adminVerifySearch.addEventListener("input", () => {
    renderAdminVerifyList();
  });

  adminLogoutBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudio();
    SFX.uiClick();
    lockAdminSession();
    showToast("Admin-Sitzung gesperrt.");
  });

  shareChallengeBtn.addEventListener("click", (e) => {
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
    sfxVolLabel.textContent = val === 0 ? "Aus" : `${val}%`;
    updateSfxVolume();
  });

  sfxVolumeSlider.addEventListener("change", (e) => {
    e.stopPropagation();
    persistSave();
    if (saveData.sfxVolume > 0) SFX.coin(2);
  });

  // Live-Synchronisierung beider Namensfelder (ohne doppeltes change+click!)
  if (startNameInput) {
    startNameInput.addEventListener("input", () => {
      if (playerNameInput) playerNameInput.value = startNameInput.value;
    });
    startNameInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        initAudio();
        savePlayerName(startNameInput, true);
        startNameInput.blur();
      }
    });
  }

  if (startSaveNameBtn) {
    startSaveNameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      savePlayerName(startNameInput, true);
      startNameInput.blur();
    });
  }

  if (startBackupLink) {
    startBackupLink.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      syncSettingsUI();
      switchSettingsTab("profile");
      setHidden(settingsModal, false);
      updateMusicVolume();
      setTimeout(() => {
        if (backupCodeInput) {
          backupCodeInput.scrollIntoView({ behavior: "smooth", block: "center" });
          backupCodeInput.focus();
        }
      }, 60);
    });
  }

  if (playerNameInput) {
    playerNameInput.addEventListener("input", () => {
      if (startNameInput) startNameInput.value = playerNameInput.value;
    });
    playerNameInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        initAudio();
        savePlayerName(playerNameInput, true);
        playerNameInput.blur();
      }
    });
  }

  if (saveNameBtn) {
    saveNameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      savePlayerName(playerNameInput, true);
      playerNameInput.blur();
    });
  }

  if (createBackupBtn) {
    createBackupBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      createBackupCode();
    });
  }

  if (copyBackupBtn) {
    copyBackupBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initAudio();
      SFX.uiClick();
      const code = backupCodeOutput ? backupCodeOutput.textContent : "";
      copyBackupCodeText(code);
    });
  }

  if (restoreBackupBtn) {
    restoreBackupBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      restoreBackupCode();
    });
  }

  if (backupCodeInput) {
    backupCodeInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        restoreBackupCode();
      }
    });
  }

  function addFriendFromInput() {
    initAudio();
    const raw = (friendCodeInput.value || "").trim();
    if (!raw) {
      SFX.slam();
      showToast("Bitte gib zuerst einen Freundes-Code (Name:Meter) ein.");
      friendCodeInput.focus();
      return;
    }

    let payload = raw;
    if (raw.includes("rival=")) {
      try {
        const u = new URL(raw);
        payload = u.searchParams.get("rival") || raw;
      } catch (_) {}
    }

    const idx = payload.lastIndexOf(":");
    if (idx === -1) {
      showToast("Format: Name:Meter");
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
    else saveData.rivals.push({ name: cleanName, meters: score, cents: 0, isFriend: true });

    friendCodeInput.value = "";
    persistSave();
    renderLeaderboard();
    SFX.coin(4);
    showToast(`${cleanName} (${formatMeters(score)} m) hinzugefügt!`);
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

  persistSave();
  parseUrlParams();

  // ==========================================
  // 8. STEUERUNG (Touch, Maus & Tastatur)
  // ==========================================
  function anyModalOpen() {
    return !isHidden(rewardModal) ||
           !isHidden(leaderboardModal) ||
           !isHidden(settingsModal) ||
           !isHidden(friendsModal) ||
           !isHidden(adminModal);
  }

  function isSplashOpen() {
    return !isHidden(appSplash);
  }

  function triggerJumpPress() {
    if (isSplashOpen() || isPortraitBlocked || waitingForReadyStart || anyModalOpen()) return;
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
    const activeTag = document.activeElement ? document.activeElement.tagName : "";
    const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";

    if (e.code === "Escape") {
      if (spectating.active) {
        stopSpectating(false);
        return;
      }
      if (anyModalOpen()) {
        setHidden(rewardModal, true);
        setHidden(leaderboardModal, true);
        setHidden(friendsModal, true);
        setHidden(adminModal, true);
        if (!isHidden(settingsModal)) {
          const typed = sanitizeName(playerNameInput.value);
          if (typed && typed !== saveData.playerName) savePlayerName(playerNameInput, false);
          setHidden(settingsModal, true);
        }
        updateMusicVolume();
        return;
      }
    }

    if (isTyping || e.repeat) return;

    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Enter") {
      if (isSplashOpen()) return;
      e.preventDefault();
      if (gameState !== STATE.PLAYING && !anyModalOpen() && !isPortraitBlocked && !waitingForReadyStart) {
        if (performance.now() >= gameOverLockUntil) {
          initAudio();
          tryStartGame();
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
    if (gameState === STATE.PLAYING) requestNativeFullscreen(isCoarseMobile());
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
  // 9. PARTIKEL, SCHOCKWELLEN & TEXTE
  // ==========================================
  function spawnSpray(x, y, count = 6, color = "rgba(186, 230, 253, 0.65)") {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y,
        vx: -Math.random() * 140 - 40,
        vy: -Math.random() * 90 - 15,
        size: Math.random() * 3.4 + 1.6,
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
      life: 1.25,
      maxLife: 1.25,
      color
    });
  }

  // ==========================================
  // 10. HINDERNISSE, CENT-MÜNZEN & 4 POWER-UPS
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
    const isMaxSpeed = meters >= RAMP_METERS;

    // Bademeister im Stuhl kommt im Freibad genau 2x vor ("ACHTUNG!", 5-6 Hindernisse später "RUTSCHIG!")
    let forcedPoolSign = -1;
    if (env.biomeId === "pool") {
      poolObstaclesSpawned += 1;
      if (poolLifeguardShown === 1 && poolObstaclesUntilSecondSign > 0) {
        poolObstaclesUntilSecondSign -= 1;
      }
      if (poolLifeguardShown === 0 && poolObstaclesSpawned >= poolFirstSignAt) {
        forcedPoolSign = 2;
        poolLifeguardShown = 1;
        poolObstaclesUntilSecondSign = 5 + Math.floor(Math.random() * 2);
      } else if (poolLifeguardShown === 1 && poolObstaclesUntilSecondSign <= 0) {
        forcedPoolSign = 4;
        poolLifeguardShown = 2;
      }
    }

    // Faire High-Speed-Regel: Nach einem hohen Hindernis folgt kein sofortiges Flug-Objekt
    const allowAir = meters > 180 && lastObstacleType !== "bird" && !(isMaxSpeed && lastObstacleType === "tall");

    let type = "small";
    if (forcedPoolSign !== -1) {
      type = "small";
    } else if (allowAir && roll < 0.27) {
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
        x, y: groundY - 56, w: 60, h: 52,
        wingPhase: Math.random() * Math.PI * 2,
        extraSpeed: isMaxSpeed ? 55 : 65,
        whooshed: false,
        cleared: false
      });
      if (Math.random() < 0.85) spawnCoinArc(x + 30, groundY - 18, 3, 42, 0);
      return isMaxSpeed ? 65 : 30;
    }

    if (type === "small") {
      let styleIdx = 0;
      if (env.biomeId === "pool") {
        if (forcedPoolSign !== -1) {
          styleIdx = forcedPoolSign;
        } else {
          // Reguläre kleine Freibad-Hindernisse: 0 = Startblock, 1 = Rettungsring, 3 = Aufrollwagen
          const poolRegular = [0, 1, 3];
          styleIdx = poolRegular[Math.floor(Math.random() * poolRegular.length)];
          if (styleIdx === lastSmallStyle) {
            styleIdx = poolRegular[(poolRegular.indexOf(styleIdx) + 1) % poolRegular.length];
          }
          lastSmallStyle = styleIdx;
        }
      } else {
        const SMALL_COUNTS = { coast: 5, harbor: 5, mountains: 4, stratosphere: 2, space: 3 };
        const smallCount = SMALL_COUNTS[env.biomeId] || 2;
        styleIdx = Math.floor(Math.random() * smallCount);
        if (styleIdx === lastSmallStyle) styleIdx = (styleIdx + 1) % smallCount;
        lastSmallStyle = styleIdx;
      }

      obstacles.push({
        type: "small",
        variant: styleIdx,
        biomeId: env.biomeId,
        seed,
        x, y: groundY, w: 46, h: 31,
        cleared: false
      });
      if (Math.random() < 0.72) spawnCoinArc(x + 23, groundY - 64, 3, 40, 20);
      return 0;
    }

    const TALL_COUNTS = { pool: 5, coast: 4, harbor: 4, mountains: 3, stratosphere: 3, space: 3 };
    const tallCount = TALL_COUNTS[env.biomeId] || 3;
    let tallIdx = Math.floor(Math.random() * tallCount);
    if (tallIdx === lastTallStyle) tallIdx = (tallIdx + 1) % tallCount;
    lastTallStyle = tallIdx;

    obstacles.push({
      type: "tall",
      variant: tallIdx,
      biomeId: env.biomeId,
      seed,
      x, y: groundY, w: 42, h: 64,
      cleared: false
    });
    if (Math.random() < 0.75) spawnCoinArc(x + 21, groundY - 104, 3, 46, 24);
    return isMaxSpeed ? 115 : 75;
  }

  function spawnPowerup(x, flying = false) {
    const isBubbleUnlocked = meters >= BUBBLE_UNLOCK_METERS;
    const pool = ["turbo", "magnet"];
    if (!powerState.hasShield) pool.push("shield");

    // 4. Fähigkeit (2×-Blase) erscheint ab 5.000 m
    if (isBubbleUnlocked && powerState.bubbleTimer <= 0) {
      pool.push("bubble2x", "bubble2x");
    }

    const kind = pool[Math.floor(Math.random() * pool.length)];
    powerups.push({
      kind,
      x,
      y: flying ? groundY - 76 : groundY - 44,
      flying,
      extraSpeed: flying ? 36 : 0,
      bob: Math.random() * Math.PI * 2
    });
  }

  // ==========================================
  // 11. UPDATE-SCHLEIFE
  // ==========================================
  function update(dt) {
    if (isPortraitBlocked || waitingForReadyStart || anyModalOpen()) return;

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
        hue: Math.random() < 0.5 ? "#7dd3fc" : "#2dd4bf"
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
      updateRibbon(dt, speed);
      return;
    }

    if (gameState !== STATE.PLAYING) {
      player.runCycle += dt * 4.2;
      updateRibbon(dt, 190);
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
    if (powerState.bubbleTimer > 0) powerState.bubbleTimer = Math.max(0, powerState.bubbleTimer - dt);
    if (powerState.graceTimer > 0) powerState.graceTimer = Math.max(0, powerState.graceTimer - dt);

    const progressRatio = Math.min(1, meters / RAMP_METERS);
    const speedCurve = Math.pow(progressRatio, 1.15);
    const normalSpeed = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * speedCurve;
    speed = powerState.turboTimer > 0 ? normalSpeed * 1.28 : normalSpeed;

    const stepPx = speed * dt;
    worldOffset += stepPx;
    meters += stepPx / 28;

    // Ankündigung sobald die 2×-Blase ab 5.000 m freigeschaltet wird
    if (!maxSpeedAnnounced && meters >= BUBBLE_UNLOCK_METERS) {
      maxSpeedAnnounced = true;
      SFX.bubblePowerup();
      addFloatingText(`${formatMeters(BUBBLE_UNLOCK_METERS)} m! 2×-BLASE FREIGESCHALTET!`, width * 0.5, height * 0.23, "#ffd166");
    }

    // Rivalen-Überholungen (nur echte Spieler)
    for (const r of runRivalMarkers) {
      if (!r.passed && meters >= r.meters) {
        r.passed = true;
        const isActiveDuel = activeChallenge && r.isFriend && r.name.toLowerCase() === activeChallenge.name.toLowerCase() && r.meters >= activeChallenge.meters;
        if (isActiveDuel) {
          activeChallenge.beatenThisRun = true;
          SFX.newZone();
          spawnSparks(player.x, player.y - 40, 22, "#4ade80");
          addFloatingText(`⚔️ DUELL GEWONNEN: ${r.name.toUpperCase()}!`, width * 0.5, height * 0.26, "#4ade80");
        } else {
          SFX.overtake();
          spawnSparks(player.x, player.y - 40, 14, r.isFriend ? "#38bdf8" : "#ffd166");
          addFloatingText(`ÜBERHOLT: ${r.name.toUpperCase()}!`, width * 0.5, height * 0.26, r.isFriend ? "#38bdf8" : "#ffd166");
        }
      }
    }

    const currentBiomeIdx = Math.min(Math.floor(meters / BIOME_LENGTH), BIOMES.length - 1);
    while (currentBiomeIdx > lastBiomeIndex) {
      lastBiomeIndex += 1;
      const zoneBonus = BIOME_BONUS_CENTS[lastBiomeIndex] || 0;
      if (zoneBonus > 0) {
        securedCents += zoneBonus;
        currentRunSession.normalCoins += zoneBonus;
        updatePiggyHUD(securedCents, true);
        spawnSparks(player.x, player.y - 34, 18, "#ffd166");
      }
      SFX.newZone();
      const zoneLabel = zoneBonus > 0
        ? `${BIOMES[lastBiomeIndex].name.toUpperCase()} · BONUS +${formatEuro(zoneBonus)}`
        : `${BIOMES[lastBiomeIndex].name.toUpperCase()}`;
      addFloatingText(zoneLabel, width * 0.5, height * 0.28, zoneBonus > 0 ? "#ffd166" : "#ffffff");
    }

    // 500 m-Etappen-Sicherung (nur echte eingesammelte Cents!)
    if (meters >= nextMilestone) {
      milestonesReached += 1;
      hudPulse = 1.0;

      const bankedNow = stageCents;
      securedCents += bankedNow;
      stageCents = 0;

      updatePiggyHUD(securedCents, bankedNow > 0);
      SFX.milestone();

      const label = bankedNow > 0
        ? `ETAPPE ${formatMeters(nextMilestone)} m GESICHERT! +${formatEuro(bankedNow)}`
        : `ETAPPE ${formatMeters(nextMilestone)} m ERREICHT!`;
      addFloatingText(label, width * 0.5, height * 0.36, "#4ade80");
      nextMilestone += STAGE_STEP_METERS;
    }

    // Sprung-Physik
    if (player.grounded) player.coyoteTimer = 0.085;
    else player.coyoteTimer -= dt;

    if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;

    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VELOCITY;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.jumpHoldTimer = 0;
      player.airTime = 0;
      player.scaleX = 0.78;
      player.scaleY = 1.24;
      SFX.jump();
      spawnSpray(player.x, groundY, 6, "rgba(125, 211, 252, 0.72)");
    }

    if (player.holdingJump && !player.grounded && player.vy < 0 && player.jumpHoldTimer < MAX_HOLD_TIME) {
      player.vy += HOLD_BOOST * dt;
      player.jumpHoldTimer += dt;
    }

    if (!player.grounded) {
      player.airTime += dt;
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;

      if (powerState.bubbleTimer > 0 && Math.random() < dt * 22) {
        spawnSpray(player.x - 6, player.y - 22, 1, "rgba(255, 209, 102, 0.75)");
      }

      if (player.y >= groundY) {
        const impactVy = player.vy;
        player.y = groundY;
        player.vy = 0;
        player.grounded = true;
        player.airTime = 0;
        player.scaleX = 1.22;
        player.scaleY = 0.8;
        SFX.land();
        spawnSpray(player.x, groundY, 5, "rgba(186, 230, 253, 0.65)");
        if (impactVy > 760) {
          shockwaves.push({ x: player.x, y: groundY, r: 6, maxR: 42, life: 0.24, maxLife: 0.24 });
        }
      }
    } else {
      const cadenceRatio = Math.max(0, Math.min(1, (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)));
      const runCadence = 8.4 + cadenceRatio * 10.4;
      player.runCycle += dt * runCadence;
      const trailCol = powerState.bubbleTimer > 0
        ? "rgba(255, 209, 102, 0.72)"
        : powerState.turboTimer > 0
          ? "#38bdf8"
          : "rgba(125, 211, 252, 0.55)";
      if (Math.random() < dt * (powerState.turboTimer > 0 ? 32 : 17)) {
        spawnSpray(player.x - 14, groundY - 3, 1, trailCol);
      }
    }

    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 18);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 18);

    updateRibbon(dt, speed);

    // Hindernisse & Power-Ups spawnen (inkl. fliegende Fähigkeiten statt Vogel + ~1 Sprung weniger/Etappe)
    nextSpawnDist -= stepPx;
    if (nextSpawnDist <= 0) {
      if (meters >= nextPowerupMeters && meters > 180 && lastObstacleType !== "bird" && Math.random() < 0.55) {
        spawnPowerup(width + 80, true);
        lastObstacleType = "bird";
        nextPowerupMeters = meters + 390 + Math.random() * 140;
        const minGap = speed * 0.76 + 30;
        const maxGap = speed * 1.13 + 30;
        nextSpawnDist = minGap + Math.random() * (maxGap - minGap);
      } else {
        const extraRecovery = spawnObstacle(env);
        const minGap = speed * 0.76 + extraRecovery;
        const maxGap = speed * 1.13 + extraRecovery;
        const gap = minGap + Math.random() * (maxGap - minGap);
        nextSpawnDist = gap;

        if (meters >= nextPowerupMeters) {
          spawnPowerup(width + 80 + gap * 0.5, false);
          nextPowerupMeters = meters + 390 + Math.random() * 140;
        }
      }
    }

    const playerCenterY = player.y - player.h * 0.5;

    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      pu.x -= (speed + (pu.extraSpeed || 0)) * dt;
      pu.bob += dt * (pu.flying ? 6.5 : 5);

      const pickupR = pu.flying ? 42 : 36;
      const dist = Math.hypot(player.x - pu.x, playerCenterY - pu.y);
      if (dist < pickupR) {
        if (pu.kind === "turbo") {
          SFX.powerup();
          powerState.turboTimer = powerState.turboMax;
          const label = env.spaceFactor > 0.5 ? "RAUMGLEITER · IMMUN!" : "WELLEN-GLEITER · IMMUN!";
          addFloatingText(label, player.x + 40, player.y - 68, "#38bdf8");
          spawnSparks(pu.x, pu.y, 18, "#38bdf8");
        } else if (pu.kind === "magnet") {
          SFX.powerup();
          powerState.magnetTimer = powerState.magnetMax;
          addFloatingText("STRÖMUNGS-SOG AKTIV!", player.x + 40, player.y - 68, "#f472b6");
          spawnSparks(pu.x, pu.y, 18, "#f472b6");
        } else if (pu.kind === "bubble2x") {
          SFX.bubblePowerup();
          powerState.bubbleTimer = powerState.bubbleMax;
          addFloatingText("2×-BLASE · DOPPELTE CENTS!", player.x + 44, player.y - 72, "#ffd166");
          spawnSparks(pu.x, pu.y, 22, "#ffd166");
        } else {
          SFX.powerup();
          powerState.hasShield = true;
          addFloatingText("RETTUNGSRING-SCHILD AKTIV!", player.x + 44, player.y - 68, "#4ade80");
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
        const isDouble = powerState.bubbleTimer > 0;
        const centGain = isDouble ? 2 : 1;
        stageCents += centGain;
        if (isDouble) currentRunSession.doubleCoins += 1;
        else currentRunSession.normalCoins += 1;

        coinStreak += 1;
        SFX.coin(coinStreak, isDouble);
        spawnSparks(c.x, c.y, isDouble ? 10 : 6, isDouble ? "#38bdf8" : "#ffd166");
        if (isDouble) {
          addFloatingText("+2 ct", c.x, c.y - 12, "#ffd166");
        }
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
      top: player.y - player.h + 5,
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
          SFX.airWhoosh(obs.biomeId);
        }
      }

      const oBox = {
        left: obs.x + 5,
        right: obs.x + obs.w - 5,
        top: obs.type === "bird" ? obs.y - 125 : obs.y - obs.h + 4,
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
          spawnSparks(obs.x + obs.w * 0.5, obs.y - obs.h * 0.5, 16, "#38bdf8");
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
          addFloatingText("RETTUNGSRING RETTET!", player.x + 28, player.y - 54, "#4ade80");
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
    document.body.classList.remove("is-playing");
    unlockOrientationOnly();
    gameOverLockUntil = performance.now() + 300;
    shakeTime = 0.32;
    shakeStrength = 10;
    SFX.crash();
    updateMusicVolume();

    spawnSparks(player.x, player.y - player.h * 0.5, 24, "#38bdf8");

    const finalMeters = Math.floor(meters);
    const lostCents = stageCents;
    const totalCollectedCents = securedCents + lostCents;
    const totalCollectedCoins = currentRunSession.normalCoins + currentRunSession.doubleCoins;
    const runDurationSec = Math.max(1, Math.round((Date.now() - (runStartedAtMs || Date.now())) / 1000));
    stageCents = 0;

    // 1. Persönliche 8 lokale Statistiken IMMER fortschreiben (Online & Offline, unabhängig von Admin-Resets)
    const st = saveData.stats || createDefaultStats();
    st.totalRuns += 1;
    st.totalMeters += finalMeters;
    st.totalPlaySeconds += runDurationSec;
    st.totalCoins += totalCollectedCoins;
    st.totalObstacles += obstaclesCleared;
    st.totalMilestones += milestonesReached;
    st.lastFailBiome = env.biomeName;
    st.lastFailMeters = finalMeters;
    const isNewPersonalAllTime = finalMeters > st.longestMeters;
    if (isNewPersonalAllTime) st.longestMeters = finalMeters;
    saveData.stats = st;

    const hasValidOnlinePlayer = Boolean(runIsOnline && !isDefaultName(saveData.playerName));
    const canSubmitOnline = Boolean(hasValidOnlinePlayer && navigator.onLine && sb && cloudConnected);
    let isNewMeterBest = false;
    let isNewEuroBest = false;

    // 2. Ranglisten & Sparschwein-Bestwert bei Online-Läufen lokal vormerken & serverseitig sichern
    if (hasValidOnlinePlayer) {
      isNewMeterBest = finalMeters > saveData.bestMeters;
      isNewEuroBest = securedCents > saveData.bestCents;
      if (isNewMeterBest) saveData.bestMeters = finalMeters;
      if (isNewEuroBest) saveData.bestCents = securedCents;

      if (currentRunSession.campaignActiveAtStart && isCampaignCurrentlyActive()) {
        if (finalMeters > saveData.eventBestMeters) saveData.eventBestMeters = finalMeters;
        if (securedCents > saveData.eventBestCents) saveData.eventBestCents = securedCents;
      }
    }

    persistSave();
    renderPersonalStats();
    updatePiggyHUD(getActivePiggyCents(), hasValidOnlinePlayer && isNewEuroBest);

    if (hasValidOnlinePlayer && finalMeters > 0) {
      if (canSubmitOnline) {
        sendLiveFrame(true);
        updateOnlinePresence(false);
      }
      submitCloudRunResult(finalMeters, securedCents).then((res) => {
        if (!res || !res.ok || gameState !== STATE.GAMEOVER) return;
        const board = isCampaignCurrentlyActive() ? "event" : "general";
        const { rank, total } = getPlayerRankInfo(board);
        if (rank > 0 && goBadge && !goBadge.textContent.includes("RANG #")) {
          goBadge.textContent = `${goBadge.textContent} · RANG #${rank}/${total}`;
        }
        if (goRecordDiffEl && goRecordDiffEl.textContent.includes("nachgesendet")) {
          goRecordDiffEl.textContent = "Ergebnis in der Bestenliste gesichert!";
        }
      });
    }

    const displayBestMeters = hasValidOnlinePlayer
      ? (isCampaignCurrentlyActive() ? saveData.eventBestMeters : saveData.bestMeters)
      : saveData.stats.longestMeters;

    if (!hasValidOnlinePlayer) {
      goBadge.textContent = `OFFLINE-MODUS · ${env.biomeName.toUpperCase()}`;
      goBadge.classList.toggle("new-record", isNewPersonalAllTime && finalMeters > 0);
      goRecordDiffEl.textContent = isNewPersonalAllTime && finalMeters > 0
        ? "Neuer lokaler Allzeit-Rekord! (Offline – zählt nicht für die Rangliste)"
        : "Offline-Lauf · Nur in deiner lokalen Statistik gespeichert.";
      shareChallengeBtn.textContent = "Herausfordern";
    } else if (!canSubmitOnline && finalMeters > 0) {
      goBadge.textContent = `${env.biomeName.toUpperCase()}`;
      goBadge.classList.remove("new-record");
      goRecordDiffEl.textContent = "Verbindung kurz unterbrochen – Lauf wird automatisch nachgesendet.";
      shareChallengeBtn.textContent = "Herausfordern";
    } else {
      const boardForRank = isCampaignCurrentlyActive() ? "event" : "general";
      const { rank, total } = getPlayerRankInfo(boardForRank);
      const rankSuffix = rank > 0 ? ` · RANG #${rank}/${total}` : "";
      const wonDuel = activeChallenge && finalMeters > activeChallenge.meters;

      if (wonDuel) {
        goBadge.textContent = `⚔️ DUELL GEWONNEN${rankSuffix}`;
        goBadge.classList.add("new-record");
        goRecordDiffEl.textContent = `Du hast ${activeChallenge.name} um ${formatMeters(finalMeters - activeChallenge.meters)} m geschlagen!`;
        shareChallengeBtn.textContent = "Revanche senden";
      } else if ((isNewMeterBest || isNewEuroBest) && finalMeters > 0) {
        goBadge.textContent = `NEUER BEST-RUN${rankSuffix}`;
        goBadge.classList.add("new-record");
        goRecordDiffEl.textContent = isNewEuroBest
          ? `Neuer Sparschwein-Bestwert: ${formatEuro(getActivePiggyCents())}!`
          : "Neue Bestmarke! Fordere jetzt deine Freunde heraus.";
        shareChallengeBtn.textContent = "Herausfordern";
      } else {
        goBadge.textContent = `${env.biomeName.toUpperCase()}${rankSuffix}`;
        goBadge.classList.remove("new-record");
        const nextRival = runRivalMarkers.find((r) => r.meters > finalMeters);
        if (nextRival && nextRival.meters - finalMeters <= 400) {
          goRecordDiffEl.textContent = `Knapp! Nur noch ${formatMeters(nextRival.meters - finalMeters)} m bis ${nextRival.name}`;
        } else {
          const diff = Math.max(0, displayBestMeters - finalMeters);
          goRecordDiffEl.textContent = diff > 0
            ? `Noch ${formatMeters(diff)} m bis zu deinem Rekord`
            : "Bestwert eingestellt!";
        }
        shareChallengeBtn.textContent = "Herausfordern";
      }
    }

    journeyProgressEl.max = RAMP_METERS;
    journeyProgressEl.value = Math.min(RAMP_METERS, finalMeters);

    goScoreEl.textContent = `${formatMeters(finalMeters)} m`;
    statCollectedEl.textContent = formatEuro(totalCollectedCents);
    statLostEl.textContent = lostCents > 0 ? `-${formatEuro(lostCents)}` : "0,00 €";
    statLostEl.classList.toggle("has-loss", lostCents > 0);
    statSecuredEl.textContent = formatEuro(securedCents);
    statBestEl.textContent = `${formatMeters(displayBestMeters)} m`;
    statMilestonesEl.textContent = `${milestonesReached}`;
    statObstaclesEl.textContent = `${obstaclesCleared}`;

    setHidden(startPanel, true);
    setHidden(gameoverPanel, false);
    setHidden(overlay, false);
  }

  function updateRibbon(dt, currentSpeed) {
    const anchorX = player.x - 4;
    const anchorY = player.y - player.h + 10;

    player.ribbonPoints[0].x = anchorX;
    player.ribbonPoints[0].y = anchorY;

    for (let i = 1; i < player.ribbonPoints.length; i++) {
      const prev = player.ribbonPoints[i - 1];
      const curr = player.ribbonPoints[i];
      curr.x -= currentSpeed * 0.56 * dt;
      curr.y += Math.sin(worldOffset * 0.032 + i * 0.85) * 32 * dt;

      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      const segLen = 5.8;
      if (dist > segLen) {
        curr.x = prev.x + (dx / dist) * segLen;
        curr.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  function createWeatherParticle(kind) {
    const depth = Math.random();
    if (kind === "snow") {
      const isNear = depth > 0.55;
      return {
        kind: "snow",
        depth,
        x: Math.random() * (width + 220),
        y: -10 - Math.random() * height * 0.45,
        speed: isNear ? 44 + Math.random() * 24 : 26 + Math.random() * 16,
        len: isNear ? 3.8 + Math.random() * 1.6 : 2.1 + Math.random() * 1.2,
        alpha: isNear ? 0.74 + Math.random() * 0.14 : 0.42 + Math.random() * 0.18,
        sway: Math.random() * Math.PI * 2
      };
    }
    return {
      kind: "rain",
      depth,
      x: Math.random() * (width + 220),
      y: -10 - Math.random() * height * 0.4,
      speed: 470 + depth * 220,
      len: 10 + depth * 10,
      alpha: 0.28 + depth * 0.22,
      sway: 0
    };
  }

  function updateWeatherParticles(dt, weatherId, intensity) {
    const activeWeather = (weatherId === "rain" || weatherId === "snow") && intensity > 0.01;
    const maxCount = weatherId === "snow" ? 54 : 86;
    const targetCount = activeWeather ? Math.round(maxCount * intensity) : 0;

    while (weatherParticles.length < targetCount) {
      weatherParticles.push(createWeatherParticle(weatherId));
    }

    for (let i = weatherParticles.length - 1; i >= 0; i--) {
      const wp = weatherParticles[i];
      if (wp.kind === "snow") {
        wp.sway += dt * (1.8 + wp.depth * 1.1);
        const parallax = 0.06 + wp.depth * 0.07;
        wp.x -= (16 + speed * parallax + Math.sin(wp.sway) * 18) * dt;
        wp.y += wp.speed * dt;
      } else {
        wp.x -= (wp.speed * 0.36 + speed * 0.2) * dt;
        wp.y += wp.speed * dt;
      }

      if (wp.y > height + 12 || wp.x < -50) {
        if (!activeWeather || wp.kind !== weatherId || weatherParticles.length > targetCount) {
          weatherParticles.splice(i, 1);
        } else {
          wp.x = Math.random() * (width + 260);
          wp.y = -15;
        }
      }
    }
  }

  // ==========================================
  // 12. HINTERGRUND-WELTEN (FREIBAD BIS KOSMOS)
  // ==========================================
  function drawBiomeLayer(biomeId, alpha, env) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const now = performance.now();

    if (biomeId === "pool") {
      // 1. Vögel weit oben am Sommerhimmel (sanfte Parallaxe, nie mit Hindernissen verwechselbar)
      const birdSlotW = 320;
      const birdScroll = worldOffset * 0.09 + now * 0.012;
      const birdBase = Math.floor(birdScroll / birdSlotW);
      const birdShift = birdScroll - birdBase * birdSlotW;
      ctx.strokeStyle = "rgba(241, 245, 249, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      for (let s = -1; s <= Math.ceil(width / birdSlotW) + 1; s++) {
        const bIdx = birdBase + s;
        const bx = s * birdSlotW - birdShift;
        const baseY = groundY - 128 - hash(bIdx + 17) * 52;
        const flockCount = hash(bIdx + 5) > 0.45 ? 3 : 2;
        for (let k = 0; k < flockCount; k++) {
          const fx = bx + 60 + k * 24 + (k % 2) * 6;
          const fy = baseY + k * 9 + Math.sin(now * 0.003 + bIdx + k) * 3;
          const flap = Math.sin(now * 0.009 + bIdx * 1.7 + k * 1.1) * 3.2;
          ctx.beginPath();
          ctx.moveTo(fx - 7, fy - 1 + flap);
          ctx.quadraticCurveTo(fx - 3, fy - 4.5 + flap * 0.4, fx, fy);
          ctx.quadraticCurveTo(fx + 3, fy - 4.5 + flap * 0.4, fx + 7, fy - 1 + flap);
          ctx.stroke();
        }
      }

      // 2. Grüne Liegewiese & weiche Bäume/Hecken im Hintergrund
      ctx.fillStyle = "rgba(34, 139, 84, 0.34)";
      ctx.fillRect(0, groundY - 46, width, 15);
      ctx.fillStyle = "rgba(22, 101, 52, 0.24)";
      ctx.fillRect(0, groundY - 46, width, 3);

      // 3. Durchgehendes Schwimmbecken (Wasser, Wellen-Glanz, Schwimmleinen & Schwimmer)
      ctx.fillStyle = "rgba(14, 165, 233, 0.42)";
      ctx.fillRect(0, groundY - 31, width, 22);
      ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
      ctx.fillRect(0, groundY - 31, width, 5);

      // Feiner Wasser-Schimmer
      ctx.strokeStyle = "rgba(224, 242, 254, 0.34)";
      ctx.lineWidth = 1.2;
      const shimStep = 76;
      const shimShift = (worldOffset * 0.22 + now * 0.015) % shimStep;
      ctx.beginPath();
      for (let sx = -shimStep; sx <= width + shimStep; sx += shimStep) {
        const x0 = sx - shimShift;
        ctx.moveTo(x0, groundY - 26);
        ctx.lineTo(x0 + 22, groundY - 26);
        ctx.moveTo(x0 + 34, groundY - 15);
        ctx.lineTo(x0 + 54, groundY - 15);
      }
      ctx.stroke();

      // Schwimmleine quer durchs Becken
      const buoyStep = 46;
      const buoyScroll = worldOffset * 0.22;
      const buoyBase = Math.floor(buoyScroll / buoyStep);
      const buoyShift = buoyScroll - buoyBase * buoyStep;
      for (let s = -1; s <= Math.ceil(width / buoyStep) + 1; s++) {
        const idxB = buoyBase + s;
        const bx = s * buoyStep - buoyShift;
        const mod = ((idxB % 3) + 3) % 3;
        ctx.fillStyle = mod === 0
          ? "rgba(255, 255, 255, 0.72)"
          : mod === 1
            ? "rgba(56, 189, 248, 0.82)"
            : "rgba(248, 113, 113, 0.68)";
        ctx.fillRect(bx, groundY - 21.5, 11, 2.8);
      }

      // Kleine Schwimmer im Becken (ziehen ruhig ihre Bahnen)
      const swimSlot = 260;
      const swimScroll = worldOffset * 0.22 - now * 0.014;
      const swimBase = Math.floor(swimScroll / swimSlot);
      const swimShift = swimScroll - swimBase * swimSlot;
      for (let s = -1; s <= Math.ceil(width / swimSlot) + 1; s++) {
        const swIdx = swimBase + s;
        const sx = s * swimSlot - swimShift + 70;
        const sy = ((swIdx % 2) + 2) % 2 === 0 ? groundY - 14.5 : groundY - 25.5;
        const stroke = Math.sin(now * 0.008 + swIdx * 2.1);

        // Kleine weiße Kielwelle hinter dem Schwimmer
        ctx.strokeStyle = "rgba(224, 242, 254, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - 18, sy + 1);
        ctx.lineTo(sx - 4, sy + 0.5);
        ctx.stroke();

        // Kopf mit bunter Badekappe & Kraul-Arm
        ctx.fillStyle = ((swIdx % 2) + 2) % 2 === 0 ? "rgba(250, 204, 21, 0.78)" : "rgba(248, 113, 113, 0.78)";
        ctx.beginPath();
        ctx.arc(sx, sy - 1.5, 2.6, 0, Math.PI * 2);
        ctx.fill();

        if (stroke > 0) {
          ctx.strokeStyle = "rgba(241, 245, 249, 0.72)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx - 3, sy);
          ctx.quadraticCurveTo(sx + 1, sy - 5.5 * stroke, sx + 5.5, sy - 1);
          ctx.stroke();
        }
      }

      // Heller Beckenrand direkt hinter der Laufbahn
      ctx.fillStyle = "rgba(224, 242, 254, 0.34)";
      ctx.fillRect(0, groundY - 9, width, 9);

      // 4. Vier lebendige Freibad-Szenen (Sprungturm+Springer, Beachvolleyball, Kiosk, Umkleide+Rutsche)
      const slotW = 340;
      const scroll = worldOffset * 0.2;
      const baseSlot = Math.floor(scroll / slotW);
      const shift = scroll - baseSlot * slotW;

      for (let s = -1; s <= Math.ceil(width / slotW) + 1; s++) {
        const idx = baseSlot + s;
        const bx = s * slotW - shift;
        const scene = ((idx % 4) + 4) % 4;

        // Dezente Bäume/Hecken im Hintergrund pro Abschnitt
        ctx.fillStyle = "rgba(22, 101, 52, 0.36)";
        ctx.beginPath();
        ctx.arc(bx + 290, groundY - 50, 16, 0, Math.PI * 2);
        ctx.arc(bx + 308, groundY - 46, 13, 0, Math.PI * 2);
        ctx.arc(bx + 276, groundY - 45, 12, 0, Math.PI * 2);
        ctx.fill();

        if (scene === 0) {
          // SZENE 0: Sprungturm (1m / 3m / 5m) + animierte Leute, die ins Becken springen!
          const tx = bx + 62;
          ctx.fillStyle = "rgba(241, 245, 249, 0.62)";
          ctx.fillRect(tx, groundY - 94, 9, 63);
          ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
          ctx.fillRect(tx + 6, groundY - 94, 3, 63);

          // 3 Sprungplattformen (1m, 3m, 5m) nach rechts übers Wasser
          ctx.fillStyle = "rgba(2, 132, 199, 0.66)";
          ctx.fillRect(tx - 2, groundY - 52, 24, 3.5);
          ctx.fillRect(tx - 2, groundY - 72, 28, 3.8);
          ctx.fillRect(tx - 2, groundY - 94, 32, 4.2);

          // Feine Leiter links am Turm
          ctx.strokeStyle = "rgba(226, 232, 240, 0.55)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx - 3, groundY - 31);
          ctx.lineTo(tx - 3, groundY - 94);
          ctx.stroke();

          // Animierter Springer vom 3m-Brett ins Schwimmbecken
          const p = ((now * 0.00042 + Math.abs(idx) * 0.31) % 1);
          const boardX = tx + 24;
          const boardY = groundY - 73;
          const entryX = boardX + 42;
          const waterY = groundY - 19;

          if (p < 0.24) {
            // Steht & wippt kurz vorne auf dem 3m-Brett
            const bounce = Math.sin((p / 0.24) * Math.PI * 2) * 1.6;
            ctx.fillStyle = "rgba(30, 41, 59, 0.66)";
            ctx.beginPath();
            ctx.arc(boardX, boardY - 11 + bounce, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(30, 41, 59, 0.66)";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(boardX, boardY - 8.5 + bounce);
            ctx.lineTo(boardX, boardY - 1 + bounce);
            ctx.stroke();
          } else if (p < 0.64) {
            // Sprungbogen ins Wasser (Parabel)
            const u = (p - 0.24) / 0.40;
            const dx = boardX + u * (entryX - boardX);
            const dy = boardY - 56 * u + 110 * u * u;
            const angle = -0.7 + u * 2.5;
            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate(angle);
            ctx.fillStyle = "rgba(30, 41, 59, 0.68)";
            ctx.beginPath();
            ctx.arc(0, -5, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(30, 41, 59, 0.68)";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(0, -2.5);
            ctx.lineTo(0, 5.5);
            ctx.stroke();
            ctx.restore();
          } else if (p < 0.90) {
            // Weißer Wasserspritzer & sich ausbreitender Ring im Becken
            const sp = (p - 0.64) / 0.26;
            const spAlpha = (1 - sp) * 0.85;
            ctx.strokeStyle = `rgba(255, 255, 255, ${spAlpha.toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(entryX, waterY + 1, 4 + sp * 16, 1.5 + sp * 3.5, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = `rgba(224, 242, 254, ${spAlpha.toFixed(2)})`;
            const dropH = Math.sin(sp * Math.PI) * 14;
            ctx.beginPath();
            ctx.arc(entryX - 5 - sp * 5, waterY - dropH * 0.8, 2.2 * (1 - sp * 0.5), 0, Math.PI * 2);
            ctx.arc(entryX, waterY - dropH, 2.6 * (1 - sp * 0.4), 0, Math.PI * 2);
            ctx.arc(entryX + 5 + sp * 5, waterY - dropH * 0.75, 2.2 * (1 - sp * 0.5), 0, Math.PI * 2);
            ctx.fill();
          }

          // Zwei Sonnenschirme rechts daneben auf der Wiese
          [bx + 185, bx + 236].forEach((ux, ui) => {
            ctx.strokeStyle = "rgba(226, 232, 240, 0.55)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(ux, groundY - 34);
            ctx.lineTo(ux, groundY - 62);
            ctx.stroke();
            ctx.fillStyle = ui === 0 ? "rgba(2, 132, 199, 0.56)" : "rgba(45, 212, 191, 0.56)";
            ctx.beginPath();
            ctx.arc(ux, groundY - 58, 17, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
          });
        } else if (scene === 1) {
          // SZENE 1: Beachvolleyball-Feld mit Netz, 2 Spielern & fliegendem Ball!
          const fx = bx + 34;
          const fw = 176;

          // Warmes Sandfeld auf der Liegewiese + dezente Außenlinie
          ctx.fillStyle = "rgba(253, 224, 130, 0.54)";
          ctx.beginPath();
          ctx.roundRect(fx, groundY - 45, fw, 13, 3);
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
          ctx.lineWidth = 1;
          ctx.strokeRect(fx + 5, groundY - 43, fw - 10, 9);

          // Schräges Volleyball-Netz in der Feldmitte (sofort erkennbar)
          const nx1 = fx + fw * 0.5 - 6;
          const ny1 = groundY - 44;
          const nx2 = fx + fw * 0.5 + 8;
          const ny2 = groundY - 34;

          ctx.strokeStyle = "rgba(226, 232, 240, 0.75)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(nx1, ny1);
          ctx.lineTo(nx1, ny1 - 24);
          ctx.moveTo(nx2, ny2);
          ctx.lineTo(nx2, ny2 - 24);
          ctx.stroke();

          // Netz-Fläche + weiße Oberkante & Gitter-Linien
          ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
          ctx.beginPath();
          ctx.moveTo(nx1, ny1 - 24);
          ctx.lineTo(nx2, ny2 - 24);
          ctx.lineTo(nx2, ny2 - 11);
          ctx.lineTo(nx1, ny1 - 11);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(nx1, ny1 - 24);
          ctx.lineTo(nx2, ny2 - 24);
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(nx1, ny1 - 17.5);
          ctx.lineTo(nx2, ny2 - 17.5);
          ctx.moveTo((nx1 + nx2) * 0.5, (ny1 + ny2) * 0.5 - 24);
          ctx.lineTo((nx1 + nx2) * 0.5, (ny1 + ny2) * 0.5 - 11);
          ctx.stroke();

          // Animierter Volleyball-Ballwechsel (Parabel übers Netz)
          const vPhase = ((now * 0.0012 + Math.abs(idx) * 0.43) % 2);
          const dir = vPhase < 1 ? vPhase : 2 - vPhase;
          const leftPX = fx + 40;
          const rightPX = fx + fw - 40;
          const ballX = leftPX + dir * (rightPX - leftPX);
          const ballY = groundY - 52 - Math.sin(dir * Math.PI) * 32;

          // Zwei kleine Spieler links & rechts (hüpfen leicht, wenn der Ball auf ihrer Seite ist)
          const leftHop = dir < 0.16 ? Math.sin((1 - dir / 0.16) * Math.PI) * 5 : 0;
          const rightHop = dir > 0.84 ? Math.sin(((dir - 0.84) / 0.16) * Math.PI) * 5 : 0;
          [
            { px: leftPX, hop: leftHop, col: "rgba(239, 68, 68, 0.72)" },
            { px: rightPX, hop: rightHop, col: "rgba(2, 132, 199, 0.72)" }
          ].forEach((pl) => {
            const py = groundY - 37 - pl.hop;
            ctx.fillStyle = "rgba(30, 41, 59, 0.65)";
            ctx.beginPath();
            ctx.arc(pl.px, py - 12, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = pl.col;
            ctx.fillRect(pl.px - 2.3, py - 9, 4.6, 5.5);
            ctx.strokeStyle = "rgba(30, 41, 59, 0.6)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(pl.px - 1, py - 3.5);
            ctx.lineTo(pl.px - 2, py + 1);
            ctx.moveTo(pl.px + 1, py - 3.5);
            ctx.lineTo(pl.px + 2, py + 1);
            ctx.stroke();
          });

          // Volleyball
          ctx.fillStyle = "rgba(254, 240, 138, 0.92)";
          ctx.strokeStyle = "rgba(30, 41, 59, 0.45)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(ballX, ballY, 3.2, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        } else if (scene === 2) {
          // SZENE 2: Freibad-Kiosk mit Streifen-Markise, Tresen & Liegewiese
          const kx = bx + 42;
          const ky = groundY - 34;

          // Kiosk-Häuschen
          ctx.fillStyle = "rgba(248, 250, 252, 0.68)";
          ctx.beginPath();
          ctx.roundRect(kx, ky - 44, 92, 44, [4, 4, 0, 0]);
          ctx.fill();

          // Dunkles Verkaufsfenster & Holz-Tresen
          ctx.fillStyle = "rgba(15, 23, 42, 0.56)";
          ctx.fillRect(kx + 12, ky - 30, 68, 17);
          ctx.fillStyle = "rgba(217, 119, 6, 0.72)";
          ctx.fillRect(kx + 9, ky - 14, 74, 4);

          // Rot-weiß gestreifte Kiosk-Markise
          for (let m = 0; m < 8; m++) {
            ctx.fillStyle = m % 2 === 0 ? "rgba(239, 68, 68, 0.72)" : "rgba(255, 255, 255, 0.8)";
            ctx.fillRect(kx - 3 + m * 12.25, ky - 40, 12.25, 10);
          }

          // Kleines Dach-Schild "KIOSK"
          ctx.fillStyle = "rgba(2, 132, 199, 0.78)";
          ctx.beginPath();
          ctx.roundRect(kx + 22, ky - 56, 48, 13, 3);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
          ctx.font = "800 8px -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("KIOSK", kx + 46, ky - 49.2);

          // Sonnenschirm + bunte Badetücher auf der Liegewiese rechts vom Kiosk
          ctx.fillStyle = "rgba(244, 114, 182, 0.55)";
          ctx.fillRect(kx + 114, groundY - 39, 26, 5);
          ctx.fillStyle = "rgba(250, 204, 21, 0.55)";
          ctx.fillRect(kx + 150, groundY - 41, 24, 5);

          const ux = kx + 142;
          ctx.strokeStyle = "rgba(226, 232, 240, 0.58)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ux, groundY - 35);
          ctx.lineTo(ux, groundY - 64);
          ctx.stroke();
          ctx.fillStyle = "rgba(250, 204, 21, 0.62)";
          ctx.beginPath();
          ctx.arc(ux, groundY - 60, 18, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          // SZENE 3: Freibad-Umkleide mit Fahne & geschwungene Wasserrutsche ins Becken
          const hx = bx + 34;
          ctx.fillStyle = "rgba(30, 58, 138, 0.46)";
          ctx.beginPath();
          ctx.roundRect(hx, groundY - 68, 78, 34, [10, 10, 0, 0]);
          ctx.fill();
          ctx.fillStyle = "rgba(186, 230, 253, 0.48)";
          ctx.fillRect(hx + 10, groundY - 58, 18, 13);
          ctx.fillRect(hx + 34, groundY - 58, 18, 13);
          ctx.fillRect(hx + 57, groundY - 58, 12, 24);

          // Flatternde LP-SWIM-Fahne neben dem Gebäude
          const wave = Math.sin(now * 0.008 + idx) * 2.8;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hx + 94, groundY - 34);
          ctx.lineTo(hx + 94, groundY - 82);
          ctx.stroke();
          ctx.fillStyle = "rgba(56, 189, 248, 0.78)";
          ctx.beginPath();
          ctx.moveTo(hx + 94, groundY - 82);
          ctx.lineTo(hx + 114, groundY - 77 + wave);
          ctx.lineTo(hx + 94, groundY - 72);
          ctx.closePath();
          ctx.fill();

          // Klassische Freibad-Wasserrutsche, die ins Becken mündet
          const rx = bx + 168;
          ctx.strokeStyle = "rgba(203, 213, 225, 0.62)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(rx + 6, groundY - 34);
          ctx.lineTo(rx + 6, groundY - 82);
          ctx.moveTo(rx + 28, groundY - 34);
          ctx.lineTo(rx + 28, groundY - 58);
          ctx.stroke();

          ctx.strokeStyle = "rgba(250, 204, 21, 0.76)";
          ctx.lineWidth = 6.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(rx + 4, groundY - 80);
          ctx.bezierCurveTo(rx + 24, groundY - 78, rx + 24, groundY - 48, rx + 58, groundY - 26);
          ctx.stroke();

          ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(rx + 4, groundY - 80);
          ctx.bezierCurveTo(rx + 24, groundY - 78, rx + 24, groundY - 48, rx + 58, groundY - 26);
          ctx.stroke();

          // Kleines Wasser-Plätschern am Rutschen-Auslauf im Becken
          const slSplash = 0.5 + 0.5 * Math.sin(now * 0.012 + idx);
          ctx.fillStyle = `rgba(224, 242, 254, ${(0.35 + slSplash * 0.4).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(rx + 62, groundY - 24, 6 + slSplash * 4, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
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
          ctx.fillStyle = "rgba(226, 232, 240, 0.52)";
          ctx.beginPath();
          ctx.moveTo(lx - 7, groundY - 14);
          ctx.lineTo(lx - 4, groundY - 74);
          ctx.lineTo(lx + 4, groundY - 74);
          ctx.lineTo(lx + 7, groundY - 14);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(220, 38, 38, 0.52)";
          ctx.fillRect(lx - 5.5, groundY - 46, 11, 10);
          ctx.fillRect(lx - 4.6, groundY - 64, 9.2, 8);
          ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
          ctx.fillRect(lx - 5.5, groundY - 76, 11, 2.5);
          ctx.beginPath();
          ctx.moveTo(lx - 4.5, groundY - 82);
          ctx.lineTo(lx, groundY - 88);
          ctx.lineTo(lx + 4.5, groundY - 82);
          ctx.closePath();
          ctx.fill();

          const beam = env ? env.lighthouseBeam : 0;
          if (beam > 0.01) {
            ctx.save();
            ctx.globalAlpha = alpha * beam;
            ctx.fillStyle = "rgba(254, 240, 138, 0.92)";
            ctx.beginPath();
            ctx.arc(lx, groundY - 79, 3.6, 0, Math.PI * 2);
            ctx.fill();

            const sweep = Math.sin(now * 0.0014 + idx * 1.7) * 16;
            const beamGrad = ctx.createLinearGradient(lx, groundY - 79, lx + 175, groundY - 98 + sweep);
            beamGrad.addColorStop(0, "rgba(255, 243, 176, 0.44)");
            beamGrad.addColorStop(1, "rgba(255, 243, 176, 0)");
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(lx, groundY - 79);
            ctx.lineTo(lx + 180, groundY - 122 + sweep);
            ctx.lineTo(lx + 180, groundY - 60 + sweep);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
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
    } else if (biomeId === "harbor") {
      const slotW = 280;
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

        if (idx % 3 === 0) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bx + 140, groundY);
          ctx.lineTo(bx + 140, groundY - 96);
          ctx.lineTo(bx + 180, groundY - 96);
          ctx.moveTo(bx + 174, groundY - 96);
          ctx.lineTo(bx + 174, groundY - 72);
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
        ctx.fillStyle = c % 2 === 0 ? "rgba(248, 250, 252, 0.55)" : "rgba(56, 189, 248, 0.55)";
        ctx.fillRect(carX, bridgeY - 4, 12, 4);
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

        ctx.fillStyle = "#0284c7";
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
      const jagged = env.mtnJagged;

      for (let x = -step; x <= width + step * 2; x += step) {
        const idx = Math.floor((worldOffset * 0.06 + x) / step);
        const h1 = (Math.sin(idx * 1.7) * 40 + Math.cos(idx * 0.65) * 20) * jagged;
        ctx.lineTo(x - shift, groundY - 118 - h1);
      }
      ctx.lineTo(width + step, groundY);
      ctx.closePath();
      ctx.fill();

      if (env.snowCapAlpha > 0.01) {
        ctx.globalAlpha = (1 - env.spaceFactor) * env.snowCapAlpha;
        ctx.fillStyle = "rgba(241, 245, 249, 0.58)";
        for (let x = -step; x <= width + step * 2; x += step) {
          const idx = Math.floor((worldOffset * 0.06 + x) / step);
          const h1 = (Math.sin(idx * 1.7) * 40 + Math.cos(idx * 0.65) * 20) * jagged;
          if (h1 > 20) {
            const px = x - shift;
            const py = groundY - 118 - h1;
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
        ctx.lineTo(x - shift, groundY - 56 - h2);
      }
      ctx.lineTo(width + step, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawBiomeLayer(env.b1Id, 1 - env.blend, env);
    if (env.blend > 0.01) drawBiomeLayer(env.b2Id, env.blend, env);

    const [r, g, b] = env.skyBotRGB;
    const hazeGrad = ctx.createLinearGradient(0, groundY - 75, 0, groundY);
    hazeGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
    hazeGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.32)`);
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

    ctx.fillStyle = env.spaceFactor > 0.5 ? "rgba(125, 211, 252, 0.85)" : "rgba(255, 255, 255, 0.45)";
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
  // 13. RIVALEN-MARKER, POWER-UPS & CENT-MÜNZEN
  // ==========================================
  function drawRivalMarkers() {
    if (gameState !== STATE.PLAYING) return;

    const targetBestMeters = runIsOnline
      ? (isCampaignCurrentlyActive() ? saveData.eventBestMeters : saveData.bestMeters)
      : saveData.stats.longestMeters;

    if (targetBestMeters > 20) {
      const bestX = player.x + (targetBestMeters - meters) * 28;
      if (bestX > -60 && bestX < width + 60) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 209, 102, 0.82)";
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bestX, groundY - 142);
        ctx.lineTo(bestX, groundY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(12, 22, 42, 0.86)";
        ctx.beginPath();
        ctx.roundRect(bestX - 58, groundY - 164, 116, 22, 6);
        ctx.fill();
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#ffd166";
        ctx.font = "800 10.5px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`★ REKORD ${formatMeters(targetBestMeters)}m`, bestX, groundY - 149);
        ctx.restore();
      }
    }

    for (const r of runRivalMarkers) {
      const rx = player.x + (r.meters - meters) * 28;
      if (rx < -80 || rx > width + 80) continue;

      ctx.save();
      const accent = r.isFriend ? "#38bdf8" : "#2dd4bf";

      ctx.strokeStyle = r.passed ? "rgba(74, 222, 128, 0.65)" : accent;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx, groundY - 110);
      ctx.lineTo(rx, groundY);
      ctx.stroke();
      ctx.setLineDash([]);

      const label = `${r.name} · ${formatMeters(r.meters)}m`;
      ctx.font = "800 10px -apple-system, sans-serif";
      const tw = ctx.measureText(label).width + 18;

      ctx.fillStyle = "rgba(12, 20, 38, 0.86)";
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
      const yOff = Math.sin(pu.bob) * (pu.flying ? 5 : 4);
      ctx.save();
      ctx.translate(pu.x, pu.y + yOff);

      if (pu.flying) {
        const flap = Math.sin(pu.bob * 2.2) * 5;
        ctx.strokeStyle = "rgba(224, 242, 254, 0.45)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(18, -3);
        ctx.lineTo(32, -3);
        ctx.moveTo(16, 4);
        ctx.lineTo(27, 4);
        ctx.stroke();

        ctx.fillStyle = "rgba(248, 250, 252, 0.88)";
        ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
        ctx.lineWidth = 1;
        [-1, 1].forEach((dir) => {
          ctx.beginPath();
          ctx.moveTo(dir * 13, 0);
          ctx.quadraticCurveTo(dir * 21, -10 + flap, dir * 26, -3 + flap * 0.7);
          ctx.quadraticCurveTo(dir * 20, 4 + flap * 0.3, dir * 13, 3);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        });
      }

      if (pu.kind === "bubble2x") {
        const bubbleGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 19);
        bubbleGrad.addColorStop(0, "rgba(255, 255, 255, 0.6)");
        bubbleGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.34)");
        bubbleGrad.addColorStop(1, "rgba(255, 209, 102, 0.55)");
        ctx.fillStyle = bubbleGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "900 11.5px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("2×", 0, 1);
      } else {
        const colors = {
          turbo:  { bg: "rgba(56, 189, 248, 0.28)", main: "#38bdf8", icon: "⚡" },
          magnet: { bg: "rgba(244, 114, 182, 0.28)", main: "#f472b6", icon: "🧲" },
          shield: { bg: "rgba(74, 222, 128, 0.28)", main: "#4ade80", icon: "🛟" }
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
      }

      ctx.restore();
    }
  }

  function drawCoins() {
    const isDouble = powerState.bubbleTimer > 0;
    for (const c of coins) {
      const yOff = Math.sin(c.bob) * 3;
      ctx.save();
      ctx.translate(c.x, c.y + yOff);

      ctx.fillStyle = isDouble ? "rgba(56, 189, 248, 0.34)" : "rgba(255, 209, 102, 0.26)";
      ctx.beginPath();
      ctx.arc(0, 0, isDouble ? 12.5 : 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isDouble ? "#38bdf8" : "#fff8dc";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 4.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ==========================================
  // 14. LP-SWIM ATHLET & POWER-UP-EFFEKTE
  // ==========================================
  function drawPlayer(env) {
    const now = performance.now();
    const currentH = player.h;
    const progressLevel = env.biomeIndex;
    const speedRatio = gameState === STATE.PLAYING
      ? Math.max(0, Math.min(1, (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)))
      : 0;

    ctx.save();
    if (powerState.graceTimer > 0 && Math.floor(now / 80) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    if (powerState.magnetTimer > 0) {
      ctx.strokeStyle = "rgba(244, 114, 182, 0.5)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(player.x, player.y - currentH * 0.5, 30 + Math.sin(now * 0.01) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (powerState.hasShield) {
      const sy = player.y - currentH * 0.5;
      ctx.fillStyle = "rgba(74, 222, 128, 0.14)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(player.x, sy, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.6;
      [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
        ctx.beginPath();
        ctx.arc(player.x, sy, 28, a - 0.22, a + 0.22);
        ctx.stroke();
      });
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
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        ctx.beginPath();
        ctx.ellipse(-4, 0, 28, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(224, 242, 254, 0.82)";
        ctx.beginPath();
        ctx.moveTo(-22, -5);
        ctx.lineTo(-38 - Math.random() * 10, -14);
        ctx.lineTo(-24, -12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#f8fafc";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-24, -6);
        ctx.lineTo(22, -6);
        ctx.quadraticCurveTo(30, -9, 27, -15);
        ctx.lineTo(8, -19);
        ctx.lineTo(-22, -15);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = "#0284c7";
        ctx.fillRect(-19, -12, 41, 4);

        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(8, -18);
        ctx.lineTo(4, -27);
        ctx.stroke();

        // Fahrer auf dem Wellen-Gleiter (weißes T-Shirt, Föhn-Frisur & Sonnenbrille)
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.roundRect(-10, -28, 12, 13, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = "#f8d5b8";
        ctx.beginPath();
        ctx.arc(-3, -33.5, 5.6, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Föhn-Frisur
        ctx.fillStyle = "#4a2e1b";
        ctx.beginPath();
        ctx.moveTo(-8.8, -34.5);
        ctx.quadraticCurveTo(-9.5, -40.8, -1.8, -41.6);
        ctx.quadraticCurveTo(4.2, -42.2, 3.2, -37.2);
        ctx.quadraticCurveTo(-1, -37.8, -5.8, -36.5);
        ctx.lineTo(-8.2, -33.5);
        ctx.closePath();
        ctx.fill();

        // Sonnenbrille
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.roundRect(-1.5, -35.2, 5.4, 2.6, 0.9);
        ctx.fill();
      }

      ctx.restore();
      drawBubbleOverlay(now, currentH);
      ctx.restore();
      return;
    }

    // Dezente Fahrtwind-Linien erst bei höherem Tempo (kein unnatürlicher Schal mehr)
    if (gameState === STATE.PLAYING && speedRatio > 0.32) {
      const windAlpha = (speedRatio - 0.32) * 0.55;
      ctx.strokeStyle = `rgba(224, 242, 254, ${windAlpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      const wOff = (now * 0.04) % 14;
      ctx.beginPath();
      ctx.moveTo(player.x - 16 - wOff * 0.5, player.y - 34);
      ctx.lineTo(player.x - 28 - speedRatio * 10 - wOff * 0.5, player.y - 34);
      ctx.moveTo(player.x - 14 - wOff * 0.3, player.y - 22);
      ctx.lineTo(player.x - 24 - speedRatio * 8 - wOff * 0.3, player.y - 22);
      ctx.stroke();
    }

    // Bodenschatten
    const distFromGround = Math.max(0, groundY - player.y);
    const shadowScale = Math.max(0.28, 1 - distFromGround / 210);
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(player.x, groundY + 2, 15 * shadowScale, 3.6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(player.x, player.y);

    // Dezente Fortschritts-Aura (ohne shadowBlur)
    if (progressLevel >= 1) {
      const auraCol = progressLevel >= 5
        ? "rgba(255, 209, 102, 0.14)"
        : progressLevel >= 4
          ? "rgba(45, 212, 191, 0.14)"
          : "rgba(56, 189, 248, 0.10)";
      ctx.fillStyle = auraCol;
      ctx.beginPath();
      ctx.arc(0, -currentH * 0.52, 21 + progressLevel * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Aufrechtere, sportliche Haltung & leichtes Auf-und-Ab im Laufrhythmus
    const lean = gameState === STATE.PLAYING ? 0.01 + speedRatio * 0.07 : 0;
    const bob = player.grounded
      ? -Math.abs(Math.sin(player.runCycle)) * (1.7 + speedRatio * 1.4) + 0.8
      : 0;
    ctx.rotate(lean);
    ctx.scale(player.scaleX, player.scaleY);

    const outlineCol = "rgba(15, 23, 42, 0.78)";
    const hipX = 0;
    const hipY = -17.5 + bob;
    const L1 = 8.9;
    const L2 = 8.7;

    // 2-Gelenk-Bein-Berechnung (natürliches Knie, weicher Schritt am Start, dynamischer Sprint bei Tempo)
    const solveLeg = (a, isFrontJump) => {
      let fx, fy, footRot;
      if (!player.grounded) {
        const falling = Math.max(0, Math.min(1, (player.vy + 220) / 720));
        if (isFrontJump) {
          fx = 6.8 - falling * 2.2;
          fy = -6.8 + falling * 3.8;
          footRot = 0.12 - falling * 0.16;
        } else {
          fx = -8.6 + falling * 4.2;
          fy = -5.8 + falling * 2.8;
          footRot = 0.38 - falling * 0.24;
        }
      } else {
        const strideX = 6.8 + speedRatio * 5.6;
        const liftH = 3.8 + speedRatio * 4.8;
        const sinA = Math.sin(a);
        const cosA = Math.cos(a);
        fx = sinA * strideX;
        const swingLift = Math.max(0, cosA) * liftH;
        const pushLift = Math.max(0, -sinA - 0.35) * (2.6 + speedRatio * 2.8);
        fy = -2.4 - swingLift - pushLift;
        footRot = cosA > 0.12 ? 0.16 : Math.max(-0.22, Math.min(0.34, -sinA * 0.28));
      }

      const dx = fx - hipX;
      const dy = fy - hipY;
      const dist = Math.max(4.5, Math.min(L1 + L2 - 0.35, Math.hypot(dx, dy)));
      const cosAlpha = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)));
      const alpha = Math.acos(cosAlpha);
      const kneeAngle = Math.atan2(dy, dx) - alpha;
      const kx = hipX + Math.cos(kneeAngle) * L1;
      const ky = hipY + Math.sin(kneeAngle) * L1;
      return { kx, ky, fx, fy, footRot };
    };

    const drawLeg = (leg, skinCol, shortCol, slideCol) => {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Natürliches Bein (Oberschenkel -> Knie -> Knöchel)
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 5.6;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(leg.kx, leg.ky);
      ctx.lineTo(leg.fx, leg.fy);
      ctx.stroke();

      ctx.strokeStyle = skinCol;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(leg.kx, leg.ky);
      ctx.lineTo(leg.fx, leg.fy);
      ctx.stroke();

      // Sportliche Badehose am Oberschenkel
      const cuffX = hipX + (leg.kx - hipX) * 0.62;
      const cuffY = hipY + (leg.ky - hipY) * 0.62;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 8.4;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY - 0.5);
      ctx.lineTo(cuffX, cuffY);
      ctx.stroke();

      ctx.strokeStyle = shortCol;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY - 0.5);
      ctx.lineTo(cuffX, cuffY);
      ctx.stroke();

      // Klassische Badeschlappen (flache Sohle + breiter Querriemen mit weißen Streifen)
      ctx.save();
      ctx.translate(leg.fx, leg.fy + 0.5);
      ctx.rotate(leg.footRot);

      // Fuß im Schlappen
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.ellipse(2.2, -1.2, 4.6, 2, 0, Math.PI, 0);
      ctx.fill();

      // Sohle
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-3.8, -0.7, 10.6, 3.1, 1.4);
      ctx.fill(); ctx.stroke();

      // Breiter Badeschlappen-Riemen + 2 weiße Sportstreifen
      ctx.fillStyle = slideCol;
      ctx.beginPath();
      ctx.roundRect(-0.5, -3.1, 5.2, 2.9, [1.6, 1.6, 0.5, 0.5]);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0.6, -2.8, 1.1, 2.3);
      ctx.fillRect(2.6, -2.8, 1.1, 2.3);
      ctx.restore();
    };

    const drawArm = (phase, isFront) => {
      const sx = isFront ? 0.8 : -1.2;
      const sy = -30.2 + bob;
      const amp = 0.44 + speedRatio * 0.44;
      const swingA = player.grounded ? Math.sin(phase) * amp : (isFront ? -0.58 : 0.52);

      // Oberarm -> angewinkelter Ellbogen -> locker geschwungener Unterarm
      const ex = sx + Math.sin(swingA) * 7.2;
      const ey = sy + Math.cos(swingA) * 7.2;
      const foreA = swingA + 1.05 + speedRatio * 0.3;
      const hx = ex + Math.sin(foreA) * 6.4;
      const hy = ey + Math.cos(foreA) * 6.4;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Haut-Arm
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = isFront ? "#f8d5b8" : "#dfb18e";
      ctx.lineWidth = 3.1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Kurzer weißer T-Shirt-Ärmel oben an der Schulter
      const slX = sx + (ex - sx) * 0.52;
      const slY = sy + (ey - sy) * 0.52;
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 7.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(slX, slY);
      ctx.stroke();

      ctx.strokeStyle = isFront ? "#ffffff" : "#e2e8f0";
      ctx.lineWidth = 5.1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(slX, slY);
      ctx.stroke();
    };

    const frontLeg = solveLeg(player.runCycle, true);
    const backLeg = solveLeg(player.runCycle + Math.PI, false);

    // 1. Hinterer Arm & hinteres Bein
    drawArm(player.runCycle, false);
    drawLeg(backLeg, "#dfb18e", "#b91c1c", "#b91c1c");

    // 2. Schlichtes weißes T-Shirt (sauberer, sportlicher Schnitt mit leichter Schattierung)
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.25;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-6.2, -32.2 + bob);
    ctx.quadraticCurveTo(0.5, -33.4 + bob, 6.6, -32 + bob);
    ctx.lineTo(5.6, -18.8 + bob);
    ctx.lineTo(-5.8, -18.8 + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Dezente Stoff-Schattierung am Rücken & Kragen-Kante
    ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
    ctx.beginPath();
    ctx.moveTo(-6, -31.8 + bob);
    ctx.lineTo(-2.2, -32.2 + bob);
    ctx.lineTo(-2.6, -19.2 + bob);
    ctx.lineTo(-5.5, -19.2 + bob);
    ctx.closePath();
    ctx.fill();

    // 3. Sportliche rote Badehose (mit weißem Bund & Sportstreifen)
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.roundRect(-6.1, -20.2 + bob, 12.2, 6.4, [2, 2, 3, 3]);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-5.6, -19.8 + bob, 11.2, 1.6);
    ctx.fillRect(-0.8, -18.1 + bob, 1.8, 3.8);

    // 4. Vorderes Bein mit Badeschlappen
    drawLeg(frontLeg, "#f8d5b8", "#dc2626", "#dc2626");

    // 5. Hals, Kopf, Sonnenbrille & Föhn-Frisur
    const headX = 1.2;
    const headY = -38.2 + bob;

    ctx.fillStyle = "#ecc19e";
    ctx.fillRect(-1.4, -34.2 + bob, 4.2, 3.4);

    ctx.fillStyle = "#f8d5b8";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(headX, headY, 6.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Kleines Ohr
    ctx.fillStyle = "#efc5a3";
    ctx.beginPath();
    ctx.arc(headX - 4.4, headY + 0.6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Markante Föhn-Frisur (voluminöse, nach oben & hinten geföhnte Welle)
    const hairWind = speedRatio * 1.4;
    ctx.fillStyle = "#4a2e1b";
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(headX - 5.6, headY - 0.5);
    ctx.quadraticCurveTo(headX - 7.8 - hairWind, headY - 6.4, headX - 2.2 - hairWind * 0.5, headY - 8.6);
    ctx.quadraticCurveTo(headX + 5.2, headY - 10.6, headX + 7.2, headY - 5.4);
    ctx.quadraticCurveTo(headX + 4.8, headY - 3.2, headX + 1.8, headY - 4.2);
    ctx.quadraticCurveTo(headX - 2.4, headY - 4.8, headX - 3.6, headY - 1.4);
    ctx.lineTo(headX - 4.8, headY + 1);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Dezenter Haar-Glanz in der Föhnwelle
    ctx.strokeStyle = "#7c5134";
    ctx.lineWidth = 1.25;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(headX - 3.2, headY - 6.6);
    ctx.quadraticCurveTo(headX + 1.4, headY - 8.2, headX + 4.8, headY - 6.4);
    ctx.stroke();

    // Coole dunkle Sonnenbrille (Bügel + Gläser + feiner Lichtreflex)
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(headX - 4.2, headY - 0.4);
    ctx.lineTo(headX + 1.8, headY - 0.8);
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(headX + 1.2, headY - 2.3, 5.8, 3.2, 1.1);
    ctx.fill();
    ctx.fillStyle = "rgba(186, 230, 253, 0.72)";
    ctx.fillRect(headX + 2.4, headY - 1.7, 2.3, 1.1);

    // 6. Vorderer Arm mit weißem T-Shirt-Ärmel
    drawArm(player.runCycle + Math.PI, true);

    ctx.restore();

    ctx.save();
    drawBubbleOverlay(now, currentH);
    ctx.restore();
  }

  function drawBubbleOverlay(now, currentH) {
    if (powerState.bubbleTimer <= 0) return;
    const cx = player.x;
    const cy = player.y - currentH * 0.52;
    const pulse = Math.sin(now * 0.008) * 2.2;
    const r = 34 + pulse;

    const grad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, r);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
    grad.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
    grad.addColorStop(1, "rgba(255, 209, 102, 0.34)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 209, 102, 0.82)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, Math.PI * 1.15, Math.PI * 1.48);
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(cx - 13, cy - r - 11, 26, 15, 7);
    ctx.fill();
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.font = "900 9.5px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("2×", cx, cy - r - 0.5);
  }

  // ==========================================
  // 15. DETAILREICHE THEMEN-HINDERNISSE
  // ==========================================
  function drawObstacles() {
    const now = performance.now();
    const blinkOn = Math.floor(now / 340) % 2 === 0;

    for (const obs of obstacles) {
      ctx.save();
      const b = obs.biomeId;
      const seed = obs.seed || 0;

      if (obs.type !== "bird") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
        ctx.beginPath();
        ctx.ellipse(obs.x + obs.w * 0.5, obs.y + 1.5, obs.w * 0.54, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
      ctx.lineWidth = 1.3;

      if (obs.type === "small") {
        if (b === "pool") {
          if (obs.variant === 0) {
            // Schlichter Startblock (klarer Sockel, schräge Startplatte & Bahn-Nummer)
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.moveTo(obs.x + 12, obs.y);
            ctx.lineTo(obs.x + 15, obs.y - 22);
            ctx.lineTo(obs.x + 34, obs.y - 24);
            ctx.lineTo(obs.x + 36, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Schräge blaue Startplatte mit heller Kante
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.moveTo(obs.x + 6, obs.y - 21);
            ctx.lineTo(obs.x + 39, obs.y - 27);
            ctx.lineTo(obs.x + 40, obs.y - 21.5);
            ctx.lineTo(obs.x + 7, obs.y - 16);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "#7dd3fc";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(obs.x + 8, obs.y - 20.8);
            ctx.lineTo(obs.x + 37, obs.y - 26);
            ctx.stroke();

            ctx.fillStyle = "#0284c7";
            ctx.font = "900 10px -apple-system, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("1", obs.x + 24, obs.y - 6.5);
          } else if (obs.variant === 1) {
            // Rettungsring am Pfahl (jetzt im Freibad, sauber gerahmt)
            ctx.fillStyle = "#cbd5e1";
            ctx.beginPath();
            ctx.roundRect(obs.x + 17, obs.y - 33, 12, 33, [4, 4, 1, 1]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#64748b";
            ctx.fillRect(obs.x + 15, obs.y - 3.5, 16, 3.5);

            const rx = obs.x + 23;
            const ry = obs.y - 15.5;
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(rx, ry, 13.4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 4.8;
            [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
              ctx.beginPath();
              ctx.arc(rx, ry, 9.9, a - 0.28, a + 0.28);
              ctx.stroke();
            });

            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(rx, ry, 13.4, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.arc(rx, ry, 6.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 2 || obs.variant === 4) {
            // Bademeister im Stuhl mit Pfeife um den Hals & Warnschild ("ACHTUNG!" / "RUTSCHIG!")
            const isSlippery = obs.variant === 4;
            const signLabel = isSlippery ? "RUTSCHIG!" : "ACHTUNG!";

            // Klappstuhl-Gestell
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 2.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(obs.x + 19, obs.y - 1);
            ctx.lineTo(obs.x + 22, obs.y - 9.5);
            ctx.lineTo(obs.x + 34, obs.y - 9.5);
            ctx.lineTo(obs.x + 37, obs.y - 20);
            ctx.moveTo(obs.x + 34, obs.y - 9.5);
            ctx.lineTo(obs.x + 36, obs.y - 1);
            ctx.stroke();

            // Beine
            ctx.strokeStyle = "#f5cba7";
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(obs.x + 20, obs.y - 9);
            ctx.lineTo(obs.x + 15, obs.y - 8);
            ctx.lineTo(obs.x + 13, obs.y - 1.5);
            ctx.stroke();

            // Rote Bademeister-Shorts
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.2;
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.roundRect(obs.x + 18, obs.y - 13, 13.5, 5.8, 2.5);
            ctx.fill(); ctx.stroke();

            // Rotes Bademeister-Shirt mit weißem Streifen
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.roundRect(obs.x + 24.5, obs.y - 20, 7.8, 8.2, 3);
            ctx.fill(); ctx.stroke();

            // Kordel & silberne Trillerpfeife um den Hals
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(obs.x + 27, obs.y - 19.8);
            ctx.lineTo(obs.x + 25.5, obs.y - 15.2);
            ctx.lineTo(obs.x + 29, obs.y - 19.5);
            ctx.stroke();
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.arc(obs.x + 25.4, obs.y - 14.8, 1.8, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Kopf mit Sonnenbrille & rotem Bademeister-Cap
            ctx.fillStyle = "#f5cba7";
            ctx.beginPath();
            ctx.arc(obs.x + 28, obs.y - 23.2, 4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.arc(obs.x + 28, obs.y - 24, 4.1, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(obs.x + 22.8, obs.y - 24.6, 5.5, 1.4);
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(obs.x + 24.4, obs.y - 23.2, 3.4, 1.5);

            // Hochgehaltener Arm + Schild-Stab
            ctx.strokeStyle = "#f5cba7";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(obs.x + 25.5, obs.y - 17.5);
            ctx.lineTo(obs.x + 20.5, obs.y - 24.5);
            ctx.stroke();

            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(obs.x + 20.5, obs.y - 22);
            ctx.lineTo(obs.x + 20.5, obs.y - 28);
            ctx.stroke();

            // Gelb-rotes Bademeister-Warnschild ("ACHTUNG!" / "RUTSCHIG!")
            ctx.fillStyle = "#facc15";
            ctx.strokeStyle = "#dc2626";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(obs.x - 2, obs.y - 42, 50, 14.5, 3.5);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0f172a";
            ctx.font = "900 7.9px -apple-system, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(signLabel, obs.x + 23, obs.y - 34.5);
          } else {
            // Schwimmleinen-Aufrollwagen mit Wellenbrecher-Scheiben, Kurbel & Rollen
            // Kurzes herabhängendes Leinen-Ende links
            const floatCols = ["#ef4444", "#f8fafc", "#0284c7"];
            floatCols.forEach((fc, fi) => {
              ctx.fillStyle = fc;
              ctx.beginPath();
              ctx.arc(obs.x + 8.5, obs.y - 14 + fi * 3.8, 2.2, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
            });

            // Edelstahl-Gestell
            ctx.fillStyle = "#cbd5e1";
            ctx.fillRect(obs.x + 9, obs.y - 23, 3.5, 19);
            ctx.fillRect(obs.x + 34, obs.y - 23, 3.5, 19);
            ctx.strokeRect(obs.x + 9, obs.y - 23, 3.5, 19);
            ctx.strokeRect(obs.x + 34, obs.y - 23, 3.5, 19);
            ctx.fillRect(obs.x + 7, obs.y - 7, 32, 3);
            ctx.strokeRect(obs.x + 7, obs.y - 7, 32, 3);

            // Aufgewickelte Schwimmleine (Scheiben-Optik rot-weiß-blau)
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.roundRect(obs.x + 12, obs.y - 29, 22, 20, 5);
            ctx.fill(); ctx.stroke();

            const stripes = [
              { x: 14, col: "#f8fafc" },
              { x: 17.5, col: "#ef4444" },
              { x: 21, col: "#f8fafc" },
              { x: 24.5, col: "#0284c7" },
              { x: 28, col: "#f8fafc" },
              { x: 31, col: "#ef4444" }
            ];
            stripes.forEach((st) => {
              ctx.fillStyle = st.col;
              ctx.fillRect(obs.x + st.x, obs.y - 28, 3, 18);
            });
            // Glanzstreifen oben auf der Rolle
            ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
            ctx.fillRect(obs.x + 13, obs.y - 27, 20, 3);

            // Handkurbel rechts
            ctx.strokeStyle = "#1e293b";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(obs.x + 37.5, obs.y - 19);
            ctx.lineTo(obs.x + 42, obs.y - 19);
            ctx.lineTo(obs.x + 42, obs.y - 13);
            ctx.stroke();

            // Zwei Rollen mit Felgen
            ctx.strokeStyle = "rgba(10, 15, 28, 0.75)";
            ctx.lineWidth = 1.2;
            [12, 34].forEach((wx) => {
              ctx.fillStyle = "#1e293b";
              ctx.beginPath();
              ctx.arc(obs.x + wx, obs.y - 3.8, 3.8, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#e2e8f0";
              ctx.beginPath();
              ctx.arc(obs.x + wx, obs.y - 3.8, 1.5, 0, Math.PI * 2);
              ctx.fill();
            });
          }
        } else if (b === "coast") {
          if (obs.variant === 0) {
            // Klassischer Nordsee-Strandkorb (Haube, Polster, Geflecht & Fußstütze)
            ctx.fillStyle = "#b45309";
            ctx.beginPath();
            ctx.roundRect(obs.x + 3, obs.y - 5.5, 10, 4.5, 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#38bdf8";
            ctx.fillRect(obs.x + 4, obs.y - 7.5, 7.5, 2.5);

            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.moveTo(obs.x + 11, obs.y - 10);
            ctx.lineTo(obs.x + 11, obs.y - 23);
            ctx.quadraticCurveTo(obs.x + 12, obs.y - 31, obs.x + 25, obs.y - 31);
            ctx.quadraticCurveTo(obs.x + 38, obs.y - 31, obs.x + 39, obs.y - 20);
            ctx.lineTo(obs.x + 37, obs.y - 10);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0284c7";
            ctx.fillRect(obs.x + 18, obs.y - 30.2, 5.5, 12);
            ctx.fillRect(obs.x + 29, obs.y - 29.8, 5.5, 19);

            ctx.fillStyle = "#1e3a5f";
            ctx.beginPath();
            ctx.roundRect(obs.x + 12.5, obs.y - 23, 15, 14, [7, 4, 1, 1]);
            ctx.fill();
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.roundRect(obs.x + 19.5, obs.y - 21.5, 7, 11.5, 3);
            ctx.fill();
            ctx.fillStyle = "#e0f2fe";
            ctx.fillRect(obs.x + 12.5, obs.y - 12.5, 13.5, 3.2);

            ctx.fillStyle = "#d97706";
            ctx.beginPath();
            ctx.roundRect(obs.x + 10, obs.y - 10.5, 28, 10.5, [2, 2, 2, 2]);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "rgba(120, 53, 15, 0.55)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(obs.x + 11.5, obs.y - 6.8);
            ctx.lineTo(obs.x + 36.5, obs.y - 6.8);
            ctx.moveTo(obs.x + 11.5, obs.y - 3.4);
            ctx.lineTo(obs.x + 36.5, obs.y - 3.4);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.2;
            ctx.fillStyle = "#b45309";
            ctx.beginPath();
            ctx.roundRect(obs.x + 10.5, obs.y - 15, 14, 3.2, 1.5);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 1) {
            // Sandburg mit Zinnen, Burgtor & flatternder Fahne
            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.ellipse(obs.x + 23, obs.y - 1.5, 21, 4, 0, Math.PI, 0);
            ctx.fill();

            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(obs.x + 8, obs.y - 16, 30, 16);
            ctx.strokeRect(obs.x + 8, obs.y - 16, 30, 16);

            ctx.fillStyle = "#fbbf24";
            [[5, 22, 9], [32, 22, 9], [17, 27, 12]].forEach(([tx, th, tw]) => {
              ctx.fillRect(obs.x + tx, obs.y - th, tw, th);
              ctx.strokeRect(obs.x + tx, obs.y - th, tw, th);
              ctx.fillRect(obs.x + tx, obs.y - th - 3, 3.5, 3);
              ctx.fillRect(obs.x + tx + tw - 3.5, obs.y - th - 3, 3.5, 3);
              ctx.strokeRect(obs.x + tx, obs.y - th - 3, 3.5, 3);
              ctx.strokeRect(obs.x + tx + tw - 3.5, obs.y - th - 3, 3.5, 3);
            });

            ctx.fillStyle = "#78350f";
            ctx.beginPath();
            ctx.arc(obs.x + 23, obs.y - 7.5, 4.2, Math.PI, 0);
            ctx.lineTo(obs.x + 27.2, obs.y);
            ctx.lineTo(obs.x + 18.8, obs.y);
            ctx.closePath();
            ctx.fill();

            const flutter = Math.sin(now * 0.01 + seed) * 1.6;
            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(obs.x + 23, obs.y - 27);
            ctx.lineTo(obs.x + 23, obs.y - 38);
            ctx.stroke();
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(obs.x + 23, obs.y - 38);
            ctx.lineTo(obs.x + 33, obs.y - 35 + flutter);
            ctx.lineTo(obs.x + 23, obs.y - 32);
            ctx.closePath();
            ctx.fill();
          } else if (obs.variant === 2) {
            // Krebs (Referenz-Look + feine Stielaugen)
            const cx = obs.x + 23;
            const pinch = Math.sin(now * 0.012 + seed) * 2.5;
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
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 10, 12.5, 7.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            [-4.2, 4.2].forEach((ex) => {
              ctx.fillStyle = "#ffffff";
              ctx.beginPath();
              ctx.arc(cx + ex, obs.y - 17.5, 2.3, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(cx + ex - 0.5, obs.y - 17.5, 1.1, 0, Math.PI * 2);
              ctx.fill();
            });
          } else if (obs.variant === 3) {
            // Schwerer Schiffsanker im Sand (Querstock, Ring, Flunken & gewickeltes Schiffstau)
            const cx = obs.x + 23;

            ctx.save();
            ctx.translate(cx, obs.y - 3);
            ctx.rotate(-0.12);

            // Geschwungener Ankerbogen (mit dunkler Außenkontur & Stahlkern)
            ctx.lineCap = "round";
            ctx.strokeStyle = "rgba(10, 15, 28, 0.78)";
            ctx.lineWidth = 6.8;
            ctx.beginPath();
            ctx.arc(0, -14.5, 13.2, Math.PI * 0.16, Math.PI * 0.84);
            ctx.stroke();

            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.arc(0, -14.5, 13.2, Math.PI * 0.16, Math.PI * 0.84);
            ctx.stroke();

            // Spitze Ankerflunken links & rechts
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.2;
            ctx.fillStyle = "#64748b";
            [-1, 1].forEach((dir) => {
              ctx.beginPath();
              ctx.moveTo(dir * 13.8, -11.5);
              ctx.lineTo(dir * 16.2, -3.5);
              ctx.lineTo(dir * 8.2, -6.8);
              ctx.closePath();
              ctx.fill(); ctx.stroke();
            });

            // Haupt-Schaft & Querstock
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.roundRect(-2.6, -26.5, 5.2, 26, 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.roundRect(-10.5, -23.5, 21, 3.8, 1.8);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.arc(-10.5, -21.6, 2.5, 0, Math.PI * 2);
            ctx.arc(10.5, -21.6, 2.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Oberer Ankerring
            ctx.strokeStyle = "rgba(10, 15, 28, 0.75)";
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.arc(0, -29.2, 3.6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.arc(0, -29.2, 3.6, 0, Math.PI * 2);
            ctx.stroke();

            // Gewickeltes Schiffstau um den Schaft
            ctx.strokeStyle = "#d97706";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-4, -17.5);
            ctx.lineTo(4, -15.2);
            ctx.moveTo(-4, -13);
            ctx.lineTo(4, -10.8);
            ctx.stroke();
            ctx.restore();

            // Kleines Sandhäufchen am Sockel
            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 1.2, 13, 3.2, 0, Math.PI, 0);
            ctx.fill();
          } else {
            // Treibholz mit Ast-Stumpf, Maserung & Seestern
            ctx.fillStyle = "#92400e";
            ctx.beginPath();
            ctx.roundRect(obs.x + 4, obs.y - 14.5, 38, 14, 6.5);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#b45309";
            ctx.beginPath();
            ctx.moveTo(obs.x + 12, obs.y - 13.5);
            ctx.lineTo(obs.x + 17.5, obs.y - 23.5);
            ctx.lineTo(obs.x + 22.5, obs.y - 13.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "rgba(253, 230, 138, 0.35)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(obs.x + 9, obs.y - 9);
            ctx.lineTo(obs.x + 25, obs.y - 9);
            ctx.moveTo(obs.x + 14, obs.y - 4.5);
            ctx.lineTo(obs.x + 34, obs.y - 4.5);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.2;
            const sx = obs.x + 31;
            const sy = obs.y - 17;
            ctx.fillStyle = "#fb7185";
            ctx.beginPath();
            for (let p = 0; p < 10; p++) {
              const r = p % 2 === 0 ? 8.2 : 3.5;
              const a = (p * Math.PI) / 5 - Math.PI / 2;
              const px = sx + Math.cos(a) * r;
              const py = sy + Math.sin(a) * r;
              if (p === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#ffe4e6";
            ctx.beginPath();
            ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b === "harbor") {
          if (obs.variant === 0) {
            // Baustellen-Absperrschranke (Standfüße, schräge Warnstreifen & Blinkleuchte)
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(obs.x + 3, obs.y - 4.5, 11, 4.5, 1.5);
            ctx.roundRect(obs.x + 32, obs.y - 4.5, 11, 4.5, 1.5);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#64748b";
            ctx.fillRect(obs.x + 6.5, obs.y - 24, 4, 20);
            ctx.fillRect(obs.x + 35.5, obs.y - 24, 4, 20);
            ctx.strokeRect(obs.x + 6.5, obs.y - 24, 4, 20);
            ctx.strokeRect(obs.x + 35.5, obs.y - 24, 4, 20);

            // Schranken-Planke mit schrägen rot-weißen Warnstreifen
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(obs.x + 1, obs.y - 25, 44, 13, 3);
            ctx.fillStyle = "#f8fafc";
            ctx.fill();
            ctx.clip();

            ctx.fillStyle = "#ef4444";
            for (let sx = -4; sx < 48; sx += 14) {
              ctx.beginPath();
              ctx.moveTo(obs.x + sx, obs.y - 12);
              ctx.lineTo(obs.x + sx + 6, obs.y - 25);
              ctx.lineTo(obs.x + sx + 13, obs.y - 25);
              ctx.lineTo(obs.x + sx + 7, obs.y - 12);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();

            ctx.beginPath();
            ctx.roundRect(obs.x + 1, obs.y - 25, 44, 13, 3);
            ctx.stroke();

            // Warnleuchte oben mittig mit weichem Schein
            const lx = obs.x + 23;
            const ly = obs.y - 30.5;
            ctx.fillStyle = "#334155";
            ctx.fillRect(lx - 4, obs.y - 27.5, 8, 3);
            if (blinkOn) {
              ctx.fillStyle = "rgba(250, 204, 21, 0.34)";
              ctx.beginPath();
              ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = blinkOn ? "#fef08a" : "#b45309";
            ctx.beginPath();
            ctx.arc(lx, ly, 4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 1) {
            // Doppel-Pylonen (schwerer Gummisockel, klare Reflexbänder & Lichtkante)
            [obs.x + 12, obs.x + 34].forEach((cx) => {
              ctx.fillStyle = "#1e293b";
              ctx.beginPath();
              ctx.roundRect(cx - 10, obs.y - 4.8, 20, 4.8, 1.5);
              ctx.fill(); ctx.stroke();

              ctx.fillStyle = "#f97316";
              ctx.beginPath();
              ctx.moveTo(cx - 7.8, obs.y - 4);
              ctx.lineTo(cx - 2.3, obs.y - 31);
              ctx.lineTo(cx + 2.3, obs.y - 31);
              ctx.lineTo(cx + 7.8, obs.y - 4);
              ctx.closePath();
              ctx.fill(); ctx.stroke();

              // Zwei weiße Reflex-Streifen
              ctx.fillStyle = "#f8fafc";
              ctx.beginPath();
              ctx.moveTo(cx - 5.9, obs.y - 10.5);
              ctx.lineTo(cx - 4.9, obs.y - 15.5);
              ctx.lineTo(cx + 4.9, obs.y - 15.5);
              ctx.lineTo(cx + 5.9, obs.y - 10.5);
              ctx.closePath();
              ctx.fill();

              ctx.beginPath();
              ctx.moveTo(cx - 4.2, obs.y - 20);
              ctx.lineTo(cx - 3.2, obs.y - 24.5);
              ctx.lineTo(cx + 3.2, obs.y - 24.5);
              ctx.lineTo(cx + 4.2, obs.y - 20);
              ctx.closePath();
              ctx.fill();
            });
          } else if (obs.variant === 2) {
            // Stadthydrant (Flansch-Sockel, seitliche Anschlüsse, Kuppeldeckel & Reflexband)
            const cx = obs.x + 23;

            // Flansch-Sockel
            ctx.fillStyle = "#991b1b";
            ctx.beginPath();
            ctx.roundRect(cx - 12, obs.y - 5, 24, 5, [2.5, 2.5, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Seitliche Schlauchanschlüsse mit Metallkappen
            ctx.fillStyle = "#cbd5e1";
            ctx.beginPath();
            ctx.roundRect(cx - 14.5, obs.y - 22.5, 29, 7, 2.5);
            ctx.fill(); ctx.stroke();

            // Hauptkörper
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.roundRect(cx - 9, obs.y - 28, 18, 24, [7, 7, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Weißes Reflexband & mittlerer Anschluss-Deckel
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(cx - 8.5, obs.y - 14.5, 17, 4.2);

            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 19, 3.4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Kuppel-Kragen & Ober-Mutter
            ctx.fillStyle = "#b91c1c";
            ctx.beginPath();
            ctx.roundRect(cx - 10.5, obs.y - 28, 21, 3.6, 1.8);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.roundRect(cx - 3.5, obs.y - 32.5, 7, 4.5, [2, 2, 0, 0]);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 3) {
            // Gusseisen-Hafenpoller mit dickem gewickeltem Schiffstau
            const cx = obs.x + 23;

            // Schwerer Sockel mit Nieten
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(cx - 16, obs.y - 5, 32, 5, [2.5, 2.5, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Poller-Schaft
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.roundRect(cx - 10.5, obs.y - 26, 21, 22, [4, 4, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Breiter Poller-Kopf mit Metall-Glanzkante
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.roundRect(cx - 14.5, obs.y - 31.5, 29, 7.5, 3.5);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "rgba(226, 232, 240, 0.35)";
            ctx.fillRect(cx - 12, obs.y - 30.2, 24, 2);

            // Gewickeltes Hanftau + kurzes Ende am Boden
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 5.4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx - 11.5, obs.y - 19.5);
            ctx.lineTo(cx + 11.5, obs.y - 16.5);
            ctx.moveTo(cx - 11.5, obs.y - 14);
            ctx.lineTo(cx + 11.5, obs.y - 11);
            ctx.moveTo(cx - 11.5, obs.y - 8.5);
            ctx.lineTo(cx - 18.5, obs.y - 2.5);
            ctx.stroke();

            ctx.strokeStyle = "#d97706";
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(cx - 11.5, obs.y - 19.5);
            ctx.lineTo(cx + 11.5, obs.y - 16.5);
            ctx.moveTo(cx - 11.5, obs.y - 14);
            ctx.lineTo(cx + 11.5, obs.y - 11);
            ctx.moveTo(cx - 11.5, obs.y - 8.5);
            ctx.lineTo(cx - 18.5, obs.y - 2.5);
            ctx.stroke();
          } else {
            // Baustellen-Steinhaufen mit Facetten & Stativ-Warndreieck
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.moveTo(obs.x + 2, obs.y);
            ctx.lineTo(obs.x + 8, obs.y - 16);
            ctx.lineTo(obs.x + 19, obs.y - 23);
            ctx.lineTo(obs.x + 31, obs.y - 15);
            ctx.lineTo(obs.x + 39, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Helle Licht-Facette & vorderer Steinblock
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.moveTo(obs.x + 8, obs.y - 16);
            ctx.lineTo(obs.x + 19, obs.y - 23);
            ctx.lineTo(obs.x + 21, obs.y - 8);
            ctx.lineTo(obs.x + 11, obs.y);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.moveTo(obs.x + 12, obs.y);
            ctx.lineTo(obs.x + 17, obs.y - 11);
            ctx.lineTo(obs.x + 27, obs.y - 9);
            ctx.lineTo(obs.x + 31, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Dreibein-Stativ & großes Baustellen-Warndreieck rechts
            const sx = obs.x + 32;
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(sx, obs.y - 16);
            ctx.lineTo(sx - 5, obs.y);
            ctx.moveTo(sx, obs.y - 16);
            ctx.lineTo(sx + 5, obs.y);
            ctx.stroke();

            ctx.fillStyle = "#f8fafc";
            ctx.strokeStyle = "#dc2626";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sx, obs.y - 33);
            ctx.lineTo(sx - 10.5, obs.y - 15);
            ctx.lineTo(sx + 10.5, obs.y - 15);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0f172a";
            ctx.fillRect(sx - 1.3, obs.y - 27, 2.6, 6.2);
            ctx.fillRect(sx - 1.3, obs.y - 19.2, 2.6, 2.3);
          }
        } else if (b === "mountains") {
          if (obs.variant === 0) {
            // Kantiger Alpen-Felsblock mit Licht-/Schatten-Facetten & Schneehaube
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.moveTo(obs.x + 2, obs.y);
            ctx.lineTo(obs.x + 9, obs.y - 23);
            ctx.lineTo(obs.x + 23, obs.y - 32);
            ctx.lineTo(obs.x + 38, obs.y - 21);
            ctx.lineTo(obs.x + 44, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Helle Licht-Facette links
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.moveTo(obs.x + 3, obs.y);
            ctx.lineTo(obs.x + 9, obs.y - 23);
            ctx.lineTo(obs.x + 23, obs.y - 32);
            ctx.lineTo(obs.x + 21, obs.y - 10);
            ctx.lineTo(obs.x + 15, obs.y);
            ctx.closePath();
            ctx.fill();

            // Vordere kleine Kante
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.moveTo(obs.x + 17, obs.y);
            ctx.lineTo(obs.x + 24, obs.y - 13);
            ctx.lineTo(obs.x + 34, obs.y - 8);
            ctx.lineTo(obs.x + 37, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Natürliche Schneehaube oben auf dem Grat
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.moveTo(obs.x + 11, obs.y - 21);
            ctx.lineTo(obs.x + 23, obs.y - 32);
            ctx.lineTo(obs.x + 35, obs.y - 22);
            ctx.quadraticCurveTo(obs.x + 29, obs.y - 18, obs.x + 24, obs.y - 22);
            ctx.quadraticCurveTo(obs.x + 17, obs.y - 17, obs.x + 11, obs.y - 21);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 1) {
            // Gebirgs-Holzstapel (Rinde, Jahresringe & Schneehaube oben)
            // Kleiner dunkler Holz-Bock darunter
            ctx.fillStyle = "#451a03";
            ctx.fillRect(obs.x + 6, obs.y - 4, 34, 4);

            const logs = [
              [11, -7.5], [23, -7.5], [35, -7.5],
              [17, -17.5], [29, -17.5],
              [23, -27]
            ];
            logs.forEach(([dx, dy]) => {
              const lx = obs.x + dx;
              const ly = obs.y + dy;
              ctx.fillStyle = "#78350f";
              ctx.beginPath();
              ctx.arc(lx, ly, 6.4, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();

              ctx.fillStyle = "#fde68a";
              ctx.beginPath();
              ctx.arc(lx, ly, 4.4, 0, Math.PI * 2);
              ctx.fill();

              // Feiner Jahresring
              ctx.strokeStyle = "#b45309";
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
              ctx.lineWidth = 1.3;
            });

            // Leichte Schneedecke auf dem obersten Stamm
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(obs.x + 23, obs.y - 27.5, 6.4, Math.PI * 1.12, Math.PI * 1.88);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 2) {
            // Alpen-Grenzstein / Wanderstein mit rot-weiß-roter Markierung & Schneekappe
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.roundRect(obs.x + 9, obs.y - 31, 28, 31, [9, 9, 2, 2]);
            ctx.fill(); ctx.stroke();

            // Helle Vorderkante
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.roundRect(obs.x + 11, obs.y - 29, 17, 27, [7, 2, 1, 1]);
            ctx.fill();

            // Klassische Alpen-Wanderweg-Markierung (Rot-Weiß-Rot)
            ctx.fillStyle = "#dc2626";
            ctx.fillRect(obs.x + 13, obs.y - 22.5, 20, 4);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(obs.x + 13, obs.y - 18.5, 20, 4.5);
            ctx.fillStyle = "#dc2626";
            ctx.fillRect(obs.x + 13, obs.y - 14, 20, 4);
            ctx.strokeRect(obs.x + 13, obs.y - 22.5, 20, 12.5);

            // Schneekappe oben & kleiner Stein am Fuß
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + 10, obs.y - 32.5, 26, 6.5, [7, 7, 3, 3]);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.ellipse(obs.x + 36, obs.y - 2.5, 5, 3, 0, Math.PI, 0);
            ctx.fill(); ctx.stroke();
          } else {
            // Schneemann (satt & voll proportioniert mit Ast-Armen, Schal, Karotte & Zylinder)
            const cx = obs.x + 23;
            const scarfWave = Math.sin(now * 0.009 + seed) * 1.6;

            // Kleine Holz-Ast-Arme links & rechts
            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 2.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx - 10, obs.y - 16);
            ctx.lineTo(cx - 18, obs.y - 21);
            ctx.moveTo(cx - 15, obs.y - 19.2);
            ctx.lineTo(cx - 17, obs.y - 23.5);
            ctx.moveTo(cx + 10, obs.y - 16);
            ctx.lineTo(cx + 18, obs.y - 20);
            ctx.moveTo(cx + 15, obs.y - 18.6);
            ctx.lineTo(cx + 17.5, obs.y - 22.5);
            ctx.stroke();

            // Unterer Schneeball (kräftig + sanfte Eisblau-Schattierung rechts)
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 11.5, 11.8, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
            ctx.beginPath();
            ctx.arc(cx + 2, obs.y - 11, 9.5, -0.4, Math.PI * 0.75);
            ctx.fill();

            // 2 Kohle-Knöpfe am Bauch
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.arc(cx - 1.5, obs.y - 13.5, 1.5, 0, Math.PI * 2);
            ctx.arc(cx - 1.5, obs.y - 8.5, 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Oberer Kopf-Ball
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 26, 8.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Blauer Alpen-Schal mit leicht flatterndem Ende rechts
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.roundRect(cx - 8.5, obs.y - 21, 17, 4.2, 2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + 4.5, obs.y - 18);
            ctx.lineTo(cx + 10.5, obs.y - 11.5 + scarfWave);
            ctx.lineTo(cx + 6.5, obs.y - 10 + scarfWave);
            ctx.lineTo(cx + 2.5, obs.y - 17.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Kohle-Augen & lange Karottennase (blickt nach links zum Läufer)
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(cx - 3.5, obs.y - 28.2, 1.3, 0, Math.PI * 2);
            ctx.arc(cx + 1.5, obs.y - 28.2, 1.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(cx - 1.5, obs.y - 26.8);
            ctx.lineTo(cx - 11.5, obs.y - 25.2);
            ctx.lineTo(cx - 1.5, obs.y - 23.8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Klassischer schwarzer Hut mit rotem Band
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(cx - 9.5, obs.y - 34.5, 19, 3.2, 1.5);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.roundRect(cx - 6, obs.y - 40.5, 12, 6.5, [2.5, 2.5, 0, 0]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(cx - 5.6, obs.y - 36.2, 11.2, 1.8);
          }
        } else if (b === "stratosphere") {
          const cx = obs.x + 23;
          if (obs.variant === 0) {
            // Stratosphären-Wettersonde (Dreibein, Metall-Gehäuse, Sensor-Linse & Schalen-Windmesser)
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx - 8, obs.y - 8);
            ctx.lineTo(cx - 14, obs.y);
            ctx.moveTo(cx + 8, obs.y - 8);
            ctx.lineTo(cx + 14, obs.y);
            ctx.moveTo(cx, obs.y - 8);
            ctx.lineTo(cx, obs.y);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.75)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.roundRect(cx - 12, obs.y - 26, 24, 20, 5);
            ctx.fill(); ctx.stroke();

            // Dunkles Front-Panel & leuchtende Sensor-Linse
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(cx - 9, obs.y - 23.5, 18, 14, 3);
            ctx.fill();

            ctx.fillStyle = blinkOn ? "rgba(45, 212, 191, 0.34)" : "rgba(56, 189, 248, 0.25)";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 16.5, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = blinkOn ? "#2dd4bf" : "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 16.5, 4.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(cx - 1.5, obs.y - 18, 1.4, 0, Math.PI * 2);
            ctx.fill();

            // Drehender Schalen-Windmesser oben auf dem Mast
            const spin = Math.sin(now * 0.016 + seed) * 7.5;
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 26);
            ctx.lineTo(cx, obs.y - 34);
            ctx.moveTo(cx - spin, obs.y - 33);
            ctx.lineTo(cx + spin, obs.y - 33);
            ctx.stroke();

            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx - spin, obs.y - 33, 2.3, 0, Math.PI * 2);
            ctx.arc(cx + spin, obs.y - 33, 2.3, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Solar-Forschungskapsel (Solar-Paneele mit Raster, Goldfolie & Status-LED)
            // Zwei tiefblaue Solar-Flügel mit Zellen-Raster
            [obs.x + 1, obs.x + 31].forEach((sx) => {
              ctx.fillStyle = "#1d4ed8";
              ctx.beginPath();
              ctx.roundRect(sx, obs.y - 22, 14, 10, 2);
              ctx.fill(); ctx.stroke();
              ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(sx + 4.7, obs.y - 22);
              ctx.lineTo(sx + 4.7, obs.y - 12);
              ctx.moveTo(sx + 9.4, obs.y - 22);
              ctx.lineTo(sx + 9.4, obs.y - 12);
              ctx.moveTo(sx, obs.y - 17);
              ctx.lineTo(sx + 14, obs.y - 17);
              ctx.stroke();
              ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
              ctx.lineWidth = 1.3;
            });

            // Stützfüße & goldene Thermofolie unten
            ctx.fillStyle = "#d97706";
            ctx.beginPath();
            ctx.roundRect(cx - 10, obs.y - 10, 20, 10, [2, 2, 3, 3]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#facc15";
            ctx.fillRect(cx - 7, obs.y - 8, 5, 6);

            // Weiß-silberne Kapsel-Kuppel
            ctx.fillStyle = "#f1f5f9";
            ctx.beginPath();
            ctx.roundRect(cx - 9.5, obs.y - 29, 19, 20, [7, 7, 2, 2]);
            ctx.fill(); ctx.stroke();

            // Bullauge / Sensor + Antenne oben
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 19, 4.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = blinkOn ? "#ffd166" : "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 19, 3.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 29);
            ctx.lineTo(cx, obs.y - 34.5);
            ctx.stroke();
            ctx.fillStyle = "#2dd4bf";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 35, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const cx = obs.x + 23;
          if (obs.variant === 2) {
            // Mond-Rover (Goldfolien-Akzent, Cockpit, Parabolantenne & 3 Profilräder mit Aufhängung)
            // Rad-Aufhängungs-Streben
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(obs.x + 11, obs.y - 5.5);
            ctx.lineTo(obs.x + 15, obs.y - 11);
            ctx.lineTo(obs.x + 31, obs.y - 11);
            ctx.lineTo(obs.x + 35, obs.y - 5.5);
            ctx.moveTo(obs.x + 23, obs.y - 11);
            ctx.lineTo(obs.x + 23, obs.y - 5.5);
            ctx.stroke();

            // Haupt-Chassis (Weiß-Silber + Goldfolien-Heck)
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.roundRect(obs.x + 5, obs.y - 23.5, 35, 13.5, 4);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(obs.x + 27, obs.y - 22.5, 11.5, 11.5);
            ctx.strokeRect(obs.x + 27, obs.y - 22.5, 11.5, 11.5);

            // Schräges Cockpit-Visier vorne links + Scheinwerfer
            ctx.fillStyle = "#0ea5e9";
            ctx.beginPath();
            ctx.moveTo(obs.x + 8, obs.y - 21);
            ctx.lineTo(obs.x + 23, obs.y - 21);
            ctx.lineTo(obs.x + 23, obs.y - 13.5);
            ctx.lineTo(obs.x + 11, obs.y - 13.5);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
            ctx.fillRect(obs.x + 11.5, obs.y - 19.8, 7, 2);

            ctx.fillStyle = "#fef08a";
            ctx.beginPath();
            ctx.arc(obs.x + 5.5, obs.y - 15.5, 2.2, 0, Math.PI * 2);
            ctx.fill();

            // Parabol-Antenne & Kamera-Mast oben
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(obs.x + 32, obs.y - 23.5);
            ctx.lineTo(obs.x + 32, obs.y - 31);
            ctx.stroke();
            ctx.fillStyle = "#ffd166";
            ctx.strokeStyle = "rgba(10, 15, 28, 0.7)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(obs.x + 31, obs.y - 31, 6.2, Math.PI * 0.15, Math.PI * 0.95);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // 3 kräftige Mond-Profilräder mit hellen Felgen
            [11, 23, 35].forEach((wx) => {
              ctx.fillStyle = "#1e293b";
              ctx.beginPath();
              ctx.arc(obs.x + wx, obs.y - 5.2, 5.2, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#cbd5e1";
              ctx.beginPath();
              ctx.arc(obs.x + wx, obs.y - 5.2, 2.2, 0, Math.PI * 2);
              ctx.fill();
            });
          } else {
            // Kosmos-Kristallcluster (3 Spitzen auf Mondgestein mit Facetten & leisem Glühen)
            const isCyan = obs.variant === 0;
            const mainCol = isCyan ? "#38bdf8" : "#c084fc";
            const darkCol = isCyan ? "#0284c7" : "#9333ea";
            const hiCol = isCyan ? "#e0f2fe" : "#f3e8ff";
            const haloCol = isCyan ? "rgba(56, 189, 248, 0.22)" : "rgba(192, 132, 252, 0.22)";

            // Weicher Hintergrund-Schimmer (ohne shadowBlur)
            ctx.fillStyle = haloCol;
            ctx.beginPath();
            ctx.arc(cx, obs.y - 16, 19, 0, Math.PI * 2);
            ctx.fill();

            // Linke & rechte Nebenkristalle
            ctx.fillStyle = darkCol;
            ctx.beginPath();
            ctx.moveTo(cx - 16, obs.y - 2);
            ctx.lineTo(cx - 18, obs.y - 19);
            ctx.lineTo(cx - 11, obs.y - 24);
            ctx.lineTo(cx - 5, obs.y - 2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx + 5, obs.y - 2);
            ctx.lineTo(cx + 12, obs.y - 23);
            ctx.lineTo(cx + 18, obs.y - 16);
            ctx.lineTo(cx + 16, obs.y - 2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Hoher Hauptkristall in der Mitte
            ctx.fillStyle = mainCol;
            ctx.beginPath();
            ctx.moveTo(cx - 9, obs.y - 2);
            ctx.lineTo(cx - 6.5, obs.y - 25);
            ctx.lineTo(cx, obs.y - 34);
            ctx.lineTo(cx + 7.5, obs.y - 24);
            ctx.lineTo(cx + 9.5, obs.y - 2);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Helle Licht-Facette
            ctx.fillStyle = hiCol;
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 33);
            ctx.lineTo(cx - 5.5, obs.y - 24);
            ctx.lineTo(cx - 2, obs.y - 6);
            ctx.lineTo(cx + 1, obs.y - 18);
            ctx.closePath();
            ctx.fill();

            // Dunkler Mondgesteins-Sockel
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.moveTo(obs.x + 5, obs.y);
            ctx.lineTo(obs.x + 11, obs.y - 6);
            ctx.lineTo(obs.x + 35, obs.y - 6);
            ctx.lineTo(obs.x + 41, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
        }
      } else if (obs.type === "bird") {
        const cx = obs.x + obs.w * 0.5;
        const cy = obs.y - obs.h * 0.5 + Math.sin(now * 0.008 + seed) * 2.5;
        const wing = Math.sin(now * 0.018 + seed) * 9;

        if (b === "pool") {
          const r = 14.5;
          ctx.save();
          ctx.translate(cx, cy);

          // Rotierende bunte Segmente (im Ball-Clip)
          ctx.save();
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.clip();

          ctx.rotate(-now * 0.006 + seed);
          const slices = ["#ef4444", "#f8fafc", "#0284c7", "#facc15", "#14b8a6", "#f8fafc"];
          for (let s = 0; s < 6; s++) {
            const a0 = (s * Math.PI) / 3;
            const a1 = ((s + 1) * Math.PI) / 3;
            ctx.fillStyle = slices[s];
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, r + 1, a0, a1);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(
              Math.cos(a0 + 0.18) * r * 0.58,
              Math.sin(a0 + 0.18) * r * 0.58,
              Math.cos(a0) * r,
              Math.sin(a0) * r
            );
            ctx.stroke();
          }

          // Mittel-Flicken & Ventil
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#64748b";
          ctx.beginPath();
          ctx.arc(1.2, 0.5, 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Feste 3D-Kugel-Schattierung (unten rechts) & Glanz-Sichel (oben links)
          ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
          ctx.beginPath();
          ctx.arc(0, 0, r, 0.15, Math.PI * 0.92);
          ctx.quadraticCurveTo(4, 5, Math.cos(0.15) * r, Math.sin(0.15) * r);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
          ctx.beginPath();
          ctx.ellipse(-5, -5.5, 4.6, 2.2, -0.7, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (b === "coast") {
          // Möwe (Referenz-Look + feines Auge & dunkle Flügelspitze)
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 13, 6.2, -0.05, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy - 2);
          ctx.quadraticCurveTo(cx + 4, cy - 14 + wing, cx + 15, cy - 4 + wing * 0.8);
          ctx.lineTo(cx + 6, cy + 1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#475569";
          ctx.beginPath();
          ctx.arc(cx + 13.5, cy - 3.5 + wing * 0.72, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy - 1.5);
          ctx.lineTo(cx - 20, cy + 0.5);
          ctx.lineTo(cx - 12, cy + 2.5);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(cx - 8.5, cy - 1.4, 1.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (b === "harbor") {
          // Hafen-Kamera-Drohne (Landekufen, Rotor-Scheiben, Kamera-Linse & Nav-LEDs)
          const rotorW = 7.5 + Math.abs(Math.sin(now * 0.045 + seed)) * 3.5;

          // Landekufen
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy + 4);
          ctx.lineTo(cx - 11, cy + 10);
          ctx.lineTo(cx - 3, cy + 10);
          ctx.moveTo(cx + 8, cy + 4);
          ctx.lineTo(cx + 11, cy + 10);
          ctx.lineTo(cx + 3, cy + 10);
          ctx.stroke();

          // Rotor-Ausleger & Motoren
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(cx - 19, cy - 3);
          ctx.lineTo(cx + 19, cy - 3);
          ctx.stroke();

          [-19, 19].forEach((rx) => {
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(cx + rx - 2, cy - 7, 4, 5);
            ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
            ctx.beginPath();
            ctx.ellipse(cx + rx, cy - 8, rotorW, 1.8, 0, 0, Math.PI * 2);
            ctx.fill();
          });

          // Drohnen-Körper
          ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
          ctx.lineWidth = 1.3;
          ctx.fillStyle = "#f1f5f9";
          ctx.beginPath();
          ctx.roundRect(cx - 12, cy - 6.5, 24, 9.5, 4);
          ctx.fill(); ctx.stroke();

          // Blauer Akzentstreifen & Kamera-Gimbal unten
          ctx.fillStyle = "#0284c7";
          ctx.fillRect(cx - 9, cy - 4.5, 18, 2.5);

          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(cx - 3, cy + 4.5, 4.2, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(cx - 4.2, cy + 3.8, 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Blinkende Navigations-LEDs
          ctx.fillStyle = blinkOn ? "#ef4444" : "#7f1d1d";
          ctx.beginPath();
          ctx.arc(cx - 16, cy - 1, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = blinkOn ? "#4ade80" : "#14532d";
          ctx.beginPath();
          ctx.arc(cx + 16, cy - 1, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (b === "stratosphere") {
          // Stratosphären-Höhengleiter (schnittiger Flügel, Cockpit-Kuppel & Ionen-Strahl)
          const pulse = Math.sin(now * 0.02 + seed) * 4;

          // Leuchtender Ionen-Antriebsstrahl hinten rechts
          ctx.fillStyle = "rgba(45, 212, 191, 0.45)";
          ctx.beginPath();
          ctx.moveTo(cx + 14, cy - 3.5);
          ctx.lineTo(cx + 28 + pulse, cy);
          ctx.lineTo(cx + 14, cy + 3.5);
          ctx.closePath();
          ctx.fill();

          // Heck-Leitwerk oben
          ctx.fillStyle = "#0284c7";
          ctx.beginPath();
          ctx.moveTo(cx + 7, cy - 2);
          ctx.lineTo(cx + 18, cy - 11);
          ctx.lineTo(cx + 15, cy - 1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Schnittiger Gleiter-Rumpf (fliegt nach links)
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath();
          ctx.moveTo(cx - 21, cy + 1);
          ctx.quadraticCurveTo(cx - 6, cy - 8, cx + 16, cy - 4);
          ctx.lineTo(cx + 14, cy + 4.5);
          ctx.quadraticCurveTo(cx - 6, cy + 6.5, cx - 21, cy + 1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Solar-Tragfläche & türkise Cockpit-Kanzel
          ctx.fillStyle = "#1d4ed8";
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy + 2);
          ctx.lineTo(cx + 10, cy + 10);
          ctx.lineTo(cx + 14, cy + 7.5);
          ctx.lineTo(cx + 4, cy + 1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.ellipse(cx - 7.5, cy - 1.5, 6.2, 2.8, -0.08, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(cx - 9.5, cy - 2.3, 2.2, 0.9, -0.1, 0, Math.PI * 2);
          ctx.fill();

          // Blinkende Positionsleuchte
          ctx.fillStyle = blinkOn ? "#2dd4bf" : "#0f766e";
          ctx.beginPath();
          ctx.arc(cx + 16.5, cy - 9.5, 2.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (b === "space") {
          // Glühender Kosmos-Komet (zweischichtiger Plasma-Schweif & Krater-Kern)
          const flicker = Math.sin(now * 0.025 + seed) * 4;

          // Äußerer Plasma-Schweif (Gold → Eisblau transparent)
          const tail = ctx.createLinearGradient(cx - 12, cy, cx + 36, cy);
          tail.addColorStop(0, "rgba(251, 146, 60, 0.9)");
          tail.addColorStop(0.55, "rgba(56, 189, 248, 0.45)");
          tail.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = tail;
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 11);
          ctx.lineTo(cx + 38 + flicker, cy - 2);
          ctx.lineTo(cx + 32, cy + 3);
          ctx.lineTo(cx - 10, cy + 11);
          ctx.closePath();
          ctx.fill();

          // Heller innerer Kern-Schweif
          ctx.fillStyle = "rgba(254, 240, 138, 0.78)";
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy - 5.5);
          ctx.lineTo(cx + 22 + flicker * 0.5, cy);
          ctx.lineTo(cx - 8, cy + 5.5);
          ctx.closePath();
          ctx.fill();

          // Glühende Vorderkante links
          ctx.fillStyle = "rgba(254, 240, 138, 0.42)";
          ctx.beginPath();
          ctx.arc(cx - 10, cy, 13.5, 0, Math.PI * 2);
          ctx.fill();

          // Meteoriten-Kern mit Kratern
          ctx.fillStyle = "#ea580c";
          ctx.beginPath();
          ctx.arc(cx - 8.5, cy, 10.8, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          ctx.fillStyle = "#fdba74";
          ctx.beginPath();
          ctx.arc(cx - 11.5, cy - 2, 5.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#9a3412";
          ctx.beginPath();
          ctx.arc(cx - 4.5, cy + 3.2, 2.5, 0, Math.PI * 2);
          ctx.arc(cx - 6.5, cy - 4.8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Steinadler (im selben Stil wie die Möwe: Schwanzfächer, geschwungener Flügel & Hakenschnabel)
          // Gefächerter Schwanz rechts
          ctx.fillStyle = "#5c280b";
          ctx.beginPath();
          ctx.moveTo(cx + 9, cy - 2);
          ctx.lineTo(cx + 21, cy - 4.5);
          ctx.lineTo(cx + 19, cy + 3.5);
          ctx.lineTo(cx + 9, cy + 2);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Kräftiger Adlerkörper
          ctx.fillStyle = "#78350f";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 14, 6.4, -0.04, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          // Goldbrauner Nacken-/Kopf-Akzent (typisch Steinadler)
          ctx.fillStyle = "#b45309";
          ctx.beginPath();
          ctx.arc(cx - 9.5, cy - 1, 5.2, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();

          // Kräftige Schwinge mit dunkleren Feder-Spitzen
          ctx.fillStyle = "#5c280b";
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy - 2.5);
          ctx.quadraticCurveTo(cx + 4, cy - 17 + wing, cx + 17.5, cy - 5.5 + wing * 0.82);
          ctx.lineTo(cx + 14.5, cy - 1 + wing * 0.65);
          ctx.lineTo(cx + 5, cy + 1.5);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Gelber gekrümmter Hakenschnabel & waches Auge
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.moveTo(cx - 13.5, cy - 2.2);
          ctx.quadraticCurveTo(cx - 21, cy - 1.5, cx - 21.5, cy + 2.6);
          ctx.lineTo(cx - 13.5, cy + 2.2);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(cx - 10.5, cy - 1.6, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const w = obs.w;
        const h = obs.h;
        const cx = obs.x + w * 0.5;

        if (b === "pool") {
          if (obs.variant === 0) {
            // Bademeister-Hochsitz mit Sprossen, Rückenlehne & Mini-Rettungsring
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 4.4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(obs.x + 8, obs.y - 1);
            ctx.lineTo(obs.x + 13, obs.y - 44);
            ctx.moveTo(obs.x + w - 8, obs.y - 1);
            ctx.lineTo(obs.x + w - 13, obs.y - 44);
            ctx.stroke();

            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(obs.x + 8, obs.y - 1);
            ctx.lineTo(obs.x + 13, obs.y - 44);
            ctx.moveTo(obs.x + w - 8, obs.y - 1);
            ctx.lineTo(obs.x + w - 13, obs.y - 44);
            // Trittstufen & Fußbrett
            ctx.moveTo(obs.x + 10, obs.y - 12);
            ctx.lineTo(obs.x + w - 10, obs.y - 12);
            ctx.moveTo(obs.x + 11.2, obs.y - 23);
            ctx.lineTo(obs.x + w - 11.2, obs.y - 23);
            ctx.moveTo(obs.x + 12.2, obs.y - 34);
            ctx.lineTo(obs.x + w - 12.2, obs.y - 34);
            ctx.stroke();

            // Roter Hochsitz mit geschwungener Rückenlehne & Armlehne
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.25;
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.roundRect(obs.x + 9, obs.y - 47, w - 18, 6.5, 2.5);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.roundRect(obs.x + 21, obs.y - 63, 11, 17, [4, 4, 2, 2]);
            ctx.fill(); ctx.stroke();

            // Weißes Rettungs-Kreuz auf der Rückenlehne
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(obs.x + 25.3, obs.y - 59, 2.4, 8);
            ctx.fillRect(obs.x + 22.5, obs.y - 56.2, 8, 2.4);

            // Armlehne
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(obs.x + 11, obs.y - 47);
            ctx.lineTo(obs.x + 11, obs.y - 53);
            ctx.lineTo(obs.x + 21, obs.y - 53);
            ctx.stroke();

            // Seitlich aufgehängter Mini-Rettungsring
            const rx = obs.x + 9.5;
            const ry = obs.y - 33;
            ctx.fillStyle = "#f8fafc";
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(rx, ry, 6.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 2.4;
            [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
              ctx.beginPath();
              ctx.arc(rx, ry, 4.6, a - 0.25, a + 0.25);
              ctx.stroke();
            });
            ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
            ctx.beginPath();
            ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (obs.variant === 1) {
            // Freibad-Sonnenschirm mit Sockel, Streifen-Segmenten & gewellter Kante
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.roundRect(cx - 11, obs.y - 6, 22, 6, [3, 3, 1, 1]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#94a3b8";
            ctx.fillRect(cx - 3, obs.y - 10, 6, 4);

            // Schirmstange mit Holz-/Alu-Look
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 6);
            ctx.lineTo(cx, obs.y - 60);
            ctx.stroke();
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 6);
            ctx.lineTo(cx, obs.y - 60);
            ctx.stroke();

            // Innenschatten unter dem Schirm
            ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 45.5, 19.5, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Schirmdach (Streifen-Segmente)
            const topY = obs.y - 64;
            const rimY = obs.y - 46;
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.arc(cx, rimY, 20.5, Math.PI, 0);
            ctx.closePath();
            ctx.fill();

            // Weiße Mittel- & Seiten-Keile
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.moveTo(cx, topY - 1.5);
            ctx.lineTo(cx - 7.5, rimY);
            ctx.lineTo(cx + 7.5, rimY);
            ctx.closePath();
            ctx.fill();

            // Dunkelblaue Akzent-Rippen
            ctx.strokeStyle = "rgba(10, 15, 28, 0.65)";
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(cx, rimY, 20.5, Math.PI, 0);
            ctx.stroke();

            // Gewellte Volant-Kante unten
            ctx.fillStyle = "#0369a1";
            for (let s = -2; s <= 1; s++) {
              ctx.beginPath();
              ctx.arc(cx + s * 10 + 5, rimY, 5, 0, Math.PI);
              ctx.fill(); ctx.stroke();
            }

            // Schirm-Spitze oben
            ctx.fillStyle = "#cbd5e1";
            ctx.beginPath();
            ctx.arc(cx, topY - 2, 2.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 2) {
            // Pooldusche (Referenz-Look mit feinem Bodenrost, Druckknopf & Duschkopf)
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.roundRect(cx - 10, obs.y - 3, 24, 3, 1.5);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx + 5, obs.y - 2);
            ctx.lineTo(cx + 5, obs.y - 55);
            ctx.quadraticCurveTo(cx + 5, obs.y - 63, cx - 7, obs.y - 60);
            ctx.stroke();

            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(cx + 5, obs.y - 2);
            ctx.lineTo(cx + 5, obs.y - 55);
            ctx.quadraticCurveTo(cx + 5, obs.y - 63, cx - 7, obs.y - 60);
            ctx.stroke();

            // Druckknopf-Armatur
            ctx.fillStyle = "#94a3b8";
            ctx.fillRect(cx + 0.5, obs.y - 31, 4, 3.2);
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx + 0.5, obs.y - 29.4, 1.8, 0, Math.PI * 2);
            ctx.fill();

            // Verchromter Duschkopf-Teller
            ctx.fillStyle = "#cbd5e1";
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(cx - 8.5, obs.y - 58.5, 4.8, 2.2, 0.25, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Fallende Wasserstrahlen + leichte Spritz-Pfütze
            ctx.fillStyle = "#38bdf8";
            for (let d = 0; d < 6; d++) {
              const dropY = ((now * 0.068 + d * 9.5) % 48);
              const spread = (d % 3 - 1) * (2.2 + dropY * 0.06);
              ctx.fillRect(cx - 9 + spread, obs.y - 55 + dropY, 1.7, 5.2);
            }
            ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
            ctx.beginPath();
            ctx.ellipse(cx - 8, obs.y - 1, 7, 1.8, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (obs.variant === 3) {
            // 1m- & 3m-Sprungturm (kompakter Betonpfeiler, Leiter, zwei Plattformen + Geländer)
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.moveTo(obs.x + 22, obs.y);
            ctx.lineTo(obs.x + 25, obs.y - 52);
            ctx.lineTo(obs.x + 36, obs.y - 52);
            ctx.lineTo(obs.x + 39, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.moveTo(obs.x + 32, obs.y - 52);
            ctx.lineTo(obs.x + 36, obs.y - 52);
            ctx.lineTo(obs.x + 39, obs.y);
            ctx.lineTo(obs.x + 34, obs.y);
            ctx.closePath();
            ctx.fill();

            // Leiter rechts + oberer Einstiegsbügel
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(obs.x + 38.5, obs.y - 2);
            ctx.lineTo(obs.x + 38.5, obs.y - 59);
            ctx.quadraticCurveTo(obs.x + 38.5, obs.y - 63, obs.x + 34, obs.y - 63);
            ctx.stroke();

            ctx.strokeStyle = "#64748b";
            ctx.lineWidth = 1.5;
            for (let ry = 9; ry <= 45; ry += 9) {
              ctx.beginPath();
              ctx.moveTo(obs.x + 28, obs.y - ry);
              ctx.lineTo(obs.x + 38, obs.y - ry);
              ctx.stroke();
            }

            // 1-Meter-Plattform (unten): Geländer, kleine Auflage & Sprungbrett
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(obs.x + 17, obs.y - 25);
            ctx.lineTo(obs.x + 17, obs.y - 33);
            ctx.lineTo(obs.x + 27, obs.y - 33);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.7)";
            ctx.lineWidth = 1.1;
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(obs.x + 19, obs.y - 21.5, 2.6, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.roundRect(obs.x + 6, obs.y - 26.5, 24, 4.4, 1.6);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#e0f2fe";
            ctx.fillRect(obs.x + 7, obs.y - 26, 22, 1.4);

            // 3-Meter-Plattform (oben): Geländer, Verstell-Walze & Sprungbrett
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(obs.x + 19, obs.y - 53);
            ctx.lineTo(obs.x + 19, obs.y - 62);
            ctx.lineTo(obs.x + 36, obs.y - 62);
            ctx.lineTo(obs.x + 36, obs.y - 53);
            ctx.moveTo(obs.x + 19, obs.y - 57.5);
            ctx.lineTo(obs.x + 36, obs.y - 57.5);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.7)";
            ctx.lineWidth = 1.1;
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(obs.x + 21, obs.y - 48.5, 3, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.roundRect(obs.x + 2, obs.y - 54.5, 35, 5, 1.8);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#e0f2fe";
            ctx.fillRect(obs.x + 3, obs.y - 54, 33, 1.6);
          } else {
            // Klassische Schwimmhallen-Trainingsuhr (4-Zeiger-Pace-Clock auf Rollständer)
            // Stabiler T-Ständer mit 2 kleinen Rollen
            ctx.fillStyle = "#475569";
            ctx.fillRect(cx - 2.5, obs.y - 26, 5, 21);
            ctx.strokeRect(cx - 2.5, obs.y - 26, 5, 21);
            ctx.beginPath();
            ctx.roundRect(cx - 14, obs.y - 6.5, 28, 3.8, 1.8);
            ctx.fill(); ctx.stroke();

            [cx - 10, cx + 10].forEach((wx) => {
              ctx.fillStyle = "#0f172a";
              ctx.beginPath();
              ctx.arc(wx, obs.y - 2.4, 2.4, 0, Math.PI * 2);
              ctx.fill();
            });

            // Kleiner Tragegriff oben auf dem Gehäuse
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 6, obs.y - 60);
            ctx.lineTo(cx - 5, obs.y - 63.5);
            ctx.lineTo(cx + 5, obs.y - 63.5);
            ctx.lineTo(cx + 6, obs.y - 60);
            ctx.stroke();

            // Satt-blaues Pace-Clock-Gehäuse
            ctx.strokeStyle = "rgba(10, 15, 28, 0.78)";
            ctx.lineWidth = 1.4;
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.roundRect(obs.x + 3.5, obs.y - 60.5, w - 7, 35, 6);
            ctx.fill(); ctx.stroke();

            // Helle Gehäuse-Innenkante
            ctx.strokeStyle = "#7dd3fc";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(obs.x + 5.2, obs.y - 58.8, w - 10.4, 31.6, 4.5);
            ctx.stroke();

            // Großes weißes Zifferblatt
            const clockY = obs.y - 43;
            const cr = 13.4;
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(cx, clockY, cr, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // 12 Strich-Markierungen (12/3/6/9 in Rot betont)
            for (let t = 0; t < 12; t++) {
              const a = (t * Math.PI) / 6;
              const isMajor = t % 3 === 0;
              ctx.strokeStyle = isMajor ? "#dc2626" : "#64748b";
              ctx.lineWidth = isMajor ? 1.8 : 1;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * (cr - (isMajor ? 3.8 : 2.4)), clockY + Math.sin(a) * (cr - (isMajor ? 3.8 : 2.4)));
              ctx.lineTo(cx + Math.cos(a) * (cr - 0.8), clockY + Math.sin(a) * (cr - 0.8));
              ctx.stroke();
            }

            // Die 4 legendären bunten Synchron-Zeiger
            const handAngle = now * 0.004 + seed;
            const handCols = ["#ef4444", "#0284c7", "#16a34a", "#f59e0b"];
            ctx.lineCap = "round";
            handCols.forEach((col, i) => {
              const a = handAngle + i * (Math.PI / 2);
              ctx.strokeStyle = col;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(cx, clockY);
              ctx.lineTo(cx + Math.cos(a) * 10.2, clockY + Math.sin(a) * 10.2);
              ctx.stroke();
            });

            // Schwarze Zeiger-Nabe & feiner Glasreflex
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(cx, clockY, 2.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "rgba(186, 230, 253, 0.25)";
            ctx.beginPath();
            ctx.arc(cx, clockY, cr - 1, Math.PI * 1.05, Math.PI * 1.75);
            ctx.closePath();
            ctx.fill();
          }
        } else if (b === "coast") {
          if (obs.variant === 0) {
            // Leucht-Boje (Schwimmkörper, Gitter-Aufsatz & Blinklicht)
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.roundRect(cx - 15, obs.y - 6, 30, 6, [3, 3, 1, 1]);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(cx - 14, obs.y - 6);
            ctx.lineTo(cx - 9, obs.y - 42);
            ctx.lineTo(cx + 9, obs.y - 42);
            ctx.lineTo(cx + 14, obs.y - 6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(cx - 11.2, obs.y - 29, 22.4, 8.5);
            ctx.strokeRect(cx - 11.2, obs.y - 29, 22.4, 8.5);

            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - 6.5, obs.y - 42);
            ctx.lineTo(cx - 3.5, obs.y - 55);
            ctx.moveTo(cx + 6.5, obs.y - 42);
            ctx.lineTo(cx + 3.5, obs.y - 55);
            ctx.moveTo(cx - 5, obs.y - 49);
            ctx.lineTo(cx + 5, obs.y - 49);
            ctx.stroke();

            if (blinkOn) {
              ctx.fillStyle = "rgba(254, 240, 138, 0.34)";
              ctx.beginPath();
              ctx.arc(cx, obs.y - 58, 9.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = "rgba(10, 15, 28, 0.7)";
            ctx.lineWidth = 1.2;
            ctx.fillStyle = blinkOn ? "#fef08a" : "#b45309";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 58, 4.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 1) {
            // Surfbrett im Sand (leicht schräg, spitze Nose, Streifen & Finne)
            ctx.save();
            ctx.translate(cx, obs.y - 2);
            ctx.rotate(0.07);

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(7, -14);
            ctx.quadraticCurveTo(15, -16, 13, -6);
            ctx.lineTo(7, -7);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0ea5e9";
            ctx.beginPath();
            ctx.moveTo(0, -61);
            ctx.quadraticCurveTo(12.5, -42, 9.5, -10);
            ctx.lineTo(7, 0);
            ctx.lineTo(-7, 0);
            ctx.lineTo(-9.5, -10);
            ctx.quadraticCurveTo(-12.5, -42, 0, -61);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(-3.6, -54, 7.2, 53);
            ctx.fillStyle = "#ffd166";
            ctx.fillRect(-1.8, -56, 3.6, 55);
            ctx.restore();

            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 1.5, 13, 3.6, 0, Math.PI, 0);
            ctx.fill();
          } else if (obs.variant === 2) {
            // Strand-Palme (geringelter Stamm, Kokosnüsse & gefiederte Wedel)
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 9;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx + 2, obs.y - 2);
            ctx.quadraticCurveTo(cx - 5, obs.y - 25, cx + 1, obs.y - 47);
            ctx.stroke();

            ctx.strokeStyle = "#92400e";
            ctx.lineWidth = 6.4;
            ctx.beginPath();
            ctx.moveTo(cx + 2, obs.y - 2);
            ctx.quadraticCurveTo(cx - 5, obs.y - 25, cx + 1, obs.y - 47);
            ctx.stroke();

            ctx.strokeStyle = "#78350f";
            ctx.lineWidth = 1.4;
            [10, 19, 28, 37].forEach((ry, idx) => {
              const rx = cx + (idx === 1 || idx === 2 ? -2.2 : 0.5);
              ctx.beginPath();
              ctx.moveTo(rx - 3, obs.y - ry);
              ctx.lineTo(rx + 3, obs.y - ry - 1.5);
              ctx.stroke();
            });

            const topY = obs.y - 48;
            ctx.strokeStyle = "rgba(10, 15, 28, 0.68)";
            ctx.lineWidth = 1.1;
            [
              { ex: -19, ey: -6,  qx: -10, qy: -14, col: "#15803d" },
              { ex: 19,  ey: -6,  qx: 10,  qy: -14, col: "#15803d" },
              { ex: -15, ey: 8,   qx: -9,  qy: -3,  col: "#16a34a" },
              { ex: 15,  ey: 8,   qx: 9,   qy: -3,  col: "#16a34a" },
              { ex: 0,   ey: -15, qx: -3,  qy: -10, col: "#22c55e" }
            ].forEach((fr) => {
              ctx.fillStyle = fr.col;
              ctx.beginPath();
              ctx.moveTo(cx + 1, topY);
              ctx.quadraticCurveTo(cx + fr.qx, topY + fr.qy, cx + fr.ex, topY + fr.ey);
              ctx.quadraticCurveTo(cx + fr.qx * 0.55, topY + fr.ey * 0.45 + 4, cx + 1, topY + 2.2);
              ctx.closePath();
              ctx.fill(); ctx.stroke();
            });

            ctx.fillStyle = "#78350f";
            ctx.beginPath();
            ctx.arc(cx - 2.2, topY + 3.5, 3, 0, Math.PI * 2);
            ctx.arc(cx + 4, topY + 3.5, 3, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else {
            // Küsten-Wegweiser (Holzpfahl mit zwei abgesetzten Schildern & Schrift-Andeutung)
            ctx.fillStyle = "#92400e";
            ctx.fillRect(cx - 3.2, obs.y - 60, 6.4, 60);
            ctx.strokeRect(cx - 3.2, obs.y - 60, 6.4, 60);

            ctx.fillStyle = "#fef3c7";
            ctx.beginPath();
            ctx.moveTo(obs.x + 5, obs.y - 53);
            ctx.lineTo(obs.x + 32, obs.y - 53);
            ctx.lineTo(obs.x + 39, obs.y - 47.5);
            ctx.lineTo(obs.x + 32, obs.y - 42);
            ctx.lineTo(obs.x + 5, obs.y - 42);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#78350f";
            ctx.fillRect(obs.x + 11, obs.y - 48.5, 16, 2);

            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.moveTo(obs.x + 37, obs.y - 36);
            ctx.lineTo(obs.x + 10, obs.y - 36);
            ctx.lineTo(obs.x + 3, obs.y - 30.5);
            ctx.lineTo(obs.x + 10, obs.y - 25);
            ctx.lineTo(obs.x + 37, obs.y - 25);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0c4a6e";
            ctx.fillRect(obs.x + 14, obs.y - 31.5, 16, 2);

            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 47.5, 1.3, 0, Math.PI * 2);
            ctx.arc(cx, obs.y - 30.5, 1.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 1.5, 11, 3, 0, Math.PI, 0);
            ctx.fill();
          }
        } else if (b === "harbor") {
          if (obs.variant === 0 || obs.variant === 1) {
            // Gestapelte Übersee-Container (Wellblech-Rippen, Eckbeschläge & Logo-Streifen)
            const topCol = obs.variant === 0 ? "#0f766e" : "#1d4ed8";
            const botCol = obs.variant === 0 ? "#b91c1c" : "#0e7490";
            const drawBox = (by, bh, col) => {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.roundRect(obs.x + 2, by, w - 4, bh, 2);
              ctx.fill(); ctx.stroke();

              // Vertikale Wellblech-Rippen
              ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
              for (let rx = obs.x + 7; rx <= obs.x + w - 9; rx += 5.5) {
                ctx.fillRect(rx, by + 3.5, 2.2, bh - 7);
              }
              // Helle Oberkante
              ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
              ctx.fillRect(obs.x + 4, by + 1.5, w - 8, 2);

              // 4 Stahl-Eckbeschläge
              ctx.fillStyle = "#1e293b";
              ctx.fillRect(obs.x + 2, by, 4, 4);
              ctx.fillRect(obs.x + w - 6, by, 4, 4);
              ctx.fillRect(obs.x + 2, by + bh - 4, 4, 4);
              ctx.fillRect(obs.x + w - 6, by + bh - 4, 4, 4);

              // Weißer Reederei-Streifen
              ctx.fillStyle = "rgba(248, 250, 252, 0.82)";
              ctx.fillRect(obs.x + 7, by + bh * 0.44, 16, 3.2);
            };

            drawBox(obs.y - 30, 30, botCol);
            drawBox(obs.y - 60, 30, topCol);
          } else if (obs.variant === 2) {
            // Stadt-Ampel (Mast mit rot-weißer Banderole, Lichtblenden & weichem Leuchtschein)
            ctx.fillStyle = "#64748b";
            ctx.fillRect(cx - 3.2, obs.y - 26, 6.4, 26);
            ctx.strokeRect(cx - 3.2, obs.y - 26, 6.4, 26);
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(cx - 3.2, obs.y - 16, 6.4, 4.5);
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(cx - 3.2, obs.y - 11.5, 6.4, 4.5);

            // Dunkles Ampel-Gehäuse mit hellem Rand
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(cx - 11, obs.y - 63, 22, 39, 4.5);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(cx - 9.2, obs.y - 61.2, 18.4, 35.4, 3);
            ctx.stroke();

            const phase = Math.floor((now / 850 + seed)) % 3;
            const lights = [
              { y: obs.y - 54.5, on: "#ef4444", halo: "rgba(239, 68, 68, 0.36)", off: "#450a0a", active: phase === 0 },
              { y: obs.y - 43.5, on: "#facc15", halo: "rgba(250, 204, 21, 0.36)", off: "#422006", active: phase === 1 },
              { y: obs.y - 32.5, on: "#22c55e", halo: "rgba(34, 197, 94, 0.36)", off: "#052e16", active: phase === 2 }
            ];
            lights.forEach((l) => {
              if (l.active) {
                ctx.fillStyle = l.halo;
                ctx.beginPath();
                ctx.arc(cx, l.y, 7.8, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = l.active ? l.on : l.off;
              ctx.beginPath();
              ctx.arc(cx, l.y, 4.3, 0, Math.PI * 2);
              ctx.fill();

              // Kleine Sonnenblende über jeder Linse
              ctx.strokeStyle = "#0f172a";
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(cx, l.y, 4.8, Math.PI * 1.1, Math.PI * 1.9);
              ctx.stroke();
            });
          } else {
            // Blitzer-Säule (Metall-Zylinder mit Schattierung, 3 dunklen Glasringen & rotem Blitz-Halo)
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.roundRect(cx - 12, obs.y - 5, 24, 5, [2, 2, 0, 0]);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#cbd5e1";
            ctx.beginPath();
            ctx.roundRect(cx - 10, obs.y - 62, 20, 58, [9, 9, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Zylindrische Schattierung rechts & Glanzstreifen links
            ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
            ctx.fillRect(cx + 3, obs.y - 58, 6.5, 53);
            ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
            ctx.fillRect(cx - 7.2, obs.y - 57, 2.6, 51);

            // 3 tiefschwarze Blitzer-Glasringe mit Glasreflex
            [52, 36, 21].forEach((ry, idx) => {
              const rh = idx === 2 ? 8 : 10;
              ctx.fillStyle = "#0f172a";
              ctx.fillRect(cx - 10, obs.y - ry, 20, rh);
              ctx.strokeRect(cx - 10, obs.y - ry, 20, rh);
              ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
              ctx.fillRect(cx - 8, obs.y - ry + 1.5, 3, rh - 3);
            });

            // Kamera-Linse im mittleren Ring
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.arc(cx - 2.5, obs.y - 31, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx - 3.4, obs.y - 31.8, 1.1, 0, Math.PI * 2);
            ctx.fill();

            // Rotes Blitz-Auge im oberen Ring
            const flash = Math.floor(now / 650 + seed) % 3 === 0;
            if (flash) {
              ctx.fillStyle = "rgba(251, 113, 133, 0.36)";
              ctx.beginPath();
              ctx.arc(cx - 2.5, obs.y - 47, 10.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#fda4af";
              ctx.beginPath();
              ctx.arc(cx - 2.5, obs.y - 47, 5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = flash ? "#fff1f2" : "#7f1d1d";
            ctx.beginPath();
            ctx.arc(cx - 2.5, obs.y - 47, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b === "mountains") {
          if (obs.variant === 0) {
            // Verschneite Alpen-Tanne (3 satte Etagen mit dunkler Unterseite & Schneekappen)
            ctx.fillStyle = "#78350f";
            ctx.fillRect(cx - 4.5, obs.y - 12, 9, 12);
            ctx.strokeRect(cx - 4.5, obs.y - 12, 9, 12);

            const tiers = [
              { yBase: -10, halfW: 20, yTop: -34, col: "#14532d" },
              { yBase: -25, halfW: 16.5, yTop: -49, col: "#15803d" },
              { yBase: -39, halfW: 12.5, yTop: -63, col: "#16a34a" }
            ];
            tiers.forEach((t, idx) => {
              ctx.fillStyle = t.col;
              ctx.beginPath();
              ctx.moveTo(cx - t.halfW, obs.y + t.yBase);
              ctx.lineTo(cx, obs.y + t.yTop);
              ctx.lineTo(cx + t.halfW, obs.y + t.yBase);
              ctx.closePath();
              ctx.fill(); ctx.stroke();

              // Schneehaube auf jeder Etage
              const snowW = t.halfW * (idx === 2 ? 0.62 : 0.48);
              const snowY = t.yTop + (t.yBase - t.yTop) * (idx === 2 ? 0.56 : 0.42);
              ctx.fillStyle = "#f8fafc";
              ctx.beginPath();
              ctx.moveTo(cx - snowW, obs.y + snowY);
              ctx.lineTo(cx, obs.y + t.yTop);
              ctx.lineTo(cx + snowW, obs.y + snowY);
              ctx.quadraticCurveTo(cx, obs.y + snowY - 2.5, cx - snowW, obs.y + snowY);
              ctx.closePath();
              ctx.fill();
            });

            // Kleines Schneepolster am Stammfuß
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 1.2, 12, 3, 0, Math.PI, 0);
            ctx.fill();
          } else if (obs.variant === 1) {
            // Alpen-Wanderwegweiser (2 gelbe Schilder mit rot-weiß-roter Bergweg-Spitze & Schnee)
            ctx.fillStyle = "#78350f";
            ctx.fillRect(cx - 3.4, obs.y - 62, 6.8, 62);
            ctx.strokeRect(cx - 3.4, obs.y - 62, 6.8, 62);

            // Oberes gelbes Schild nach rechts + rote Wanderspitze
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.moveTo(obs.x + 5, obs.y - 54);
            ctx.lineTo(obs.x + 32, obs.y - 54);
            ctx.lineTo(obs.x + 39, obs.y - 48);
            ctx.lineTo(obs.x + 32, obs.y - 42);
            ctx.lineTo(obs.x + 5, obs.y - 42);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.moveTo(obs.x + 32, obs.y - 53.5);
            ctx.lineTo(obs.x + 38.5, obs.y - 48);
            ctx.lineTo(obs.x + 32, obs.y - 42.5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(obs.x + 30, obs.y - 52.5, 2.2, 9);
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(obs.x + 10, obs.y - 49, 15, 2);

            // Unteres gelbes Schild nach links
            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.moveTo(obs.x + 37, obs.y - 36);
            ctx.lineTo(obs.x + 10, obs.y - 36);
            ctx.lineTo(obs.x + 3, obs.y - 30);
            ctx.lineTo(obs.x + 10, obs.y - 24);
            ctx.lineTo(obs.x + 37, obs.y - 24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(obs.x + 15, obs.y - 31, 15, 2);

            // Schneehaube oben auf dem Pfahl & oberem Schild + Sockel
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.roundRect(obs.x + 5, obs.y - 56.5, 28, 3.8, 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 1.5, 11, 3.5, 0, Math.PI, 0);
            ctx.fill(); ctx.stroke();
          } else {
            // Gipfelkreuz (geschichteter Steinhaufen-Sockel, Balkenstruktur & goldener Strahlenkranz)
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.moveTo(obs.x + 4, obs.y);
            ctx.lineTo(obs.x + 10, obs.y - 13);
            ctx.lineTo(obs.x + 21, obs.y - 16);
            ctx.lineTo(obs.x + 32, obs.y - 12);
            ctx.lineTo(obs.x + 38, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.moveTo(obs.x + 9, obs.y);
            ctx.lineTo(obs.x + 15, obs.y - 10);
            ctx.lineTo(obs.x + 27, obs.y - 9);
            ctx.lineTo(obs.x + 32, obs.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Schneerand am Steinsockel
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.moveTo(obs.x + 11, obs.y - 12.5);
            ctx.lineTo(obs.x + 21, obs.y - 16);
            ctx.lineTo(obs.x + 30, obs.y - 12);
            ctx.closePath();
            ctx.fill();

            // Kräftige Holzbalken mit Metall-Verstrebung
            ctx.fillStyle = "#92400e";
            ctx.fillRect(cx - 3.6, obs.y - 63, 7.2, 50);
            ctx.strokeRect(cx - 3.6, obs.y - 63, 7.2, 50);
            ctx.fillRect(obs.x + 6, obs.y - 49.5, 30, 7);
            ctx.strokeRect(obs.x + 6, obs.y - 49.5, 30, 7);

            // Schrägstreben & goldenes Gipfel-Emblem im Zentrum
            ctx.strokeStyle = "#d97706";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - 8, obs.y - 53);
            ctx.lineTo(cx + 8, obs.y - 39);
            ctx.moveTo(cx + 8, obs.y - 53);
            ctx.lineTo(cx - 8, obs.y - 39);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.7)";
            ctx.lineWidth = 1.2;
            ctx.fillStyle = "#ffd166";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 46, 3.8, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
        } else if (b === "stratosphere") {
          if (obs.variant === 0) {
            // Stratosphären-Sendemast (Stahl-Gitterturm, Basisbox & pulsierende Funkwellen)
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(cx - 13, obs.y - 11, 26, 11, [3, 3, 1, 1]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#2dd4bf";
            ctx.fillRect(cx - 8, obs.y - 7, 16, 2.5);

            // Gitter-Stahlmast mit Kreuzstreben
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx - 10, obs.y - 11);
            ctx.lineTo(cx - 3.5, obs.y - 51);
            ctx.moveTo(cx + 10, obs.y - 11);
            ctx.lineTo(cx + 3.5, obs.y - 51);
            ctx.stroke();

            ctx.strokeStyle = "#64748b";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx - 8.5, obs.y - 21);
            ctx.lineTo(cx + 6.5, obs.y - 33);
            ctx.moveTo(cx + 8.5, obs.y - 21);
            ctx.lineTo(cx - 6.5, obs.y - 33);
            ctx.moveTo(cx - 6.5, obs.y - 33);
            ctx.lineTo(cx + 4.5, obs.y - 45);
            ctx.moveTo(cx + 6.5, obs.y - 33);
            ctx.lineTo(cx - 4.5, obs.y - 45);
            ctx.stroke();

            // Sende-Kopf & pulsierende Funk-Ringe
            const wavePhase = ((now * 0.0022 + seed) % 1);
            ctx.strokeStyle = `rgba(45, 212, 191, ${(1 - wavePhase) * 0.65})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, obs.y - 55, 6 + wavePhase * 11, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.2;
            ctx.fillStyle = blinkOn ? "#38bdf8" : "#2dd4bf";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 55, 5.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(cx - 1.5, obs.y - 56.5, 1.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (obs.variant === 1) {
            // Stratosphären-Wetterballon (Messbox, Doppelleinen & praller gestreifter Ballon)
            // Detaillierte Mess-Gondel am Boden
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.roundRect(cx - 10, obs.y - 15, 20, 15, 3);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#e2e8f0";
            ctx.fillRect(cx - 7, obs.y - 12.5, 14, 6);
            ctx.fillStyle = blinkOn ? "#2dd4bf" : "#38bdf8";
            ctx.beginPath();
            ctx.arc(cx + 4, obs.y - 9.5, 1.8, 0, Math.PI * 2);
            ctx.fill();

            // Zwei gespannte Halteleinen
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 6, obs.y - 15);
            ctx.lineTo(cx - 2, obs.y - 29);
            ctx.moveTo(cx + 6, obs.y - 15);
            ctx.lineTo(cx + 2, obs.y - 29);
            ctx.stroke();

            // Ballon-Hals
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#cbd5e1";
            ctx.beginPath();
            ctx.roundRect(cx - 3.5, obs.y - 32, 7, 4, 1.5);
            ctx.fill(); ctx.stroke();

            // Praller Wetterballon mit Türkis-Segment & 3D-Glanz
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 47, 16.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#14b8a6";
            ctx.beginPath();
            ctx.ellipse(cx, obs.y - 47, 6.2, 15.8, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.55)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(cx, obs.y - 47, 16.2, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
            ctx.beginPath();
            ctx.ellipse(cx - 6.5, obs.y - 53, 3.6, 2, -0.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Radar-Turm (Stahl-Sockel, Gittermast, tiefe Parabolschüssel & Empfänger-Arm)
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.roundRect(cx - 13, obs.y - 5, 26, 5, [2, 2, 0, 0]);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx - 10, obs.y - 5);
            ctx.lineTo(cx - 3.5, obs.y - 42);
            ctx.moveTo(cx + 10, obs.y - 5);
            ctx.lineTo(cx + 3.5, obs.y - 42);
            ctx.moveTo(cx - 8, obs.y - 17);
            ctx.lineTo(cx + 8, obs.y - 17);
            ctx.moveTo(cx - 5.5, obs.y - 30);
            ctx.lineTo(cx + 5.5, obs.y - 30);
            ctx.stroke();

            // Dreh-Gelenk & Parabolschüssel (weiß außen, tiefes Cyan innen)
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.arc(cx + 3, obs.y - 48, 14.5, Math.PI * 0.65, Math.PI * 1.65);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#0ea5e9";
            ctx.beginPath();
            ctx.ellipse(cx - 2.5, obs.y - 51.5, 4.5, 13.5, -0.45, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Empfänger-Arm + blinkende Radar-Spitze
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 2, obs.y - 51);
            ctx.lineTo(cx - 12, obs.y - 59);
            ctx.stroke();

            ctx.fillStyle = blinkOn ? "#2dd4bf" : "#ffd166";
            ctx.beginPath();
            ctx.arc(cx - 12.5, obs.y - 59.5, 3.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
        } else {
          // Kosmos & Horizont
          if (obs.variant === 0) {
            // Sci-Fi Orbital-Bake (geteilter Titan-Monolith mit schwebendem Energiekern)
            const coreFloat = Math.sin(now * 0.008 + seed) * 2;

            // Schwerer Sockel
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(cx - 15, obs.y - 8, 30, 8, [3, 3, 1, 1]);
            ctx.fill(); ctx.stroke();

            // Zwei schlanke Außen-Pylonen (links & rechts)
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.moveTo(cx - 13, obs.y - 8);
            ctx.lineTo(cx - 9, obs.y - 58);
            ctx.lineTo(cx - 4.5, obs.y - 62);
            ctx.lineTo(cx - 4.5, obs.y - 8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx + 13, obs.y - 8);
            ctx.lineTo(cx + 9, obs.y - 58);
            ctx.lineTo(cx + 4.5, obs.y - 62);
            ctx.lineTo(cx + 4.5, obs.y - 8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Leuchtender Energie-Kanal in der Mitte
            ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
            ctx.fillRect(cx - 4.2, obs.y - 54, 8.4, 44);
            ctx.fillStyle = "#38bdf8";
            ctx.fillRect(cx - 1.4, obs.y - 50, 2.8, 38);

            // Schwebender Energiekern + weicher Halo
            ctx.fillStyle = blinkOn ? "rgba(255, 209, 102, 0.32)" : "rgba(45, 212, 191, 0.28)";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 36 + coreFloat, 11.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = blinkOn ? "#ffd166" : "#2dd4bf";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 36 + coreFloat, 5.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (obs.variant === 1) {
            // Mehrstufige Start-Rakete (Startrampe, 2-Farb-Flamme, Stufenring & Bullauge)
            const flameH = 7 + (blinkOn ? 3 : 0);

            // Zweifarbige Triebwerksflamme
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(cx - 6.5, obs.y - 10);
            ctx.lineTo(cx, obs.y - 10 + flameH);
            ctx.lineTo(cx + 6.5, obs.y - 10);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#fef08a";
            ctx.beginPath();
            ctx.moveTo(cx - 3.5, obs.y - 10);
            ctx.lineTo(cx, obs.y - 10 + flameH * 0.65);
            ctx.lineTo(cx + 3.5, obs.y - 10);
            ctx.closePath();
            ctx.fill();

            // Rote Seitenflossen links & rechts
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(cx - 9, obs.y - 22);
            ctx.lineTo(cx - 17, obs.y - 5);
            ctx.lineTo(cx - 8, obs.y - 9);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + 9, obs.y - 22);
            ctx.lineTo(cx + 17, obs.y - 5);
            ctx.lineTo(cx + 8, obs.y - 9);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Triebwerks-Düse
            ctx.fillStyle = "#334155";
            ctx.beginPath();
            ctx.roundRect(cx - 6.5, obs.y - 12, 13, 4.5, 1.5);
            ctx.fill(); ctx.stroke();

            // Weißer Raketenrumpf
            ctx.fillStyle = "#f8fafc";
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 63);
            ctx.quadraticCurveTo(cx + 12, obs.y - 45, cx + 9.5, obs.y - 10);
            ctx.lineTo(cx - 9.5, obs.y - 10);
            ctx.quadraticCurveTo(cx - 12, obs.y - 45, cx, obs.y - 63);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Rote Raketenspitze & schwarzer Stufenring
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(cx, obs.y - 63);
            ctx.quadraticCurveTo(cx + 6.5, obs.y - 54, cx + 8.2, obs.y - 47);
            ctx.lineTo(cx - 8.2, obs.y - 47);
            ctx.quadraticCurveTo(cx - 6.5, obs.y - 54, cx, obs.y - 63);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#1e293b";
            ctx.fillRect(cx - 9.2, obs.y - 21, 18.4, 3.2);

            // Bullauge mit Metallrahmen & Glasreflex
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 34, 6.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0ea5e9";
            ctx.beginPath();
            ctx.arc(cx, obs.y - 34, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#e0f2fe";
            ctx.beginPath();
            ctx.arc(cx - 1.5, obs.y - 35.5, 1.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Weltraum-Teleskop (Standfuß, seitlicher Solarflügel, Gold-Spiegel & Telemetrie-LED)
            // Kleiner blauer Solar-Ausleger rechts am Mast
            ctx.fillStyle = "#1d4ed8";
            ctx.beginPath();
            ctx.roundRect(cx + 4, obs.y - 27, 13, 8.5, 2);
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(cx + 8.5, obs.y - 27);
            ctx.lineTo(cx + 8.5, obs.y - 18.5);
            ctx.moveTo(cx + 13, obs.y - 27);
            ctx.lineTo(cx + 13, obs.y - 18.5);
            ctx.stroke();

            // Stabiler Standfuß & Träger-Säule
            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.roundRect(cx - 13, obs.y - 6, 26, 6, [2.5, 2.5, 1, 1]);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#64748b";
            ctx.fillRect(cx - 4.2, obs.y - 37, 8.4, 31.5);
            ctx.strokeRect(cx - 4.2, obs.y - 37, 8.4, 31.5);

            // Große Teleskop-Schüssel (weißer Rücken + goldene Spiegelfläche)
            ctx.fillStyle = "#e2e8f0";
            ctx.beginPath();
            ctx.arc(cx + 3, obs.y - 46, 15.8, Math.PI * 0.62, Math.PI * 1.62);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.ellipse(cx - 3.2, obs.y - 49.5, 4.8, 14.5, -0.45, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Sekundär-Spiegel-Streben + leuchtender Empfänger
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(cx - 6, obs.y - 39);
            ctx.lineTo(cx - 13, obs.y - 58);
            ctx.moveTo(cx + 4, obs.y - 58);
            ctx.lineTo(cx - 13, obs.y - 58);
            ctx.stroke();

            ctx.strokeStyle = "rgba(10, 15, 28, 0.72)";
            ctx.lineWidth = 1.1;
            ctx.fillStyle = blinkOn ? "#38bdf8" : "#ffd166";
            ctx.beginPath();
            ctx.arc(cx - 13, obs.y - 58, 3.3, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
        }
      }

      ctx.restore();
    }
  }

  // ==========================================
    // 16. IN-GAME HUD & RENDER-LOOP
  // ==========================================
  function drawHUD(env) {
    if (gameState !== STATE.PLAYING) return;

    const topSafe = Math.max(18, safeInsets.top + 8);
    const leftPad = Math.max(20, safeInsets.left + 14);
    const currentMeters = Math.floor(meters);
    const milestoneProgress = (meters % STAGE_STEP_METERS) / STAGE_STEP_METERS;

    const leftHudRight = leftPad + 165;
    let rightSafeEdge = viewWidth - Math.max(20, safeInsets.right + 16);
    if (cachedTopBarLeft > 0) {
      rightSafeEdge = Math.min(rightSafeEdge, cachedTopBarLeft - 14);
    }

    const freeWidth = Math.max(110, rightSafeEdge - leftHudRight);
    const centerX = freeWidth >= 140 ? leftHudRight + freeWidth * 0.5 : viewWidth * 0.5;
    const barW = Math.min(220, Math.max(96, freeWidth - 16));
    const barX = centerX - barW * 0.5;
    const barY = topSafe + 8;

    ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 6.5, 3.25);
    ctx.fill();

    ctx.fillStyle = hudPulse > 0 ? "#4ade80" : "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * milestoneProgress, 6.5, 3.25);
    ctx.fill();

    const drawHudText = (txt, x, y, color) => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillText(txt, x, y + 1.2);
      ctx.fillStyle = color;
      ctx.fillText(txt, x, y);
    };

    ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";

    const fullStageLabel = `${env.biomeName.toUpperCase()} · ETAPPE ${formatMeters(nextMilestone)} m`;
    const shortStageLabel = `ETAPPE ${formatMeters(nextMilestone)} m`;
    const stageLabel = ctx.measureText(fullStageLabel).width <= freeWidth - 6 ? fullStageLabel : shortStageLabel;
    drawHudText(stageLabel, centerX, barY + 20, "#ffffff");

    if (stageCents > 0) {
      ctx.font = "800 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
      const fullLoot = `ETAPPEN-BEUTE: +${formatEuro(stageCents)} (UNGESICHERT)`;
      const shortLoot = `BEUTE: +${formatEuro(stageCents)}`;
      const lootText = ctx.measureText(fullLoot).width <= freeWidth - 6 ? fullLoot : shortLoot;
      drawHudText(lootText, centerX, barY + 35, "#ffd166");
    } else if (meters >= BUBBLE_UNLOCK_METERS) {
      ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
      drawHudText(`${formatMeters(BUBBLE_UNLOCK_METERS)} m+ · 2×-BLASE BEREIT`, centerX, barY + 35, "#2dd4bf");
    }

    ctx.textAlign = "left";
    ctx.font = "800 26px -apple-system, BlinkMacSystemFont, sans-serif";
    drawHudText(`${formatMeters(currentMeters)} m`, leftPad, topSafe + 22, "#ffffff");

    ctx.font = "700 11.5px -apple-system, BlinkMacSystemFont, sans-serif";
    if (runIsOnline) {
      const hudBestM = isCampaignCurrentlyActive() ? saveData.eventBestMeters : saveData.bestMeters;
      const hudBestC = getActivePiggyCents();
      drawHudText(`BEST-RUN ${formatMeters(hudBestM)} m · ${formatEuro(hudBestC)}`, leftPad, topSafe + 40, "rgba(255, 255, 255, 0.9)");
    } else {
      drawHudText(`LOKALER REKORD ${formatMeters(saveData.stats.longestMeters)} m`, leftPad, topSafe + 40, "rgba(255, 255, 255, 0.9)");
    }

    if (!runIsOnline) {
      ctx.font = "800 11px -apple-system, BlinkMacSystemFont, sans-serif";
      drawHudText("● OFFLINE · LOKALE STATISTIK", leftPad, topSafe + 56, "#fb7185");
    } else {
      const nextRival = runRivalMarkers.find((r) => !r.passed);
      if (nextRival) {
        const gapM = Math.max(1, Math.ceil(nextRival.meters - meters));
        ctx.font = "800 11px -apple-system, BlinkMacSystemFont, sans-serif";
        drawHudText(`ZIEL: ${nextRival.name.toUpperCase()} (${formatMeters(gapM)} m)`, leftPad, topSafe + 56, nextRival.isFriend ? "#38bdf8" : "#ffd166");
      } else {
        ctx.font = "800 11px -apple-system, BlinkMacSystemFont, sans-serif";
        drawHudText(
          runRivalMarkers.length > 0 ? "★ PLATZ 1 · UNANGEFOCHTEN" : "★ PLATZ 1 · FÜHREND",
          leftPad,
          topSafe + 56,
          "#4ade80"
        );
      }
    }

    let puY = topSafe + 74;
    const drawPowerBar = (label, ratio, color) => {
      ctx.fillStyle = color;
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText(label, leftPad, puY);
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      ctx.beginPath();
      ctx.roundRect(leftPad, puY + 4, 88, 4.5, 2.25);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(leftPad, puY + 4, 88 * Math.max(0, ratio), 4.5, 2.25);
      ctx.fill();
      puY += 22;
    };

    if (powerState.bubbleTimer > 0) {
      drawPowerBar("2×-BLASE (DOPPEL-CENT)", powerState.bubbleTimer / powerState.bubbleMax, "#ffd166");
    }
    if (powerState.turboTimer > 0) {
      drawPowerBar(env.spaceFactor > 0.5 ? "RAUMGLEITER" : "WELLEN-GLEITER", powerState.turboTimer / powerState.turboMax, "#38bdf8");
    }
    if (powerState.magnetTimer > 0) {
      drawPowerBar("STRÖMUNGS-SOG", powerState.magnetTimer / powerState.magnetMax, "#f472b6");
    }
    if (powerState.hasShield) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "800 10px -apple-system, sans-serif";
      ctx.fillText("RETTUNGSRING BEREIT", leftPad, puY);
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

    ctx.setTransform(dpr * worldScale, 0, 0, dpr * worldScale, 0, 0);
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
      neb.addColorStop(0, "rgba(14, 165, 233, 0.32)");
      neb.addColorStop(0.5, "rgba(45, 212, 191, 0.16)");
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
      ctx.restore();
    }

    if (env.auroraAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = 0.30 * env.auroraAlpha;
      const wave = Math.sin(performance.now() * 0.0008) * 16;
      const auroraGrad = ctx.createLinearGradient(0, groundY * 0.1, width, groundY * 0.45);
      auroraGrad.addColorStop(0, "rgba(45, 212, 191, 0)");
      auroraGrad.addColorStop(0.5, "rgba(45, 212, 191, 0.85)");
      auroraGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY * 0.25);
      ctx.quadraticCurveTo(width * 0.5, groundY * 0.08 + wave, width, groundY * 0.3);
      ctx.lineTo(width, groundY * 0.45);
      ctx.quadraticCurveTo(width * 0.5, groundY * 0.24 + wave, 0, groundY * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (env.stars > 0.02) {
      const nowStar = performance.now();
      ctx.save();

      if (env.spaceFactor > 0.15) {
        ctx.globalAlpha = env.spaceFactor * 0.22;
        const mwGrad = ctx.createLinearGradient(width * 0.12, 0, width * 0.88, groundY * 0.82);
        mwGrad.addColorStop(0, "rgba(99, 102, 241, 0)");
        mwGrad.addColorStop(0.38, "rgba(125, 211, 252, 0.55)");
        mwGrad.addColorStop(0.62, "rgba(192, 132, 252, 0.42)");
        mwGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = mwGrad;
        ctx.beginPath();
        ctx.moveTo(width * 0.06, groundY * 0.58);
        ctx.quadraticCurveTo(width * 0.5, groundY * 0.24, width * 0.94, 0);
        ctx.lineTo(width, groundY * 0.18);
        ctx.quadraticCurveTo(width * 0.55, groundY * 0.46, width * 0.18, groundY * 0.82);
        ctx.closePath();
        ctx.fill();
      }

      const driftScale = env.spaceFactor > 0.05 ? (worldOffset * env.spaceFactor) / width : 0;
      const showTiny = env.spaceFactor >= 0.08 || env.stars >= 0.55;
      const tinyVis = Math.max(env.spaceFactor, env.stars * 0.45);

      // Batch 1 & 2: Feine Hintergrundsterne (Tier 0) in nur 2 Sammel-Pfaden
      if (showTiny && tinyVis > 0.04) {
        const d0 = (driftScale * 0.008) % 1;
        ctx.fillStyle = "#e0f2fe";
        for (let pass = 0; pass < 2; pass++) {
          ctx.globalAlpha = tinyVis * (pass === 0 ? 0.44 : 0.82);
          ctx.beginPath();
          for (let i = 0; i < stars.length; i++) {
            const s = stars[i];
            if (s.tier !== 0) continue;
            const isBright = Math.sin(nowStar * s.twinkleSpeed + s.twinkle) > 0;
            if ((pass === 1) !== isBright) continue;
            let sx = (s.x - d0) * width;
            if (sx < 0) sx += width;
            const d = s.r * 1.9;
            ctx.rect(sx, s.y * groundY, d, d);
          }
          ctx.fill();
        }
      }

      // Batch 3–5: Hauptsterne (Tier 1 & 2) gebündelt nach Helligkeit & Gold-Akzent
      const d1 = (driftScale * 0.018) % 1;
      const d2 = (driftScale * 0.032) % 1;
      const mainPasses = [
        { color: "#e0f2fe", alpha: env.stars * 0.52, gold: false, bright: false },
        { color: "#ffffff", alpha: env.stars * 0.95, gold: false, bright: true },
        { color: "#fef3c7", alpha: env.stars * 0.88, gold: true, bright: null }
      ];
      for (const mp of mainPasses) {
        if (mp.alpha <= 0.03) continue;
        ctx.globalAlpha = mp.alpha;
        ctx.fillStyle = mp.color;
        ctx.beginPath();
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          if (s.tier === 0) continue;
          const isGold = s.color === "#fef3c7";
          if (isGold !== mp.gold) continue;
          if (mp.bright !== null) {
            const isBright = Math.sin(nowStar * s.twinkleSpeed + s.twinkle) > 0.1;
            if (isBright !== mp.bright) continue;
          }
          const dr = s.tier === 1 ? d1 : d2;
          let sx = (s.x - dr) * width;
          if (sx < 0) sx += width;
          const sy = s.y * groundY;
          ctx.moveTo(sx + s.r, sy);
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Batch 6: Alle Glitzerkreuze im All in einem einzigen stroke()
      if (env.spaceFactor > 0.25) {
        ctx.globalAlpha = env.stars * 0.55;
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        const armMul = 2.2 + env.spaceFactor * 1.4;
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          if (!s.sparkle) continue;
          if (Math.sin(nowStar * s.twinkleSpeed + s.twinkle) <= 0.45) continue;
          let sx = (s.x - d2) * width;
          if (sx < 0) sx += width;
          const sy = s.y * groundY;
          const arm = s.r * armMul;
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
        }
        ctx.stroke();
      }

      if (env.stars > 0.40 && env.spaceFactor < 0.65) {
        const moonAlpha = Math.min(1, (env.stars - 0.40) * 2.2) * (1 - env.spaceFactor);
        ctx.globalAlpha = Math.max(0, Math.min(0.9, moonAlpha));
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(width * 0.22, groundY * 0.22, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = env.skyTop;
        ctx.beginPath();
        ctx.arc(width * 0.22 + 7, groundY * 0.22 - 4, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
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
      ctx.strokeStyle = `rgba(186, 230, 253, ${(sw.life / sw.maxLife) * 0.5})`;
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
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (weatherParticles.length > 0) {
      let hasRain = false;
      let hasSnow = false;
      for (const wp of weatherParticles) {
        if (wp.kind === "rain") hasRain = true;
        else if (wp.kind === "snow") hasSnow = true;
      }

      if (hasRain) {
        ctx.strokeStyle = "rgba(196, 224, 255, 0.42)";
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        for (const wp of weatherParticles) {
          if (wp.kind !== "rain") continue;
          ctx.moveTo(wp.x, wp.y);
          ctx.lineTo(wp.x - 4.5, wp.y + wp.len);
        }
        ctx.stroke();
      }

      if (hasSnow) {
        // Hintere Ebene: feine, weiche Flocken
        ctx.fillStyle = "rgba(226, 240, 255, 0.46)";
        ctx.beginPath();
        for (const wp of weatherParticles) {
          if (wp.kind !== "snow" || wp.depth > 0.55) continue;
          const r = wp.len * 0.52;
          ctx.moveTo(wp.x + r, wp.y);
          ctx.arc(wp.x, wp.y, r, 0, Math.PI * 2);
        }
        ctx.fill();

        // Vordere Ebene: dezent größere, klar erkennbare Flocken
        ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
        ctx.beginPath();
        for (const wp of weatherParticles) {
          if (wp.kind !== "snow" || wp.depth <= 0.55) continue;
          const r = wp.len * 0.52;
          ctx.moveTo(wp.x + r, wp.y);
          ctx.arc(wp.x, wp.y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "800 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHUD(env);
  }

  // ==========================================
  // 17. HAUPTSCHLEIFE & NETZWERK-EVENTS
  // ==========================================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (dt > 0.02) {
      update(dt * 0.5);
      update(dt * 0.5);
    } else if (dt > 0) {
      update(dt);
    }

    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener("online", () => {
    clearTimeout(offlineDebounceTimer);
    checkRealConnection(true);
  });

  let offlineDebounceTimer = null;
  window.addEventListener("offline", () => {
    clearTimeout(offlineDebounceTimer);
    offlineDebounceTimer = setTimeout(() => {
      if (!navigator.onLine) {
        handleOfflineEvent(true);
      }
    }, 1500);
  });

  if (navigator.connection && typeof navigator.connection.addEventListener === "function") {
    navigator.connection.addEventListener("change", () => {
      checkRealConnection();
    });
  }

  setInterval(checkRealConnection, 5000);

  window.addEventListener("pagehide", pauseAudioForBackground);
  window.addEventListener("blur", pauseAudioForBackground);
  window.addEventListener("focus", () => {
    resumeAudioFromBackground();
    checkRealConnection();
  });
  window.addEventListener("pageshow", () => {
    resumeAudioFromBackground();
    checkRealConnection();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseAudioForBackground();
      return;
    }
    resumeAudioFromBackground();
    checkRealConnection();
    if (navigator.onLine && cloudConnected && sb) {
      loadActiveCampaignFromCloud();
      loadCloudLeaderboard();
    }
  });

  if ("serviceWorker" in navigator) {
    let swReg = null;
    let swRefreshing = false;
    let pendingSwReload = false;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const triggerSwReload = () => {
      if (swRefreshing) return;
      swRefreshing = true;
      window.location.reload();
    };

    const checkSwUpdate = () => {
      if (swReg && navigator.onLine) {
        swReg.update().catch(() => {});
      }
    };

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) return;
      if (gameState === STATE.START && !anyModalOpen()) {
        triggerSwReload();
      } else {
        pendingSwReload = true;
        showToast("Update bereit – wird beim nächsten Start automatisch geladen.");
      }
    });

    ["start-btn", "restart-btn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        if (!pendingSwReload) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        triggerSwReload();
      }, true);
    });

    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .then((reg) => {
          swReg = reg;
          if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                installing.postMessage({ type: "SKIP_WAITING" });
              }
            });
          });
          checkSwUpdate();
        })
        .catch(() => {});
    });

    window.addEventListener("online", checkSwUpdate);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checkSwUpdate();
    });
  }

  initOnline();
  requestAnimationFrame((now) => {
    loop(now);
    if (appSplash) {
      setTimeout(() => {
        appSplash.classList.add("is-leaving");
        setTimeout(() => setHidden(appSplash, true), 380);
      }, 3000);
    }
  });
})();
