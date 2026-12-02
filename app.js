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
  const openLbStartBtn = document.getElementById("open-lb-start");
  const openLbGoBtn = document.getElementById("open-lb-go");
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

  const IDB_NAME = "horizon_stages_idb_v1";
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
  // 1. LOKALER STAND
  // ==========================================
  const SAVE_KEY = "horizon_stages_save_v1";

  let saveData = {
    version: 1,
    playerName: "Spieler",
    bestMeters: 0,
    seasonId: "",
    coins: 0,
    dailyStreak: 0,
    lastPlayDate: "",
    musicVolume: 50,
    sfxVolume: 50
  };

  let activeChallenge = null;

  try {
    const raw = safeReadStorage(SAVE_KEY);
    if (raw) saveData = { ...saveData, ...JSON.parse(raw) };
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

  function updateMetaUI() {
    quickNameBox.classList.toggle("hidden", hasCustomName());

    const parts = [];
    if (myGlobalRank && myGlobalRank.rank) {
      parts.push(`🏆 Platz #${myGlobalRank.rank} von ${myGlobalRank.total_players}`);
    } else if (saveData.bestMeters > 0) {
      parts.push(`🏆 Rekord ${saveData.bestMeters.toLocaleString("de-DE")} m`);
    }
    if (saveData.dailyStreak > 0) parts.push(`🔥 ${saveData.dailyStreak}T Serie`);

    if (parts.length > 0) {
      rankPill.textContent = parts.join("  ·  ");
      rankPill.classList.remove("hidden");
    } else {
      rankPill.classList.add("hidden");
    }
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
      if ((parsed.coins || 0) > (saveData.coins || 0)) {
        saveData.coins = parsed.coins;
        saveData.dailyStreak = Math.max(saveData.dailyStreak || 0, parsed.dailyStreak || 0);
        if (!hasCustomName() && parsed.playerName && parsed.playerName.toLowerCase() !== "spieler") {
          saveData.playerName = sanitizeName(parsed.playerName);
        }
        persistSave();
        syncSettingsUI();
      }
    } catch (_) {}
  });

  function claimDailyReward() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (saveData.lastPlayDate === today) return;

    const yest = new Date(now); yest.setDate(now.getDate() - 1);
    const yesterday = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;

    saveData.dailyStreak = saveData.lastPlayDate === yesterday ? (saveData.dailyStreak || 0) + 1 : 1;
    saveData.lastPlayDate = today;

    const bonus = Math.min(120, 20 + saveData.dailyStreak * 15);
    saveData.coins += bonus;
    persistSave();
    updateLiveCoinHUD(true);
    showToast(`🔥 Tag ${saveData.dailyStreak} Bonus: +${bonus} Münzen!`);
  }

  function parseIncomingChallenge() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawRival = params.get("rival");
      if (!rawRival) return;

      const splitIdx = rawRival.lastIndexOf(":");
      if (splitIdx === -1) return;

      const cleanName = sanitizeName(rawRival.slice(0, splitIdx)) || "Rivale";
      const score = Math.max(50, Math.min(300000, parseInt(rawRival.slice(splitIdx + 1).replace(/\D/g, ""), 10) || 0));
      if (!score) return;

      activeChallenge = { name: cleanName, meters: score, beatenThisRun: false };
      challengeBanner.textContent = `⚔️ Duell: Schlage ${cleanName} (${score.toLocaleString("de-DE")} m) für +50 Bonus-Münzen!`;
      challengeBanner.classList.remove("hidden");
    } catch (_) {}
  }

  // ==========================================
  // 1B. SUPABASE: ANONYMOUS AUTH, SEASONS, ANTI-CHEAT & FREUNDE
  // ==========================================
  const SUPABASE_URL = "https://zaemooqoutyugaamifoa.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_9L6t5j3KJ60rOwWxUibqRw_KN8JcrON";

  let sb = null;
  let authUserId = null;
  let activeSeason = null;
  let myGlobalRank = null;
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

  const LB_PAGE_SIZE = 15;
  let activeLbTab = "global";
  let lbPage = 1;
  let lbTotalPages = 1;
  let lbSearchQuery = "";
  let lbSearchTimer = null;

  const spectating = { active: false, friend: null };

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
        e.stopPropagation(); socialPopup.classList.add("hidden"); cfg.onClick();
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

  function updateSeasonUI() {
    if (activeSeason && activeSeason.target_meters) {
      const goalTxt = activeSeason.reward_label
        ? `🎯 Aktion: ${activeSeason.target_meters.toLocaleString("de-DE")} m = ${activeSeason.reward_label}`
        : `🎯 ${activeSeason.title}: Ziel ${activeSeason.target_meters.toLocaleString("de-DE")} m`;
      seasonBanner.textContent = goalTxt;
      seasonBanner.classList.remove("hidden");
      lbSeasonSub.textContent = `${activeSeason.title} · Ziel: ${activeSeason.target_meters.toLocaleString("de-DE")} m`;
    } else if (activeSeason) {
      seasonBanner.classList.add("hidden");
      lbSeasonSub.textContent = `${activeSeason.title} · Alle Spieler`;
    } else {
      seasonBanner.classList.add("hidden");
      lbSeasonSub.textContent = "Offline-Modus · Rangliste mit Internetverbindung verfügbar.";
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
      .select("id, title, target_meters, reward_label")
      .eq("is_active", true)
      .maybeSingle();

    if (data) {
      activeSeason = data;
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

  async function registerPlayerInCloud(explicitName = null) {
    if (!sb || !navigator.onLine) return { ok: false, offline: true };
    const uid = await ensureAnonymousAuth();
    if (!uid) return { ok: false, error: "auth_failed" };

    const clean = sanitizeName(explicitName || saveData.playerName || "");
    if (!clean || clean.length < 2 || clean.toLowerCase() === "spieler") {
      return { ok: true, skippedDefault: true };
    }

    const { data, error } = await sb.rpc("register_player", { p_username: clean });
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
      p_season_id: activeSeason.id, p_page: 1, p_page_size: 12, p_search: ""
    });
    topRivalsCache = Array.isArray(topRows) ? topRows : [];
    updateMetaUI();
  }

  let runRivalMarkers = [];
  function prepareRunRivals() {
    const map = new Map();
    topRivalsCache.forEach((r) => {
      if (r.player_id === authUserId || !r.best_meters) return;
      map.set(r.username.toLowerCase(), {
        name: r.username, meters: r.best_meters,
        isFriend: false, isAdmin: r.role === "admin", passed: false
      });
    });
    cloudFriends.forEach((f) => {
      if (!f.best_meters) return;
      map.set(f.username.toLowerCase(), {
        name: f.username, meters: f.best_meters,
        isFriend: true, isAdmin: f.role === "admin", passed: false
      });
    });
    if (activeChallenge) {
      map.set(activeChallenge.name.toLowerCase(), {
        name: activeChallenge.name, meters: activeChallenge.meters,
        isFriend: true, isAdmin: false, passed: false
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
        const { data: profs } = await sb.from("players").select("player_id, username, role").in("player_id", idArr);
        (profs || []).forEach((p) => profilesById.set(p.player_id, p));

        if (activeSeason) {
          const { data: scs } = await sb.from("scores").select("player_id, best_meters").eq("season_id", activeSeason.id).in("player_id", idArr);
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
      SFX.newZone(); showToast("Freundschaft angenommen!");
    } else {
      await sb.from("friendships").delete().eq("id", friendshipId);
      SFX.uiClick(); showToast("Anfrage abgelehnt.");
    }
    await loadCloudSocial();
  }

  async function removeFriend(friendshipId, name) {
    if (!sb) return;
    initAudio();
    await sb.from("friendships").delete().eq("id", friendshipId);
    SFX.uiClick(); showToast(`${name} entfernt.`);
    await loadCloudSocial();
  }

  async function sendFriendRequestByName() {
    initAudio();
    if (!sb || !navigator.onLine || !authUserId) { showToast("Nur mit Internetverbindung möglich."); return; }
    if (!hasCustomName()) { showToast("Bitte zuerst eigenen Namen speichern."); return; }
    const targetRaw = sanitizeName(onlineFriendInput.value);
    if (!targetRaw) return;
    if (targetRaw.toLowerCase() === saveData.playerName.toLowerCase()) { showToast("Du kannst dir nicht selbst schreiben."); return; }

    await registerPlayerInCloud();

    const { data: targetProf, error: lookupErr } = await sb
      .from("players").select("player_id, username").eq("username_lower", targetRaw.toLowerCase()).maybeSingle();

    if (lookupErr) { SFX.slam(); showToast("Verbindungsfehler bei der Suche."); return; }
    if (!targetProf) { SFX.slam(); showToast(`Kein Spieler namens "${targetRaw}" gefunden.`); return; }

    const { data: existing } = await sb
      .from("friendships").select("id, requester_id, status")
      .or(`and(requester_id.eq.${authUserId},addressee_id.eq.${targetProf.player_id}),and(requester_id.eq.${targetProf.player_id},addressee_id.eq.${authUserId})`)
      .maybeSingle();

    if (existing) {
      if (existing.status === "accepted") showToast(`Ihr seid bereits mit ${targetProf.username} befreundet.`);
      else if (existing.requester_id === targetProf.player_id) await respondFriendRequest(existing.id, true);
      else showToast(`Anfrage an ${targetProf.username} ist schon raus.`);
      onlineFriendInput.value = "";
      return;
    }

    const { error } = await sb.from("friendships").insert({ requester_id: authUserId, addressee_id: targetProf.player_id, status: "pending" });
    if (error) { showToast("Anfrage konnte nicht gesendet werden."); return; }
    onlineFriendInput.value = ""; SFX.coin(4);
    showToast(`Anfrage an ${targetProf.username} gesendet!`);
  }

  function updateOnlinePresence(isPlaying = false) {
    if (!presenceChannel || !sb || !authUserId) return;
    try {
      presenceChannel.track({ player_id: authUserId, username: saveData.playerName || "Spieler", playing: isPlaying, meters: Math.floor(meters) });
    } catch (_) {}
  }

  function startHostBroadcastChannel() {
    if (!sb || !navigator.onLine || !authUserId || broadcastChannel) return;
    broadcastChannel = sb.channel(`live:${authUserId}`, { config: { presence: { key: authUserId } } });
    broadcastChannel.on("presence", { event: "sync" }, () => {
      const state = broadcastChannel.presenceState();
      let watchers = 0;
      Object.values(state).forEach((arr) => arr.forEach((item) => { if (item.role === "spectator") watchers += 1; }));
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
      type: "broadcast", event: "frame",
      payload: {
        m: Math.round(meters), spd: Math.round(speed), wo: Math.round(worldOffset),
        py: Math.round(player.y - groundY), vy: Math.round(player.vy), gr: player.grounded,
        rc: Number(player.runCycle.toFixed(2)),
        pw: { t: Number(powerState.turboTimer.toFixed(1)), mg: Number(powerState.magnetTimer.toFixed(1)), sh: powerState.hasShield },
        obs: obstacles.slice(0, 8).map((o) => ({ t: o.type, v: o.variant || 0, b: o.biomeId, x: Math.round(o.x - player.x), y: Math.round(o.y - groundY), w: o.w, h: o.h })),
        cns: coins.slice(0, 14).map((c) => ({ x: Math.round(c.x - player.x), y: Math.round(c.y - groundY) }))
      }
    });
  }

  function startSpectating(friend) {
    if (!sb || !navigator.onLine || !authUserId) { showToast("Keine Internetverbindung."); return; }
    stopSpectating(true); initAudio(); SFX.uiClick();

    spectating.active = true; spectating.friend = friend;
    friendsModal.classList.add("hidden"); overlay.classList.add("hidden");
    spectateLabel.textContent = `LIVE · ${friend.username} · Verbinde...`;
    spectateBar.classList.remove("hidden");

    obstacles = []; coins = []; powerups = []; particles = []; floatingTexts = [];
    gameState = STATE.START;

    spectateChannel = sb.channel(`live:${friend.player_id}`, { config: { presence: { key: `spec-${authUserId}` } } });
    spectateChannel.on("broadcast", { event: "frame" }, ({ payload }) => {
      if (!spectating.active || !payload) return;
      if (payload.ended) { showToast(`${friend.username} hat die Runde bei ${payload.finalMeters} m beendet.`); stopSpectating(false); return; }
      meters = payload.m; speed = payload.spd || BASE_SPEED; worldOffset = payload.wo || worldOffset;
      player.y = groundY + (payload.py || 0); player.vy = payload.vy || 0; player.grounded = Boolean(payload.gr); player.runCycle = payload.rc || 0;
      if (payload.pw) { powerState.turboTimer = payload.pw.t || 0; powerState.magnetTimer = payload.pw.mg || 0; powerState.hasShield = Boolean(payload.pw.sh); }
      obstacles = (payload.obs || []).map((o) => ({ type: o.t, variant: o.v, biomeId: o.b, x: player.x + o.x, y: groundY + o.y, w: o.w, h: o.h, seed: 1 }));
      coins = (payload.cns || []).map((c) => ({ x: player.x + c.x, y: groundY + c.y, bob: performance.now() * 0.006 }));
      spectateLabel.textContent = `LIVE · ${friend.username} · ${payload.m} m`;
    });

    spectateChannel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") await spectateChannel.track({ role: "spectator", player_id: authUserId });
    });
  }

  function stopSpectating(silent = false) {
    if (spectateChannel && sb) { try { sb.removeChannel(spectateChannel); } catch (_) {} spectateChannel = null; }
    if (!spectating.active) return;
    spectating.active = false; spectating.friend = null; spectateBar.classList.add("hidden");
    obstacles = []; coins = []; powerState.turboTimer = 0; powerState.magnetTimer = 0; powerState.hasShield = false;
    player.y = groundY; player.grounded = true; meters = 0;
    if (!silent) { startPanel.classList.remove("hidden"); gameoverPanel.classList.add("hidden"); overlay.classList.remove("hidden"); }
  }

  function renderFriendsModal() {
    friendsStatusSub.textContent = isCloudReady()
      ? `Angemeldet als "${saveData.playerName}" · Freunde erscheinen als Markierung auf der Strecke.`
      : "Offline – Freunde & Live-View sind mit Internetverbindung verfügbar.";

    friendRequestsListEl.innerHTML = "";
    friendRequestsSection.classList.toggle("hidden", pendingRequests.length === 0);
    pendingRequests.forEach((req) => {
      const row = document.createElement("div"); row.className = "lb-row rival";
      const meta = document.createElement("div"); meta.className = "friend-meta";
      const nameEl = document.createElement("span"); nameEl.textContent = req.username;
      const subEl = document.createElement("span"); subEl.className = "friend-subline"; subEl.textContent = `Rekord: ${req.best_meters || 0} m`;
      meta.append(nameEl, subEl);

      const acts = document.createElement("div"); acts.className = "friend-actions";
      const acc = document.createElement("button"); acc.type = "button"; acc.className = "mini-action-btn accept"; acc.textContent = "Annehmen";
      acc.addEventListener("click", (e) => { e.stopPropagation(); respondFriendRequest(req.friendshipId, true); });
      const dec = document.createElement("button"); dec.type = "button"; dec.className = "mini-action-btn danger"; dec.textContent = "✕";
      dec.addEventListener("click", (e) => { e.stopPropagation(); respondFriendRequest(req.friendshipId, false); });
      acts.append(acc, dec); row.append(meta, acts); friendRequestsListEl.appendChild(row);
    });

    friendsListEl.innerHTML = "";
    if (cloudFriends.length === 0) {
      const empty = document.createElement("div"); empty.className = "friends-empty";
      empty.textContent = isCloudReady() ? "Noch keine Freunde hinzugefügt. Gib oben einfach einen Username ein!" : "Verbinde dich mit dem Internet für Freunde & Live-Ansicht.";
      friendsListEl.appendChild(empty); return;
    }

    cloudFriends.forEach((f) => {
      const pres = presenceMap.get(f.player_id);
      const isPlaying = Boolean(pres && pres.playing); const isOnline = Boolean(pres);

      const row = document.createElement("div"); row.className = `lb-row ${isPlaying ? "rival" : ""}`;
      const meta = document.createElement("div"); meta.className = "friend-meta";
      const nameEl = document.createElement("span"); nameEl.textContent = f.username;
      const subEl = document.createElement("span"); subEl.className = "friend-subline";
      const dot = document.createElement("span"); dot.className = `status-dot ${isPlaying ? "playing" : isOnline ? "online" : ""}`;
      const txt = document.createTextNode(isPlaying ? `Spielt gerade · ${pres.meters || 0} m` : isOnline ? `Online · Rekord ${f.best_meters || 0} m` : `Rekord: ${f.best_meters || 0} m`);
      subEl.append(dot, txt); meta.append(nameEl, subEl);

      const acts = document.createElement("div"); acts.className = "friend-actions";
      if (isPlaying) {
        const watchBtn = document.createElement("button"); watchBtn.type = "button"; watchBtn.className = "mini-action-btn watch"; watchBtn.textContent = "👁️ Zuschauen";
        watchBtn.addEventListener("click", (e) => { e.stopPropagation(); startSpectating(f); });
        acts.appendChild(watchBtn);
      }
      const rmBtn = document.createElement("button"); rmBtn.type = "button"; rmBtn.className = "mini-action-btn danger"; rmBtn.title = "Freund entfernen"; rmBtn.textContent = "✕";
      rmBtn.addEventListener("click", (e) => { e.stopPropagation(); removeFriend(f.friendshipId, f.username); });
      acts.appendChild(rmBtn);

      row.append(meta, acts); friendsListEl.appendChild(row);
    });
  }

  async function initOnline() {
    if (!isCloudReady()) { updateSeasonUI(); return; }
    if (sb) {
      try {
        if (presenceChannel) sb.removeChannel(presenceChannel);
        if (socialSubChannel) sb.removeChannel(socialSubChannel);
        if (broadcastChannel) sb.removeChannel(broadcastChannel);
      } catch (_) {}
      presenceChannel = null; socialSubChannel = null; broadcastChannel = null;
    }

    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    await ensureAnonymousAuth();
    await loadActiveSeason();
    if (hasCustomName()) await registerPlayerInCloud();
    await refreshMyRankAndRivals();
    await loadCloudSocial();

    if (!authUserId) return;

    presenceChannel = sb.channel("horizon_presence", { config: { presence: { key: authUserId } } });
    presenceChannel.on("presence", { event: "sync" }, () => {
      const state = presenceChannel.presenceState();
      const nextMap = new Map();
      Object.values(state).forEach((entries) => entries.forEach((item) => { if (item.player_id) nextMap.set(item.player_id, item); }));
      presenceMap = nextMap;
      if (!friendsModal.classList.contains("hidden")) renderFriendsModal();
    });
    presenceChannel.subscribe((status) => { if (status === "SUBSCRIBED") updateOnlinePresence(gameState === STATE.PLAYING); });

    socialSubChannel = sb
      .channel(`social:${authUserId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "friendships", filter: `addressee_id=eq.${authUserId}` }, async (payload) => {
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
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "friendships", filter: `requester_id=eq.${authUserId}` }, async (payload) => {
        if (payload.new && payload.new.status === "accepted") {
          await loadCloudSocial();
          const f = cloudFriends.find((c) => c.player_id === payload.new.addressee_id);
          if (f) { SFX.newZone(); showSocialPopup(`🤝 ${f.username} hat deine Anfrage angenommen!`); }
        }
      })
      .subscribe();
  }

  updateLiveCoinHUD(false);
  updateMetaUI();
  parseIncomingChallenge();

  // ==========================================
  // 2. RANGLISTE (UNENDLICHE SEITEN & FREUNDE)
  // ==========================================
  function createLeaderboardRow({ rank, name, metersVal, isMe, isAdmin, isFriend, goalReached }) {
    const row = document.createElement("div");
    row.className = `lb-row ${isMe ? "me" : isAdmin ? "admin" : isFriend ? "rival" : ""}`;

    const left = document.createElement("div"); left.className = "lb-left";
    const rankEl = document.createElement("span"); rankEl.className = "lb-rank";
    rankEl.textContent = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `${rank}.`;
    const nameSpan = document.createElement("span"); nameSpan.textContent = name;
    left.append(rankEl, nameSpan);

    if (isAdmin) { const t = document.createElement("span"); t.className = "lb-tag admin"; t.textContent = "LP-SWIM"; left.appendChild(t); }
    if (isMe) { const t = document.createElement("span"); t.className = "lb-tag"; t.textContent = "DU"; left.appendChild(t); }
    else if (isFriend) { const t = document.createElement("span"); t.className = "lb-tag"; t.textContent = "FREUND"; left.appendChild(t); }
    if (goalReached) { const t = document.createElement("span"); t.className = "lb-tag goal"; t.textContent = "ZIEL ✓"; left.appendChild(t); }

    const scoreEl = document.createElement("span"); scoreEl.className = "lb-score";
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

      const list = cloudFriends.map((f) => ({ name: f.username, meters: f.best_meters || 0, isFriend: true, isAdmin: f.role === "admin" }));
      list.push({ name: saveData.playerName || "Spieler", meters: saveData.bestMeters, isMe: true });
      list.sort((a, b) => b.meters - a.meters);

      list.forEach((entry, idx) => {
        leaderboardListEl.appendChild(createLeaderboardRow({
          rank: idx + 1, name: entry.name, metersVal: entry.meters,
          isMe: entry.isMe, isAdmin: entry.isAdmin, isFriend: entry.isFriend,
          goalReached: Boolean(activeSeason && activeSeason.target_meters && entry.meters >= activeSeason.target_meters)
        }));
      });
      return;
    }

    if (!sb || !activeSeason || !navigator.onLine) {
      lbPagination.classList.add("hidden"); lbMySummary.classList.add("hidden");
      const empty = document.createElement("div"); empty.className = "friends-empty";
      empty.textContent = "Offline – verbinde dich mit dem Internet für die Rangliste.";
      leaderboardListEl.appendChild(empty); return;
    }

    const loading = document.createElement("div"); loading.className = "friends-empty"; loading.textContent = "Lade Rangliste...";
    leaderboardListEl.appendChild(loading);

    const { data, error } = await sb.rpc("get_leaderboard_page", {
      p_season_id: activeSeason.id, p_page: lbPage, p_page_size: LB_PAGE_SIZE, p_search: lbSearchQuery
    });

    leaderboardListEl.innerHTML = "";

    if (myGlobalRank && myGlobalRank.rank) {
      lbMySummary.textContent = `Dein Platz: #${myGlobalRank.rank} von ${myGlobalRank.total_players} · ${myGlobalRank.best_meters.toLocaleString("de-DE")} m`;
      lbMySummary.classList.remove("hidden");
    } else if (!hasCustomName()) {
      lbMySummary.textContent = "Vergib einen Namen, damit dein Rekord gelistet wird.";
      lbMySummary.classList.remove("hidden");
    } else {
      lbMySummary.classList.add("hidden");
    }

    if (error || !data || data.length === 0) {
      lbPagination.classList.add("hidden");
      const empty = document.createElement("div"); empty.className = "friends-empty";
      empty.textContent = lbSearchQuery ? `Kein Treffer für "${lbSearchQuery}".` : "Noch keine Läufe in dieser Runde – leg vor!";
      leaderboardListEl.appendChild(empty); return;
    }

    const totalCount = Number(data[0].total_count || data.length);
    lbTotalPages = Math.max(1, Math.ceil(totalCount / LB_PAGE_SIZE));
    const friendIds = new Set(cloudFriends.map((f) => f.player_id));

    data.forEach((row) => {
      leaderboardListEl.appendChild(createLeaderboardRow({
        rank: Number(row.rank), name: row.username, metersVal: row.best_meters,
        isMe: row.player_id === authUserId, isAdmin: row.role === "admin",
        isFriend: friendIds.has(row.player_id), goalReached: Boolean(row.goal_reached_at)
      }));
    });

    lbPageInfo.textContent = `Seite ${lbPage} / ${lbTotalPages} (${totalCount})`;
    lbPrevBtn.disabled = lbPage <= 1;
    lbNextBtn.disabled = lbPage >= lbTotalPages;
    lbPagination.classList.toggle("hidden", lbTotalPages <= 1);
  }

  lbTabBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation(); initAudio(); SFX.uiClick();
      activeLbTab = btn.dataset.lbTab;
      lbTabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      lbPage = 1; renderLeaderboard();
    });
  });

  lbPrevBtn.addEventListener("click", (e) => { e.stopPropagation(); if (lbPage > 1) { lbPage -= 1; SFX.uiClick(); renderLeaderboard(); } });
  lbNextBtn.addEventListener("click", (e) => { e.stopPropagation(); if (lbPage < lbTotalPages) { lbPage += 1; SFX.uiClick(); renderLeaderboard(); } });

  lbSearchInput.addEventListener("input", () => {
    clearTimeout(lbSearchTimer);
    lbSearchTimer = setTimeout(() => { lbSearchQuery = sanitizeName(lbSearchInput.value); lbPage = 1; renderLeaderboard(); }, 250);
  });

  lbMyRankBtn.addEventListener("click", async (e) => {
    e.stopPropagation(); initAudio(); SFX.uiClick();
    await refreshMyRankAndRivals();
    if (!myGlobalRank || !myGlobalRank.rank) { showToast("Noch kein gewerteter Lauf in dieser Runde."); return; }
    lbSearchInput.value = ""; lbSearchQuery = "";
    lbPage = Math.max(1, Math.ceil(Number(myGlobalRank.rank) / LB_PAGE_SIZE));
    renderLeaderboard();
  });

  // ==========================================
  // 3. AUDIO ENGINE
  // ==========================================
  let audioCtx = null, musicCompressor = null, sfxCompressor = null, musicGain = null, musicFilter = null, sfxGain = null;
  let musicStep = 0, musicInterval = null;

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
    comp.threshold.value = -6; comp.knee.value = 10; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.14;
    comp.connect(ctx.destination); return comp;
  }

  function initAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        musicCompressor = createLimiter(audioCtx); sfxCompressor = createLimiter(audioCtx);
        musicFilter = audioCtx.createBiquadFilter(); musicFilter.type = "lowpass"; musicFilter.frequency.value = 2500;
        musicGain = audioCtx.createGain(); musicFilter.connect(musicGain); musicGain.connect(musicCompressor);
        sfxGain = audioCtx.createGain(); sfxGain.connect(sfxCompressor);
        updateMusicVolume(); updateSfxVolume(); startMusicLoop();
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
      musicGain.gain.setTargetAtTime(ratio > 0 ? ratio * maxGain : 0, now, 0.08);
      musicFilter.frequency.setTargetAtTime(gameState === STATE.PLAYING ? 2900 : 1900, now, 0.18);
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
      const osc = audioCtx.createOscillator(); const g = audioCtx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g); g.connect(musicFilter);
      osc.start(now); osc.stop(now + duration + 0.03);
    } catch (_) {}
  }

  function playSoftKick() {
    if (!audioCtx || getMusicVol() <= 0 || isPortraitBlocked) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(); const g = audioCtx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(118, now); osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      g.gain.setValueAtTime(0.32, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g); g.connect(musicGain);
      osc.start(now); osc.stop(now + 0.15);
    } catch (_) {}
  }

  function startMusicLoop() {
    if (musicInterval) return;
    musicInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state !== "running" || getMusicVol() <= 0 || isPortraitBlocked) return;
      const chordIdx = Math.floor(musicStep / 8) % 4;
      const stepInChord = musicStep % 8;
      if (stepInChord === 0 || stepInChord === 4) {
        playMusicNote(CHORD_BASS[chordIdx], "triangle", 0.42, 0.34);
        if (gameState === STATE.PLAYING) playSoftKick();
      }
      playMusicNote(CHORD_ARPS[chordIdx][stepInChord], "sine", 0.24, gameState === STATE.PLAYING ? 0.22 : 0.18);
      if (stepInChord === 0) playMusicNote(CHORD_ARPS[chordIdx][2] * 0.5, "sine", 1.2, 0.16);
      musicStep = (musicStep + 1) % 32;
    }, 240);
  }

  function haptic(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (_) {} } }

  function playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.12, volume = 0.14, delay = 0 }) {
    if (getSfxVol() <= 0 || !audioCtx || !sfxGain) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      const v = Math.min(0.46, 0.16 + volume * 1.4);
      gain.gain.setValueAtTime(0.001, now); gain.gain.linearRampToValueAtTime(v, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain); gain.connect(sfxGain);
      osc.start(now); osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  const SFX = {
    uiClick() { playTone({ freq: 520, endFreq: 660, type: "sine", duration: 0.055, volume: 0.09 }); },
    jump() { playTone({ freq: 260, endFreq: 590, type: "sine", duration: 0.11, volume: 0.13 }); haptic(8); },
    land() { playTone({ freq: 120, endFreq: 52, type: "triangle", duration: 0.07, volume: 0.1 }); },
    slam() { playTone({ freq: 380, endFreq: 90, type: "sawtooth", duration: 0.1, volume: 0.09 }); haptic(10); },
    upperWhoosh(isMeteor = false) {
      playTone({ freq: isMeteor ? 190 : 540, endFreq: isMeteor ? 75 : 340, type: isMeteor ? "sawtooth" : "sine", duration: 0.18, volume: 0.065 });
    },
    coin(streak) {
      const f = PENTATONIC[streak % PENTATONIC.length];
      playTone({ freq: f, endFreq: f * 1.12, type: "sine", duration: 0.15, volume: 0.13 });
      haptic(5);
    },
    overtake() { [659.25, 880, 1174.66].forEach((f, i) => playTone({ freq: f, type: "triangle", duration: 0.2, volume: 0.14, delay: i * 0.055 })); haptic(15); },
    powerup() { [440, 554.37, 659.25, 880].forEach((f, i) => playTone({ freq: f, type: "triangle", duration: 0.18, volume: 0.14, delay: i * 0.045 })); haptic(18); },
    smash() { playTone({ freq: 220, endFreq: 65, type: "sawtooth", duration: 0.18, volume: 0.16 }); haptic(14); },
    shieldBreak() { playTone({ freq: 620, endFreq: 180, type: "triangle", duration: 0.28, volume: 0.18 }); haptic(22); },
    milestone() { [587.33, 783.99, 1046.5].forEach((f, i) => playTone({ freq: f, type: "triangle", duration: 0.24, volume: 0.12, delay: i * 0.06 })); haptic(14); },
    newZone() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone({ freq: f, type: "sine", duration: 0.36, volume: 0.13, delay: i * 0.065 })); haptic(18); },
    speedUp() { playTone({ freq: 440, endFreq: 880, type: "triangle", duration: 0.16, volume: 0.13 }); haptic(12); },
    crash() {
      playTone({ freq: 150, endFreq: 35, type: "sawtooth", duration: 0.32, volume: 0.2 });
      playTone({ freq: 95, endFreq: 28, type: "square", duration: 0.28, volume: 0.13 });
      haptic(28);
    }
  };

  // ==========================================
  // 4. 6 KLARE ETAPPEN VON BAD/WASSER BIS INS WELTALL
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
      id: "pool", name: "Badestelle & Seeweg",
      skyTop: [46, 146, 232], skyBot: [192, 236, 255],
      hor1: [84, 168, 184], hor2: [14, 148, 178],
      roadTop: [226, 232, 240], roadBody: [51, 65, 85], subGround: [22, 48, 68],
      laneColor: "rgba(255, 255, 255, 0.72)", sunY: 0.22, stars: 0.0, isSpace: false
    },
    {
      id: "village", name: "Dorf & Mühlenland",
      skyTop: [74, 142, 212], skyBot: [218, 236, 246],
      hor1: [118, 162, 132], hor2: [86, 134, 88],
      roadTop: [122, 104, 82], roadBody: [68, 56, 44], subGround: [36, 52, 32],
      laneColor: "rgba(255, 248, 220, 0.6)", sunY: 0.28, stars: 0.0, isSpace: false
    },
    {
      id: "city", name: "Stadt & Highway",
      skyTop: [56, 86, 146], skyBot: [176, 204, 232],
      hor1: [84, 102, 134], hor2: [52, 66, 92],
      roadTop: [74, 80, 94], roadBody: [30, 34, 44], subGround: [18, 22, 32],
      laneColor: "rgba(255, 255, 255, 0.76)", sunY: 0.34, stars: 0.0, isSpace: false
    },
    {
      id: "coast", name: "Küstenstraße & Strand",
      skyTop: [34, 118, 204], skyBot: [164, 222, 248],
      hor1: [76, 124, 156], hor2: [12, 126, 168],
      roadTop: [248, 224, 164], roadBody: [88, 78, 64], subGround: [20, 56, 78],
      laneColor: "rgba(255, 255, 255, 0.65)", sunY: 0.25, stars: 0.0, isSpace: false
    },
    {
      id: "desert", name: "Wüste & Pyramiden",
      skyTop: [46, 118, 182], skyBot: [252, 206, 136],
      hor1: [216, 144, 86], hor2: [186, 108, 56],
      roadTop: [228, 178, 114], roadBody: [132, 92, 54], subGround: [84, 54, 30],
      laneColor: "rgba(255, 246, 218, 0.62)", sunY: 0.18, stars: 0.0, isSpace: false
    },
    {
      id: "space", name: "Weltall · Endstufe",
      skyTop: [4, 7, 18], skyBot: [14, 22, 48],
      hor1: [16, 24, 52], hor2: [24, 36, 76],
      roadTop: [56, 189, 248], roadBody: [15, 23, 46], subGround: [6, 10, 24],
      laneColor: "rgba(56, 189, 248, 0.82)", sunY: 1.5, stars: 1.0, isSpace: true
    }
  ];

  // Sanfter Übergang nur im letzten Viertel jeder 2.000-m-Etappe, damit der Etappenstart sauber bleibt
  function getEnvironment(m) {
    const rawIdx = Math.floor(m / BIOME_LENGTH);
    const biomeIdx = Math.min(rawIdx, BIOMES.length - 1);
    const nextBiomeIdx = Math.min(rawIdx + 1, BIOMES.length - 1);
    const progress = (m % BIOME_LENGTH) / BIOME_LENGTH;
    const blend = biomeIdx === nextBiomeIdx ? 0 : smoothstep(0.84, 1.0, progress);

    const b1 = BIOMES[biomeIdx]; const b2 = BIOMES[nextBiomeIdx];
    const skyTop = lerpRGB(b1.skyTop, b2.skyTop, blend);
    const skyBot = lerpRGB(b1.skyBot, b2.skyBot, blend);
    const hor1 = lerpRGB(b1.hor1, b2.hor1, blend);
    const hor2 = lerpRGB(b1.hor2, b2.hor2, blend);
    const roadTop = lerpRGB(b1.roadTop, b2.roadTop, blend);
    const roadBody = lerpRGB(b1.roadBody, b2.roadBody, blend);
    const subGround = lerpRGB(b1.subGround, b2.subGround, blend);

    const activeBiomeId = blend > 0.5 ? b2.id : b1.id;
    const activeBiomeName = blend > 0.5 ? b2.name : b1.name;
    const isSpace = lerp(b1.isSpace ? 1 : 0, b2.isSpace ? 1 : 0, blend) > 0.5;

    return {
      biomeIndex: biomeIdx, b1Id: b1.id, b2Id: b2.id,
      biomeId: activeBiomeId, biomeName: activeBiomeName, blend,
      sunY: lerp(b1.sunY, b2.sunY, blend),
      stars: lerp(b1.stars, b2.stars, blend),
      isSpace,
      skyTop: `rgb(${skyTop[0]},${skyTop[1]},${skyTop[2]})`,
      skyBot: `rgb(${skyBot[0]},${skyBot[1]},${skyBot[2]})`,
      hor1: `rgb(${hor1[0]},${hor1[1]},${hor1[2]})`,
      hor2: `rgb(${hor2[0]},${hor2[1]},${hor2[2]})`,
      roadTop: `rgb(${roadTop[0]},${roadTop[1]},${roadTop[2]})`,
      roadBody: `rgb(${roadBody[0]},${roadBody[1]},${roadBody[2]})`,
      subGround: `rgb(${subGround[0]},${subGround[1]},${subGround[2]})`,
      laneColor: blend > 0.5 ? b2.laneColor : b1.laneColor
    };
  }

  // ==========================================
  // 5. SPIELZUSTAND & 1.000-M-TEMPOSTEIGERUNG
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
  let nextSpeedTier = 1000;
  let speedTierLevel = 0;
  let lastBiomeIndex = 0;
  let hudPulse = 0;

  function addStageCoins(amount) { stageCoins += amount; runCoins += amount; }

  const powerState = {
    turboTimer: 0, turboMax: 6.0,
    magnetTimer: 0, magnetMax: 8.5,
    hasShield: false, graceTimer: 0
  };

  // Alle 1.000 m spürbar schneller; ab 10.000 m im Weltall auf Endstufe
  const BASE_SPEED = 430;
  const STEP_SPEED_PER_1000M = 88;
  const ENDGAME_SPACE_SPEED = 1340;
  const MAX_SPEED = 1480;

  let speed = BASE_SPEED;
  let worldOffset = 0;
  let shakeTime = 0;
  let shakeStrength = 0;

  const player = {
    x: 0, y: 0, w: 28, h: 42, vy: 0,
    grounded: true, holdingJump: false, jumpHoldTimer: 0,
    airTime: 0, coyoteTimer: 0, jumpBufferTimer: 0,
    runCycle: 0, scaleX: 1, scaleY: 1,
    scarfPoints: []
  };

  const GRAVITY = 2850;
  const JUMP_VELOCITY = -625;
  const MAX_HOLD_TIME = 0.19;
  const HOLD_BOOST = -1640;
  const JUMP_CUT_FACTOR = 0.44;

  let obstacles = [];
  let lastObstacleKind = null;
  let coins = [];
  let powerups = [];
  let nextPowerupMeters = 280;
  let shockwaves = [];
  let nextSpawnDist = 420;
  let particles = [];
  let floatingTexts = [];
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
  const canUseFullscreenAPI = Boolean(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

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
    width = vw; height = vh;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    groundY = Math.round(height * 0.78);
    player.x = Math.max(76 + safeInsets.left, Math.min(195 + safeInsets.left, width * 0.16));
    if (player.grounded || gameState === STATE.START) player.y = groundY;

    if (stars.length === 0) {
      for (let i = 0; i < 110; i++) {
        stars.push({ x: Math.random(), y: Math.random() * 0.72, r: Math.random() * 1.6 + 0.4, twinkle: Math.random() * Math.PI * 2 });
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

  function initScarf() {
    player.scarfPoints = [];
    for (let i = 0; i < 8; i++) player.scarfPoints.push({ x: player.x - i * 6.5, y: player.y - 32 });
  }
  initScarf();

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
    initAudio(); SFX.uiClick();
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
    if (!hasCustomName() && quickNameInput && quickNameInput.value.trim().length >= 2) {
      playerNameInput.value = quickNameInput.value.trim();
      await savePlayerName(false);
    }

    if (isMobilePortrait()) { pendingPlayAfterRotate = true; applyViewportLayout(); return; }
    pendingPlayAfterRotate = false;
    stopSpectating(true);
    requestNativeFullscreen();
    nudgeSafariAddressBar();
    applyViewportLayout();
    claimDailyReward();
    if (activeChallenge) activeChallenge.beatenThisRun = false;

    gameState = STATE.PLAYING;
    overlay.classList.add("hidden");
    leaderboardModal.classList.add("hidden");
    settingsModal.classList.add("hidden");
    friendsModal.classList.add("hidden");
    startHostBroadcastChannel();
    updateOnlinePresence(true);

    runStartPerf = performance.now();
    if (sb && activeSeason && authUserId && hasCustomName()) {
      sb.rpc("start_run", { p_season_id: activeSeason.id }).catch(() => {});
    }

    meters = 0; runCoins = 0; securedCoins = 0; stageCoins = 0; coinStreak = 0;
    obstaclesCleared = 0; milestonesReached = 0; powerupsCollected = 0;
    nextMilestone = 250; nextSpeedTier = 1000; speedTierLevel = 0;
    lastBiomeIndex = 0; hudPulse = 0;

    powerState.turboTimer = 0; powerState.magnetTimer = 0; powerState.hasShield = false; powerState.graceTimer = 0;

    speed = BASE_SPEED; worldOffset = 0;
    obstacles = []; lastObstacleKind = null; coins = []; powerups = [];
    nextPowerupMeters = 280; shockwaves = []; particles = []; floatingTexts = [];
    nextSpawnDist = 420;

    player.y = groundY; player.vy = 0; player.grounded = true; player.holdingJump = false;
    player.airTime = 0; player.scaleX = 1; player.scaleY = 1;
    initScarf();
    prepareRunRivals();
    updateMusicVolume();
  }

  // ==========================================
  // 6. MENÜS & EINSTELLUNGEN
  // ==========================================
  function syncSettingsUI() {
    const mVol = getMusicVol(); const sVol = getSfxVol();
    musicVolumeSlider.value = String(mVol); musicVolLabel.textContent = mVol === 0 ? "Aus" : `${mVol}%`;
    sfxVolumeSlider.value = String(sVol); sfxVolLabel.textContent = sVol === 0 ? "Aus" : `${sVol}%`;
    if (document.activeElement !== playerNameInput) playerNameInput.value = saveData.playerName || "Spieler";
    updateMusicVolume(); updateSfxVolume();
  }
  syncSettingsUI();

  async function savePlayerName(showFeedback = true) {
    const clean = sanitizeName(playerNameInput.value);
    const nextName = clean || "Spieler";

    if (sb && navigator.onLine && nextName.length >= 2 && nextName.toLowerCase() !== "spieler") {
      const res = await registerPlayerInCloud(nextName);
      if (res && res.taken) {
        SFX.slam(); playerNameInput.value = saveData.playerName || "Spieler";
        if (showFeedback) showToast(`"${nextName}" ist leider schon vergeben!`);
        return;
      }
      if (res && res.error === "blocked_name") {
        SFX.slam(); if (showFeedback) showToast("Dieser Name ist nicht zulässig."); return;
      }
      if (res && !res.ok && !res.offline) {
        SFX.slam(); if (showFeedback) showToast("Name konnte nicht gespeichert werden."); return;
      }
    }

    saveData.playerName = nextName;
    playerNameInput.value = nextName;
    persistSave();
    updateOnlinePresence(gameState === STATE.PLAYING);
    await refreshMyRankAndRivals();

    if (showFeedback) {
      SFX.coin(3);
      saveNameBtn.textContent = "Gespeichert ✓"; saveNameBtn.classList.add("saved");
      setTimeout(() => { saveNameBtn.textContent = "Speichern"; saveNameBtn.classList.remove("saved"); }, 1300);
      showToast(`Name aktiv: ${saveData.playerName}`);
    }
  }

  function shareChallengeLink() {
    initAudio(); SFX.uiClick();
    const scoreToShare = Math.max(50, saveData.bestMeters, Math.floor(meters));
    const myName = saveData.playerName || "Spieler";
    const shareUrl = `${window.location.origin}${window.location.pathname}?rival=${encodeURIComponent(myName)}:${scoreToShare}`;
    const shareText = `Ich habe bei HORIZON (LP-SWIM) ${scoreToShare.toLocaleString("de-DE")} m geschafft! Schlägst du meine Markierung?`;

    if (navigator.share) navigator.share({ title: "HORIZON · LP-SWIM", text: shareText, url: shareUrl }).catch(() => {});
    else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`).then(() => showToast("Duell-Link kopiert!")).catch(() => showToast(`Rekord: ${scoreToShare} m`));
    } else {
      showToast("Link bereit: " + shareUrl);
    }
  }

  function openModal(modal, renderFn) {
    return (e) => {
      e.stopPropagation(); initAudio(); SFX.uiClick();
      if (renderFn) renderFn();
      modal.classList.remove("hidden");
    };
  }

  function closeModal(modal, onBeforeClose) {
    if (onBeforeClose) onBeforeClose();
    SFX.uiClick(); modal.classList.add("hidden");
  }

  [leaderboardModal, settingsModal, friendsModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modal, modal === settingsModal ? () => savePlayerName(false) : null);
    });
  });

  if (fullscreenBtn) fullscreenBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleFullscreen(); });
  if (rotateBackBtn) {
    rotateBackBtn.addEventListener("click", (e) => {
      e.stopPropagation(); initAudio(); SFX.uiClick(); pendingPlayAfterRotate = false;
      if (gameState === STATE.PLAYING) {
        gameState = STATE.START; updateOnlinePresence(false);
        startPanel.classList.remove("hidden"); gameoverPanel.classList.add("hidden"); overlay.classList.remove("hidden");
      }
      applyViewportLayout();
    });
  }

  openFriendsTopBtn.addEventListener("click", openModal(friendsModal, () => { loadCloudSocial(); renderFriendsModal(); }));
  document.getElementById("close-friends").addEventListener("click", (e) => { e.stopPropagation(); closeModal(friendsModal); });
  sendFriendReqBtn.addEventListener("click", (e) => { e.stopPropagation(); sendFriendRequestByName(); });
  onlineFriendInput.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); sendFriendRequestByName(); } });
  exitSpectateBtn.addEventListener("click", (e) => { e.stopPropagation(); initAudio(); SFX.uiClick(); stopSpectating(false); });

  document.getElementById("start-btn").addEventListener("click", (e) => { e.stopPropagation(); initAudio(); SFX.uiClick(); resetGame(); });
  document.getElementById("restart-btn").addEventListener("click", (e) => {
    e.stopPropagation(); if (performance.now() < gameOverLockUntil) return;
    initAudio(); SFX.uiClick(); resetGame();
  });

  const openLbAction = openModal(leaderboardModal, async () => {
    lbPage = 1; await refreshMyRankAndRivals(); renderLeaderboard();
  });
  document.getElementById("open-leaderboard-top").addEventListener("click", openLbAction);
  openLbStartBtn.addEventListener("click", openLbAction);
  openLbGoBtn.addEventListener("click", openLbAction);
  document.getElementById("close-leaderboard").addEventListener("click", (e) => { e.stopPropagation(); closeModal(leaderboardModal); });

  document.getElementById("open-settings-top").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("open-set-start").addEventListener("click", openModal(settingsModal, syncSettingsUI));
  document.getElementById("close-settings").addEventListener("click", (e) => {
    e.stopPropagation(); closeModal(settingsModal, () => savePlayerName(false));
  });

  shareChallengeBtn.addEventListener("click", (e) => { e.stopPropagation(); shareChallengeLink(); });
  document.getElementById("share-lb-btn").addEventListener("click", (e) => { e.stopPropagation(); shareChallengeLink(); });

  musicVolumeSlider.addEventListener("input", (e) => {
    e.stopPropagation(); initAudio();
    const val = Math.max(0, Math.min(100, parseInt(musicVolumeSlider.value, 10) || 0));
    saveData.musicVolume = val; musicVolLabel.textContent = val === 0 ? "Aus" : `${val}%`; updateMusicVolume();
  });
  musicVolumeSlider.addEventListener("change", (e) => { e.stopPropagation(); persistSave(); });

  sfxVolumeSlider.addEventListener("input", (e) => {
    e.stopPropagation(); initAudio();
    const val = Math.max(0, Math.min(100, parseInt(sfxVolumeSlider.value, 10) || 0));
    saveData.sfxVolume = val; sfxVolLabel.textContent = val === 0 ? "Aus" : `${val}%`; updateSfxVolume();
  });
  sfxVolumeSlider.addEventListener("change", (e) => { e.stopPropagation(); persistSave(); if (saveData.sfxVolume > 0) SFX.coin(2); });

  saveNameBtn.addEventListener("click", (e) => { e.stopPropagation(); initAudio(); savePlayerName(true); playerNameInput.blur(); });
  playerNameInput.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); initAudio(); savePlayerName(true); playerNameInput.blur(); } });
  playerNameInput.addEventListener("change", () => savePlayerName(false));
  quickNameInput.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); initAudio(); resetGame(); } });

  // ==========================================
  // 7. STEUERUNG
  // ==========================================
  function anyModalOpen() {
    return !leaderboardModal.classList.contains("hidden") ||
           !settingsModal.classList.contains("hidden") ||
           !friendsModal.classList.contains("hidden");
  }

  function triggerJumpPress() {
    if (isPortraitBlocked || anyModalOpen()) return;
    initAudio();
    if (gameState !== STATE.PLAYING) return;
    player.jumpBufferTimer = 0.11; player.holdingJump = true;
  }

  function triggerJumpRelease() {
    player.holdingJump = false;
    if (gameState === STATE.PLAYING && !player.grounded && player.vy < -150) player.vy *= JUMP_CUT_FACTOR;
  }

  window.addEventListener("keydown", (e) => {
    const ae = document.activeElement;
    if (ae === playerNameInput || ae === lbSearchInput || ae === onlineFriendInput || ae === quickNameInput) return;
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (spectating.active) { stopSpectating(false); return; }
      if (anyModalOpen()) {
        leaderboardModal.classList.add("hidden"); friendsModal.classList.add("hidden");
        if (!settingsModal.classList.contains("hidden")) { savePlayerName(false); settingsModal.classList.add("hidden"); }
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

  window.addEventListener("keyup", (e) => { if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") triggerJumpRelease(); });

  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault(); if (spectating.active) return;
    if (gameState === STATE.PLAYING) requestNativeFullscreen();
    triggerJumpPress();
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => { e.preventDefault(); triggerJumpRelease(); }, { passive: false });
  canvas.addEventListener("mousedown", (e) => { if (e.button === 0) triggerJumpPress(); });
  window.addEventListener("mouseup", () => triggerJumpRelease());

  // ==========================================
  // 8. PARTIKEL & TEXTE
  // ==========================================
  function spawnDust(x, y, count = 6, color = "rgba(255,255,255,0.55)") {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y, vx: -Math.random() * 140 - 35, vy: -Math.random() * 95 - 15,
        size: Math.random() * 3.4 + 1.6, life: 0.32 + Math.random() * 0.2, maxLife: 0.52, color
      });
    }
  }

  function spawnSparks(x, y, count = 12, color = "#ffd166") {
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 2 * Math.random(); const s = 90 + Math.random() * 200;
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 35,
        size: Math.random() * 3.2 + 1.6, life: 0.38 + Math.random() * 0.24, maxLife: 0.62, color
      });
    }
  }

  function addFloatingText(text, x, y, color = "#ffd166") {
    floatingTexts.push({ text, x, y, vy: -52, life: 1.3, maxLife: 1.3, color });
  }

  // ==========================================
  // 9. ETAPPEN-EXKLUSIVE HINDERNISSE
  // ==========================================
  function spawnCoinArc(centerX, peakY, count = 3, spreadX = 44, curve = 22) {
    for (let i = 0; i < count; i++) {
      const norm = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      coins.push({ x: centerX + norm * spreadX, y: peakY + norm * norm * curve, bob: Math.random() * Math.PI * 2 });
    }
  }

  function spawnObstacle(env) {
    const x = width + 80;
    const seed = Math.random() * 100;
    const b = env.biomeId;
    const tierFactor = Math.min(1, speedTierLevel / 8);

    // Obere nicht-überspringbare Gefahren: an der Küste Möwen, im Weltall Meteoriten, sonst obere Sperr-Boje
    const hasUpperHere = b === "coast" || b === "space" || meters > 600;
    if (hasUpperHere && lastObstacleKind !== "upper" && Math.random() < (0.22 + tierFactor * 0.1)) {
      lastObstacleKind = "upper";
      obstacles.push({
        type: "upper",
        variant: Math.floor(Math.random() * 2),
        biomeId: b,
        seed,
        x, y: groundY - 48, w: 46, h: 162,
        extraSpeed: b === "space" ? 95 : 42,
        whooshed: false,
        cleared: false
      });
      if (Math.random() < 0.85) spawnCoinArc(x + 23, groundY - 15, 3, 38, 0);
      return 32;
    }

    if (Math.random() < (0.62 - tierFactor * 0.1)) {
      lastObstacleKind = "small";
      obstacles.push({
        type: "small",
        variant: Math.floor(Math.random() * 3),
        biomeId: b,
        seed,
        x, y: groundY, w: 44, h: 30,
        cleared: false
      });
      if (Math.random() < 0.7) spawnCoinArc(x + 22, groundY - 64, 3, 40, 20);
      return 0;
    }

    lastObstacleKind = "tall";
    obstacles.push({
      type: "tall",
      variant: Math.floor(Math.random() * 2),
      biomeId: b,
      seed,
      x, y: groundY, w: 42, h: 58,
      cleared: false
    });
    if (Math.random() < 0.74) spawnCoinArc(x + 21, groundY - 102, 3, 46, 24);
    return 70;
  }

  function spawnPowerup(x) {
    const pool = powerState.hasShield ? ["turbo", "magnet"] : ["turbo", "magnet", "shield"];
    const kind = pool[Math.floor(Math.random() * pool.length)];
    powerups.push({ kind, x, y: groundY - 46, bob: Math.random() * Math.PI * 2 });
  }

  // ==========================================
  // 10. UPDATE-SCHLEIFE
  // ==========================================
  function update(dt) {
    if (isPortraitBlocked || anyModalOpen()) return;
    if (shakeTime > 0) shakeTime -= dt;
    if (hudPulse > 0) hudPulse = Math.max(0, hudPulse - dt * 2.2);

    const env = getEnvironment(meters);

    if (spectating.active) {
      worldOffset += speed * dt; player.runCycle += dt * (speed * 0.034);
      for (const o of obstacles) o.x -= speed * dt;
      for (const c of coins) c.x -= speed * dt;
      updateScarf(dt, speed);
      return;
    }

    if (gameState !== STATE.PLAYING) {
      player.runCycle += dt * 4.4;
      updateScarf(dt, 180);
      return;
    }

    broadcastAccum += dt;
    if (broadcastAccum >= 0.07) { broadcastAccum = 0; sendLiveFrame(false); }

    if (powerState.turboTimer > 0) {
      powerState.turboTimer -= dt;
      if (powerState.turboTimer <= 0) {
        powerState.turboTimer = 0; powerState.graceTimer = 1.05;
        spawnSparks(player.x, player.y - 22, 16, "#38bdf8");
      }
    }
    if (powerState.magnetTimer > 0) powerState.magnetTimer = Math.max(0, powerState.magnetTimer - dt);
    if (powerState.graceTimer > 0) powerState.graceTimer = Math.max(0, powerState.graceTimer - dt);

    // Nach jeder 1.000 m steigt das Tempo an; ab 10.000 m im Weltall läuft Endstufe
    if (meters >= nextSpeedTier) {
      speedTierLevel += 1;
      nextSpeedTier += 1000;
      SFX.speedUp();
      addFloatingText(`⚡ TEMPO-STUFE ${speedTierLevel + 1}!`, width * 0.5, height * 0.2, "#38bdf8");
    }

    const baseTierSpeed = env.isSpace
      ? Math.max(ENDGAME_SPACE_SPEED, BASE_SPEED + speedTierLevel * STEP_SPEED_PER_1000M)
      : BASE_SPEED + speedTierLevel * STEP_SPEED_PER_1000M;
    const cappedSpeed = Math.min(MAX_SPEED, baseTierSpeed);
    speed = powerState.turboTimer > 0 ? cappedSpeed * 1.28 : cappedSpeed;

    const stepPx = speed * dt;
    worldOffset += stepPx;
    meters += stepPx / 28;

    for (const r of runRivalMarkers) {
      if (!r.passed && meters >= r.meters) {
        r.passed = true;
        const isDuel = activeChallenge && r.isFriend && r.name.toLowerCase() === activeChallenge.name.toLowerCase();
        const bonus = isDuel ? 50 : (r.isAdmin ? 40 : r.isFriend ? 30 : 15);
        addStageCoins(bonus);
        if (isDuel) {
          activeChallenge.beatenThisRun = true; SFX.newZone();
          spawnSparks(player.x, player.y - 40, 24, "#4ade80");
          addFloatingText(`⚔️ DUELL GEWONNEN: ${r.name.toUpperCase()}! (+${bonus} ●)`, width * 0.5, height * 0.25, "#4ade80");
        } else {
          SFX.overtake();
          spawnSparks(player.x, player.y - 40, 14, r.isAdmin ? "#38bdf8" : "#ffd166");
          addFloatingText(`ÜBERHOLT: ${r.name.toUpperCase()}! (+${bonus} ●)`, width * 0.5, height * 0.27, r.isAdmin ? "#38bdf8" : "#ffd166");
        }
      }
    }

    const currentBiomeIdx = Math.min(Math.floor(meters / BIOME_LENGTH), BIOMES.length - 1);
    if (currentBiomeIdx > lastBiomeIndex) {
      lastBiomeIndex = currentBiomeIdx;
      SFX.newZone(); addStageCoins(30);
      addFloatingText(`${BIOMES[currentBiomeIdx].name.toUpperCase()} (+30 ●)`, width * 0.5, height * 0.32, "#ffffff");
    }

    if (meters >= nextMilestone) {
      milestonesReached += 1; hudPulse = 1.0;
      const bonus = nextMilestone % 1000 === 0 ? 20 : 10;
      const bankedNow = stageCoins + bonus;
      securedCoins += bankedNow; runCoins += bonus; saveData.coins += bankedNow;
      stageCoins = 0; persistSave(); updateLiveCoinHUD(true);
      SFX.milestone();
      addFloatingText(`ETAPPE ${nextMilestone} m GESICHERT! +${bankedNow} ●`, width * 0.5, height * 0.38, "#4ade80");
      nextMilestone += 250;
    }

    if (player.grounded) player.coyoteTimer = 0.085; else player.coyoteTimer -= dt;
    if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;

    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VELOCITY; player.grounded = false;
      player.coyoteTimer = 0; player.jumpBufferTimer = 0; player.jumpHoldTimer = 0; player.airTime = 0;
      player.scaleX = 0.78; player.scaleY = 1.24;
      SFX.jump(); spawnDust(player.x, groundY, 6);
    }

    if (player.holdingJump && !player.grounded && player.vy < 0 && player.jumpHoldTimer < MAX_HOLD_TIME) {
      player.vy += HOLD_BOOST * dt; player.jumpHoldTimer += dt;
    }

    if (!player.grounded) {
      player.airTime += dt; player.vy += GRAVITY * dt; player.y += player.vy * dt;
      if (player.y >= groundY) {
        const impactVy = player.vy;
        player.y = groundY; player.vy = 0; player.grounded = true; player.airTime = 0;
        player.scaleX = 1.22; player.scaleY = 0.8;
        SFX.land(); spawnDust(player.x, groundY, 4);
        if (impactVy > 760) shockwaves.push({ x: player.x, y: groundY, r: 6, maxR: 40, life: 0.24, maxLife: 0.24 });
      }
    } else {
      player.runCycle += dt * (speed * 0.035);
      if (Math.random() < dt * (powerState.turboTimer > 0 ? 30 : 14)) {
        spawnDust(player.x - 14, groundY - 3, 1, powerState.turboTimer > 0 ? "#38bdf8" : "rgba(255,255,255,0.45)");
      }
    }

    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 18);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 18);
    updateScarf(dt, speed);

    nextSpawnDist -= stepPx;
    if (nextSpawnDist <= 0) {
      const extraRec = spawnObstacle(env);
      const tierTighten = Math.min(0.24, speedTierLevel * 0.035);
      const minFactor = Math.max(0.64, 0.84 - tierTighten);
      const maxFactor = Math.max(0.98, 1.26 - tierTighten);
      const gap = speed * minFactor + extraRec + Math.random() * (speed * (maxFactor - gapFactorDiff(minFactor, maxFactor)));
      nextSpawnDist = gap;

      if (meters >= nextPowerupMeters) {
        spawnPowerup(width + 80 + gap * 0.5);
        nextPowerupMeters = meters + 360 + Math.random() * 140;
      }
    }

    const playerCenterY = player.y - player.h * 0.5;

    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i]; pu.x -= stepPx; pu.bob += dt * 5;
      if (Math.hypot(player.x - pu.x, playerCenterY - pu.y) < 36) {
        powerupsCollected += 1; SFX.powerup();
        if (pu.kind === "turbo") {
          powerState.turboTimer = powerState.turboMax;
          addFloatingText("TEMPO-BOOST • IMMUN!", player.x + 30, player.y - 68, "#38bdf8");
          spawnSparks(pu.x, pu.y, 18, "#38bdf8");
        } else if (pu.kind === "magnet") {
          powerState.magnetTimer = powerState.magnetMax;
          addFloatingText("MÜNZ-MAGNET AKTIV!", player.x + 30, player.y - 68, "#f472b6");
          spawnSparks(pu.x, pu.y, 18, "#f472b6");
        } else {
          powerState.hasShield = true;
          addFloatingText("SCHILD AKTIV!", player.x + 30, player.y - 68, "#4ade80");
          spawnSparks(pu.x, pu.y, 18, "#4ade80");
        }
        powerups.splice(i, 1); continue;
      }
      if (pu.x < -50) powerups.splice(i, 1);
    }

    const magnetRadius = powerState.magnetTimer > 0 ? 340 : 72;
    const magnetPull = powerState.magnetTimer > 0 ? 780 : 380;

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i]; c.x -= stepPx; c.bob += dt * 6;
      const dx = player.x - c.x; const dy = playerCenterY - c.y; const dist = Math.hypot(dx, dy);
      if (dist < magnetRadius) { c.x += (dx / (dist || 1)) * magnetPull * dt; c.y += (dy / (dist || 1)) * magnetPull * dt; }
      if (dist < 28) {
        addStageCoins(1); coinStreak += 1; SFX.coin(coinStreak); spawnSparks(c.x, c.y, 6, "#ffd166");
        coins.splice(i, 1); continue;
      }
      if (c.x < -40) { coinStreak = 0; coins.splice(i, 1); }
    }

    const pBox = { left: player.x - player.w * 0.32, right: player.x + player.w * 0.32, top: player.y - player.h + 5, bottom: player.y - 2 };

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.x -= (speed + (obs.extraSpeed || 0)) * dt;

      if (obs.type === "upper" && !obs.whooshed && obs.x < width * 0.85) {
        obs.whooshed = true; SFX.upperWhoosh(obs.biomeId === "space");
      }

      const oBox = { left: obs.x + 5, right: obs.x + obs.w - 5, top: obs.y - obs.h, bottom: obs.y - 2 };

      if (pBox.right > oBox.left && pBox.left < oBox.right && pBox.bottom > oBox.top && pBox.top < oBox.bottom) {
        if (powerState.turboTimer > 0) {
          SFX.smash(); shakeTime = 0.14; shakeStrength = 6; obstaclesCleared += 1; addStageCoins(3);
          spawnSparks(obs.x + obs.w * 0.5, groundY - 24, 16, "#38bdf8");
          addFloatingText("+3 ●", obs.x + obs.w * 0.5, groundY - 58, "#38bdf8");
          obstacles.splice(i, 1); continue;
        }
        if (powerState.hasShield) {
          powerState.hasShield = false; powerState.graceTimer = 0.9;
          SFX.shieldBreak(); shakeTime = 0.2; shakeStrength = 8; obstaclesCleared += 1;
          spawnSparks(player.x, playerCenterY, 22, "#4ade80");
          addFloatingText("SCHILD RETTET!", player.x + 24, player.y - 54, "#4ade80");
          obstacles.splice(i, 1); continue;
        }
        if (powerState.graceTimer > 0) { obstacles.splice(i, 1); continue; }

        triggerGameOver(env);
        return;
      }

      if (!obs.cleared && oBox.right < pBox.left) { obs.cleared = true; obstaclesCleared += 1; }
      if (obs.x + obs.w < -80) obstacles.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i]; sw.r += (sw.maxR - sw.r) * 10 * dt; sw.life -= dt;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 450 * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i]; ft.y += ft.vy * dt; ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  function gapFactorDiff(minF, maxF) {
    return Math.max(0.08, maxF - minF);
  }

  function triggerGameOver(env) {
    gameState = STATE.GAMEOVER;
    gameOverLockUntil = performance.now() + 300;
    shakeTime = 0.32; shakeStrength = 10;
    SFX.crash(); updateMusicVolume();
    spawnSparks(player.x, player.y - player.h * 0.5, 24, "#ff5964");

    const finalMeters = Math.floor(meters);
    const durationMs = Math.max(0, Math.round(performance.now() - runStartPerf));
    const isNewBest = finalMeters > saveData.bestMeters;
    if (isNewBest) saveData.bestMeters = finalMeters;
    persistSave();
    sendLiveFrame(true);
    updateOnlinePresence(false);

    if (sb && activeSeason && authUserId && hasCustomName() && finalMeters > 0) {
      sb.rpc("submit_run", {
        p_season_id: activeSeason.id,
        p_meters: finalMeters,
        p_duration_ms: durationMs,
        p_obstacles: obstaclesCleared
      }).then(async ({ data }) => {
        if (data && data.ok) {
          await refreshMyRankAndRivals();
          if (data.goal_reached && activeSeason.target_meters) {
            goSeasonStatus.textContent = `🎉 Aktionsziel (${activeSeason.target_meters.toLocaleString("de-DE")} m) erreicht & geprüft!`;
            goSeasonStatus.classList.remove("hidden");
          }
        }
      }).catch(() => {});
    }

    const wonDuel = activeChallenge && finalMeters > activeChallenge.meters;
    if (wonDuel) {
      goBadge.textContent = "⚔️ DUELL GEWONNEN"; goBadge.classList.add("new-record");
      goRecordDiffEl.textContent = `Du hast ${activeChallenge.name} um ${(finalMeters - activeChallenge.meters).toLocaleString("de-DE")} m geschlagen!`;
      shareChallengeBtn.textContent = "Revanche senden";
    } else if (isNewBest && finalMeters > 0) {
      goBadge.textContent = `NEUER REKORD · ${env.biomeName.toUpperCase()}`; goBadge.classList.add("new-record");
      goRecordDiffEl.textContent = hasCustomName() ? "Starke Weite! Fordere Freunde heraus." : "Trag einen Namen ein, um in die Rangliste zu kommen.";
      shareChallengeBtn.textContent = "Rekord teilen";
    } else {
      goBadge.textContent = env.biomeName.toUpperCase(); goBadge.classList.remove("new-record");
      const diff = Math.max(0, saveData.bestMeters - finalMeters);
      goRecordDiffEl.textContent = diff > 0 ? `Noch ${diff.toLocaleString("de-DE")} m bis zu deinem Rekord` : "Rekord eingestellt!";
      shareChallengeBtn.textContent = "Herausfordern";
    }

    if (activeSeason && activeSeason.target_meters && finalMeters < activeSeason.target_meters) {
      goSeasonStatus.textContent = `🎯 Noch ${(activeSeason.target_meters - finalMeters).toLocaleString("de-DE")} m bis zum Aktionsziel`;
      goSeasonStatus.classList.remove("hidden");
    } else if (!activeSeason || !activeSeason.target_meters) {
      goSeasonStatus.classList.add("hidden");
    }

    journeyFillEl.style.width = `${Math.min(100, Math.round((finalMeters / 10000) * 100))}%`;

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

    startPanel.classList.add("hidden"); gameoverPanel.classList.remove("hidden"); overlay.classList.remove("hidden");
  }

  function updateScarf(dt, currentSpeed) {
    player.scarfPoints[0].x = player.x - 4;
    player.scarfPoints[0].y = player.y - player.h + 12;
    for (let i = 1; i < player.scarfPoints.length; i++) {
      const prev = player.scarfPoints[i - 1]; const curr = player.scarfPoints[i];
      curr.x -= currentSpeed * 0.56 * dt;
      curr.y += Math.sin(worldOffset * 0.032 + i * 0.85) * 32 * dt;
      const dx = curr.x - prev.x; const dy = curr.y - prev.y; const dist = Math.hypot(dx, dy) || 1;
      if (dist > 6.2) { curr.x = prev.x + (dx / dist) * 6.2; curr.y = prev.y + (dy / dist) * 6.2; }
    }
  }

  // ==========================================
  // 11. INDIVIDUELLE ETAPPEN-HINTERGRÜNDE & STRAßE
  // ==========================================
  function drawBiomeScenery(biomeId, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const now = performance.now();

    if (biomeId === "pool") {
      // Badestelle am See: Wasserfläche, Schwimmbojen & Badesteg am Horizont
      const waterY = groundY - 52;
      ctx.fillStyle = "rgba(14, 165, 233, 0.45)";
      ctx.fillRect(0, waterY, width, 24);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.6;
      const wShift = (now * 0.03 + worldOffset * 0.14) % 80;
      ctx.beginPath();
      for (let wx = -80; wx <= width + 80; wx += 80) {
        ctx.moveTo(wx - wShift, waterY + 10);
        ctx.quadraticCurveTo(wx - wShift + 20, waterY + 7, wx - wShift + 40, waterY + 10);
      }
      ctx.stroke();

      const slotW = 360; const shift = (worldOffset * 0.22) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const px = x - shift + 120;
        // Badesteg ins Wasser + schwimmende Boje
        ctx.fillStyle = "rgba(146, 64, 14, 0.72)";
        ctx.fillRect(px, waterY + 6, 68, 5);
        ctx.fillStyle = "#ef4444";
        ctx.beginPath(); ctx.arc(px + 86, waterY + 14 + Math.sin(now * 0.005 + px) * 2, 5.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biomeId === "village") {
      // Nur Landschaft, Häuschen mit Schornstein-Dampf, Windmühlen & winkendes Volk
      const slotW = 380; const shift = (worldOffset * 0.22) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const idx = Math.floor((worldOffset * 0.22 + x) / slotW);
        const hx = x - shift + 55;

        // Häuschen mit rotem Dach
        ctx.fillStyle = "rgba(255, 250, 240, 0.85)";
        ctx.fillRect(hx, groundY - 34, 48, 34);
        ctx.fillStyle = "rgba(185, 28, 28, 0.82)";
        ctx.beginPath(); ctx.moveTo(hx - 4, groundY - 34); ctx.lineTo(hx + 24, groundY - 52); ctx.lineTo(hx + 52, groundY - 34); ctx.closePath(); ctx.fill();

        // Schornstein + aufsteigender Dampf/Rauch
        ctx.fillStyle = "rgba(100, 116, 139, 0.85)";
        ctx.fillRect(hx + 35, groundY - 56, 7, 14);
        for (let r = 0; r < 4; r++) {
          const t = ((now * 0.0005 + idx * 0.27 + r * 0.25) % 1);
          const ry = groundY - 58 - t * 40;
          const rx = hx + 38.5 + Math.sin(t * 5 + idx) * 6 + t * 12;
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.52 * (1 - t)).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(rx, ry, 4 + t * 7.5, 0, Math.PI * 2); ctx.fill();
        }

        // Winkender Dorfbewohner am Wegrand
        const vx = hx + 74;
        const wave = Math.sin(now * 0.009 + idx) * 5;
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.arc(vx, groundY - 21, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(vx - 3, groundY - 17, 6, 11);
        ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(vx + 3, groundY - 15); ctx.lineTo(vx + 9, groundY - 22 + wave); ctx.stroke();

        // Windmühle mit drehenden Flügeln
        const wx = hx + 215; const wy = groundY - 56;
        ctx.fillStyle = "rgba(248, 250, 252, 0.78)";
        ctx.beginPath(); ctx.moveTo(wx - 11, groundY); ctx.lineTo(wx - 7, wy); ctx.lineTo(wx + 7, wy); ctx.lineTo(wx + 11, groundY); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(wx, wy); ctx.rotate(now * 0.0017 + idx);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)"; ctx.lineWidth = 2.2;
        for (let b = 0; b < 4; b++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke(); }
        ctx.restore();
      }
    } else if (biomeId === "city") {
      // Nur Stadt & Highway: Hochhäuser, Ampeln, Fahrbahn-Leitpfosten
      const slotW = 280; const shift = (worldOffset * 0.22) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const idx = Math.floor((worldOffset * 0.22 + x) / slotW);
        const bx = x - shift + 30;
        const h = 68 + hash(idx + 11) * 65;
        ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
        ctx.fillRect(bx, groundY - h, 48, h);
        ctx.fillStyle = "rgba(253, 224, 71, 0.36)";
        for (let wy = groundY - h + 12; wy < groundY - 12; wy += 14) {
          ctx.fillRect(bx + 10, wy, 5, 6); ctx.fillRect(bx + 22, wy, 5, 6); ctx.fillRect(bx + 34, wy, 5, 6);
        }

        // Ampel
        const ax = bx + 115;
        ctx.strokeStyle = "rgba(203, 213, 225, 0.75)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(ax, groundY); ctx.lineTo(ax, groundY - 46); ctx.stroke();
        ctx.fillStyle = "#0f172a"; ctx.fillRect(ax - 5, groundY - 58, 10, 18);
        const phase = Math.floor(now / 1200) % 3;
        ctx.fillStyle = phase === 0 ? "#ef4444" : "#450a0a"; ctx.beginPath(); ctx.arc(ax, groundY - 54, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = phase === 1 ? "#facc15" : "#422006"; ctx.beginPath(); ctx.arc(ax, groundY - 49, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = phase === 2 ? "#22c55e" : "#052e16"; ctx.beginPath(); ctx.arc(ax, groundY - 44, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biomeId === "coast") {
      // Nur Küste: Meer, Strand-Düne & Leuchtturm
      const seaY = groundY - 54;
      ctx.fillStyle = "rgba(14, 165, 233, 0.48)";
      ctx.fillRect(0, seaY, width, 24);
      const slotW = 480; const shift = (worldOffset * 0.18) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const lx = x - shift + 140;
        ctx.fillStyle = "rgba(248, 250, 252, 0.82)";
        ctx.beginPath(); ctx.moveTo(lx - 7, seaY + 12); ctx.lineTo(lx - 4, seaY - 50); ctx.lineTo(lx + 4, seaY - 50); ctx.lineTo(lx + 7, seaY + 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(239, 68, 68, 0.82)"; ctx.fillRect(lx - 5, seaY - 30, 10, 9);
      }
    } else if (biomeId === "desert") {
      // Nur Wüste: Pyramiden, Sandberge & Kakteen (kein Wasser, keine Schiffe!)
      const slotW = 420; const shift = (worldOffset * 0.16) % slotW;
      for (let x = -slotW; x <= width + slotW; x += slotW) {
        const idx = Math.floor((worldOffset * 0.16 + x) / slotW);
        const px = x - shift + 110;
        // Große Pyramide am Horizont
        ctx.fillStyle = "rgba(217, 152, 74, 0.78)";
        ctx.beginPath(); ctx.moveTo(px - 68, groundY - 24); ctx.lineTo(px, groundY - 94); ctx.lineTo(px + 68, groundY - 24); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(161, 98, 7, 0.55)";
        ctx.beginPath(); ctx.moveTo(px, groundY - 94); ctx.lineTo(px + 68, groundY - 24); ctx.lineTo(px + 8, groundY - 24); ctx.closePath(); ctx.fill();

        // Kaktus im Vordergrund
        const kx = px + 145;
        ctx.fillStyle = "#15803d";
        ctx.beginPath(); ctx.roundRect(kx, groundY - 34, 8, 34, 4); ctx.fill();
        ctx.beginPath(); ctx.roundRect(kx - 8, groundY - 24, 8, 5, 2.5); ctx.roundRect(kx - 8, groundY - 32, 5, 11, 2.5); ctx.fill();
        if (idx % 2 === 0) {
          ctx.beginPath(); ctx.roundRect(kx + 8, groundY - 20, 8, 5, 2.5); ctx.roundRect(kx + 11, groundY - 28, 5, 10, 2.5); ctx.fill();
        }
      }
    } else if (biomeId === "space") {
      // Weltall: Planeten & Raum-Nebel, keine Sonne
      const neb = ctx.createRadialGradient(width * 0.35, groundY * 0.28, 12, width * 0.35, groundY * 0.28, 240);
      neb.addColorStop(0, "rgba(56, 189, 248, 0.22)");
      neb.addColorStop(0.55, "rgba(139, 92, 246, 0.12)");
      neb.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, width, groundY);

      const px = width * 0.78; const py = groundY * 0.24;
      ctx.fillStyle = "#0284c7";
      ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.65)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, py, 44, 9, -0.25, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.restore();
  }

  function drawHorizonAndRoad(env) {
    if (!env.isSpace) {
      ctx.fillStyle = env.hor1;
      ctx.beginPath(); ctx.moveTo(0, groundY);
      const step1 = 105; const shift1 = (worldOffset * 0.06) % step1;
      for (let x = -step1; x <= width + step1 * 2; x += step1) {
        const idx = Math.floor((worldOffset * 0.06 + x) / step1);
        const h1 = env.biomeId === "desert"
          ? Math.sin(idx * 1.1) * 14 + 10
          : Math.sin(idx * 1.5) * 30 + Math.cos(idx * 0.7) * 15;
        ctx.lineTo(x - shift1, groundY - 96 - h1);
      }
      ctx.lineTo(width + step1, groundY); ctx.closePath(); ctx.fill();

      ctx.fillStyle = env.hor2;
      ctx.beginPath(); ctx.moveTo(0, groundY);
      const step2 = 86; const shift2 = (worldOffset * 0.13) % step2;
      for (let x = -step2; x <= width + step2 * 2; x += step2) {
        const idx = Math.floor((worldOffset * 0.13 + x) / step2);
        const h2 = Math.sin(idx * 1.4) * 16 + Math.cos(idx * 0.85) * 8;
        ctx.lineTo(x - shift2, groundY - 44 - h2);
      }
      ctx.lineTo(width + step2, groundY); ctx.closePath(); ctx.fill();
    }

    drawBiomeScenery(env.b1Id, 1 - env.blend);
    if (env.blend > 0.01) drawBiomeScenery(env.b2Id, env.blend);

    const roadH = 34;
    ctx.fillStyle = env.subGround;
    ctx.fillRect(0, groundY + roadH, width, height - (groundY + roadH));
    ctx.fillStyle = env.roadBody;
    ctx.fillRect(0, groundY, width, roadH);
    ctx.fillStyle = env.roadTop;
    ctx.fillRect(0, groundY, width, 6);

    const dashStep = 95; const dashShift = worldOffset % dashStep;
    ctx.fillStyle = env.laneColor;
    for (let x = -dashStep; x <= width + dashStep; x += dashStep) {
      ctx.beginPath(); ctx.roundRect(x - dashShift, groundY + 16, 42, 3.5, 1.5); ctx.fill();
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
      ctx.strokeStyle = color; ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, yTop); ctx.lineTo(rx, groundY); ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "800 10.5px -apple-system, sans-serif";
      const tw = ctx.measureText(label).width + 18;
      ctx.fillStyle = "rgba(8, 15, 30, 0.88)";
      ctx.beginPath(); ctx.roundRect(rx - tw * 0.5, yTop - 22, tw, 22, 6); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.stroke();

      ctx.fillStyle = color; ctx.textAlign = "center";
      ctx.fillText(label, rx, yTop - 7);
      ctx.restore();
    };

    if (activeSeason && activeSeason.target_meters) {
      drawFlag(activeSeason.target_meters, `🎯 ZIEL ${activeSeason.target_meters}m`, "#4ade80", groundY - 170);
    }
    if (saveData.bestMeters > 20) {
      drawFlag(saveData.bestMeters, `★ REKORD ${saveData.bestMeters}m`, "#ffd166", groundY - 142);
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
      ctx.save(); ctx.translate(pu.x, pu.y + yOff);
      const cfg = pu.kind === "turbo"
        ? { bg: "rgba(56,189,248,0.28)", main: "#38bdf8", icon: "⚡" }
        : pu.kind === "magnet"
          ? { bg: "rgba(244,114,182,0.28)", main: "#f472b6", icon: "🧲" }
          : { bg: "rgba(74,222,128,0.28)", main: "#4ade80", icon: "🛡️" };

      ctx.fillStyle = cfg.bg; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = cfg.main; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.font = "14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(cfg.icon, 0, 1);
      ctx.restore();
    }
  }

  function drawCoins() {
    for (const c of coins) {
      const yOff = Math.sin(c.bob) * 3;
      ctx.save(); ctx.translate(c.x, c.y + yOff);
      ctx.fillStyle = "rgba(255, 209, 102, 0.25)"; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff8dc"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // ==========================================
  // 13. LÄUFER MIT SCHAL
  // ==========================================
  function drawPlayer() {
    const now = performance.now();
    ctx.save();
    if (powerState.graceTimer > 0 && Math.floor(now / 80) % 2 === 0) ctx.globalAlpha = 0.45;

    if (powerState.magnetTimer > 0) {
      ctx.strokeStyle = "rgba(244, 114, 182, 0.5)"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(player.x, player.y - player.h * 0.5, 29 + Math.sin(now * 0.01) * 4, 0, Math.PI * 2); ctx.stroke();
    }
    if (powerState.hasShield) {
      ctx.fillStyle = "rgba(74, 222, 128, 0.16)"; ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(player.x, player.y - player.h * 0.5, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.strokeStyle = powerState.turboTimer > 0 ? "#38bdf8" : "#ff5964";
    ctx.lineWidth = 5.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    player.scarfPoints.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    const distFromGround = Math.max(0, groundY - player.y);
    const shadowScale = Math.max(0.28, 1 - distFromGround / 210);
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath(); ctx.ellipse(player.x, groundY + 2, 16 * shadowScale, 3.8 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(player.x, player.y);
    const lean = gameState === STATE.PLAYING ? Math.min(0.14, (speed - 380) * 0.00022) : 0.05;
    ctx.rotate(lean); ctx.scale(player.scaleX, player.scaleY);

    const swing = player.grounded ? Math.sin(player.runCycle) : 0.5;
    const hipY = -player.h * 0.36;

    ctx.lineCap = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(100, 116, 139, 0.78)";
    ctx.beginPath(); ctx.moveTo(-1, hipY); ctx.lineTo(-1 - swing * 11, -2); ctx.stroke();

    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "rgba(15, 23, 42, 0.55)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-9.5, -player.h + 11, 19, player.h * 0.55, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(-9.5, -player.h + 24, 19, 3.2);

    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(2, hipY); ctx.lineTo(2 + swing * 6, hipY + 8); ctx.lineTo(2 + swing * 11, -2); ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(2, -player.h + 17); ctx.lineTo(2 - swing * 8, -player.h + 26); ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(1, -player.h + 6.5, 7.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(3, -player.h + 4.5, 5.4, 2.6);

    ctx.restore();
  }

  // ==========================================
  // 14. EXKLUSIVE HINDERNISSE PRO ETAPPE
  // ==========================================
  function drawObstacles() {
    const now = performance.now();
    const blinkOn = Math.floor(now / 320) % 2 === 0;

    for (const obs of obstacles) {
      ctx.save();
      const b = obs.biomeId; const seed = obs.seed || 0; const cx = obs.x + obs.w * 0.5;
      ctx.strokeStyle = "rgba(10, 15, 28, 0.72)"; ctx.lineWidth = 1.3;

      if (obs.type === "upper") {
        // Nicht-überspringbare obere Gefahr: unten frei zum Durchlaufen, oben durchgängig gesperrt
        const bottomY = obs.y + Math.sin(now * 0.006 + seed) * 2;
        ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
        ctx.fillRect(cx - 10, 0, 20, bottomY - 18);

        if (b === "space") {
          // Glühender Meteorit mit Schweif
          const grad = ctx.createLinearGradient(cx + 36, bottomY - 46, cx, bottomY - 12);
          grad.addColorStop(0, "rgba(249, 115, 22, 0)");
          grad.addColorStop(1, "rgba(251, 191, 36, 0.65)");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.moveTo(cx + 36, bottomY - 44); ctx.lineTo(cx, bottomY - 22); ctx.lineTo(cx, bottomY - 2); ctx.closePath(); ctx.fill();

          ctx.fillStyle = "#78350f";
          ctx.beginPath(); ctx.arc(cx, bottomY - 12, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.arc(cx - 3, bottomY - 14, 4, 0, Math.PI * 2); ctx.fill();
        } else if (b === "coast") {
          // Möwe im Tiefflug
          const wing = Math.sin(now * 0.018 + seed) * 7;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.45)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, bottomY - 16); ctx.stroke();

          ctx.strokeStyle = "rgba(10, 15, 28, 0.72)"; ctx.lineWidth = 1.3;
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath(); ctx.ellipse(cx, bottomY - 12, 14, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx - 2, bottomY - 14); ctx.quadraticCurveTo(cx + 4, bottomY - 24 + wing, cx + 14, bottomY - 14 + wing); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath(); ctx.moveTo(cx - 13, bottomY - 13); ctx.lineTo(cx - 20, bottomY - 11); ctx.lineTo(cx - 13, bottomY - 9); ctx.closePath(); ctx.fill();
        } else {
          // Obere Sperr-Boje / Leine
          ctx.strokeStyle = "rgba(248, 250, 252, 0.75)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, bottomY - 18); ctx.stroke();
          ctx.strokeStyle = "rgba(10, 15, 28, 0.75)"; ctx.lineWidth = 1.4;
          ctx.fillStyle = "#ef4444";
          ctx.beginPath(); ctx.roundRect(cx - 17, bottomY - 22, 34, 22, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = blinkOn ? "#fef08a" : "#0f172a";
          ctx.beginPath(); ctx.arc(cx, bottomY - 11, 4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (obs.type === "small") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
        ctx.beginPath(); ctx.ellipse(cx, obs.y + 1.5, obs.w * 0.52, 3.6, 0, 0, Math.PI * 2); ctx.fill();

        if (b === "pool") {
          // Schwimmring oder Boje
          ctx.fillStyle = obs.variant === 0 ? "#38bdf8" : "#f97316";
          ctx.beginPath(); ctx.roundRect(obs.x + 5, obs.y - 24, 34, 24, [10, 10, 3, 3]); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#ffffff"; ctx.fillRect(cx - 8, obs.y - 16, 16, 4);
        } else if (b === "village") {
          // Heuballen oder Holzzaun-Stück
          ctx.fillStyle = "#eab308";
          ctx.beginPath(); ctx.arc(cx, obs.y - 14, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = "#854d0e"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, obs.y - 14, 9, 0, Math.PI * 1.8); ctx.stroke();
        } else if (b === "city") {
          // Leitkegel oder Straßen-Stein
          if (obs.variant === 2) {
            ctx.fillStyle = "#64748b";
            ctx.beginPath(); ctx.moveTo(obs.x + 4, obs.y); ctx.lineTo(obs.x + 12, obs.y - 22); ctx.lineTo(cx + 2, obs.y - 28); ctx.lineTo(obs.x + obs.w - 4, obs.y - 14); ctx.lineTo(obs.x + obs.w - 2, obs.y); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else {
            ctx.fillStyle = "#f97316";
            ctx.beginPath(); ctx.moveTo(cx - 9, obs.y); ctx.lineTo(cx - 3, obs.y - 28); ctx.lineTo(cx + 3, obs.y - 28); ctx.lineTo(cx + 9, obs.y); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#ffffff"; ctx.fillRect(cx - 6, obs.y - 14, 12, 4);
          }
        } else if (b === "coast") {
          // Krabbe oder Sandburg
          if (obs.variant === 0) {
            ctx.fillStyle = "#ef4444";
            ctx.beginPath(); ctx.ellipse(cx, obs.y - 10, 13, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx - 14, obs.y - 14, 4.5, 0, Math.PI * 2); ctx.arc(cx + 14, obs.y - 14, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          } else {
            ctx.fillStyle = "#f59e0b";
            ctx.beginPath(); ctx.moveTo(obs.x + 6, obs.y); ctx.lineTo(obs.x + 10, obs.y - 24); ctx.lineTo(cx, obs.y - 30); ctx.lineTo(obs.x + obs.w - 10, obs.y - 24); ctx.lineTo(obs.x + obs.w - 6, obs.y); ctx.closePath(); ctx.fill(); ctx.stroke();
          }
        } else if (b === "desert") {
          // Wüsten-Stein / Sandklumpen
          ctx.fillStyle = "#b45309";
          ctx.beginPath(); ctx.moveTo(obs.x + 3, obs.y); ctx.lineTo(obs.x + 11, obs.y - 22); ctx.lineTo(cx + 2, obs.y - 29); ctx.lineTo(obs.x + obs.w - 3, obs.y - 15); ctx.lineTo(obs.x + obs.w - 2, obs.y); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          // Weltall: Raum-Kristall / Sonde
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath(); ctx.moveTo(cx, obs.y - 28); ctx.lineTo(obs.x + obs.w - 4, obs.y - 12); ctx.lineTo(cx, obs.y); ctx.lineTo(obs.x + 4, obs.y - 12); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else {
        // Hohes Boden-Hindernis (tall)
        ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
        ctx.beginPath(); ctx.ellipse(cx, obs.y + 1.5, obs.w * 0.52, 3.6, 0, 0, Math.PI * 2); ctx.fill();

        if (b === "city") {
          // Baustellen-Absperrung mit Blinklicht
          ctx.fillStyle = "#475569"; ctx.fillRect(obs.x + 6, obs.y - 44, 4, 44); ctx.fillRect(obs.x + obs.w - 10, obs.y - 44, 4, 44);
          ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.roundRect(obs.x + 2, obs.y - 42, obs.w - 4, 14, 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#f8fafc"; ctx.fillRect(obs.x + 10, obs.y - 41, 8, 12); ctx.fillRect(obs.x + obs.w - 18, obs.y - 41, 8, 12);
          ctx.fillStyle = blinkOn ? "#fde047" : "#b45309";
          ctx.beginPath(); ctx.arc(cx, obs.y - 48, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (b === "desert") {
          // Hoher Wüsten-Steinpfeiler
          ctx.fillStyle = "#9a3412";
          ctx.beginPath(); ctx.moveTo(obs.x + 4, obs.y); ctx.lineTo(obs.x + 9, obs.y - 52); ctx.lineTo(cx + 3, obs.y - 58); ctx.lineTo(obs.x + obs.w - 5, obs.y - 44); ctx.lineTo(obs.x + obs.w - 3, obs.y); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (b === "coast") {
          // Große Sandburg / Küsten-Boje
          ctx.fillStyle = "#d97706";
          ctx.fillRect(obs.x + 5, obs.y - 36, obs.w - 10, 36); ctx.strokeRect(obs.x + 5, obs.y - 36, obs.w - 10, 36);
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(cx - 8, obs.y - 52, 16, 16); ctx.strokeRect(cx - 8, obs.y - 52, 16, 16);
        } else if (b === "village") {
          // Hoher Holz-Weidezaun / Stapel
          ctx.fillStyle = "#78350f";
          ctx.fillRect(obs.x + 6, obs.y - 48, 7, 48); ctx.strokeRect(obs.x + 6, obs.y - 48, 7, 48);
          ctx.fillRect(obs.x + obs.w - 13, obs.y - 48, 7, 48); ctx.strokeRect(obs.x + obs.w - 13, obs.y - 48, 7, 48);
          ctx.fillStyle = "#b45309";
          ctx.fillRect(obs.x + 2, obs.y - 38, obs.w - 4, 8); ctx.strokeRect(obs.x + 2, obs.y - 38, obs.w - 4, 8);
          ctx.fillRect(obs.x + 2, obs.y - 20, obs.w - 4, 8); ctx.strokeRect(obs.x + 2, obs.y - 20, obs.w - 4, 8);
        } else {
          // Bad / Weltall: Hohe Säule / Boje
          ctx.fillStyle = b === "space" ? "#6366f1" : "#0284c7";
          ctx.beginPath(); ctx.roundRect(cx - 10, obs.y - 52, 20, 52, [8, 8, 2, 2]); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#ffffff"; ctx.fillRect(cx - 10, obs.y - 32, 20, 6);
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
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, 6, 3); ctx.fill();
    ctx.fillStyle = hudPulse > 0 ? "#ffd166" : "#ffffff";
    ctx.beginPath(); ctx.roundRect(barX, barY, barW * milestoneProgress, 6, 3); ctx.fill();

    ctx.fillStyle = "#ffffff"; ctx.shadowColor = "rgba(0, 0, 0, 0.45)"; ctx.shadowBlur = 4;
    ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${env.biomeName.toUpperCase()} • ETAPPE ${nextMilestone} m`, width * 0.5, barY + 20);

    if (stageCoins > 0) {
      ctx.fillStyle = "#ffd166"; ctx.font = "800 10px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`ETAPPEN-MÜNZEN: +${stageCoins} ● (UNGESICHERT)`, width * 0.5, barY + 34);
    }

    ctx.textAlign = "left"; ctx.fillStyle = "#ffffff";
    ctx.font = "800 26px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${currentMeters} m`, leftPad, topSafe + 22);

    ctx.fillStyle = "rgba(255, 255, 255, 0.86)"; ctx.font = "700 12px -apple-system, BlinkMacSystemFont, sans-serif";
    const speedTag = env.isSpace ? "ENDSTUFE" : `STUFE ${speedTierLevel + 1}`;
    ctx.fillText(`REKORD ${saveData.bestMeters} m · ${speedTag}`, leftPad, topSafe + 40);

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
      ctx.fillStyle = color; ctx.font = "800 10px -apple-system, sans-serif"; ctx.fillText(label, leftPad, puY);
      ctx.fillStyle = "rgba(15, 23, 42, 0.4)"; ctx.beginPath(); ctx.roundRect(leftPad, puY + 4, 86, 4.5, 2.25); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(leftPad, puY + 4, 86 * Math.max(0, ratio), 4.5, 2.25); ctx.fill();
      puY += 22;
    };

    if (powerState.turboTimer > 0) drawPowerBar("TEMPO-BOOST", powerState.turboTimer / powerState.turboMax, "#38bdf8");
    if (powerState.magnetTimer > 0) drawPowerBar("MÜNZ-MAGNET", powerState.magnetTimer / powerState.magnetMax, "#f472b6");
    if (powerState.hasShield) { ctx.fillStyle = "#4ade80"; ctx.font = "800 10px -apple-system, sans-serif"; ctx.fillText("SCHILD BEREIT", leftPad, puY); puY += 18; }
    if (spectatorCount > 0) { ctx.fillStyle = "#f87171"; ctx.font = "800 10px -apple-system, sans-serif"; ctx.fillText(`● ${spectatorCount} SCHAUT LIVE ZU`, leftPad, puY); }
  }

  function render() {
    const env = getEnvironment(meters);
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeStrength, (Math.random() - 0.5) * shakeStrength);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, env.skyTop); skyGrad.addColorStop(1, env.skyBot);
    ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, width, height);

    if (env.stars > 0.02) {
      for (const s of stars) {
        const a = env.stars * (0.45 + 0.55 * Math.sin(performance.now() * 0.003 + s.twinkle));
        ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(s.x * width, s.y * groundY, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Sonne nur außerhalb des Weltalls
    if (!env.isSpace && env.sunY < 0.9) {
      const sunX = width * 0.76; const sunPosY = groundY * env.sunY;
      const sunGlow = ctx.createRadialGradient(sunX, sunPosY, 8, sunX, sunPosY, 125);
      sunGlow.addColorStop(0, "rgba(255, 250, 225, 0.92)"); sunGlow.addColorStop(0.35, "rgba(255, 220, 150, 0.32)"); sunGlow.addColorStop(1, "rgba(255, 220, 150, 0)");
      ctx.fillStyle = sunGlow; ctx.beginPath(); ctx.arc(sunX, sunPosY, 125, 0, Math.PI * 2); ctx.fill();
    }

    drawHorizonAndRoad(env);
    drawRivalMarkers();

    for (const sw of shockwaves) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(sw.life / sw.maxLife) * 0.45})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
    }

    drawPowerups();
    drawCoins();
    drawObstacles();
    drawPlayer();

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color; ctx.font = "800 14px -apple-system, BlinkMacSystemFont, sans-serif"; ctx.textAlign = "center";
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
