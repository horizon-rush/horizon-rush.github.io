(() => {
  "use strict";

  const MAX_SUB_DT = 0.009;
  const HZ_RING_LEN = 31;
  const KNOWN_HZ = [30, 48, 50, 60, 72, 75, 80, 90, 100, 120, 144, 165, 240];
  const VSYNC_RATES = [
    [1 / 60,  0.0018, 0.00065],
    [1 / 120, 0.0009, 0.00038],
    [1 / 90,  0.0012, 0.00045],
    [1 / 72,  0.0014, 0.00050],
    [1 / 75,  0.0012, 0.00048],
    [1 / 50,  0.0020, 0.00075],
    [1 / 30,  0.0032, 0.00110],
    [1 / 100, 0.0009, 0.00038],
    [1 / 144, 0.0007, 0.00030],
    [1 / 165, 0.0006, 0.00024],
    [1 / 240, 0.0004, 0.00018]
  ];

  const DASH_6_5 = Object.freeze([6, 5]);
  const DASH_4_4 = Object.freeze([4, 4]);
  const DASH_NONE = Object.freeze([]);

  const POOL_TREES = [[18,67,.9,0],[36,68,.84,1],[52,79,.75,2],[68,78,.76,3],[90,65,.88,0],[108,76,.78,2],[136,78,.8,1],[165,67,.96,0],[186,77,.82,3],[204,78,.78,1],[226,64,.88,0],[242,76,.78,3],[278,63,.86,2],[310,67,.96,0],[334,78,.8,2],[368,77,.82,3],[394,65,.9,0],[418,75,.82,1],[452,78,.8,2],[490,66,.96,0],[514,76,.82,1],[532,77,.8,3],[564,76,.78,2],[596,65,.88,3],[625,68,.92,0],[650,78,.8,1],[672,77,.82,2],[704,79,.76,1],[732,64,.88,2],[756,68,.96,0],[778,78,.82,1],[795,65,.86,3],[822,78,.8,2],[846,77,.84,0],[872,62,.84,2],[894,78,.82,0],[912,76,.8,1],[948,77,.82,3],[972,64,.88,2],[995,67,.96,0],[1022,78,.8,1],[1046,77,.8,1],[1082,76,.78,2],[1104,64,.88,0],[1124,78,.82,3],[1165,67,.94,0],[1194,78,.8,2],[1222,68,.86,1],[1348,68,.94,0],[1375,77,.82,1],[1414,65,.88,2],[1458,76,.78,3],[1492,78,.8,1],[1525,68,.88,0],[1556,77,.8,2],[1582,77,.8,1],[1628,76,.8,2],[1658,66,.86,3],[1685,68,.86,1],[1712,77,.78,2]];
  const POOL_BG_BATHERS = [[56,70,.78,1,"#0284c7",0,.3,0,0],[74,75,.76,2,"#ec4899",2,1.1,2,1],[110,66,.8,1,"#ef4444",2,.9,1,2],[142,74,.76,1,"#22c55e",1,2,3,0],[188,68,.79,2,"#facc15",0,1.4,4,1],[222,74,.76,1,"#f97316",2,.7,0,3],[258,64,.81,1,"#0ea5e9",3,1.8,1,0],[302,73,.76,2,"#f43f5e",2,2.4,2,1],[334,65,.8,1,"#14b8a6",0,.5,0,2],[372,73,.76,1,"#dc2626",2,1.9,1,0],[418,68,.79,2,"#38bdf8",1,.8,4,1],[458,74,.76,1,"#facc15",3,2.5,0,2],[506,66,.8,2,"#ec4899",0,1.2,2,0],[546,74,.76,1,"#0284c7",2,2.8,1,3],[592,65,.8,1,"#22c55e",1,.9,0,1],[648,73,.76,2,"#f97316",2,3.1,3,0],[686,66,.8,1,"#ef4444",3,.4,1,2],[738,74,.76,1,"#3b82f6",2,1.4,0,1],[786,65,.8,2,"#a855f7",0,2.1,2,0],[826,73,.76,1,"#22c55e",2,.6,1,3],[876,68,.79,1,"#f97316",1,1.7,0,1],[918,74,.76,2,"#ef4444",2,2.2,4,0],[966,64,.81,1,"#0284c7",3,.5,3,2],[1018,74,.76,1,"#14b8a6",2,1.7,1,0],[1068,66,.8,2,"#f472b6",0,2.3,2,1],[1118,73,.76,1,"#ef4444",2,.9,0,2],[1172,65,.8,1,"#f97316",3,2.9,1,0],[1214,74,.76,2,"#38bdf8",2,.4,4,1],[1368,66,.8,1,"#14b8a6",1,1.9,1,3],[1406,74,.76,2,"#ec4899",2,.3,2,0],[1458,68,.79,1,"#ef4444",0,2.6,0,1],[1508,73,.76,1,"#0ea5e9",2,1.1,2,2],[1558,66,.8,2,"#facc15",1,1.7,4,0],[1614,72,.77,1,"#22c55e",2,2.3,1,1],[1662,67,.79,1,"#f97316",0,.8,0,2]];
  const POOL_SWIMMERS = [[58,25,4,"#0284c7",.2,1,0],[72,17,0,"#ef4444",.4,1,1],[98,13,2,"#facc15",1.3,1,2],[126,12,0,"#38bdf8",1.9,-1,0],[152,25,4,"#ef4444",1.5,1,2],[172,17,0,"#facc15",3.1,1,1],[204,12,0,"#4ade80",.8,-1,0],[232,17,0,"#f472b6",2.4,1,2],[252,12,0,"#38bdf8",1.1,-1,1],[266,25,4,"#22c55e",2.8,1,0],[348,25,4,"#facc15",.4,1,1],[358,15,1,"#38bdf8",.5,1,0],[438,12,2,"#facc15",1.2,1,2],[456,17,1,"#ef4444",2.1,-1,1],[474,13,2,"#22c55e",.9,1,0],[492,16,1,"#f97316",3,1,2],[510,12,2,"#ec4899",1.7,1,1],[522,25,4,"#ef4444",1.8,1,0],[584,15,1,"#0ea5e9",2.5,-1,2],[608,25,4,"#14b8a6",2.9,1,1],[1032,25,4,"#0284c7",1.1,1,1],[1044,14,1,"#38bdf8",.6,1,0],[1126,13,3,"#f97316",1.4,1,2],[1150,17,1,"#facc15",2.3,-1,1],[1172,12,2,"#f472b6",.9,1,0],[1204,14,3,"#4ade80",1.9,1,2],[1228,16,1,"#ef4444",2.8,1,1],[1246,25,4,"#f43f5e",2.4,1,0],[1382,14,1,"#facc15",.7,1,0],[1428,13,2,"#ef4444",1.6,1,1],[1448,16,1,"#38bdf8",2.2,-1,2],[1462,14,1,"#22c55e",.4,1,0],[1522,13,2,"#a855f7",1.8,1,1],[1546,15,1,"#f97316",2.7,1,0],[1564,13,2,"#14b8a6",1.1,1,2]];
  const POOL_FG_BATHERS = [[122,42,.9,1,"#0284c7",2,.4,0,1],[146,40,.9,2,"#f43f5e",1,1.1,4,0],[208,42,.9,1,"#22c55e",0,2.2,1,2],[258,39,.91,2,"#facc15",2,.8,2,0],[324,34,.93,1,"#ef4444",1,1.6,3,1],[412,42,.9,2,"#38bdf8",2,.5,4,1],[472,42,.9,1,"#f97316",0,2.1,2,2],[574,42,.9,1,"#0284c7",1,1.4,0,0],[628,24,.97,1,"#f97316",0,.8,0,0],[712,24,.97,2,"#ec4899",0,1.2,1,2],[742,38,.91,1,"#0ea5e9",2,1.7,3,1],[920,32,.94,2,"#38bdf8",1,2.5,2,1],[996,24,.97,1,"#dc2626",0,2.6,1,0],[1088,42,.9,2,"#a855f7",2,.9,4,1],[1140,42,.9,1,"#22c55e",0,.7,0,0],[1222,41,.9,1,"#f97316",2,1.8,1,3],[1352,26,.96,1,"#0284c7",0,1.9,3,1],[1446,42,.9,2,"#f472b6",1,.6,2,0],[1518,41,.9,1,"#facc15",2,2,0,1],[1642,38,.91,2,"#f43f5e",1,.5,1,0]];
  const UMBRELLA_COLORS = ["#f97316","#14b8a6","#ef4444","#38bdf8","#facc15","#ec4899","#0284c7","#0ea5e9"];
  const BATHER_SKIN = ["#f8d5b8","#dfa87e"];
  const BATHER_HAIR = ["#4a2e1b","#1e293b","#d97706"];
  const CLOUD_DIMS = [
    [64, 42, 16, 24],
    [88, 50, 24, 30],
    [118, 60, 36, 38],
    [116, 20, 32, 10],
    [76, 44, 18, 26]
  ];
  const BIOME_PREFIXES = {
    pool: ["ptow_", "pfam_", "ppic_", "p_", "pg_", "pgf_"],
    highway: ["hw_"],
    coast: ["co_"],
    harbor: ["hb_"],
    starbase: ["sb_"]
  };

  function hash01(seed) {
    const v = 43758.5453123 * Math.sin(127.1 * seed + 311.7);
    return v - Math.floor(v);
  }

  function releaseCanvas(cv) {
    if (!cv) return;
    try { cv.width = 0; cv.height = 0; } catch (e) {}
  }

  // --- Geräte- & Hardware-Profil ---
  function detectDeviceProfile() {
    const ua = navigator.userAgent || "";
    const isIPhone = /iPhone|iPod/i.test(ua);
    const isIPad = /iPad/i.test(ua) || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
    const isIOS = isIPhone || isIPad;
    const isAndroid = /Android/i.test(ua);
    const mm = window.matchMedia;
    const coarse = Boolean(mm && mm("(pointer: coarse)").matches);
    const fine = Boolean(mm && mm("(pointer: fine)").matches);
    const isTouch = Boolean((navigator.maxTouchPoints || 0) > 0 || coarse);

    const scrW = window.screen ? (window.screen.width || window.innerWidth || 0) : (window.innerWidth || 0);
    const scrH = window.screen ? (window.screen.height || window.innerHeight || 0) : (window.innerHeight || 0);
    const shortSide = Math.min(scrW, scrH);
    const longSide = Math.max(scrW, scrH);

    let formFactor = "desktop";
    if (isIPhone) {
      formFactor = "phone";
    } else if (isIPad) {
      formFactor = "tablet";
    } else if (isAndroid) {
      formFactor = (/Mobile/i.test(ua) || shortSide < 600) ? "phone" : "tablet";
    } else if (coarse && !fine) {
      formFactor = shortSide < 600 ? "phone" : "tablet";
    } else {
      formFactor = longSide >= 1600 ? "desktop" : "laptop";
    }

    const isPhone = formFactor === "phone";
    const isTablet = formFactor === "tablet";
    const isMobile = isPhone || isTablet;
    const cores = Math.max(1, Number(navigator.hardwareConcurrency) || 4);
    const memGB = Number(navigator.deviceMemory) || 0;
    const nativeDpr = Math.max(1, window.devicePixelRatio || 1);

    let hwTier = "mid";
    if (isPhone) {
      if (isIOS) {
        if (nativeDpr <= 2 && shortSide <= 380) hwTier = "low";
        else hwTier = "mid";
      } else if ((memGB > 0 && memGB <= 4) || cores <= 4) {
        hwTier = "low";
      } else if (memGB >= 8 && cores >= 8) {
        hwTier = "high";
      } else {
        hwTier = "mid";
      }
    } else if (isTablet) {
      if ((memGB > 0 && memGB <= 4) || (isAndroid && cores <= 4)) hwTier = "low";
      else if ((isIPad && longSide >= 1100) || (memGB >= 8 && cores >= 8)) hwTier = "high";
      else hwTier = "mid";
    } else {
      if ((memGB > 0 && memGB <= 4) || cores <= 2) hwTier = "low";
      else if (cores <= 4 || (memGB > 0 && memGB <= 6)) hwTier = "mid";
      else hwTier = "high";
    }

    let initDpr = 2.0, maxDpr = 2.0, maxPixels = 2600000, spScale = 2, highGfx = true;
    if (isPhone) {
      highGfx = false;
      if (hwTier === "low") {
        initDpr = 1.35; maxDpr = 1.55; maxPixels = 950000; spScale = 1.5;
      } else if (hwTier === "mid") {
        initDpr = 1.55; maxDpr = 1.8; maxPixels = 1250000; spScale = 2;
      } else {
        initDpr = 1.75; maxDpr = 1.85; maxPixels = 1550000; spScale = 2;
      }
    } else if (isTablet) {
      if (hwTier === "low") {
        initDpr = 1.3; maxDpr = 1.5; maxPixels = 1100000; spScale = 1.5; highGfx = false;
      } else if (hwTier === "mid") {
        initDpr = 1.55; maxDpr = 1.75; maxPixels = 1500000; spScale = 2; highGfx = false;
      } else {
        initDpr = 1.75; maxDpr = 1.9; maxPixels = 1850000; spScale = 2; highGfx = true;
      }
    } else {
      if (hwTier === "low") {
        initDpr = 1.5; maxDpr = 1.75; maxPixels = 1600000; spScale = 2; highGfx = false;
      } else if (hwTier === "mid") {
        initDpr = 1.75; maxDpr = 2.0; maxPixels = 2150000; spScale = 2; highGfx = true;
      } else {
        initDpr = 2.0; maxDpr = 2.0; maxPixels = 2600000; spScale = 2; highGfx = true;
      }
    }

    return Object.freeze({
      formFactor,
      hwTier,
      isPhone,
      isTablet,
      isMobile,
      isIOS,
      isAndroid,
      isTouch,
      cores,
      memGB,
      nativeDpr,
      initDpr,
      maxDpr,
      maxPixels,
      spriteScale: spScale,
      highGfx
    });
  }

  const profile = detectDeviceProfile();
  let spriteScale = profile.spriteScale;
  let lowPower = false;
  let mobileMode = profile.isMobile;
  let poolPaveCache = null;
  let coastPaveCache = null;
  let sunDayCv = null;
  let sunSetCv = null;
  let warmStarted = false;
  let poolEvicted = false;

  const treeCache = Object.create(null);
  const umbrellaCache = Object.create(null);
  const batherCache = new Map();
  const gradCache = new Map();
  const bakedCache = new Map();
  const cloudSlots = Object.create(null);

  // Laufzeit-Telemetrie
  let liveDisplayHz = 60;
  let liveTargetHz = 60;
  let liveCadenceDiv = 1;
  let liveFps = 60;
  let liveAvgWork = 0;
  let liveStutterRatio = 0;
  let _wantStepUp = false;
  let _pendingQuality = null; // "down" | "up" | null
  let _resetLoopTiming = null;

  function getDeviceProfile() { return profile; }
  function getDisplayHz() { return liveDisplayHz; }
  function getStats() {
    return {
      displayHz: liveDisplayHz,
      targetHz: liveTargetHz,
      cadenceDiv: liveCadenceDiv,
      fps: liveFps,
      avgWork: liveAvgWork,
      stutterRatio: liveStutterRatio,
      lowPower,
      formFactor: profile.formFactor,
      hwTier: profile.hwTier,
      pendingQuality: _pendingQuality,
      spriteScale
    };
  }

  function getInitialQuality(isMobileArg) {
    if (typeof isMobileArg === "boolean" && !profile.isMobile && isMobileArg) mobileMode = true;
    try {
      window.localStorage.removeItem("horizon_perf_v1");
      window.localStorage.removeItem("horizon_perf_v2");
      window.localStorage.removeItem("horizon_perf_v3");
      window.localStorage.removeItem("horizon_perf_v4");
    } catch (e) {}
    return { p: profile.initDpr, g: profile.highGfx, lp: false };
  }

  function computeEffectiveDpr(cssW, cssH, isMobileArg, currentCap) {
    const isMob = profile.isMobile || Boolean(isMobileArg);
    mobileMode = isMob;
    const nativeDpr = Math.max(1, window.devicePixelRatio || 1);
    const capIn = Number(currentCap) || profile.initDpr;
    const maxCap = Math.min(profile.maxDpr, capIn);
    const minFloor = Math.max(0.85, Math.min(1.0, capIn));
    let target = Math.min(nativeDpr, maxCap);
    const maxPx = lowPower ? Math.round(profile.maxPixels * 0.78) : profile.maxPixels;
    if (cssW > 0 && cssH > 0 && cssW * cssH * target * target > maxPx) {
      target = Math.max(minFloor, Math.sqrt(maxPx / (cssW * cssH)));
    }
    return Math.max(minFloor, target);
  }

  function clearCaches() {
    for (const k in treeCache) { releaseCanvas(treeCache[k] && treeCache[k].cv); delete treeCache[k]; }
    for (const k in umbrellaCache) { releaseCanvas(umbrellaCache[k] && umbrellaCache[k].cv); delete umbrellaCache[k]; }
    batherCache.forEach((v) => releaseCanvas(v && v.cv));
    batherCache.clear();
    gradCache.clear();
    bakedCache.forEach((v) => releaseCanvas(v && v.cv));
    bakedCache.clear();
    for (const k in cloudSlots) { releaseCanvas(cloudSlots[k] && cloudSlots[k].cv); delete cloudSlots[k]; }
    releaseCanvas(poolPaveCache && poolPaveCache.cv); poolPaveCache = null;
    releaseCanvas(coastPaveCache && coastPaveCache.cv); coastPaveCache = null;
    warmStarted = false;
  }

  function setSpriteScale(s) {
    const cap = profile.isMobile ? profile.spriteScale : 3;
    const raw = Math.max(1, Math.min(cap, Number(s) || profile.spriteScale));
    const ns = Math.round(raw * 2) / 2; // erlaubt 1, 1.5, 2, 2.5, 3
    if (ns === spriteScale) return;
    spriteScale = ns;
    clearCaches();
  }

  function clearGradCache() { gradCache.clear(); }

  function getCachedGrad(key, factory) {
    let g = gradCache.get(key);
    if (!g) {
      if (gradCache.size > 64) gradCache.clear();
      g = factory();
      gradCache.set(key, g);
    }
    return g;
  }

  function isLowPower() { return lowPower; }
  function setLowPower(v) { lowPower = Boolean(v); }

  function evictBiome(biomeId) {
    if (!profile.isMobile) return;
    const prefixes = BIOME_PREFIXES[biomeId];
    if (prefixes) {
      bakedCache.forEach((sp, k) => {
        for (let i = 0; i < prefixes.length; i++) {
          if (k.startsWith(prefixes[i])) {
            releaseCanvas(sp && sp.cv);
            bakedCache.delete(k);
            break;
          }
        }
      });
    }
    if (biomeId === "pool") {
      batherCache.forEach((sp) => releaseCanvas(sp && sp.cv));
      batherCache.clear();
      for (const k in umbrellaCache) { releaseCanvas(umbrellaCache[k] && umbrellaCache[k].cv); delete umbrellaCache[k]; }
      for (const k in treeCache) { releaseCanvas(treeCache[k] && treeCache[k].cv); delete treeCache[k]; }
      releaseCanvas(poolPaveCache && poolPaveCache.cv);
      poolPaveCache = null;
      poolEvicted = true;
    } else if (biomeId === "coast") {
      releaseCanvas(coastPaveCache && coastPaveCache.cv);
      coastPaveCache = null;
    }
  }

  function wasPoolEvicted() {
    if (!poolEvicted) return false;
    poolEvicted = false;
    return true;
  }

  function drawBaked(ctx, key, x, y, w, h, ox, oy, viewW, drawFn) {
    if (x + w - ox < -30 || x - ox > viewW + 30) return;
    let sp = bakedCache.get(key);
    if (!sp) {
      if (bakedCache.size > (profile.isMobile ? 96 : 160)) {
        const firstKey = bakedCache.keys().next().value;
        if (firstKey !== undefined) {
          const old = bakedCache.get(firstKey);
          releaseCanvas(old && old.cv);
          bakedCache.delete(firstKey);
        }
      }
      const cv = document.createElement("canvas");
      const pw = Math.max(1, Math.round(w * spriteScale));
      const ph = Math.max(1, Math.round(h * spriteScale));
      cv.width = pw;
      cv.height = ph;
      const bctx = cv.getContext("2d");
      bctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      drawFn(bctx, ox, oy);
      sp = { cv, w, h, ox, oy };
      bakedCache.set(key, sp);
    }
    if (ctx.globalAlpha <= 0) return;
    ctx.drawImage(sp.cv, x - sp.ox, y - sp.oy, sp.w, sp.h);
  }

  function getTreeSprite(type) {
    const key = type | 0;
    if (treeCache[key]) return treeCache[key];
    const w = 64, h = 56, ox = 32, oy = 48;
    const cv = document.createElement("canvas");
    const pw = Math.round(w * spriteScale), ph = Math.round(h * spriteScale);
    cv.width = pw; cv.height = ph;
    const ctx = cv.getContext("2d");
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const st = (c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); };
    const sr = (x, y, rw, rh, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.strokeRect(x, y, rw, rh); };
    ctx.fillStyle = "rgba(10, 26, 18, 0.24)"; ctx.beginPath(); ctx.ellipse(ox, oy + 1.5, key === 0 ? 24 : 17, key === 0 ? 4.6 : 3.2, 0, 0, Math.PI * 2); ctx.fill();
    if (key === 1) {
      ctx.fillStyle = "#4a2c16"; ctx.fillRect(ox - 2, oy - 11, 4, 11); sr(ox - 2, oy - 11, 4, 11, "rgba(15,23,42,0.5)", 0.8);
      ctx.fillStyle = "#185234";
      ctx.beginPath(); ctx.moveTo(ox, oy - 38); ctx.lineTo(ox - 9, oy - 24); ctx.lineTo(ox + 9, oy - 24); ctx.closePath(); ctx.fill(); st("rgba(10,30,20,0.56)", 1);
      ctx.beginPath(); ctx.moveTo(ox, oy - 30); ctx.lineTo(ox - 12.5, oy - 15); ctx.lineTo(ox + 12.5, oy - 15); ctx.closePath(); ctx.fill(); st("rgba(10,30,20,0.56)", 1);
      ctx.beginPath(); ctx.moveTo(ox, oy - 21); ctx.lineTo(ox - 15, oy - 7); ctx.lineTo(ox + 15, oy - 7); ctx.closePath(); ctx.fill(); st("rgba(10,30,20,0.56)", 1);
      ctx.fillStyle = "#2f8555";
      ctx.beginPath(); ctx.moveTo(ox, oy - 36.8); ctx.lineTo(ox - 4.8, oy - 24.4); ctx.lineTo(ox + 2, oy - 24.4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ox, oy - 28.8); ctx.lineTo(ox - 6.2, oy - 15.4); ctx.lineTo(ox + 2.5, oy - 15.4); ctx.closePath(); ctx.fill();
    } else if (key === 2) {
      ctx.fillStyle = "#f1f5f9"; ctx.fillRect(ox - 1.8, oy - 20, 3.6, 20); sr(ox - 1.8, oy - 20, 3.6, 20, "rgba(15,23,42,0.55)", 0.8);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(ox - 1.8, oy - 14, 2.2, 1.2); ctx.fillRect(ox - 0.2, oy - 9, 2, 1.2); ctx.fillRect(ox - 1.5, oy - 5, 1.8, 1.1);
      ctx.fillStyle = "#47852b"; ctx.beginPath(); ctx.arc(ox, oy - 26, 11, 0, Math.PI * 2); ctx.arc(ox - 8, oy - 21, 8.5, 0, Math.PI * 2); ctx.arc(ox + 8.5, oy - 22, 8.5, 0, Math.PI * 2); ctx.fill(); st("rgba(16,44,16,0.54)", 1);
      ctx.fillStyle = "#84cc16"; ctx.beginPath(); ctx.arc(ox - 3, oy - 29, 6.5, 0, Math.PI * 2); ctx.arc(ox + 4, oy - 25, 5.5, 0, Math.PI * 2); ctx.fill();
    } else if (key === 3) {
      ctx.fillStyle = "#78421f"; ctx.fillRect(ox - 2.1, oy - 23, 4.2, 23); sr(ox - 2.1, oy - 23, 4.2, 23, "rgba(15,23,42,0.5)", 0.8);
      ctx.fillStyle = "#1c5636"; ctx.beginPath(); ctx.ellipse(ox, oy - 27, 17, 7.5, 0, 0, Math.PI * 2); ctx.ellipse(ox - 8, oy - 23, 10, 5.5, 0, 0, Math.PI * 2); ctx.ellipse(ox + 9, oy - 24, 10, 5.5, 0, 0, Math.PI * 2); ctx.fill(); st("rgba(10,32,20,0.56)", 1);
      ctx.fillStyle = "#3d9160"; ctx.beginPath(); ctx.ellipse(ox - 3, oy - 29, 10.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#54331b"; ctx.fillRect(ox - 2.8, oy - 19, 5.6, 19); sr(ox - 2.8, oy - 19, 5.6, 19, "rgba(15,23,42,0.52)", 0.85);
      ctx.fillStyle = "#1f663c"; ctx.beginPath(); ctx.arc(ox, oy - 26, 15, 0, Math.PI * 2); ctx.arc(ox - 11, oy - 21, 11.5, 0, Math.PI * 2); ctx.arc(ox + 11.5, oy - 21, 11.8, 0, Math.PI * 2); ctx.fill(); st("rgba(10,34,20,0.56)", 1.05);
      ctx.fillStyle = "#42a365"; ctx.beginPath(); ctx.arc(ox - 4, oy - 30, 9.5, 0, Math.PI * 2); ctx.arc(ox + 6, oy - 25, 8, 0, Math.PI * 2); ctx.fill();
    }
    return (treeCache[key] = { cv, w, h, ox, oy });
  }

  function drawTree(ctx, x, y, scale, type, viewW) {
    if (x < -50 || x > viewW + 50) return;
    const sp = getTreeSprite(type);
    if (ctx.globalAlpha <= 0) return;
    ctx.drawImage(sp.cv, x - sp.ox * scale, y - sp.oy * scale, sp.w * scale, sp.h * scale);
  }

  function getUmbrellaSprite(color) {
    if (umbrellaCache[color]) return umbrellaCache[color];
    const w = 40, h = 50, ox = 20, oy = 44;
    const cv = document.createElement("canvas");
    const pw = Math.round(w * spriteScale), ph = Math.round(h * spriteScale);
    cv.width = pw; cv.height = ph;
    const ctx = cv.getContext("2d");
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    ctx.fillStyle = "rgba(15, 23, 42, 0.18)"; ctx.beginPath(); ctx.ellipse(ox, oy + 1, 11, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy - 30); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ox, oy - 26, 16, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.52)"; ctx.beginPath(); ctx.moveTo(ox, oy - 42); ctx.lineTo(ox - 5, oy - 26); ctx.lineTo(ox + 5, oy - 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.54)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy - 26, 16, Math.PI, 0); ctx.closePath(); ctx.stroke();
    return (umbrellaCache[color] = { cv, w, h, ox, oy });
  }

  function drawUmbrella(ctx, x, y, color, scale, viewW) {
    if (x < -30 || x > viewW + 30) return;
    const sp = getUmbrellaSprite(color);
    if (ctx.globalAlpha <= 0) return;
    ctx.drawImage(sp.cv, x - sp.ox * scale, y - sp.oy * scale, sp.w * scale, sp.h * scale);
  }

  function paintStandingBather(ctx, ox, oy, pose, gender, color, skin, hair) {
    const ol = "rgba(10, 16, 30, 0.72)";
    const st = (c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); };
    const sr = (x, y, rw, rh, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.strokeRect(x, y, rw, rh); };
    ctx.fillStyle = "rgba(15, 23, 42, 0.22)"; ctx.beginPath(); ctx.ellipse(ox + 0.9, oy + 1, 4.2, 1.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(ox, oy - 14.6, 2.6, 0, Math.PI * 2); ctx.fill(); st(ol, 0.75);
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(ox, oy - 15.6, 2.5, Math.PI, 0); ctx.fill();
    if (gender === 2) { ctx.beginPath(); ctx.arc(ox - 2.5, oy - 15, 1.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.lineCap = "round";
    if (gender === 1 || gender === 2) {
      ctx.fillStyle = skin; ctx.beginPath(); ctx.roundRect(ox - 2.7, oy - 11.8, 5.4, 5, 1.3); ctx.fill(); st(ol, 0.75);
      if (gender === 2) { ctx.fillStyle = color; ctx.fillRect(ox - 2.6, oy - 10.3, 5.2, 1.9); }
      ctx.fillStyle = color; ctx.fillRect(ox - 2.7, oy - 7.1, 5.4, 3.3); sr(ox - 2.7, oy - 7.1, 5.4, 3.3, ol, 0.7);
      ctx.strokeStyle = ol; ctx.lineWidth = 2.3; ctx.beginPath(); ctx.moveTo(ox - 1.1, oy - 3.8); ctx.lineTo(ox - 1.3, oy); ctx.moveTo(ox + 1.1, oy - 3.8); ctx.lineTo(ox + 1.3, oy); ctx.stroke();
      ctx.strokeStyle = skin; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ox - 1.1, oy - 3.8); ctx.lineTo(ox - 1.3, oy); ctx.moveTo(ox + 1.1, oy - 3.8); ctx.lineTo(ox + 1.3, oy); ctx.stroke();
      ctx.strokeStyle = skin; ctx.lineWidth = 1.35; ctx.beginPath(); ctx.moveTo(ox - 2.5, oy - 10.8); ctx.lineTo(ox - 4.1, oy - 6.6); ctx.moveTo(ox + 2.5, oy - 10.8); ctx.lineTo(ox + 4.2, oy - (pose === 4 ? 13.2 : 6.6)); ctx.stroke();
    } else {
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(ox - 2.6, oy - 11.8, 5.2, 6.6, 1.3); ctx.fill(); st(ol, 0.75);
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ox - 1, oy - 5.2); ctx.lineTo(ox - 1.2, oy); ctx.moveTo(ox + 1, oy - 5.2); ctx.lineTo(ox + 1.2, oy); ctx.stroke();
    }
  }

  function getBatherSprite(pose, gender, color, hairIdx, skinIdx) {
    const hi = ((hairIdx | 0) % 3 + 3) % 3;
    const si = ((skinIdx | 0) % 2 + 2) % 2;
    const key = pose + "|" + gender + "|" + color + "|" + hi + "|" + si;
    let sp = batherCache.get(key);
    if (sp) return sp;
    if (batherCache.size > (profile.isMobile ? 220 : 340)) {
      const firstKey = batherCache.keys().next().value;
      if (firstKey !== undefined) {
        const old = batherCache.get(firstKey);
        releaseCanvas(old && old.cv);
        batherCache.delete(firstKey);
      }
    }
    const isLying = pose === 2, isStand = pose === 0 || pose === 4;
    const w = isLying ? 34 : isStand ? 18 : 22;
    const h = isLying ? 18 : 24;
    const ox = isLying ? 16 : 9;
    const oy = isLying ? 13 : 20;
    const cv = document.createElement("canvas");
    const pw = Math.round(w * spriteScale), ph = Math.round(h * spriteScale);
    cv.width = pw; cv.height = ph;
    const ctx = cv.getContext("2d");
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const skin = BATHER_SKIN[si], hair = BATHER_HAIR[hi], ol = "rgba(10, 16, 30, 0.72)";
    const st = (c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); };
    const sr = (x, y, rw, rh, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.strokeRect(x, y, rw, rh); };
    if (isLying) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.2)"; ctx.beginPath(); ctx.roundRect(ox - 10.3, oy - 3, 25, 5.6, 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(ox - 12, oy - 4.4, 25, 5.4, 2); ctx.fill();
      ctx.fillStyle = color; ctx.fillRect(ox - 8, oy - 4.4, 5, 5.4); ctx.fillRect(ox + 3, oy - 4.4, 5, 5.4);
      ctx.beginPath(); ctx.roundRect(ox - 12, oy - 4.4, 25, 5.4, 2); st(ol, 0.85);
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(ox - 7.2, oy - 6.2, 2.3, 0, Math.PI * 2); ctx.fill(); st(ol, 0.7);
      ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(ox - 7.6, oy - 6.9, 2.1, Math.PI, 0); ctx.fill();
      if (gender === 2) {
        ctx.fillStyle = skin; ctx.fillRect(ox - 4.8, oy - 7.2, 12, 2.8);
        ctx.fillStyle = color; ctx.fillRect(ox - 3.4, oy - 7.4, 2.4, 3.1); ctx.fillRect(ox + 2.4, oy - 7.4, 3, 3.1);
        ctx.fillStyle = skin; ctx.fillRect(ox + 7.2, oy - 6.7, 4.6, 2.1);
      } else if (gender === 1) {
        ctx.fillStyle = skin; ctx.fillRect(ox - 4.8, oy - 7.3, 7.2, 3.1); sr(ox - 4.8, oy - 7.3, 7.2, 3.1, ol, 0.6);
        ctx.fillStyle = color; ctx.fillRect(ox + 2.2, oy - 7.3, 4.4, 3.1);
        ctx.fillStyle = skin; ctx.fillRect(ox + 6.6, oy - 6.8, 4.8, 2.2);
      } else {
        ctx.fillStyle = color; ctx.fillRect(ox - 4.8, oy - 7.2, 9.4, 3.1);
        ctx.fillStyle = skin; ctx.fillRect(ox + 4.6, oy - 6.7, 5.8, 2.1);
      }
    } else if (isStand) {
      paintStandingBather(ctx, ox, oy, pose, gender, color, skin, hair);
    } else {
      ctx.fillStyle = "rgba(15, 23, 42, 0.22)"; ctx.beginPath(); ctx.ellipse(ox + 0.9, oy + 1, 4.2, 1.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(ox, oy - 12, 2.5, 0, Math.PI * 2); ctx.fill(); st(ol, 0.75);
      ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(ox, oy - 13, 2.4, Math.PI, 0); ctx.fill();
      if (gender === 2) { ctx.beginPath(); ctx.arc(ox - 2.4, oy - 12.6, 1.4, 0, Math.PI * 2); ctx.fill(); }
      if (gender === 1 || gender === 2) {
        ctx.fillStyle = skin; ctx.beginPath(); ctx.roundRect(ox - 2.5, oy - 9.4, 5, 5.2, 1.2); ctx.fill(); st(ol, 0.75);
        if (gender === 2) { ctx.fillStyle = color; ctx.fillRect(ox - 2.5, oy - 8, 5, 1.8); }
        ctx.fillStyle = color; ctx.fillRect(ox - 2.7, oy - 4.6, 5.4, 3.4); sr(ox - 2.7, oy - 4.6, 5.4, 3.4, ol, 0.7);
        ctx.fillStyle = skin; ctx.fillRect(ox + 2.2, oy - 3, 4.6, 2);
      } else {
        ctx.fillStyle = color; ctx.fillRect(ox - 2.5, oy - 9.4, 5, 6); sr(ox - 2.5, oy - 9.4, 5, 6, ol, 0.7);
        ctx.fillStyle = "#1e293b"; ctx.fillRect(ox - 2.6, oy - 3.6, 5.2, 2.5);
        ctx.fillStyle = skin; ctx.fillRect(ox + 2.2, oy - 2.9, 4.3, 1.8);
      }
    }
    sp = { cv, w, h, ox, oy };
    batherCache.set(key, sp);
    return sp;
  }

  function drawBatherStatic(ctx, x, y, scale, gender, color, pose, hairIdx, skinIdx, viewW) {
    if (x < -34 || x > viewW + 34) return;
    const sp = getBatherSprite(pose, gender, color, hairIdx, skinIdx);
    if (ctx.globalAlpha <= 0) return;
    ctx.drawImage(sp.cv, x - sp.ox * scale, y - sp.oy * scale, sp.w * scale, sp.h * scale);
  }

  function getPoolPaveTile() {
    if (poolPaveCache) return poolPaveCache;
    const sw = 44, tiles = 8, w = sw * tiles, h = 32;
    const cv = document.createElement("canvas");
    const pw = Math.round(w * spriteScale), ph = Math.round(h * spriteScale);
    cv.width = pw; cv.height = ph;
    const ctx = cv.getContext("2d");
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const rows = [[0.6, 10.2, 0], [11.6, 10.2, 22], [22.6, 7.4, 11]];
    const cols = ["#d6cab6","#d0c3ae","#dad0be","#cbc0ab"];
    for (let r = 0; r < rows.length; r++) {
      const [ry, rh, off] = rows[r];
      for (let c = -1; c <= tiles; c++) {
        const idx = ((c % tiles) + tiles) % tiles;
        ctx.fillStyle = cols[Math.floor(4 * hash01(19 * idx + 53 * r + 7)) & 3];
        ctx.fillRect(c * sw - off + 0.5, ry, sw - 1, rh);
      }
    }
    ctx.strokeStyle = "rgba(115, 102, 84, 0.17)"; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(0, 11.1); ctx.lineTo(w, 11.1); ctx.moveTo(0, 22.1); ctx.lineTo(w, 22.1);
    for (let r = 0; r < rows.length; r++) {
      const [ry, rh, off] = rows[r];
      for (let c = 0; c <= tiles + 1; c++) { const x = c * sw - off; ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); }
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 252, 245, 0.28)"; ctx.fillRect(0, 0.6, w, 1); ctx.fillRect(0, 11.6, w, 1); ctx.fillRect(0, 22.6, w, 1);
    return (poolPaveCache = { cv, w, h });
  }

  function drawPoolPaving(ctx, roadTopY, scrollPx, viewW) {
    const t = getPoolPaveTile();
    const ox = ((scrollPx % t.w) + t.w) % t.w;
    for (let x = -ox; x < viewW; x += t.w) ctx.drawImage(t.cv, x, roadTopY + 5, t.w, t.h);
  }

  function getCoastPaveTile() {
    if (coastPaveCache) return coastPaveCache;
    const sw = 48, tiles = 8, w = sw * tiles, h = 24;
    const cv = document.createElement("canvas");
    const pw = Math.round(w * spriteScale), ph = Math.round(h * spriteScale);
    cv.width = pw; cv.height = ph;
    const ctx = cv.getContext("2d");
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const rows = [[0.4, 11.5, 0], [12.6, 11.2, 24]];
    const cols = ["#e9d3a6","#dec491","#eedbb2","#d6ba84"];
    for (let r = 0; r < rows.length; r++) {
      const [ry, rh, off] = rows[r];
      for (let c = -1; c <= tiles; c++) {
        const idx = ((c % tiles) + tiles) % tiles;
        ctx.fillStyle = cols[Math.floor(4 * hash01(19 * idx + 47 * r + 5)) & 3];
        ctx.fillRect(c * sw - off + 0.5, ry, sw - 1, rh);
      }
    }
    ctx.strokeStyle = "rgba(120, 86, 42, 0.22)"; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(0, 12.2); ctx.lineTo(w, 12.2);
    for (let r = 0; r < rows.length; r++) {
      const [ry, rh, off] = rows[r];
      for (let c = 0; c <= tiles + 1; c++) { const x = c * sw - off; ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); }
    }
    ctx.stroke();
    return (coastPaveCache = { cv, w, h });
  }

  function drawCoastPaving(ctx, groundY, scrollPx, viewW) {
    const t = getCoastPaveTile();
    const ox = ((scrollPx % t.w) + t.w) % t.w;
    for (let x = -ox; x < viewW; x += t.w) ctx.drawImage(t.cv, x, groundY - 7.8, t.w, t.h);
  }

  function paintCloudShape(c, ox, oy, type, nf, nd, olAlpha, lw) {
    if (type === 3) {
      c.fillStyle = nf; c.beginPath();
      c.ellipse(ox + 18, oy, 46, 4.6, -0.03, 0, Math.PI * 2);
      c.ellipse(ox + 48, oy - 2.2, 30, 3.4, 0.03, 0, Math.PI * 2);
      c.fill();
      return;
    }
    const sw = type === 2 ? 48 : type === 1 ? 36 : type === 4 ? 30 : 22;
    c.fillStyle = nd; c.beginPath();
    c.ellipse(ox + 18, oy + 6, sw, type === 2 ? 9 : 6.4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = nf; c.beginPath();
    if (type === 0) {
      c.arc(ox, oy, 10, 0, Math.PI * 2); c.arc(ox + 12, oy - 4.5, 14, 0, Math.PI * 2); c.arc(ox + 26, oy - 0.5, 9.5, 0, Math.PI * 2);
    } else if (type === 1) {
      c.arc(ox - 2, oy + 1.5, 12, 0, Math.PI * 2); c.arc(ox + 13, oy - 6.5, 18, 0, Math.PI * 2); c.arc(ox + 32, oy - 3, 15, 0, Math.PI * 2); c.arc(ox + 46, oy + 2, 10.5, 0, Math.PI * 2);
    } else if (type === 4) {
      c.arc(ox + 4, oy + 0.5, 12.5, 0, Math.PI * 2); c.arc(ox + 20, oy - 3.5, 15.5, 0, Math.PI * 2); c.arc(ox + 37, oy - 1, 12, 0, Math.PI * 2);
    } else {
      c.arc(ox - 8, oy + 2, 16, 0, Math.PI * 2); c.arc(ox + 12, oy - 8, 24, 0, Math.PI * 2); c.arc(ox + 36, oy - 5.5, 21, 0, Math.PI * 2); c.arc(ox + 58, oy + 0.5, 15, 0, Math.PI * 2);
    }
    c.fill();
    if (olAlpha > 0.05) {
      c.strokeStyle = "rgba(15, 28, 48, " + olAlpha.toFixed(2) + ")";
      c.lineWidth = lw; c.beginPath();
      if (type === 0) {
        c.arc(ox, oy, 10, 0.85 * Math.PI, 1.68 * Math.PI); c.arc(ox + 12, oy - 4.5, 14, 1.12 * Math.PI, 1.9 * Math.PI); c.arc(ox + 26, oy - 0.5, 9.5, 1.4 * Math.PI, 2.12 * Math.PI);
      } else if (type === 1) {
        c.arc(ox - 2, oy + 1.5, 12, 0.9 * Math.PI, 1.65 * Math.PI); c.arc(ox + 13, oy - 6.5, 18, 1.1 * Math.PI, 1.88 * Math.PI); c.arc(ox + 32, oy - 3, 15, 1.25 * Math.PI, 1.95 * Math.PI); c.arc(ox + 46, oy + 2, 10.5, 1.45 * Math.PI, 2.1 * Math.PI);
      } else if (type === 4) {
        c.arc(ox + 4, oy + 0.5, 12.5, 0.9 * Math.PI, 1.68 * Math.PI); c.arc(ox + 20, oy - 3.5, 15.5, 1.12 * Math.PI, 1.9 * Math.PI); c.arc(ox + 37, oy - 1, 12, 1.35 * Math.PI, 2.1 * Math.PI);
      } else {
        c.arc(ox - 8, oy + 2, 16, 0.9 * Math.PI, 1.65 * Math.PI); c.arc(ox + 12, oy - 8, 24, 1.1 * Math.PI, 1.88 * Math.PI); c.arc(ox + 36, oy - 5.5, 21, 1.22 * Math.PI, 1.92 * Math.PI); c.arc(ox + 58, oy + 0.5, 15, 1.45 * Math.PI, 2.1 * Math.PI);
      }
      c.stroke();
    }
  }

  function drawCloud(ctx, x, y, sc, type, rgbF, rgbD, alpha, olAlpha, viewW, slotKind) {
    const dim = CLOUD_DIMS[type] || CLOUD_DIMS[0];
    const w = dim[0], h = dim[1], ox = dim[2], oy = dim[3];
    if (x + (w - ox) * sc < -24 || x - ox * sc > viewW + 24) return;
    const f0 = Math.min(15, (rgbF[0] + 8) >> 4), f1 = Math.min(15, (rgbF[1] + 8) >> 4), f2 = Math.min(15, (rgbF[2] + 8) >> 4);
    const d0 = Math.min(15, (rgbD[0] + 8) >> 4), d1 = Math.min(15, (rgbD[1] + 8) >> 4), d2 = Math.min(15, (rgbD[2] + 8) >> 4);
    const olQ = olAlpha > 0.05 ? Math.max(1, Math.round(olAlpha * 6)) : 0;
    const olBand = olQ === 0 ? 0 : (olAlpha <= 0.20 ? 1 : 2);
    const slotKey = (slotKind || 0) + "|" + olBand + "|" + type;
    const colorKey = f0 + "," + f1 + "," + f2 + "|" + d0 + "," + d1 + "," + d2 + "|" + olQ;
    let sp = cloudSlots[slotKey];
    if (!sp) {
      const cs = Math.min(profile.isMobile ? 1.5 : 2, spriteScale);
      const cv = document.createElement("canvas");
      const pw = Math.max(1, Math.round(w * cs)), ph = Math.max(1, Math.round(h * cs));
      cv.width = pw; cv.height = ph;
      const c = cv.getContext("2d");
      c.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      sp = { cv, c, w, h, ox, oy, ck: "" };
      cloudSlots[slotKey] = sp;
    }
    if (sp.ck !== colorKey) {
      sp.ck = colorKey;
      sp.c.clearRect(0, 0, w + 1, h + 1);
      const nf = "rgb(" + Math.min(255, f0 << 4) + "," + Math.min(255, f1 << 4) + "," + Math.min(255, f2 << 4) + ")";
      const nd = "rgb(" + Math.min(255, d0 << 4) + "," + Math.min(255, d1 << 4) + "," + Math.min(255, d2 << 4) + ")";
      paintCloudShape(sp.c, ox, oy, type, nf, nd, olQ > 0 ? olQ / 6 : 0, 1.25);
    }
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sp.cv, x - ox * sc, y - oy * sc, w * sc, h * sc);
  }

  function drawSunGlow(ctx, isSunset, radius) {
    let cv = isSunset ? sunSetCv : sunDayCv;
    if (!cv) {
      cv = document.createElement("canvas");
      cv.width = 160; cv.height = 160;
      const c = cv.getContext("2d");
      const g = isSunset
        ? c.createRadialGradient(80, 80, 4.6, 80, 80, 80)
        : c.createRadialGradient(80, 80, 5.7, 80, 80, 80);
      if (isSunset) {
        g.addColorStop(0, "rgba(255, 222, 142, 0.94)");
        g.addColorStop(0.24, "rgba(251, 134, 72, 0.54)");
        g.addColorStop(0.56, "rgba(232, 68, 76, 0.22)");
        g.addColorStop(1, "rgba(225, 56, 68, 0)");
      } else {
        g.addColorStop(0, "rgba(255, 253, 232, 0.92)");
        g.addColorStop(0.22, "rgba(255, 238, 174, 0.5)");
        g.addColorStop(0.55, "rgba(255, 224, 146, 0.16)");
        g.addColorStop(1, "rgba(255, 218, 140, 0)");
      }
      c.fillStyle = g;
      c.fillRect(0, 0, 160, 160);
      if (isSunset) sunSetCv = cv; else sunDayCv = cv;
    }
    ctx.drawImage(cv, -radius, -radius, radius * 2, radius * 2);
  }

  // Zeit-budgetiertes Pre-Warming (max. 3,5 ms pro Slice auf Mobile)
  function warmSprites(isPlayingFn, extraBathers, forceRestart) {
    if (warmStarted && !forceRestart) return;
    warmStarted = true;
    const tasks = [];
    for (let t = 0; t < 4; t++) tasks.push(() => getTreeSprite(t));
    for (let i = 0; i < UMBRELLA_COLORS.length; i++) {
      const col = UMBRELLA_COLORS[i];
      tasks.push(() => getUmbrellaSprite(col));
    }
    tasks.push(
      () => getPoolPaveTile(),
      () => { if (!profile.isMobile) getCoastPaveTile(); },
      () => {
        const c = document.createElement("canvas").getContext("2d");
        drawSunGlow(c, false, 1);
        drawSunGlow(c, true, 1);
      }
    );

    const seenB = new Set();
    const addB = (arr) => {
      if (!arr) return;
      for (let i = 0; i < arr.length; i++) {
        const b = arr[i], p = b[5];
        if (p === 0 || p === 1 || p === 2) {
          const hi = ((b[7] | 0) % 3 + 3) % 3, si = ((b[8] | 0) % 2 + 2) % 2;
          const k = p + "|" + b[3] + "|" + b[4] + "|" + hi + "|" + si;
          if (!seenB.has(k)) {
            seenB.add(k);
            tasks.push(() => getBatherSprite(p, b[3], b[4], b[7], b[8]));
          }
          if (p === 0 && (b[3] === 1 || b[3] === 2)) {
            const k4 = "4|" + b[3] + "|" + b[4] + "|" + hi + "|" + si;
            if (!seenB.has(k4)) {
              seenB.add(k4);
              tasks.push(() => getBatherSprite(4, b[3], b[4], b[7], b[8]));
            }
          }
        }
      }
    };
    addB(POOL_BG_BATHERS);
    addB(POOL_FG_BATHERS);
    addB(extraBathers);

    const dummy = document.createElement("canvas").getContext("2d");
    const defF = [255, 255, 255], defD = [194, 220, 242];
    for (let t = 0; t < 5; t++) {
      tasks.push(() => drawCloud(dummy, 0, 0, 1, t, defF, defD, 0, 0, 100, 0));
      tasks.push(() => drawCloud(dummy, 0, 0, 1, t, defF, defD, 0, 0.16, 100, 0));
      tasks.push(() => drawCloud(dummy, 0, 0, 1, t, defF, defD, 0, 0.34, 100, 0));
    }

    let idx = 0;
    const budgetMs = profile.isMobile ? 3.5 : 6.0;
    const delayMs = profile.isMobile ? 28 : 16;
    const step = () => {
      if (idx >= tasks.length) return;
      if (document.hidden || (isPlayingFn && isPlayingFn())) {
        setTimeout(step, 450);
        return;
      }
      const t0 = performance.now();
      while (idx < tasks.length) {
        tasks[idx++]();
        if (performance.now() - t0 >= budgetMs) break;
      }
      if (idx < tasks.length) setTimeout(step, delayMs);
    };
    setTimeout(step, profile.isMobile ? 120 : 30);
  }

  function resetTiming() {
    _resetLoopTiming && _resetLoopTiming();
  }

  function consumeStepUp() {
    if (!_wantStepUp) return false;
    _wantStepUp = false;
    if (_pendingQuality === "up") _pendingQuality = null;
    return true;
  }

  function consumeQualityAction() {
    const a = _pendingQuality;
    _pendingQuality = null;
    if (a === "up") _wantStepUp = false;
    return a;
  }

  // --- Haupt-Loop mit echter Hz-Erkennung, 2:1-Cadence & Zero-Hitch-Drosselung ---
  function createLoop(hooks) {
    const dtRing = new Float64Array(7);
    const dtSort = new Float64Array(7);
    const hzRing = new Float64Array(HZ_RING_LEN);
    const hzSort = new Float64Array(HZ_RING_LEN);

    let lastRafTs = 0;
    let lastSimTs = 0;
    let simMs = 0;
    let dtIdx = 0, dtCnt = 0;
    let hzIdx = 0, hzCnt = 0, hzSamples = 0, hzReval = 0, hzLocked = false;
    let displayHz = 60, cadenceDiv = 1, cadencePhase = 0;
    let fpsSum = 0, workSum = 0, fpsCount = 0, stutterFrames = 0;
    let slowStreak = 0, fastStreak = 0, warmupFrames = 24;
    let pendingAction = null; // "soft" | "dpr-now" | null

    _resetLoopTiming = () => {
      lastRafTs = 0;
      lastSimTs = 0;
      dtIdx = 0; dtCnt = 0;
      cadencePhase = 0;
      fpsSum = 0; workSum = 0; fpsCount = 0; stutterFrames = 0;
      slowStreak = 0; fastStreak = 0;
      pendingAction = null;
      warmupFrames = Math.max(20, Math.round((cadenceDiv > 1 ? displayHz / cadenceDiv : displayHz) * 0.45));
    };

    function getMedianDt() {
      for (let i = 0; i < dtCnt; i++) {
        const v = dtRing[i];
        let j = i - 1;
        while (j >= 0 && dtSort[j] > v) { dtSort[j + 1] = dtSort[j]; j--; }
        dtSort[j + 1] = v;
      }
      return dtSort[dtCnt >> 1];
    }

    function estimateDisplayHz() {
      if (hzCnt < 12) return 0;
      for (let i = 0; i < hzCnt; i++) {
        const v = hzRing[i];
        let j = i - 1;
        while (j >= 0 && hzSort[j] > v) { hzSort[j + 1] = hzSort[j]; j--; }
        hzSort[j + 1] = v;
      }
      // 35.-Perzentil erkennt wahre Display-Hz auch bei einzelnen Drops zuverlässig
      const p35 = hzSort[Math.floor(hzCnt * 0.35)];
      if (p35 <= 0) return 0;
      const rawHz = 1 / p35;
      let best = Math.max(24, Math.min(240, Math.round(rawHz)));
      let bestErr = Infinity;
      for (let i = 0; i < KNOWN_HZ.length; i++) {
        const k = KNOWN_HZ[i];
        const err = Math.abs(rawHz - k) / k;
        if (err < 0.08 && err < bestErr) { bestErr = err; best = k; }
      }
      return best;
    }

    return function frame(ts) {
      requestAnimationFrame(frame);
      const now = ts || performance.now();

      if (document.hidden) {
        lastRafTs = 0;
        lastSimTs = 0;
        cadencePhase = 0;
        hooks.onTick(now, true);
        return;
      }

      // 1. Roh-Display-Hz kontinuierlich messen (unabhängig vom 2:1-Cadence-Lock)
      if (lastRafTs > 0) {
        const rafDt = (now - lastRafTs) / 1000;
        if (rafDt > 0.002 && rafDt < 0.06) {
          hzRing[hzIdx] = rafDt;
          hzIdx = (hzIdx + 1) % HZ_RING_LEN;
          if (hzCnt < HZ_RING_LEN) hzCnt += 1;
          hzSamples += 1;
          if ((!hzLocked && hzCnt >= 14 && (hzSamples % 6 === 0 || hzCnt === HZ_RING_LEN)) || (hzLocked && ++hzReval >= 90)) {
            hzReval = 0;
            const est = estimateDisplayHz();
            if (est > 0) {
              displayHz = est;
              liveDisplayHz = est;
              if (hzCnt >= HZ_RING_LEN) hzLocked = true;
              // Schutz: Fällt Display unter 105 Hz (z. B. LTPO / Stromsparmodus), 2:1-Lock sofort lösen
              if (cadenceDiv > 1 && displayHz < 105) {
                cadenceDiv = 1;
                liveCadenceDiv = 1;
                cadencePhase = 0;
                dtCnt = 0; dtIdx = 0;
              }
              liveTargetHz = cadenceDiv > 1 ? Math.round(displayHz / cadenceDiv) : displayHz;
            }
          }
        }
      }
      lastRafTs = now;

      // 2. 2:1-VSync-Cadence (z. B. 120 Hz -> konstante 60 FPS auf überlasteten Handys)
      if (cadenceDiv > 1) {
        cadencePhase = (cadencePhase + 1) % cadenceDiv;
        if (cadencePhase !== 0) {
          hooks.onTick(now, true);
          return;
        }
      }

      hooks.onTick(now, false);

      if (!lastSimTs) {
        lastSimTs = now;
        simMs = now;
        hooks.setClock(now);
        return;
      }

      const rawDt = (now - lastSimTs) / 1000;
      lastSimTs = now;
      if (rawDt <= 0) return;

      const clampedDt = Math.min(0.05, rawDt);
      const active = hooks.isPlayingActive();
      const targetHz = cadenceDiv > 1 ? (displayHz / cadenceDiv) : displayHz;
      const targetDt = 1 / targetHz;
      const targetMs = 1000 / targetHz;
      liveTargetHz = Math.round(targetHz);

      if (rawDt < 0.08) {
        dtRing[dtIdx] = clampedDt;
        dtIdx = (dtIdx + 1) % 7;
        if (dtCnt < 7) dtCnt += 1;
      }

      // 3. Hz-genaues VSync-Snapping gegen Scroll-Mikrozittern
      let dt = clampedDt;
      if (dtCnt >= 3) {
        const med = getMedianDt();
        if (Math.abs(med - targetDt) < targetDt * 0.045 && Math.abs(dt - targetDt) < targetDt * 0.12) {
          dt = targetDt;
        } else {
          for (let i = 0; i < VSYNC_RATES.length; i++) {
            const r = VSYNC_RATES[i];
            if (Math.abs(med - r[0]) < r[2] && Math.abs(dt - r[0]) < r[1]) { dt = r[0]; break; }
          }
        }
      }

      // 4. Vorgemerkte Sofort-Aktion vor Render-Zeitmessung ausführen
      if (pendingAction) {
        const act = pendingAction;
        pendingAction = null;
        hooks.stepDownQuality && hooks.stepDownQuality(act);
      }

      const workStart = performance.now();
      if (!hooks.isPaused()) {
        const stepDt = Math.min(dt * hooks.getSpeedMul(), 0.1);
        const steps = Math.max(1, Math.min(8, Math.ceil(stepDt / MAX_SUB_DT)));
        const subDt = stepDt / steps;
        for (let i = 0; i < steps; i++) hooks.stepPhysics(subDt);
        simMs += stepDt * 1000;
        hooks.stepVisuals && hooks.stepVisuals(stepDt);
      }
      hooks.setClock(simMs);
      hooks.render();
      const frameWorkMs = performance.now() - workStart;

      // 5. Hz-bewusste Leistungsüberwachung im aktiven Lauf
      if (active && rawDt < 0.08) {
        if (warmupFrames > 0) {
          warmupFrames -= 1;
        } else {
          fpsSum += clampedDt;
          workSum += frameWorkMs;
          fpsCount += 1;
          const stutterThresh = Math.max(targetDt * 1.32, targetDt + 0.004);
          if (clampedDt > stutterThresh) stutterFrames += 1;

          const win = Math.max(24, Math.min(90, Math.round(targetHz * 0.75)));
          if (fpsCount >= win) {
            const avgDt = fpsSum / fpsCount;
            const avgWork = workSum / fpsCount;
            const stutterRatio = stutterFrames / fpsCount;
            liveFps = Math.round(1 / (avgDt || targetDt));
            liveAvgWork = avgWork;
            liveStutterRatio = stutterRatio;
            hooks.setFps(liveFps);

            const workBudget = targetMs * 0.72;
            const isSlow = (avgDt > targetDt * 1.12) || (stutterRatio >= 0.14) || (avgWork > workBudget);
            const isSevere = (avgDt > targetDt * 1.32) || (stutterRatio >= 0.28) || (avgWork > targetMs * 0.95);

            if (isSlow) {
              fastStreak = 0;
              slowStreak += 1;
              if (slowStreak >= 2 || (isSevere && slowStreak >= 1)) {
                slowStreak = 0;
                warmupFrames = Math.max(18, Math.round(targetHz * 0.45));
                if (displayHz >= 110 && cadenceDiv === 1 && profile.isMobile) {
                  cadenceDiv = 2;
                  liveCadenceDiv = 2;
                  cadencePhase = 0;
                  dtCnt = 0; dtIdx = 0;
                  liveTargetHz = Math.round(displayHz / 2);
                } else if (!lowPower) {
                  pendingAction = "soft";
                } else if (isSevere) {
                  pendingAction = "dpr-now";
                } else {
                  _pendingQuality = "down";
                }
              }
            } else {
              if (avgDt < targetDt * 1.05 && stutterRatio <= 0.05) {
                slowStreak = Math.max(0, slowStreak - 1);
              }
              if (avgDt < targetDt * 1.04 && avgWork < targetMs * 0.52 && stutterRatio <= 0.03) {
                if (++fastStreak >= 4) {
                  fastStreak = 4;
                  _wantStepUp = true;
                  if (_pendingQuality !== "down") _pendingQuality = "up";
                }
              } else {
                fastStreak = 0;
              }
            }

            fpsSum = 0; workSum = 0; fpsCount = 0; stutterFrames = 0;
          }
        }
      } else if (!active) {
        fpsSum = 0; workSum = 0; fpsCount = 0; stutterFrames = 0;
        slowStreak = 0; fastStreak = 0; pendingAction = null;
        if (frameWorkMs > 0) liveAvgWork = liveAvgWork * 0.85 + frameWorkMs * 0.15;
      }
    };
  }

  Object.defineProperty(window, "HZPerf", {
    value: Object.freeze({
      DASH_6_5, DASH_4_4, DASH_NONE,
      POOL_TREES, POOL_BG_BATHERS, POOL_SWIMMERS, POOL_FG_BATHERS,
      getDeviceProfile, getDisplayHz, getStats,
      getInitialQuality, computeEffectiveDpr, setSpriteScale,
      clearGradCache, getCachedGrad,
      isLowPower, setLowPower,
      evictBiome, wasPoolEvicted,
      drawBaked, drawTree, drawUmbrella, drawBatherStatic,
      drawPoolPaving, drawCoastPaving, drawCloud, drawSunGlow,
      warmSprites, resetTiming, consumeStepUp, consumeQualityAction,
      createLoop
    }),
    writable: false,
    configurable: false
  });
})();
