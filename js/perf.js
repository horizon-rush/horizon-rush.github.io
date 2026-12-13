(() => {
  "use strict";
  const MAX_PIXELS_DESKTOP = 2600000, MAX_PIXELS_MOBILE = 1600000, MAX_SUB_DT = 0.009;
  const DASH_6_5 = Object.freeze([6, 5]), DASH_4_4 = Object.freeze([4, 4]), DASH_NONE = Object.freeze([]);
  const POOL_TREES = [[18,67,.9,0],[36,68,.84,1],[52,79,.75,2],[68,78,.76,3],[90,65,.88,0],[108,76,.78,2],[136,78,.8,1],[165,67,.96,0],[186,77,.82,3],[204,78,.78,1],[226,64,.88,0],[242,76,.78,3],[278,63,.86,2],[310,67,.96,0],[334,78,.8,2],[368,77,.82,3],[394,65,.9,0],[418,75,.82,1],[452,78,.8,2],[490,66,.96,0],[514,76,.82,1],[532,77,.8,3],[564,76,.78,2],[596,65,.88,3],[625,68,.92,0],[650,78,.8,1],[672,77,.82,2],[704,79,.76,1],[732,64,.88,2],[756,68,.96,0],[778,78,.82,1],[795,65,.86,3],[822,78,.8,2],[846,77,.84,0],[872,62,.84,2],[894,78,.82,0],[912,76,.8,1],[948,77,.82,3],[972,64,.88,2],[995,67,.96,0],[1022,78,.8,1],[1046,77,.8,1],[1082,76,.78,2],[1104,64,.88,0],[1124,78,.82,3],[1165,67,.94,0],[1194,78,.8,2],[1222,68,.86,1],[1348,68,.94,0],[1375,77,.82,1],[1414,65,.88,2],[1458,76,.78,3],[1492,78,.8,1],[1525,68,.88,0],[1556,77,.8,2],[1582,77,.8,1],[1628,76,.8,2],[1658,66,.86,3],[1685,68,.86,1],[1712,77,.78,2]];
  const POOL_BG_BATHERS = [[56,70,.78,1,"#0284c7",0,.3,0,0],[74,75,.76,2,"#ec4899",2,1.1,2,1],[110,66,.8,1,"#ef4444",2,.9,1,2],[142,74,.76,1,"#22c55e",1,2,3,0],[188,68,.79,2,"#facc15",0,1.4,4,1],[222,74,.76,1,"#f97316",2,.7,0,3],[258,64,.81,1,"#0ea5e9",3,1.8,1,0],[302,73,.76,2,"#f43f5e",2,2.4,2,1],[334,65,.8,1,"#14b8a6",0,.5,0,2],[372,73,.76,1,"#dc2626",2,1.9,1,0],[418,68,.79,2,"#38bdf8",1,.8,4,1],[458,74,.76,1,"#facc15",3,2.5,0,2],[506,66,.8,2,"#ec4899",0,1.2,2,0],[546,74,.76,1,"#0284c7",2,2.8,1,3],[592,65,.8,1,"#22c55e",1,.9,0,1],[648,73,.76,2,"#f97316",2,3.1,3,0],[686,66,.8,1,"#ef4444",3,.4,1,2],[738,74,.76,1,"#3b82f6",2,1.4,0,1],[786,65,.8,2,"#a855f7",0,2.1,2,0],[826,73,.76,1,"#22c55e",2,.6,1,3],[876,68,.79,1,"#f97316",1,1.7,0,1],[918,74,.76,2,"#ef4444",2,2.2,4,0],[966,64,.81,1,"#0284c7",3,.5,3,2],[1018,74,.76,1,"#14b8a6",2,1.7,1,0],[1068,66,.8,2,"#f472b6",0,2.3,2,1],[1118,73,.76,1,"#ef4444",2,.9,0,2],[1172,65,.8,1,"#f97316",3,2.9,1,0],[1214,74,.76,2,"#38bdf8",2,.4,4,1],[1368,66,.8,1,"#14b8a6",1,1.9,1,3],[1406,74,.76,2,"#ec4899",2,.3,2,0],[1458,68,.79,1,"#ef4444",0,2.6,0,1],[1508,73,.76,1,"#0ea5e9",2,1.1,2,2],[1558,66,.8,2,"#facc15",1,1.7,4,0],[1614,72,.77,1,"#22c55e",2,2.3,1,1],[1662,67,.79,1,"#f97316",0,.8,0,2]];
  const POOL_SWIMMERS = [[58,25,4,"#0284c7",.2,1,0],[72,17,0,"#ef4444",.4,1,1],[98,13,2,"#facc15",1.3,1,2],[126,12,0,"#38bdf8",1.9,-1,0],[152,25,4,"#ef4444",1.5,1,2],[172,17,0,"#facc15",3.1,1,1],[204,12,0,"#4ade80",.8,-1,0],[232,17,0,"#f472b6",2.4,1,2],[252,12,0,"#38bdf8",1.1,-1,1],[266,25,4,"#22c55e",2.8,1,0],[348,25,4,"#facc15",.4,1,1],[358,15,1,"#38bdf8",.5,1,0],[438,12,2,"#facc15",1.2,1,2],[456,17,1,"#ef4444",2.1,-1,1],[474,13,2,"#22c55e",.9,1,0],[492,16,1,"#f97316",3,1,2],[510,12,2,"#ec4899",1.7,1,1],[522,25,4,"#ef4444",1.8,1,0],[584,15,1,"#0ea5e9",2.5,-1,2],[608,25,4,"#14b8a6",2.9,1,1],[1032,25,4,"#0284c7",1.1,1,1],[1044,14,1,"#38bdf8",.6,1,0],[1126,13,3,"#f97316",1.4,1,2],[1150,17,1,"#facc15",2.3,-1,1],[1172,12,2,"#f472b6",.9,1,0],[1204,14,3,"#4ade80",1.9,1,2],[1228,16,1,"#ef4444",2.8,1,1],[1246,25,4,"#f43f5e",2.4,1,0],[1382,14,1,"#facc15",.7,1,0],[1428,13,2,"#ef4444",1.6,1,1],[1448,16,1,"#38bdf8",2.2,-1,2],[1462,14,1,"#22c55e",.4,1,0],[1522,13,2,"#a855f7",1.8,1,1],[1546,15,1,"#f97316",2.7,1,0],[1564,13,2,"#14b8a6",1.1,1,2]];
  const POOL_FG_BATHERS = [[122,42,.9,1,"#0284c7",2,.4,0,1],[146,40,.9,2,"#f43f5e",1,1.1,4,0],[208,42,.9,1,"#22c55e",0,2.2,1,2],[258,39,.91,2,"#facc15",2,.8,2,0],[324,34,.93,1,"#ef4444",1,1.6,3,1],[412,42,.9,2,"#38bdf8",2,.5,4,1],[472,42,.9,1,"#f97316",0,2.1,2,2],[574,42,.9,1,"#0284c7",1,1.4,0,0],[628,24,.97,1,"#f97316",0,.8,0,0],[712,24,.97,2,"#ec4899",0,1.2,1,2],[742,38,.91,1,"#0ea5e9",2,1.7,3,1],[920,32,.94,2,"#38bdf8",1,2.5,2,1],[996,24,.97,1,"#dc2626",0,2.6,1,0],[1088,42,.9,2,"#a855f7",2,.9,4,1],[1140,42,.9,1,"#22c55e",0,.7,0,0],[1222,41,.9,1,"#f97316",2,1.8,1,3],[1352,26,.96,1,"#0284c7",0,1.9,3,1],[1446,42,.9,2,"#f472b6",1,.6,2,0],[1518,41,.9,1,"#facc15",2,2,0,1],[1642,38,.91,2,"#f43f5e",1,.5,1,0]];
  const UMBRELLA_COLORS = ["#f97316","#14b8a6","#ef4444","#38bdf8","#facc15","#ec4899","#0284c7","#0ea5e9"];
  const BATHER_SKIN = ["#f8d5b8","#dfa87e"], BATHER_HAIR = ["#4a2e1b","#1e293b","#d97706"];
  let spriteScale = 2, lowPower = false, poolPaveCache = null, coastPaveCache = null, warmStarted = false;
  const treeCache = Object.create(null), umbrellaCache = Object.create(null), batherCache = new Map(), gradCache = new Map(), bakedCache = new Map();
  function hash01(seed) { const v = 43758.5453123 * Math.sin(127.1 * seed + 311.7); return v - Math.floor(v); }
  const PERF_KEY = "horizon_perf_v4";
  function getInitialQuality(isMobile) {
    const maxCap = isMobile ? 1.85 : 2.0;
    try { window.localStorage.removeItem("horizon_perf_v1"); window.localStorage.removeItem("horizon_perf_v2"); window.localStorage.removeItem("horizon_perf_v3"); } catch (e) {}
    if (isMobile) return { p: 1.85, g: false, lp: false };
    try {
      const raw = window.localStorage.getItem(PERF_KEY);
      if (raw) {
        const q = JSON.parse(raw);
        if (q && typeof q.p === "number" && q.p >= 0.85 && q.p <= maxCap) {
          return { p: q.p, g: Boolean(q.g && !isMobile), lp: Boolean(q.lp) };
        }
      }
    } catch (e) {}
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 0;
    if (cores <= 2 || (mem > 0 && mem <= 2)) {
      return { p: 1.25, g: false, lp: false };
    }
    return { p: 2.0, g: true, lp: false };
  }
  function saveQuality(p, g, lp) {
    try {
      window.localStorage.setItem(PERF_KEY, JSON.stringify({
        p: Math.max(0.85, Math.min(2.0, Number(p) || 1.25)),
        g: Boolean(g),
        lp: Boolean(lp)
      }));
    } catch (e) {}
  }
  function computeEffectiveDpr(cssW, cssH, isMobile, currentCap) {
    const nativeDpr = Math.max(1, window.devicePixelRatio || 1);
    const maxCap = isMobile ? Math.min(1.85, currentCap) : Math.min(2.0, currentCap);
    const minFloor = Math.max(0.85, Math.min(1.0, currentCap));
    let target = Math.min(nativeDpr, maxCap);
    const maxPx = isMobile ? MAX_PIXELS_MOBILE : (lowPower ? 1500000 : MAX_PIXELS_DESKTOP);
    if (cssW > 0 && cssH > 0 && cssW * cssH * target * target > maxPx) target = Math.max(minFloor, Math.sqrt(maxPx / (cssW * cssH)));
    return Math.max(minFloor, target);
  }
  function clearCaches() {
    for (const k in treeCache) delete treeCache[k];
    for (const k in umbrellaCache) delete umbrellaCache[k];
    batherCache.clear(); gradCache.clear(); bakedCache.clear();
    poolPaveCache = null; coastPaveCache = null; warmStarted = false;
  }
  function setSpriteScale(scale) { const next = Math.max(2, Math.min(3, Math.ceil(scale || 2))); if (next !== spriteScale) { spriteScale = next; clearCaches(); } }
  function clearGradCache() { gradCache.clear(); }
  function getCachedGrad(key, factory) { let g = gradCache.get(key); if (!g) { if (gradCache.size > 64) gradCache.clear(); g = factory(); gradCache.set(key, g); } return g; }
  function isLowPower() { return lowPower; }
  function setLowPower(v) { lowPower = Boolean(v); }
  function drawBaked(ctx, key, x, y, w, h, ox, oy, viewW, drawFn) {
    if (x + w - ox < -30 || x - ox > viewW + 30) return;
    let sp = bakedCache.get(key);
    if (!sp) {
      if (bakedCache.size > 64) bakedCache.clear();
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * spriteScale));
      cv.height = Math.max(1, Math.round(h * spriteScale));
      const bctx = cv.getContext("2d");
      bctx.scale(spriteScale, spriteScale);
      drawFn(bctx, ox, oy);
      sp = { cv, w, h, ox, oy };
      bakedCache.set(key, sp);
    }
    ctx.drawImage(sp.cv, x - sp.ox, y - sp.oy, sp.w, sp.h);
  }
  function getTreeSprite(type) {
    const key = type | 0; if (treeCache[key]) return treeCache[key];
    const w = 64, h = 56, ox = 32, oy = 48, cv = document.createElement("canvas");
    cv.width = Math.round(w * spriteScale); cv.height = Math.round(h * spriteScale);
    const ctx = cv.getContext("2d"); ctx.scale(spriteScale, spriteScale);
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
  function drawTree(ctx, x, y, scale, type, viewW) { if (x < -50 || x > viewW + 50) return; const sp = getTreeSprite(type); ctx.drawImage(sp.cv, x - sp.ox * scale, y - sp.oy * scale, sp.w * scale, sp.h * scale); }
  function getUmbrellaSprite(color) {
    if (umbrellaCache[color]) return umbrellaCache[color];
    const w = 40, h = 50, ox = 20, oy = 44, cv = document.createElement("canvas");
    cv.width = Math.round(w * spriteScale); cv.height = Math.round(h * spriteScale);
    const ctx = cv.getContext("2d"); ctx.scale(spriteScale, spriteScale);
    ctx.fillStyle = "rgba(15, 23, 42, 0.18)"; ctx.beginPath(); ctx.ellipse(ox, oy + 1, 11, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy - 30); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ox, oy - 26, 16, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.52)"; ctx.beginPath(); ctx.moveTo(ox, oy - 42); ctx.lineTo(ox - 5, oy - 26); ctx.lineTo(ox + 5, oy - 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.54)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy - 26, 16, Math.PI, 0); ctx.closePath(); ctx.stroke();
    return (umbrellaCache[color] = { cv, w, h, ox, oy });
  }
  function drawUmbrella(ctx, x, y, color, scale, viewW) { if (x < -30 || x > viewW + 30) return; const sp = getUmbrellaSprite(color); ctx.drawImage(sp.cv, x - sp.ox * scale, y - sp.oy * scale, sp.w * scale, sp.h * scale); }
  function getBatherSprite(pose, gender, color, hairIdx, skinIdx) {
    const hi = ((hairIdx | 0) % 3 + 3) % 3, si = ((skinIdx | 0) % 2 + 2) % 2;
    const key = pose + "|" + gender + "|" + color + "|" + hi + "|" + si;
    let sp = batherCache.get(key);
    if (sp) return sp;
    if (batherCache.size > 140) batherCache.clear();
    const isLying = pose === 2, w = isLying ? 34 : 22, h = isLying ? 18 : 24, ox = isLying ? 16 : 9, oy = isLying ? 13 : 20;
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * spriteScale); cv.height = Math.round(h * spriteScale);
    const ctx = cv.getContext("2d"); ctx.scale(spriteScale, spriteScale);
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
    sp = { cv, w, h, ox, oy }; batherCache.set(key, sp); return sp;
  }
  function drawBatherStatic(ctx, x, y, scale, gender, color, pose, hairIdx, skinIdx, viewW) {
    if (x < -34 || x > viewW + 34) return;
    const sp = getBatherSprite(pose, gender, color, hairIdx, skinIdx);
    ctx.drawImage(sp.cv, x - sp.ox * scale, y - sp.oy * scale, sp.w * scale, sp.h * scale);
  }
  function getPoolPaveTile() {
    if (poolPaveCache) return poolPaveCache;
    const sw = 44, tiles = 8, w = sw * tiles, h = 32, cv = document.createElement("canvas");
    cv.width = Math.round(w * spriteScale); cv.height = Math.round(h * spriteScale);
    const ctx = cv.getContext("2d"); ctx.scale(spriteScale, spriteScale);
    const rows = [[0.6, 10.2, 0], [11.6, 10.2, 22], [22.6, 7.4, 11]], cols = ["#d6cab6","#d0c3ae","#dad0be","#cbc0ab"];
    for (let r = 0; r < rows.length; r++) { const [ry, rh, off] = rows[r]; for (let c = -1; c <= tiles; c++) { const idx = ((c % tiles) + tiles) % tiles; ctx.fillStyle = cols[Math.floor(4 * hash01(19 * idx + 53 * r + 7)) & 3]; ctx.fillRect(c * sw - off + 0.5, ry, sw - 1, rh); } }
    ctx.strokeStyle = "rgba(115, 102, 84, 0.17)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 11.1); ctx.lineTo(w, 11.1); ctx.moveTo(0, 22.1); ctx.lineTo(w, 22.1);
    for (let r = 0; r < rows.length; r++) { const [ry, rh, off] = rows[r]; for (let c = 0; c <= tiles + 1; c++) { const x = c * sw - off; ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); } } ctx.stroke();
    ctx.fillStyle = "rgba(255, 252, 245, 0.28)"; ctx.fillRect(0, 0.6, w, 1); ctx.fillRect(0, 11.6, w, 1); ctx.fillRect(0, 22.6, w, 1);
    return (poolPaveCache = { cv, w, h });
  }
  function drawPoolPaving(ctx, roadTopY, scrollPx, viewW) { const t = getPoolPaveTile(), ox = ((scrollPx % t.w) + t.w) % t.w; for (let x = -ox; x < viewW; x += t.w) ctx.drawImage(t.cv, x, roadTopY + 5, t.w, t.h); }
  function getCoastPaveTile() {
    if (coastPaveCache) return coastPaveCache;
    const sw = 48, tiles = 8, w = sw * tiles, h = 24, cv = document.createElement("canvas");
    cv.width = Math.round(w * spriteScale); cv.height = Math.round(h * spriteScale);
    const ctx = cv.getContext("2d"); ctx.scale(spriteScale, spriteScale);
    const rows = [[0.4, 11.5, 0], [12.6, 11.2, 24]], cols = ["#e9d3a6","#dec491","#eedbb2","#d6ba84"];
    for (let r = 0; r < rows.length; r++) { const [ry, rh, off] = rows[r]; for (let c = -1; c <= tiles; c++) { const idx = ((c % tiles) + tiles) % tiles; ctx.fillStyle = cols[Math.floor(4 * hash01(19 * idx + 47 * r + 5)) & 3]; ctx.fillRect(c * sw - off + 0.5, ry, sw - 1, rh); } }
    ctx.strokeStyle = "rgba(120, 86, 42, 0.22)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 12.2); ctx.lineTo(w, 12.2);
    for (let r = 0; r < rows.length; r++) { const [ry, rh, off] = rows[r]; for (let c = 0; c <= tiles + 1; c++) { const x = c * sw - off; ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); } } ctx.stroke();
    return (coastPaveCache = { cv, w, h });
  }
  function drawCoastPaving(ctx, groundY, scrollPx, viewW) { const t = getCoastPaveTile(), ox = ((scrollPx % t.w) + t.w) % t.w; for (let x = -ox; x < viewW; x += t.w) ctx.drawImage(t.cv, x, groundY - 7.8, t.w, t.h); }
  function warmSprites(isPlayingFn) {
    if (warmStarted) return;
    warmStarted = true;
    const tasks = [];
    for (let t = 0; t < 4; t++) tasks.push(() => getTreeSprite(t));
    for (let i = 0; i < UMBRELLA_COLORS.length; i++) { const col = UMBRELLA_COLORS[i]; tasks.push(() => getUmbrellaSprite(col)); }
    tasks.push(() => getPoolPaveTile(), () => getCoastPaveTile());
    for (let i = 0; i < POOL_BG_BATHERS.length; i++) {
      const b = POOL_BG_BATHERS[i];
      if (b[5] === 1 || b[5] === 2) tasks.push(() => getBatherSprite(b[5], b[3], b[4], b[7], b[8]));
    }
    for (let i = 0; i < POOL_FG_BATHERS.length; i++) {
      const b = POOL_FG_BATHERS[i];
      if (b[5] === 1 || b[5] === 2) tasks.push(() => getBatherSprite(b[5], b[3], b[4], b[7], b[8]));
    }
    let idx = 0;
    const step = () => {
      if (idx >= tasks.length) return;
      if (isPlayingFn && isPlayingFn()) { setTimeout(step, 500); return; }
      const end = Math.min(tasks.length, idx + 5);
      for (; idx < end; idx++) tasks[idx]();
      if (idx < tasks.length) setTimeout(step, 25);
    };
    setTimeout(step, 60);
  }
  const VSYNC_RATES = [
    [1 / 60,  0.0018, 0.00060],
    [1 / 120, 0.0009, 0.00035],
    [1 / 90,  0.0012, 0.00040],
    [1 / 75,  0.0011, 0.00045],
    [1 / 100, 0.0009, 0.00035],
    [1 / 144, 0.0007, 0.00028],
    [1 / 165, 0.0006, 0.00022],
    [1 / 240, 0.0004, 0.00016]
  ];
  let _resetLoopTiming = null, _wantStepUp = false;
  function resetTiming() { _resetLoopTiming && _resetLoopTiming(); }
  function consumeStepUp() { if (!_wantStepUp) return false; _wantStepUp = false; return true; }
  function createLoop(hooks) {
    const dtRing = new Float64Array(7), dtSort = new Float64Array(7);
    let lastTs = 0, simMs = 0, dtIdx = 0, dtCnt = 0, fpsSum = 0, workSum = 0, fpsCount = 0, slowStreak = 0, fastStreak = 0, totalActiveFrames = 0, pendingStepDown = false, warmupFrames = 0;
    _resetLoopTiming = () => {
      lastTs = 0; dtIdx = 0; dtCnt = 0; fpsSum = 0; workSum = 0; fpsCount = 0; slowStreak = 0; fastStreak = 0; pendingStepDown = false; warmupFrames = 45;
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
    return function frame(ts) {
      requestAnimationFrame(frame);
      const now = ts || performance.now(); hooks.onTick(now);
      if (document.hidden) { lastTs = 0; return; }
      if (!lastTs) { lastTs = now; simMs = now; hooks.setClock(now); return; }
      const rawDt = (now - lastTs) / 1000; lastTs = now; if (rawDt <= 0) return;
      const clampedDt = Math.min(0.05, rawDt);
      const active = hooks.isPlayingActive();
      if (rawDt < 0.08) {
        dtRing[dtIdx] = clampedDt;
        dtIdx = (dtIdx + 1) % 7;
        if (dtCnt < 7) dtCnt += 1;
      }
      let dt = clampedDt;
      if (dtCnt >= 3) {
        const med = getMedianDt();
        for (let i = 0; i < VSYNC_RATES.length; i++) {
          const r = VSYNC_RATES[i];
          if (Math.abs(med - r[0]) < r[2] && Math.abs(dt - r[0]) < r[1]) { dt = r[0]; break; }
        }
      }
      if (pendingStepDown) {
        pendingStepDown = false;
        hooks.stepDownQuality();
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
      if (active && rawDt < 0.08) {
        if (warmupFrames > 0) {
          warmupFrames -= 1;
        } else {
          fpsSum += clampedDt; workSum += (performance.now() - workStart); fpsCount += 1; totalActiveFrames += 1;
          const win = totalActiveFrames < 150 ? 35 : 45;
          if (fpsCount >= win) {
            const avgDt = fpsSum / fpsCount, avgWork = workSum / fpsCount;
            hooks.setFps(Math.round(1 / (avgDt || 0.016)));
            if ((avgDt > 0.0205 && avgWork > 3.8) || (avgDt > 0.026 && avgWork > 2.2) || avgWork > 12.0) {
              fastStreak = 0;
              if (++slowStreak >= 2) { slowStreak = 0; pendingStepDown = true; }
            } else {
              slowStreak = 0;
              if (avgDt < 0.0175 && avgWork < 5.5) {
                if (++fastStreak >= 3) { fastStreak = 3; _wantStepUp = true; }
              } else { fastStreak = 0; }
            }
            fpsSum = 0; workSum = 0; fpsCount = 0;
          }
        }
      } else if (!active) {
        fpsSum = 0; workSum = 0; fpsCount = 0; slowStreak = 0; fastStreak = 0; pendingStepDown = false;
      }
    };
  }
  Object.defineProperty(window, "HZPerf", {
    value: Object.freeze({ DASH_6_5, DASH_4_4, DASH_NONE, POOL_TREES, POOL_BG_BATHERS, POOL_SWIMMERS, POOL_FG_BATHERS, getInitialQuality, saveQuality, computeEffectiveDpr, setSpriteScale, clearCaches, clearGradCache, getCachedGrad, isLowPower, setLowPower, drawBaked, drawTree, drawUmbrella, drawBatherStatic, drawPoolPaving, drawCoastPaving, warmSprites, resetTiming, consumeStepUp, createLoop }),
    writable: false, configurable: false
  });
})();
