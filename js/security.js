(() => {
  "use strict";

  window.addEventListener("unhandledrejection", (ev) => {
    const r = ev && ev.reason;
    const msg = String((r && (r.name || r.message)) || r || "");
    if (/AbortError|Failed to fetch|NetworkError|Load failed|timeout/i.test(msg)) ev.preventDefault();
  });

  const RESERVED_NAMES = new Set(["spieler","gast","guest","admin","administrator","mod","moderator","owner","staff","support","system","server","root","dev","developer","lpswim","horizon","bot","official","offiziell","team","chef"]);
  const BAD_EXACT = new Set(["hure","arsch","kacke","kot","hoden","sack","depp","idiot","opfer","loser","ass","dick","cock","shit","crap","sex","sexy","anal","milf","rape","isis","ss","ns","hh","kz","sa","88","18","kys"]);
  const BAD_NUM_SUB = ["1488","8814","hh88","ss88","ah18"];
  const BAD_SUBSTRINGS = ["hurensohn","hurens","hurre","nutte","fotze","fick","fck","wichser","wixxer","arschloch","arschl","missgeburt","bastard","spast","spasti","behindert","schwuchtel","kanake","neger","nigger","nigga","nazi","hitler","holocaust","siegheil","vergewaltig","paedophil","pedophil","kinderfick","penis","vagina","pimmel","schwanz","titten","porno","porn","blowjob","handjob","faggot","bitch","cunt","whore","slut","fuck","motherfuck","shithead","retard","suizid","selbstmord"];

  function normalizeText(raw) {
    return String(raw || "").toLowerCase()
      .replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/0/g, "o").replace(/1/g, "i").replace(/2/g, "z").replace(/3/g, "e")
      .replace(/4/g, "a").replace(/5/g, "s").replace(/6/g, "g").replace(/7/g, "t").replace(/8/g, "b")
      .replace(/[^a-z0-9]/g, "").replace(/(.)\1{2,}/g, "$1$1");
  }

  function cleanUsername(raw) {
    return String(raw || "").replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, "").replace(/\s+/g, " ").replace(/^[_ -]+|[_ -]+$/g, "").trim().slice(0, 14);
  }

  function validateUsername(raw) {
    const clean = cleanUsername(raw);
    if (clean.length < 2) return { ok: false, clean, reason: "Name muss mindestens 2 Zeichen haben." };
    if ((clean.match(/[a-zA-ZäöüÄÖÜß]/g) || []).length < 2) return { ok: false, clean, reason: "Name muss mindestens 2 Buchstaben enthalten." };
    if (/(.)\1{4,}/i.test(clean)) return { ok: false, clean, reason: "Bitte keine langen Zeichenwiederholungen verwenden." };
    if (/^gast_/i.test(clean)) return { ok: false, clean, reason: "Dieser Name ist geschützt – bitte wähle einen anderen." };

    const lower = clean.toLowerCase();
    const alnum = lower.replace(/[^a-z0-9]/g, "");
    for (let i = 0; i < BAD_NUM_SUB.length; i++) {
      if (alnum.includes(BAD_NUM_SUB[i])) return { ok: false, clean, reason: "Dieser Name ist nicht erlaubt – bitte bleib fair." };
    }

    const compact = normalizeText(clean);
    const single = compact.replace(/(.)\1+/g, "$1");
    const vu = compact.replace(/v/g, "u");
    const vuSingle = single.replace(/v/g, "u");

    if (RESERVED_NAMES.has(compact) || RESERVED_NAMES.has(single)) {
      return { ok: false, clean, reason: "Dieser Name ist geschützt – bitte wähle einen anderen." };
    }
    if (BAD_EXACT.has(alnum) || BAD_EXACT.has(compact) || BAD_EXACT.has(vu)) {
      return { ok: false, clean, reason: "Dieser Name verstößt gegen unsere Spielregeln." };
    }

    const words = lower.split(/[\s_-]+/).filter(Boolean);
    for (const w of words) {
      const wa = w.replace(/[^a-z0-9]/g, "");
      const wn = normalizeText(w);
      if (BAD_EXACT.has(wa) || BAD_EXACT.has(wn) || BAD_EXACT.has(wn.replace(/v/g, "u"))) {
        return { ok: false, clean, reason: "Dieser Name verstößt gegen unsere Spielregeln." };
      }
    }

    for (let i = 0; i < BAD_SUBSTRINGS.length; i++) {
      const bad = BAD_SUBSTRINGS[i];
      if (compact.includes(bad) || single.includes(bad) || vu.includes(bad) || vuSingle.includes(bad)) {
        return { ok: false, clean, reason: "Dieser Name ist nicht erlaubt – bitte bleib fair." };
      }
    }
    return { ok: true, clean, reason: "" };
  }

  function isDefaultOrInvalidName(raw) { return !validateUsername(raw).ok; }

  const rateMap = new Map();
  function checkRateLimit(action, minIntervalMs, maxPerMinute = 15) {
    const now = Date.now(), entry = rateMap.get(action) || { last: 0, hits: [] };
    entry.hits = entry.hits.filter((ts) => now - ts < 60000);
    if (now - entry.last < minIntervalMs) return { ok: false, waitSec: Math.max(1, Math.ceil((minIntervalMs - (now - entry.last)) / 1000)) };
    if (entry.hits.length >= maxPerMinute) return { ok: false, waitSec: 10 };
    entry.last = now; entry.hits.push(now); rateMap.set(action, entry);
    return { ok: true, waitSec: 0 };
  }

  let lastBoardRefreshMs = 0;
  function allowBoardRefresh(minGapMs = 15000) {
    const now = Date.now();
    if (now - lastBoardRefreshMs < minGapMs) return false;
    lastBoardRefreshMs = now;
    return true;
  }

  function safeHttpsUrl(url, fallback = "https://calendly.com/lp-swim") {
    try { const p = new URL(String(url || "").trim()); return p.protocol === "https:" ? p.href : fallback; } catch { return fallback; }
  }

  function safeVibrate(pattern) {
    if (document.hidden || !navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate(pattern); } catch {}
  }

  Object.defineProperty(window, "HZSecurity", {
    value: Object.freeze({ cleanUsername, validateUsername, isDefaultOrInvalidName, checkRateLimit, allowBoardRefresh, safeHttpsUrl, safeVibrate, MAX_LOCAL_RIVALS: 50 }),
    writable: false,
    configurable: false
  });
})();
