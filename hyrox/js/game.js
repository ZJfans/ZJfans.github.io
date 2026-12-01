(() => {
  "use strict";

  const LW = 960;
  const LH = 540;
  const INK = "#1c140f";
  const BEST_KEY = "rural-hyrox-best-ms";
  const AUDIO_KEY = "rural-hyrox-audio";
  const PPM = 7.1;
  const PLAYER_X = 248;
  const ROAD_Y = 462;

  const TUNE = {
    runSpeed: 37.5,
    stumbleSpeed: 13,
    stumbleTime: 0.62,
    jumpV: 860,
    gravity: 2850,
    hoeCycle: 1.42,
    hoeSweet: 0.93,
    hoeNeed: 10,
    hoeLock: 0.32,
    carryGoal: 100,
    carrySpill: 32,
    rollerNeed: 16,
    rollerBeat: 0.8,
    rollerWindow: 0.16,
    rollerPerfect: 0.07,
    plowRows: 4,
    plowRowLen: 4.6,
    plowSteer: 420,
  };

  const COURSE = [
    {
      type: "run",
      kind: "road",
      short: "跑",
      name: "第一公里",
      kicker: "乡路",
      blurb: "顺着田埂跑完 1 公里。水坑、鸡和推车跳过去，横枝要蹲。",
      tip: "空格 / ↑ / W 跳，↓ / S 蹲。撞上只会慢一慢。",
      coach: "",
    },
    {
      type: "hoe",
      kind: "farm",
      short: "锄",
      name: "抡镐把",
      kicker: "农活",
      blurb: "锄头砸进金圈再挥。准头比蛮力值钱，十块土开完就走。",
      tip: "金圈最亮的时候按空格，或按「挥锄」。",
      coach: "亮了再挥",
    },
    {
      type: "run",
      kind: "road",
      short: "跑",
      name: "第二公里",
      kicker: "乡路",
      blurb: "再跑 1 公里。鸡会让路，但你得先从它头顶过去。",
      tip: "节奏放稳。蹲着的时候按跳，会先站起来。",
      coach: "",
    },
    {
      type: "carry",
      kind: "farm",
      short: "担",
      name: "挑大粪",
      kicker: "农活",
      blurb: "扁担上肩，把一担农肥稳稳送到田头。哪边沉，就往另一边压。",
      tip: "← → 或 A / D。水平泡停在绿区，人才走得动。",
      coach: "沉哪边，压另一边",
    },
    {
      type: "run",
      kind: "road",
      short: "跑",
      name: "第三公里",
      kicker: "乡路",
      blurb: "第三公里。手推车别用肩膀去会。",
      tip: "看地上的影子，提前半步起跳最省事。",
      coach: "",
    },
    {
      type: "roller",
      kind: "farm",
      short: "磙",
      name: "推碾子",
      kicker: "农活",
      blurb: "石磙很沉。珠子滑进金圈时，按亮着的那一侧，把磙子推进田里。",
      tip: "左推 A / ←，右推 D / →。推早了推晚了都不算。",
      coach: "进圈再发力",
    },
    {
      type: "run",
      kind: "road",
      short: "跑",
      name: "第四公里",
      kicker: "乡路",
      blurb: "最后一公里，晒谷场在路尽头。",
      tip: "还是那两下：低的跳，高的蹲。",
      coach: "",
    },
    {
      type: "plow",
      kind: "farm",
      short: "犁",
      name: "耕地",
      kicker: "农活",
      blurb: "扶好犁，犁尖贴着浅色垄沟走完四垄。偏了就慢，正了就快。",
      tip: "← → 跟着前面的弯走，不用数节拍。",
      coach: "眼睛看着垄",
    },
  ];

  const RUN_PATTERNS = [
    ["puddle", "chicken", "puddle", "branch", "cart", "chicken", "puddle", "branch"],
    ["chicken", "puddle", "cart", "branch", "puddle", "chicken", "branch", "cart"],
    ["puddle", "cart", "chicken", "branch", "puddle", "branch", "chicken", "cart"],
    ["cart", "puddle", "chicken", "branch", "puddle", "cart", "branch", "chicken"],
  ];

  const OB_LABEL = {
    puddle: "水坑 · 跳",
    chicken: "鸡 · 跳",
    cart: "推车 · 跳",
    branch: "横枝 · 蹲",
  };

  const CAST = {
    you: {
      shirt: "#f7f4ee", inner: "#242424", pants: "#2a3036", shoe: "#ff4d2e",
      hair: "#1a120c", skin: "#f0b07e", sunglasses: true, beard: true, bib: "01",
    },
    black: {
      shirt: "#1c1c1c", inner: "#111", pants: "#151515", shoe: "#f4f4f4",
      hair: "#111", skin: "#e0a070", sunglasses: true,
    },
    blue: {
      shirt: "#2f6fe0", inner: "#1d4eab", pants: "#243044", shoe: "#ffd23a",
      hair: "#3a2415", skin: "#f2b48a", cap: "#ffcf33",
    },
    green: {
      shirt: "#1f8a4c", inner: "#14663a", pants: "#173024", shoe: "#f7f7f7",
      hair: "#1c140f", skin: "#e8a878", jersey: "村",
    },
    coach: {
      shirt: "#3d5a80", inner: "#2e4666", pants: "#6d4c32", shoe: "#c4956a",
      hair: "#8a8178", skin: "#e2b08a", hat: "straw", elder: true,
    },
  };

  const canvas = document.getElementById("view");
  const ctx = canvas.getContext("2d");
  const DEBUG = new URLSearchParams(location.search).has("debug");
  const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const keyDown = new Set();
  const pointer = { left: false, right: false, down: false, action: false };
  const edgeQueue = [];

  const G = {
    mode: "title",
    segment: 0,
    elapsed: 0,
    segmentMs: 0,
    splits: [],
    decor: 0,
    titlePhase: 0,
    shake: 0,
    flash: 0,
    particles: [],
    floaters: [],
    run: null,
    hoe: null,
    carry: null,
    roller: null,
    plow: null,
    audio: true,
    scale: 1,
    bot: false,
    readyAge: 0,
    lock: false,
    isRecord: false,
    prevBest: null,
    bubble: "",
    rngState: 1,
  };

  const scenery = buildScenery();

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildScenery() {
    const rnd = mulberry32(20261201);
    const village = [];
    const kinds = ["tree", "house", "bamboo", "tree", "house", "scarecrow"];
    for (let i = 0; i < 12; i++) {
      village.push({
        x: i * 230 + rnd() * 30,
        kind: kinds[i % kinds.length],
        s: 0.82 + rnd() * 0.35,
        wall: rnd() > 0.5 ? "#f6e3c6" : "#f3d7ae",
        roof: rnd() > 0.45 ? "#c44932" : "#8d4038",
      });
    }
    const pebbles = [];
    for (let i = 0; i < 28; i++) {
      pebbles.push({
        x: rnd() * 980,
        y: 478 + rnd() * 48,
        w: 2 + rnd() * 5,
        h: 1.2 + rnd() * 2,
      });
    }
    const tufts = [];
    for (let i = 0; i < 18; i++) {
      tufts.push({ x: i * 64 + rnd() * 16, h: 10 + rnd() * 12 });
    }
    const clouds = [
      { x: 80, y: 58, s: 1 },
      { x: 320, y: 86, s: 0.75 },
      { x: 560, y: 48, s: 1.15 },
      { x: 820, y: 92, s: 0.7 },
    ];
    return { village, pebbles, tufts, clouds, period: 2760 };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(c) {
    const n = c.replace("#", "");
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    const pa = hex(a);
    const pb = hex(b);
    const tt = clamp(t, 0, 1);
    const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * tt));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  function fmt(ms) {
    const t = Math.max(0, Math.round(ms));
    const m = Math.floor(t / 60000);
    const s = Math.floor(t / 1000) % 60;
    const d = Math.floor(t / 100) % 10;
    return `${m}:${String(s).padStart(2, "0")}.${d}`;
  }
  function wrap(x, scroll, period) {
    let v = (x - scroll) % period;
    if (v < 0) v += period;
    return v;
  }
  function raceT() {
    if (G.mode === "finish") return 1;
    if (G.mode === "title" || G.mode === "help") return 0.12;
    return G.segment / (COURSE.length - 1);
  }
  function courseNow() { return COURSE[G.segment] || COURSE[0]; }

  function loadBest() {
    try {
      const n = Number(localStorage.getItem(BEST_KEY));
      return Number.isFinite(n) && n > 0 ? n : null;
    } catch (e) {
      return null;
    }
  }
  function saveBest(ms) {
    try { localStorage.setItem(BEST_KEY, String(Math.round(ms))); } catch (e) { /* ignore */ }
  }
  function loadAudio() {
    try {
      const v = localStorage.getItem(AUDIO_KEY);
      return v == null ? true : v !== "0";
    } catch (e) {
      return true;
    }
  }
  function saveAudio() {
    try { localStorage.setItem(AUDIO_KEY, G.audio ? "1" : "0"); } catch (e) { /* ignore */ }
  }

  let actx = null;
  function audioCtx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, slide) {
    if (!G.audio) return;
    const a = audioCtx();
    if (!a) return;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (!G.audio) return;
    const a = audioCtx();
    if (!a) return;
    const n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, n, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource();
    src.buffer = buf;
    const filter = a.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq || 800;
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(filter).connect(g).connect(a.destination);
    src.start();
  }
  function sfx(kind) {
    if (kind === "jump") tone(520, 0.09, "sine", 0.045, 780);
    else if (kind === "land") noise(0.06, 0.03, 240);
    else if (kind === "hit") { tone(140, 0.12, "triangle", 0.05, 70); noise(0.1, 0.04, 400); }
    else if (kind === "hoe") { noise(0.09, 0.05, 500); tone(220, 0.08, "square", 0.03, 140); }
    else if (kind === "good") { tone(660, 0.07, "sine", 0.04); tone(880, 0.1, "sine", 0.035); }
    else if (kind === "miss") tone(180, 0.08, "sine", 0.03, 120);
    else if (kind === "spill") noise(0.14, 0.05, 320);
    else if (kind === "push") tone(180, 0.07, "triangle", 0.05, 90);
    else if (kind === "go") tone(523, 0.07, "sine", 0.04);
    else if (kind === "ui") tone(440, 0.05, "sine", 0.03);
    else if (kind === "finish") {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, "sine", 0.045), i * 90));
    }
  }
  function buzz(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  function keyToAction(key) {
    const k = key.length === 1 ? key.toLowerCase() : key;
    if (k === "arrowleft" || k === "a") return "left";
    if (k === "arrowright" || k === "d") return "right";
    if (k === "arrowdown" || k === "s") return "down";
    if (k === "arrowup" || k === "w" || k === " " || k === "k") return "action";
    if (k === "escape" || k === "p") return "pause";
    if (k === "enter") return "confirm";
    return null;
  }

  window.addEventListener("keydown", (e) => {
    const action = keyToAction(e.key);
    if (!action) return;
    e.preventDefault();
    if (e.repeat || keyDown.has(action)) return;
    keyDown.add(action);
    edgeQueue.push(action);
  });
  window.addEventListener("keyup", (e) => {
    const action = keyToAction(e.key);
    if (action) keyDown.delete(action);
  });

  function bindHold(id) {
    const el = document.getElementById(id);
    const action = el.dataset.act;
    const down = (e) => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pointer[action] = true;
      edgeQueue.push(action);
    };
    const up = () => { pointer[action] = false; };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
  }
  ["t-left", "t-down", "t-action", "t-right"].forEach(bindHold);

  canvas.addEventListener("pointerdown", (e) => {
    if (G.mode !== "play") return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const type = courseNow().type;
    if (type === "run") edgeQueue.push(y > 0.72 ? "down" : "action");
    else if (type === "hoe") edgeQueue.push("action");
    else edgeQueue.push(x < 0.5 ? "left" : "right");
  });

  document.getElementById("stage").addEventListener("contextmenu", (e) => e.preventDefault());

  function readInput() {
    const edges = edgeQueue.splice(0, edgeQueue.length);
    const edge = (a) => edges.includes(a);
    const held = (a) => keyDown.has(a) || !!pointer[a];
    return {
      left: held("left"),
      right: held("right"),
      down: held("down"),
      leftEdge: edge("left"),
      rightEdge: edge("right"),
      downEdge: edge("down"),
      actionEdge: edge("action"),
      pauseEdge: edge("pause"),
      confirmEdge: edge("confirm"),
    };
  }

  function announce(text) {
    document.getElementById("live").textContent = text;
  }

  function setMode(mode) {
    G.mode = mode;
    ["title", "help", "ready", "pause", "finish"].forEach((id) => {
      document.getElementById("screen-" + id).hidden = id !== mode;
    });
    document.getElementById("hud").hidden = mode !== "play";
    document.getElementById("touchbar").hidden = mode !== "play";
    document.body.dataset.mode = mode;
    document.body.dataset.segment = String(G.segment);
    const ae = document.activeElement;
    if (ae && ae !== document.body && ae.blur) ae.blur();
  }

  function popText(text, x, y, color) {
    G.floaters.push({ text, x, y, vy: -42, life: 0.85, max: 0.85, color: color || "#fffaf2" });
    if (G.floaters.length > 8) G.floaters.shift();
  }

  function burst(x, y, color, n, speed) {
    const count = REDUCE ? Math.min(4, n) : n;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (speed || 120) * (0.4 + Math.random());
      G.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        g: 420,
        life: 0.45 + Math.random() * 0.35,
        max: 0.8,
        color,
        w: 2 + Math.random() * 3,
        kind: "dot",
      });
    }
  }

  function updateParticles(dt) {
    for (const p of G.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.g || 0) * dt;
      p.life -= dt;
    }
    if (G.particles.length) G.particles = G.particles.filter((p) => p.life > 0);
    if (G.particles.length > 140) G.particles.splice(0, G.particles.length - 140);
  }
  function updateFloaters(dt) {
    for (const f of G.floaters) {
      f.y += f.vy * dt;
      f.life -= dt;
    }
    if (G.floaters.length) G.floaters = G.floaters.filter((f) => f.life > 0);
  }

  function makeRun(index) {
    const rnd = mulberry32((Date.now() ^ (index + 1) * 9973) >>> 0);
    const pattern = RUN_PATTERNS[index % RUN_PATTERNS.length];
    let m = 132;
    const obstacles = [];
    for (const kind of pattern) {
      if (m > 860) break;
      obstacles.push({ m, kind, resolved: false, hit: false, fly: 0 });
      m += 98 + rnd() * 18;
    }
    return {
      distance: 0,
      prev: 0,
      y: 0,
      vy: 0,
      phase: 0,
      duckT: 0,
      stumble: 0,
      coyote: 0.12,
      buffer: 0,
      stepped: false,
      obstacles,
      finishing: 0,
      hint: "",
    };
  }

  function makeHoe() {
    return { phase: 0.08, hits: 0, lock: 0, scroll: 0, smashed: 0, botLatch: false, lastPos: 0, done: 0 };
  }
  function makeCarry() {
    return { tilt: 0, tiltV: 0, progress: 0, gust: 0.9, spill: 0, bob: 0 };
  }
  function makeRoller() {
    return { hits: 0, combo: 0, t: 0, side: 0, resolved: false, lunge: 0, roll: 0, beat: 0 };
  }
  function makePlow() {
    return { row: 0, dist: 0, x: plowTarget(0, 0), turning: 0, warn: 0, trail: [] };
  }

  function plowTarget(dist, row) {
    return Math.sin(dist * Math.PI * 2.15 + row * 0.8) * 108
      + Math.sin(dist * Math.PI * 4.6 + row * 1.7) * 32;
  }

  function setupSegment(index) {
    const c = COURSE[index];
    G.run = G.hoe = G.carry = G.roller = G.plow = null;
    if (c.type === "run") G.run = makeRun(index);
    if (c.type === "hoe") G.hoe = makeHoe();
    if (c.type === "carry") G.carry = makeCarry();
    if (c.type === "roller") G.roller = makeRoller();
    if (c.type === "plow") {
      G.plow = makePlow();
      G.plow.x = plowTarget(0, 0);
    }
    G.bubble = c.coach;
    G.segmentMs = 0;
    G.lock = false;
  }

  function fillReady() {
    const c = courseNow();
    document.getElementById("ready-kicker").textContent = c.kicker;
    document.getElementById("ready-step").textContent = `${G.segment + 1} / ${COURSE.length}`;
    document.getElementById("ready-name").textContent = c.name;
    document.getElementById("ready-blurb").textContent = c.blurb;
    document.getElementById("ready-tip").textContent = c.tip;
  }

  function showReady() {
    setupSegment(G.segment);
    fillReady();
    G.readyAge = 0;
    setMode("ready");
    announce(`下一项，${courseNow().name}。${courseNow().blurb}`);
  }

  function startRace() {
    G.elapsed = 0;
    G.splits = [];
    G.segment = 0;
    G.shake = 0;
    G.floaters = [];
    G.particles = [];
    G.isRecord = false;
    audioCtx();
    sfx("ui");
    showReady();
  }

  function startSegment() {
    if (G.mode === "play") return;
    setupSegment(G.segment);
    G.segmentMs = 0;
    G.lock = false;
    setMode("play");
    sfx("go");
    announce(`${courseNow().name}，开始。`);
  }

  function completeSegment() {
    if (G.mode !== "play" || G.lock) return;
    G.lock = true;
    const c = courseNow();
    G.splits.push({ name: c.name, ms: G.segmentMs, kind: c.kind });
    if (G.segment >= COURSE.length - 1) finishRace();
    else {
      G.segment += 1;
      showReady();
    }
  }

  function rankFor(ms) {
    if (ms < 220000) return { name: "田埂飞人", line: "四公里加四项农活，你跑出了村口会讲的那种时间。" };
    if (ms < 255000) return { name: "乡村好手", line: "配速和手上的准头都在。田叔点头了。" };
    if (ms < 300000) return { name: "农训新星", line: "全流程跑完就是胜利。手还生，腿已经热了。" };
    if (ms < 360000) return { name: "热身完成", line: "赛程都认完了。下一轮，少踩一个水坑。" };
    return { name: "初识田垄", line: "农活不催人。你已经知道每一项在考什么。" };
  }

  function finishRace() {
    const total = G.splits.reduce((sum, s) => sum + s.ms, 0);
    G.elapsed = total;
    const prev = loadBest();
    G.prevBest = prev;
    G.isRecord = prev == null || total < prev;
    if (G.isRecord) saveBest(total);
    const rank = rankFor(total);
    document.getElementById("finish-rank").textContent = rank.name;
    document.getElementById("finish-time").textContent = fmt(total);
    document.getElementById("finish-line").textContent = rank.line;
    const rec = document.getElementById("finish-record");
    if (G.isRecord) {
      rec.hidden = false;
      rec.textContent = prev == null ? "村口第一笔纪录" : `新纪录 · 快了 ${fmt(prev - total)}`;
    } else {
      rec.hidden = true;
    }
    const list = document.getElementById("finish-splits");
    list.innerHTML = G.splits.map((s) => `<li><span>${s.name}</span><span>${fmt(s.ms)}</span></li>`).join("")
      + `<li class="total"><span>总用时</span><span>${fmt(total)}</span></li>`;
    const best = loadBest();
    document.getElementById("finish-best").textContent = G.isRecord
      ? "已记到这台设备上。"
      : `村口纪录 ${fmt(best)} · 还差 ${fmt(best - total)}`;
    celebrate();
    setMode("finish");
    sfx("finish");
    announce(`完赛，${rank.name}，用时 ${fmt(total)}。`);
    refreshBest();
  }

  function celebrate() {
    const colors = ["#ffce3a", "#ff5a36", "#fff6e6", "#7db34a", "#f08a5c", "#3d5a80"];
    const n = REDUCE ? 12 : 46;
    for (let i = 0; i < n; i++) {
      G.particles.push({
        x: Math.random() * LW,
        y: -20 - Math.random() * 160,
        vx: -40 + Math.random() * 80,
        vy: 30 + Math.random() * 70,
        g: 28,
        life: 3.2 + Math.random() * 1.6,
        max: 4,
        color: colors[i % colors.length],
        w: 3 + Math.random() * 4,
        kind: "grain",
      });
    }
  }

  function refreshBest() {
    const best = loadBest();
    document.getElementById("best-time").textContent = best == null
      ? "村口还没有纪录"
      : `村口纪录 ${fmt(best)}`;
  }

  function progress01() {
    const c = courseNow();
    if (c.type === "run" && G.run) return clamp(G.run.distance / 1000, 0, 1);
    if (c.type === "hoe" && G.hoe) return G.hoe.hits / TUNE.hoeNeed;
    if (c.type === "carry" && G.carry) return G.carry.progress / TUNE.carryGoal;
    if (c.type === "roller" && G.roller) return G.roller.hits / TUNE.rollerNeed;
    if (c.type === "plow" && G.plow) return (G.plow.row + clamp(G.plow.dist, 0, 1)) / TUNE.plowRows;
    return 0;
  }

  function applyBot(input) {
    if (!G.bot || G.mode !== "play") return;
    const c = courseNow();
    if (c.type === "run" && G.run && G.run.finishing <= 0) {
      const run = G.run;
      let next = null;
      for (const o of run.obstacles) {
        if (!o.resolved && o.m >= run.distance - 0.5) { next = o; break; }
      }
      if (next) {
        const dist = next.m - run.distance;
        if (next.kind === "branch") {
          if (dist < 18) input.down = true;
        } else if (dist < 15 && dist > 3 && run.y <= 1) {
          input.actionEdge = true;
        }
      }
    } else if (c.type === "hoe" && G.hoe) {
      const pos = Math.sin((G.hoe.phase % 1) * Math.PI);
      if (G.hoe.lock <= 0 && pos >= TUNE.hoeSweet && !G.hoe.botLatch) {
        input.actionEdge = true;
        G.hoe.botLatch = true;
      }
      if (pos < 0.8) G.hoe.botLatch = false;
    } else if (c.type === "carry" && G.carry) {
      if (G.carry.tilt > 3) input.left = true;
      else if (G.carry.tilt < -3) input.right = true;
    } else if (c.type === "roller" && G.roller) {
      const center = TUNE.rollerBeat * 0.7;
      if (!G.roller.resolved && Math.abs(G.roller.t - center) < 0.05) {
        if (G.roller.side === 0) input.leftEdge = true;
        else input.rightEdge = true;
      }
    } else if (c.type === "plow" && G.plow && G.plow.turning <= 0) {
      const target = plowTarget(Math.min(0.98, G.plow.dist + 0.055), G.plow.row);
      if (G.plow.x < target - 7) input.right = true;
      else if (G.plow.x > target + 7) input.left = true;
    }
  }

  function handleMeta(input) {
    if (input.pauseEdge) {
      if (G.mode === "play") {
        document.getElementById("pause-name").textContent = courseNow().name;
        document.getElementById("pause-tip").textContent = courseNow().tip;
        setMode("pause");
        return true;
      }
      if (G.mode === "pause") { setMode("play"); return true; }
      if (G.mode === "help") { setMode("title"); return true; }
    }
    if (G.mode === "title" && (input.confirmEdge || input.actionEdge)) { startRace(); return true; }
    if (G.mode === "help" && input.confirmEdge) { setMode("title"); return true; }
    if (G.mode === "ready" && (input.confirmEdge || input.actionEdge)) { startSegment(); return true; }
    if (G.mode === "pause" && input.confirmEdge) { setMode("play"); return true; }
    if (G.mode === "finish" && input.confirmEdge) { startRace(); return true; }
    return false;
  }

  function updateRun(dt, input) {
    const run = G.run;
    if (run.finishing > 0) {
      run.finishing -= dt;
      run.phase += dt * 8;
      run.y += run.vy * dt;
      run.vy -= TUNE.gravity * dt;
      if (run.y <= 0) { run.y = 0; run.vy = 0; }
      if (run.finishing <= 0) completeSegment();
      return;
    }
    if (input.actionEdge) {
      run.duckT = 0;
      run.buffer = 0.13;
    }
    if (input.downEdge) run.duckT = Math.max(run.duckT, 0.4);
    if (input.down) run.duckT = Math.max(run.duckT, 0.08);
    run.duckT = Math.max(0, run.duckT - dt);

    const grounded = run.y <= 0.5 && run.vy <= 0;
    if (grounded) run.coyote = 0.12;
    else run.coyote = Math.max(0, run.coyote - dt);
    if (run.buffer > 0) {
      run.buffer -= dt;
      if (run.coyote > 0) {
        run.vy = TUNE.jumpV;
        run.y = Math.max(run.y, 0.1);
        run.buffer = 0;
        run.coyote = 0;
        run.duckT = 0;
        sfx("jump");
        burst(PLAYER_X, ROAD_Y, "#e6d2b0", 6, 80);
      }
    }
    run.vy -= TUNE.gravity * dt;
    run.y += run.vy * dt;
    if (run.y <= 0) {
      if (run.vy < -420) {
        sfx("land");
        burst(PLAYER_X - 6, ROAD_Y, "#d8c09a", 7, 90);
      }
      run.y = 0;
      run.vy = 0;
    }

    const ducking = run.duckT > 0 && run.y <= 1;
    run.stumble = Math.max(0, run.stumble - dt);
    const speed = run.stumble > 0 ? TUNE.stumbleSpeed : TUNE.runSpeed;
    run.prev = run.distance;
    run.distance += speed * dt;
    run.phase += dt * (run.stumble > 0 ? 8 : 13.5) * (run.y > 2 ? 0.35 : 1);

    if (run.y <= 0 && Math.sin(run.phase) > 0.92 && !run.stepped) {
      run.stepped = true;
      burst(PLAYER_X - 10, ROAD_Y, "#e4d0ae", 3, 50);
    }
    if (Math.sin(run.phase) < 0.2) run.stepped = false;

    for (const o of run.obstacles) {
      if (o.resolved) {
        if (o.fly > 0) o.fly = Math.max(0, o.fly - dt);
        continue;
      }
      if (o.m >= run.prev - 0.15 && o.m <= run.distance + 0.25) {
        o.resolved = true;
        let hit = false;
        if (o.kind === "branch") hit = !(ducking && run.y < 30);
        else hit = run.y < 62;
        if (hit && run.stumble <= 0) {
          o.hit = true;
          run.stumble = TUNE.stumbleTime;
          G.shake = Math.max(G.shake, 7);
          sfx("hit");
          buzz(18);
          if (o.kind === "chicken") {
            o.fly = 0.7;
            popText("嘎！", PLAYER_X + 40, ROAD_Y - 150, "#fffaf2");
          } else if (o.kind === "puddle") popText("溅了一鞋", PLAYER_X + 30, ROAD_Y - 140);
          else if (o.kind === "branch") popText("碰头", PLAYER_X + 20, ROAD_Y - 170);
          else popText("哎哟", PLAYER_X + 24, ROAD_Y - 150);
        }
      }
    }

    let next = null;
    for (const o of run.obstacles) {
      if (!o.resolved && o.m > run.distance) { next = o; break; }
    }
    run.hint = next && next.m - run.distance < 78 ? OB_LABEL[next.kind] : "";

    if (run.distance >= 1000) {
      run.distance = 1000;
      run.finishing = 0.42;
      popText("1 公里", PLAYER_X + 80, 190, "#ffce3a");
      sfx("good");
    }
  }

  function hoePos(phase) {
    return Math.sin((phase % 1) * Math.PI);
  }

  function updateHoe(dt, input) {
    const hoe = G.hoe;
    hoe.scroll = Math.max(0, hoe.scroll - dt * 220);
    if (hoe.done > 0) {
      hoe.done -= dt;
      if (hoe.done <= 0) completeSegment();
      return;
    }
    if (hoe.lock > 0) {
      hoe.lock -= dt;
      return;
    }
    hoe.phase += dt / TUNE.hoeCycle;
    if (hoe.phase >= 1) hoe.phase -= 1;
    const pos = hoePos(hoe.phase);
    hoe.lastPos = pos;
    if (!input.actionEdge) return;
    hoe.lock = TUNE.hoeLock;
    if (pos >= TUNE.hoeSweet) {
      hoe.hits += 1;
      hoe.scroll = 70;
      hoe.smashed = 0.28;
      G.shake = Math.max(G.shake, pos > 0.985 ? 6 : 4);
      burst(392, 430, "#6b4423", 14, 180);
      burst(392, 420, "#c4a574", 8, 120);
      popText(pos > 0.985 ? "漂亮" : "开了", 430, 250, "#ffce3a");
      sfx(pos > 0.985 ? "good" : "hoe");
      if (hoe.hits >= TUNE.hoeNeed) hoe.done = 0.32;
    } else {
      popText("挥空", 420, 250);
      sfx("miss");
    }
  }

  function updateCarry(dt, input) {
    const c = G.carry;
    c.bob += dt;
    c.gust -= dt;
    c.spill = Math.max(0, c.spill - dt);
    if (c.gust <= 0) {
      const kick = (28 + Math.random() * 26) * (Math.random() < 0.5 ? -1 : 1);
      c.tiltV += kick;
      c.gust = 1.05 + Math.random() * 1.15;
    }
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (input.leftEdge) c.tiltV -= 22;
    if (input.rightEdge) c.tiltV += 22;
    c.tiltV += dir * 150 * dt;
    c.tiltV += Math.sign(c.tilt) * 20 * dt;
    c.tiltV += -c.tilt * 1.35 * dt;
    c.tiltV *= Math.exp(-1.7 * dt);
    c.tilt += c.tiltV * dt;
    c.tilt = clamp(c.tilt, -46, 46);

    const a = Math.abs(c.tilt);
    let rate = 0;
    if (a < 10) rate = 5.8;
    else if (a < 18) rate = 3.1;
    else if (a < 26) rate = 1.15;
    if (c.spill <= 0 && a >= TUNE.carrySpill) {
      c.spill = 0.85;
      c.progress = Math.max(0, c.progress - 7);
      c.tilt *= 0.45;
      c.tiltV *= -0.15;
      popText("洒了一点", 480, 210);
      burst(480, 300, "#8a6a32", 10, 100);
      sfx("spill");
      buzz(16);
      G.shake = Math.max(G.shake, 5);
    } else if (c.spill <= 0) {
      c.progress += rate * dt;
    }
    if (c.progress >= TUNE.carryGoal) {
      c.progress = TUNE.carryGoal;
      popText("送到了", 700, 220, "#ffce3a");
      sfx("good");
      completeSegment();
    }
  }

  function updateRoller(dt, input) {
    const r = G.roller;
    r.lunge = Math.max(0, r.lunge - dt);
    r.t += dt;
    const center = TUNE.rollerBeat * 0.7;
    const pressLeft = input.leftEdge;
    const pressRight = input.rightEdge;
    if ((pressLeft || pressRight) && !r.resolved) {
      const correct = (pressLeft && r.side === 0) || (pressRight && r.side === 1);
      const dtHit = Math.abs(r.t - center);
      if (correct && dtHit <= TUNE.rollerWindow && r.t > center - TUNE.rollerWindow) {
        r.resolved = true;
        r.hits += 1;
        r.combo += 1;
        r.lunge = 0.16;
        r.roll += 0.55;
        const perfect = dtHit <= TUNE.rollerPerfect;
        popText(perfect ? "漂亮" : "好", 500, 250, "#ffce3a");
        sfx(perfect ? "good" : "push");
        burst(560, 430, "#d9d3c7", 8, 90);
        if (r.hits >= TUNE.rollerNeed) {
          sfx("good");
          completeSegment();
          return;
        }
      } else if (r.t > center - TUNE.rollerWindow) {
        r.combo = 0;
        r.resolved = true;
        popText(correct ? "没赶上" : "换边", 500, 250);
        sfx("miss");
      }
    }
    if (r.t >= TUNE.rollerBeat) {
      if (!r.resolved) {
        r.combo = 0;
      }
      r.t -= TUNE.rollerBeat;
      r.beat += 1;
      r.side = r.beat % 2;
      r.resolved = false;
    }
  }

  function updatePlow(dt, input) {
    const p = G.plow;
    p.warn = Math.max(0, p.warn - dt);
    if (p.turning > 0) {
      p.turning -= dt;
      if (p.turning <= 0) {
        if (p.row >= TUNE.plowRows) {
          completeSegment();
          return;
        }
        p.dist = 0;
        p.x = plowTarget(0, p.row);
        p.trail = [];
      }
      return;
    }
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (input.leftEdge) p.x -= 16;
    if (input.rightEdge) p.x += 16;
    p.x += dir * TUNE.plowSteer * dt;
    p.x = clamp(p.x, -190, 190);
    const target = plowTarget(p.dist, p.row);
    const err = Math.abs(p.x - target);
    let rate = 0.2;
    if (err < 34) rate = 1;
    else if (err < 68) rate = 0.48;
    p.dist += (dt / TUNE.plowRowLen) * rate;
    p.trail.push({ d: p.dist, x: p.x });
    if (p.trail.length > 80) p.trail.shift();
    if (err > 78 && p.warn <= 0) {
      popText("偏了", 480 + p.x, 220, "#e24b32");
      p.warn = 0.85;
    }
    if (p.dist >= 1) {
      p.dist = 1;
      p.row += 1;
      p.turning = 0.5;
      popText(p.row >= TUNE.plowRows ? "四垄齐了" : "转弯", 480, 180, "#ffce3a");
      sfx("good");
    }
  }

  function updatePlay(dt, input) {
    G.segmentMs += dt * 1000;
    G.elapsed += dt * 1000;
    const type = courseNow().type;
    if (type === "run") updateRun(dt, input);
    else if (type === "hoe") updateHoe(dt, input);
    else if (type === "carry") updateCarry(dt, input);
    else if (type === "roller") updateRoller(dt, input);
    else if (type === "plow") updatePlow(dt, input);
  }

  function update(dt) {
    G.decor += dt;
    const input = readInput();
    if (handleMeta(input)) {
      updateParticles(dt);
      updateFloaters(dt);
      return;
    }
    if (G.bot && G.mode === "ready") {
      G.readyAge += dt;
      if (G.readyAge > 0.22) {
        startSegment();
        updateParticles(dt);
        updateFloaters(dt);
        return;
      }
    }
    if (G.mode === "play") {
      applyBot(input);
      updatePlay(dt, input);
    } else if (G.mode === "title" || G.mode === "help") {
      G.titlePhase += dt * 11;
      if (Math.random() < dt * 5) {
        const spots = [150, 330, 530, 730];
        const x = spots[Math.floor(Math.random() * spots.length)];
        burst(x, ROAD_Y, "#e6d3b4", 2, 40);
      }
    } else if (G.mode === "ready" && G.run) {
      G.run.phase += dt * 11;
    } else if (G.mode === "ready" && G.hoe) {
      G.hoe.phase += dt / TUNE.hoeCycle;
      if (G.hoe.phase >= 1) G.hoe.phase -= 1;
      G.hoe.lastPos = hoePos(G.hoe.phase);
    } else if (G.mode === "ready" && G.carry) {
      G.carry.tilt = Math.sin(G.decor * 1.3) * 7;
      G.carry.bob += dt;
    }
    if (!REDUCE) G.shake = Math.max(0, G.shake - dt * 28);
    else G.shake = 0;
    updateParticles(dt);
    updateFloaters(dt);
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function fillStroke(fill, stroke, width) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.lineWidth = width || 3;
      ctx.strokeStyle = stroke;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  function drawSky() {
    const t = raceT();
    const g = ctx.createLinearGradient(0, 0, 0, 430);
    g.addColorStop(0, mix("#7ec8ea", "#f08a5c", t * 0.9));
    g.addColorStop(0.45, mix("#dff3fb", "#ffd0a4", t));
    g.addColorStop(1, mix("#ffe7a3", "#ff8b5e", t));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LW, LH);
    const sunX = lerp(780, 610, t);
    const sunY = lerp(78, 196, t);
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.fillStyle = "rgba(255, 236, 170, 0.35)";
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe28a";
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#fff6cf";
    ctx.beginPath();
    ctx.arc(-10, -10, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCloud(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "rgba(255,252,247,0.92)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 10, 34, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(-24, 14, 18, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(26, 14, 20, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(-6, 0, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawHills(scroll) {
    ctx.fillStyle = mix("#9ccc6a", "#e09a62", raceT() * 0.35);
    ctx.beginPath();
    ctx.moveTo(0, 300);
    for (let x = 0; x <= LW; x += 10) {
      const h = Math.sin((x + scroll * 0.15) * 0.012) * 26 + Math.sin((x + scroll * 0.15) * 0.027) * 12;
      ctx.lineTo(x, 268 + h);
    }
    ctx.lineTo(LW, 340);
    ctx.lineTo(0, 340);
    ctx.fill();
    ctx.fillStyle = mix("#b7d86a", "#f0b56a", raceT() * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, 330);
    for (let x = 0; x <= LW; x += 10) {
      const h = Math.sin((x + scroll * 0.28) * 0.02) * 16;
      ctx.lineTo(x, 318 + h);
    }
    ctx.lineTo(LW, 360);
    ctx.lineTo(0, 360);
    ctx.fill();
  }

  function drawHouse(x, y, s, wall, roof) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = wall;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(-30, -40, 60, 40, 3);
    fillStroke(wall, INK, 3);
    ctx.beginPath();
    ctx.moveTo(-40, -36);
    ctx.lineTo(0, -72);
    ctx.lineTo(40, -36);
    ctx.closePath();
    fillStroke(roof, INK, 3);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -48);
    ctx.lineTo(0, -66);
    ctx.lineTo(18, -48);
    ctx.stroke();
    ctx.fillStyle = "#6b3a2a";
    roundRect(-8, -26, 16, 26, 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#9fd7ef";
    roundRect(10, -30, 12, 12, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTree(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "#6b4228";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(-6, -36, 12, 36, 3);
    fillStroke("#6b4228", INK, 3);
    ctx.fillStyle = "#3e8f3a";
    ctx.beginPath();
    ctx.arc(0, -48, 22, 0, Math.PI * 2);
    ctx.arc(-16, -38, 14, 0, Math.PI * 2);
    ctx.arc(16, -36, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawBamboo(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = "#2f7d3a";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8, 0);
      ctx.quadraticCurveTo(i * 8 + 4, -30, i * 6, -58);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#49a24a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -40);
    ctx.quadraticCurveTo(-20, -48, -26, -36);
    ctx.moveTo(8, -46);
    ctx.quadraticCurveTo(22, -54, 28, -40);
    ctx.stroke();
    ctx.restore();
  }

  function drawScarecrow(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -48);
    ctx.moveTo(-22, -34);
    ctx.lineTo(22, -34);
    ctx.stroke();
    ctx.fillStyle = "#f0d78a";
    ctx.beginPath();
    ctx.arc(0, -58, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c44932";
    ctx.fillRect(-8, -46, 16, 14);
    ctx.restore();
  }

  function drawVillage(scroll) {
    for (const it of scenery.village) {
      const x = wrap(it.x, scroll * 0.35, scenery.period);
      if (x < -80 || x > LW + 80) continue;
      const y = 348;
      if (it.kind === "house") drawHouse(x, y, it.s, it.wall, it.roof);
      else if (it.kind === "tree") drawTree(x, y, it.s);
      else if (it.kind === "bamboo") drawBamboo(x, y + 4, it.s);
      else drawScarecrow(x, y, it.s);
    }
  }

  function drawPaddy(scroll) {
    ctx.fillStyle = "#74b84e";
    ctx.fillRect(0, 338, LW, 78);
    ctx.fillStyle = "#8fd0c8";
    ctx.fillRect(0, 378, LW, 28);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    const off = (scroll * 0.55) % 28;
    for (let x = -30 + off; x < LW + 20; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 392);
      ctx.lineTo(x + 14, 392);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(40,90,30,0.35)";
    for (let x = -20 + (scroll * 0.4) % 22; x < LW; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 356);
      ctx.quadraticCurveTo(x + 4, 346, x + 8, 356);
      ctx.stroke();
    }
  }

  function drawRoad(scroll) {
    ctx.fillStyle = "#e7c89a";
    ctx.fillRect(0, 404, LW, LH - 404);
    ctx.fillStyle = "#d7b07a";
    ctx.fillRect(0, 430, LW, LH - 430);
    ctx.strokeStyle = "rgba(120, 78, 36, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 418);
    ctx.lineTo(LW, 418);
    ctx.stroke();
    ctx.fillStyle = "rgba(90, 58, 28, 0.28)";
    for (const p of scenery.pebbles) {
      const x = wrap(p.x, scroll, 980);
      ctx.beginPath();
      ctx.ellipse(x, p.y, p.w, p.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#3f8a34";
    ctx.lineWidth = 2;
    for (const t of scenery.tufts) {
      const x = wrap(t.x, scroll * 1.05, 1100);
      ctx.beginPath();
      ctx.moveTo(x, 412);
      ctx.lineTo(x - 4, 412 - t.h);
      ctx.moveTo(x + 2, 414);
      ctx.lineTo(x + 6, 414 - t.h * 0.8);
      ctx.stroke();
    }
  }

  function drawBackdrop(scroll) {
    drawSky();
    for (const c of scenery.clouds) {
      drawCloud(wrap(c.x, scroll * 0.08, 1100), c.y, c.s);
    }
    const flap = G.decor * 6;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    [[140, 120], [400, 96], [700, 130]].forEach((b, i) => {
      const x = wrap(b[0], scroll * 0.12, 1000);
      const y = b[1];
      const f = Math.sin(flap + i) * 4;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + f);
      ctx.quadraticCurveTo(x - 4, y - f, x, y);
      ctx.quadraticCurveTo(x + 4, y - f, x + 10, y + f);
      ctx.stroke();
    });
    drawHills(scroll);
    drawVillage(scroll);
    drawPaddy(scroll);
    drawRoad(scroll);
  }

  function limbEnd(x, y, angle, len) {
    return [x + Math.sin(angle) * len, y + Math.cos(angle) * len];
  }

  function drawPerson(x, y, opt) {
    const o = opt || {};
    const look = o.look || CAST.you;
    const scale = o.scale || 1;
    const phase = o.phase || 0;
    const air = o.air || 0;
    const duck = o.duck ? 1 : 0;
    const pose = o.pose || "run";
    ctx.save();
    ctx.translate(x, y + duck * 20);
    ctx.scale((o.flip ? -1 : 1) * scale, scale);
    if (o.stumble > 0) ctx.rotate(-0.22 * clamp(o.stumble / TUNE.stumbleTime, 0, 1));
    if (pose === "push") ctx.rotate(-0.12);

    const s = Math.sin(phase);
    const legAmp = pose === "run" ? (1 - Math.min(1, air)) * (duck ? 0.2 : 1) : (pose === "push" || pose === "carry" ? 0.45 : 0.08);
    const hipY = -50;
    const shoulder = { x: 8, y: -96 };

    function drawLeg(side) {
      const thighA = Math.sin(phase + side) * 0.72 * legAmp;
      const bend = (Math.max(0, -Math.sin(phase + side)) * 1.05 + air * 1.15) * (pose === "stand" ? 0.2 : 1);
      const knee = limbEnd(side === 0 ? -2 : 2, hipY, thighA, 30);
      const foot = limbEnd(knee[0], knee[1], thighA + bend * (side === 0 ? 1 : 1), 28);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(side === 0 ? -2 : 2, hipY);
      ctx.lineTo(knee[0], knee[1]);
      ctx.lineTo(foot[0], foot[1]);
      ctx.stroke();
      ctx.strokeStyle = look.pants;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.save();
      ctx.translate(foot[0], foot[1]);
      ctx.rotate(thighA + bend);
      ctx.fillStyle = look.shoe;
      ctx.beginPath();
      ctx.ellipse(7, 0, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    drawLeg(Math.PI);

    if (o.arms !== false && pose !== "carry") {
      const armA = pose === "push" ? -1.15 : pose === "stand" ? -0.35 : Math.sin(phase) * 0.85;
      drawArm(shoulder.x - 4, shoulder.y, armA + 0.2, true);
    }

    ctx.fillStyle = look.shirt;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, hipY + 2);
    ctx.quadraticCurveTo(-18, -78, -2, -100);
    ctx.lineTo(20, -94);
    ctx.quadraticCurveTo(24, -72, 12, hipY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = look.inner;
    ctx.beginPath();
    ctx.moveTo(6, -96);
    ctx.lineTo(16, -68);
    ctx.lineTo(-2, -70);
    ctx.closePath();
    ctx.fill();

    if (look.bib) {
      ctx.fillStyle = "#e24b32";
      roundRect(-2, -86, 16, 14, 3);
      ctx.fill();
      ctx.fillStyle = "#fffaf2";
      ctx.font = "11px ZCOOL KuaiLe, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(look.bib, 6, -78);
    }
    if (look.jersey) {
      ctx.fillStyle = "#fffaf2";
      ctx.font = "16px ZCOOL KuaiLe, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(look.jersey, 6, -78);
    }

    if (o.arms !== false && pose !== "carry") {
      const armA = pose === "push" ? -1.05 : pose === "stand" ? 0.45 : Math.sin(phase + Math.PI) * 0.9;
      drawArm(shoulder.x, shoulder.y + 2, armA, false);
    } else if (pose === "carry") {
      drawArm(shoulder.x, shoulder.y, -2.5, false);
      drawArm(shoulder.x, shoulder.y, -0.65, false);
    }

    drawLeg(0);

    ctx.beginPath();
    ctx.arc(12, -118, 17, 0, Math.PI * 2);
    ctx.fillStyle = look.skin;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = look.hair;
    ctx.beginPath();
    ctx.arc(12, -124, 16, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    if (look.sunglasses) {
      ctx.fillStyle = "#1c140f";
      roundRect(-2, -124, 28, 9, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(2, -122, 6, 2);
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(6, -120, 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, -120, 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(11, -110, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    if (look.beard) {
      ctx.fillStyle = "#2a211c";
      ctx.beginPath();
      ctx.ellipse(12, -108, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (look.elder) {
      ctx.strokeStyle = "rgba(90,60,40,0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -112);
      ctx.lineTo(8, -112);
      ctx.moveTo(16, -112);
      ctx.lineTo(22, -112);
      ctx.stroke();
    }
    if (look.cap) {
      ctx.fillStyle = look.cap;
      ctx.beginPath();
      ctx.ellipse(12, -128, 18, 8, -0.1, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      roundRect(10, -132, 20, 6, 2);
      ctx.fillStyle = look.cap;
      ctx.fill();
      ctx.stroke();
    }
    if (look.hat === "straw") {
      ctx.fillStyle = "#f0d48a";
      ctx.beginPath();
      ctx.ellipse(12, -132, 28, 7, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(12, -140, 12, 8, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    function drawArm(ax, ay, angle, back) {
      const elbow = limbEnd(ax, ay, angle, 22);
      const hand = limbEnd(elbow[0], elbow[1], angle + (back ? 0.5 : 0.35), 20);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(elbow[0], elbow[1]);
      ctx.lineTo(hand[0], hand[1]);
      ctx.stroke();
      ctx.strokeStyle = look.shirt;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = look.skin;
      ctx.beginPath();
      ctx.arc(hand[0], hand[1], 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawShadow(x, y, jump, scale) {
    ctx.save();
    ctx.translate(x, y + 4);
    const s = (scale || 1) / (1 + jump / 220);
    ctx.fillStyle = "rgba(50, 30, 12, 0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawChicken(x, y, flip, fly) {
    ctx.save();
    ctx.translate(x, y - fly * 70);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.fillStyle = "#f4efe6";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -16, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -24, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e24b32";
    ctx.beginPath();
    ctx.moveTo(18, -24);
    ctx.lineTo(26, -22);
    ctx.lineTo(18, -20);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -30);
    ctx.lineTo(14, -36);
    ctx.lineTo(16, -28);
    ctx.fill();
    ctx.strokeStyle = "#f0a202";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-6, 0);
    ctx.moveTo(4, -6);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawCart(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#c47a3a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(-28, -36, 50, 26, 4);
    fillStroke("#d8894a", INK, 3);
    ctx.fillStyle = "#8a5a32";
    ctx.fillRect(-6, -34, 28, 8);
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-24, -16);
    ctx.lineTo(-40, -4);
    ctx.stroke();
    ctx.fillStyle = "#2a2a2a";
    ctx.beginPath();
    ctx.arc(-12, -6, 8, 0, Math.PI * 2);
    ctx.arc(16, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPuddle(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#7eb8c9";
    ctx.strokeStyle = "#6b4a2a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, -2, 10, 3, -0.4, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawBranch(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#6b4228";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(-8, -70, 16, 74, 3);
    fillStroke("#6b4228", INK, 3);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#6b4228";
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.quadraticCurveTo(40, -110, 92, -64);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#3e8f3a";
    [[70, -78], [96, -60], [48, -96]].forEach((p) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawSign(x, y, text) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#6b4228";
    ctx.fillRect(-3, -4, 6, 36);
    ctx.fillStyle = "#f6e7c8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    roundRect(-28, -32, 56, 26, 4);
    fillStroke("#f6e7c8", INK, 2.5);
    ctx.fillStyle = INK;
    ctx.font = "14px ZCOOL KuaiLe, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, -18);
    ctx.restore();
  }

  function comicText(text, x, y, size, fill) {
    ctx.font = `${size}px ZCOOL KuaiLe, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(3, size / 7);
    ctx.strokeStyle = INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill || "#fffaf2";
    ctx.fillText(text, x, y);
  }

  function drawBubble(text, x, y) {
    if (!text) return;
    ctx.font = "20px ZCOOL KuaiLe, sans-serif";
    const w = ctx.measureText(text).width + 26;
    const h = 36;
    ctx.fillStyle = "#fffaf2";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(x, y, w, h, 10);
    fillStroke("#fffaf2", INK, 3);
    ctx.beginPath();
    ctx.moveTo(x + 22, y + h);
    ctx.lineTo(x + 30, y + h + 12);
    ctx.lineTo(x + 46, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 13, y + h / 2 + 1);
  }

  function drawSpeedLines(amount) {
    if (amount <= 0.05) return;
    ctx.strokeStyle = `rgba(28,20,15,${0.12 + amount * 0.28})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 150 + i * 46;
      const w = 24 + ((i * 19) % 36);
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(18 + w, y);
      ctx.moveTo(LW - 18, y + 16);
      ctx.lineTo(LW - 18 - w, y + 16);
      ctx.stroke();
    }
  }

  function drawRunnersPack(phase, leadX) {
    const pack = [
      { x: leadX - 250, look: CAST.black, scale: 0.82 },
      { x: leadX - 130, look: CAST.blue, scale: 0.9 },
      { x: leadX + 20, look: CAST.you, scale: 1 },
      { x: leadX + 130, look: CAST.green, scale: 0.88 },
    ];
    pack.forEach((p, i) => {
      drawShadow(p.x, ROAD_Y, 0, p.scale);
      drawPerson(p.x, ROAD_Y, {
        look: p.look,
        scale: p.scale,
        phase: phase + i * 0.6,
        pose: "run",
      });
    });
  }

  function renderTitle() {
    const scroll = G.decor * 28;
    drawBackdrop(scroll);
    drawSpeedLines(0.25);
    drawRunnersPack(G.titlePhase, 470);
  }

  function renderRun() {
    const run = G.run;
    const scroll = (run ? run.distance : G.decor * 10) * PPM;
    drawBackdrop(scroll);
    if (!run) {
      drawShadow(PLAYER_X, ROAD_Y, 0, 1);
      drawPerson(PLAYER_X, ROAD_Y, { look: CAST.you, phase: G.decor * 8, pose: "run" });
      return;
    }
    const marks = [250, 500, 750, 1000];
    for (const m of marks) {
      const x = PLAYER_X + (m - run.distance) * PPM;
      if (x > -40 && x < LW + 40) drawSign(x, ROAD_Y - 8, m === 1000 ? "1 公里" : `${m}`);
    }
    for (const o of run.obstacles) {
      const x = PLAYER_X + (o.m - run.distance) * PPM;
      if (x < -80 || x > LW + 90) continue;
      if (o.kind === "puddle") drawPuddle(x, ROAD_Y + 2);
      else if (o.kind === "chicken") drawChicken(x, ROAD_Y, 1, o.fly || 0);
      else if (o.kind === "cart") drawCart(x, ROAD_Y);
      else drawBranch(x, ROAD_Y);
    }
    drawShadow(520, ROAD_Y, 0, 0.86);
    drawPerson(520, ROAD_Y, { look: CAST.green, scale: 0.86, phase: run.phase + 1.2, pose: "run" });
    drawShadow(640, ROAD_Y, 0, 0.78);
    drawPerson(640, ROAD_Y, { look: CAST.blue, scale: 0.78, phase: run.phase + 2.1, pose: "run" });

    const ducking = run.duckT > 0 && run.y <= 1;
    drawShadow(PLAYER_X, ROAD_Y, run.y, 1);
    drawPerson(PLAYER_X, ROAD_Y - run.y, {
      look: CAST.you,
      phase: run.phase,
      air: clamp(run.y / 120, 0, 1),
      duck: ducking,
      stumble: run.stumble,
      pose: "run",
    });
    if (run.hint && G.mode === "play") comicText(run.hint, PLAYER_X + 120, 150, 22, "#fffaf2");
    if (run.stumble <= 0 && run.finishing <= 0 && G.mode === "play") drawSpeedLines(0.55);
  }

  function renderHoe() {
    drawBackdrop(G.decor * 10);
    const hoe = G.hoe || { phase: 0.2, hits: 0, scroll: 0, lastPos: 0.2, smashed: 0 };
    const pos = hoe.lastPos || hoePos(hoe.phase);
    drawShadow(300, ROAD_Y, 0, 1);
    drawPerson(300, ROAD_Y, { look: CAST.you, pose: "stand", arms: false, phase: 0 });
    const ang = lerp(-2.15, Math.PI / 2, pos);
    const hx = 336;
    const hy = 300;
    const len = 148;
    const bx = hx + Math.cos(ang) * len;
    const by = hy + Math.sin(ang) * len;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(318, 312);
    ctx.lineTo(hx + Math.cos(ang) * 28, hy + Math.sin(ang) * 28);
    ctx.stroke();
    ctx.strokeStyle = "#8a5a32";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.fillStyle = "#8d8f92";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(-8, -6, 34, 16, 3);
    fillStroke("#c5c7ca", INK, 3);
    ctx.restore();

    for (let i = hoe.hits - 2; i < TUNE.hoeNeed; i++) {
      if (i < 0) continue;
      const x = 400 + (i - hoe.hits) * 70 + (hoe.scroll || 0);
      if (x < 80 || x > 980) continue;
      const smashed = i < hoe.hits;
      ctx.fillStyle = smashed ? "#a9845c" : "#6b4423";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (smashed) ctx.ellipse(x, 454, 22, 7, 0, 0, Math.PI * 2);
      else {
        ctx.moveTo(x - 20, 456);
        ctx.quadraticCurveTo(x, 414, x + 20, 456);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    }
    const sweet = pos >= TUNE.hoeSweet;
    const gx = 400 + (hoe.scroll || 0);
    ctx.save();
    ctx.translate(gx, 448);
    ctx.fillStyle = sweet ? "rgba(255, 206, 58, 0.92)" : "rgba(255, 206, 58, 0.28)";
    ctx.strokeStyle = sweet ? "#1c140f" : "#a56b12";
    ctx.lineWidth = sweet ? 5 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, sweet ? 46 : 34, sweet ? 16 : 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (hoe.hits < 3 && G.mode === "play") comicText("金圈亮了就按", 560, 168, 24, "#ffce3a");
    drawShadow(860, ROAD_Y, 0, 0.9);
    drawPerson(860, ROAD_Y, { look: CAST.coach, pose: "stand", phase: 0, scale: 0.92 });
    if (G.bubble) drawBubble(G.bubble, 690, 250);
  }

  function renderCarry() {
    drawBackdrop((G.carry ? G.carry.progress : 0) * 2.2 + G.decor * 4);
    const c = G.carry || { tilt: 6, progress: 10, bob: 0 };
    const px = lerp(220, 700, c.progress / TUNE.carryGoal);
    drawSign(820, ROAD_Y - 6, "田头");
    ctx.fillStyle = "#6b8f3a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(820, ROAD_Y + 6, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2d25a";
    ctx.beginPath();
    ctx.ellipse(834, ROAD_Y - 8, 6, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawShadow(px, ROAD_Y, 0, 1);
    const bob = Math.sin(c.bob * 8) * 2;
    drawPerson(px, ROAD_Y + bob, {
      look: CAST.you,
      pose: "carry",
      phase: c.bob * 7,
      scale: 1,
    });

    ctx.save();
    ctx.translate(px + 8, ROAD_Y - 128 + bob);
    ctx.rotate((c.tilt * Math.PI) / 180);
    ctx.strokeStyle = "#8a5a32";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-78, 0);
    ctx.lineTo(78, 0);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawBucket(-70, 8, c.tilt);
    drawBucket(70, 8, c.tilt);
    ctx.restore();

    ctx.save();
    ctx.translate(px + 8, 168);
    ctx.fillStyle = "#1c140f";
    roundRect(-46, 0, 92, 16, 8);
    ctx.fill();
    const dot = clamp(c.tilt, -28, 28);
    const levelColor = Math.abs(c.tilt) < 10 ? "#3cba6a" : Math.abs(c.tilt) < 20 ? "#f0a202" : "#e24b32";
    ctx.fillStyle = levelColor;
    ctx.beginPath();
    ctx.arc(dot * 1.4, 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawShadow(120, ROAD_Y, 0, 0.9);
    drawPerson(120, ROAD_Y, { look: CAST.coach, pose: "stand", scale: 0.9 });
    if (G.bubble && px > 220) drawBubble(G.bubble, 150, 230);
  }

  function drawBucket(x, y, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#5c4632";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.fillStyle = "#6e5434";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(-12, 40);
    ctx.lineTo(12, 40);
    ctx.lineTo(16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#8d6a32";
    const slosh = clamp(-tilt * 0.25, -8, 8);
    ctx.beginPath();
    ctx.ellipse(slosh * 0.3, 16, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (Math.abs(tilt) > 24) {
      ctx.fillStyle = "#8d6a32";
      ctx.beginPath();
      ctx.ellipse(Math.sign(tilt) * 14, 8, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderRoller() {
    drawBackdrop(G.decor * 8 + (G.roller ? G.roller.hits * 18 : 0));
    const r = G.roller || { hits: 0, t: 0.2, side: 0, roll: 0, lunge: 0, combo: 0, resolved: false };
    const shift = (r.hits / TUNE.rollerNeed) * 160;
    drawSign(860, ROAD_Y - 4, "到");
    const stoneX = 560 + shift * 0.15;
    ctx.save();
    ctx.translate(stoneX, ROAD_Y - 58);
    ctx.rotate(r.roll);
    ctx.fillStyle = "#d7d8d4";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#8d9094";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.moveTo(-50, 0);
    ctx.lineTo(50, 0);
    ctx.moveTo(0, -50);
    ctx.lineTo(0, 50);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "rgba(60,40,20,0.2)";
    ctx.fillRect(stoneX - 70, ROAD_Y - 4, 140, 8);

    const lunge = r.lunge > 0 ? 18 : 0;
    drawShadow(stoneX - 100 - lunge, ROAD_Y, 0, 1);
    drawPerson(stoneX - 108 - lunge, ROAD_Y, {
      look: CAST.you,
      pose: "push",
      phase: G.decor * 8 + r.hits,
    });
    drawShadow(150, ROAD_Y, 0, 0.9);
    drawPerson(150, ROAD_Y, { look: CAST.coach, pose: "stand", scale: 0.9 });
    if (G.bubble) drawBubble(G.bubble, 180, 236);

    const centerAt = TUNE.rollerBeat * 0.7;
    const u = clamp(r.t / centerAt, 0, 1);
    const startX = r.side === 0 ? 300 : 760;
    const beadX = lerp(startX, 530, easeOut(u));
    ctx.fillStyle = "#fffaf2";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(280, 150, 500, 28, 14);
    fillStroke("#fffaf2", INK, 3);
    ctx.fillStyle = r.side === 0 ? "#ffce3a" : "#efe2cf";
    ctx.beginPath();
    ctx.arc(300, 164, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = r.side === 1 ? "#ffce3a" : "#efe2cf";
    ctx.beginPath();
    ctx.arc(760, 164, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffce3a";
    ctx.beginPath();
    ctx.arc(530, 164, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e24b32";
    ctx.beginPath();
    ctx.arc(beadX, 164, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "14px ZCOOL KuaiLe, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("左", 300, 168);
    ctx.fillText("右", 760, 168);
  }

  function easeOut(t) { return 1 - (1 - t) * (1 - t); }

  function renderPlow() {
    const p = G.plow || { row: 0, dist: 0.15, x: 0, trail: [], turning: 0 };
    const t = raceT();
    drawSky();
    ctx.fillStyle = mix("#e2b84a", "#f0a35a", t * 0.4);
    roundRect(48, 118, 864, 390, 18);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "rgba(120, 78, 20, 0.18)";
    ctx.lineWidth = 2;
    for (let y = 146; y < 490; y += 18) {
      ctx.beginPath();
      ctx.moveTo(70, y);
      ctx.lineTo(890, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#6b4423";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const d = i / 36;
      const x = 500 + plowTarget(d, p.row);
      const y = lerp(456, 168, d);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = "#e7d3a4";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = "#4a2e18";
    ctx.lineWidth = 10;
    ctx.beginPath();
    let started = false;
    for (const pt of p.trail) {
      const x = 500 + pt.x;
      const y = lerp(456, 168, pt.d);
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    if (started) ctx.stroke();

    const py = lerp(456, 168, clamp(p.dist, 0, 1));
    const px = 500 + p.x;
    ctx.fillStyle = "rgba(40,24,10,0.22)";
    ctx.beginPath();
    ctx.ellipse(px, py + 18, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6b4228";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - 16, py + 8);
    ctx.lineTo(px, py - 16);
    ctx.lineTo(px + 16, py + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CAST.you.shirt;
    roundRect(px - 12, py - 2, 24, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py - 8, 8, 0, Math.PI * 2);
    ctx.fillStyle = CAST.you.skin;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    roundRect(px - 7, py - 10, 14, 4, 2);
    ctx.fill();

    for (let i = 0; i < TUNE.plowRows; i++) {
      ctx.fillStyle = i < p.row ? "#1c140f" : "#fffaf2";
      ctx.strokeStyle = INK;
      roundRect(70, 132 + i * 28, 54, 22, 6);
      fillStroke(i < p.row ? "#1c140f" : "#fffaf2", INK, 2);
      ctx.fillStyle = i < p.row ? "#ffce3a" : INK;
      ctx.font = "14px ZCOOL KuaiLe, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${i + 1}垄`, 97, 144 + i * 28);
    }
    if (p.turning > 0) comicText("转弯", 500, 250, 36, "#ffce3a");
    else if (G.mode === "play") comicText("贴住浅色线", 760, 150, 22, "#fffaf2");
    drawBubble(G.bubble, 700, 360);
  }

  function renderFinish() {
    drawBackdrop(G.decor * 16);
    drawRunnersPack(G.titlePhase, 430);
    drawShadow(760, ROAD_Y, 0, 0.92);
    drawPerson(760, ROAD_Y, { look: CAST.coach, pose: "stand", scale: 0.92, phase: Math.sin(G.decor * 6) });
    comicText("完赛", 480, 150, 42, "#ffce3a");
  }

  function renderParticles() {
    for (const p of G.particles) {
      ctx.globalAlpha = clamp(p.life / (p.max || 0.6), 0, 1);
      ctx.fillStyle = p.color;
      if (p.kind === "grain") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 3);
        ctx.fillRect(-p.w / 2, -1.5, p.w, 3);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.w, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const f of G.floaters) {
      comicText(f.text, f.x, f.y, 26, f.color);
    }
  }

  function render() {
    fitCanvas();
    ctx.save();
    if (G.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    }
    if (G.mode === "title" || G.mode === "help") renderTitle();
    else if (G.mode === "finish") renderFinish();
    else {
      const type = courseNow().type;
      if (type === "run") renderRun();
      else if (type === "hoe") renderHoe();
      else if (type === "carry") renderCarry();
      else if (type === "roller") renderRoller();
      else renderPlow();
    }
    renderParticles();
    ctx.restore();
  }

  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(LW * dpr);
    const h = Math.round(LH * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncAudioButtons() {
    const label = G.audio ? "声音开" : "声音关";
    document.getElementById("btn-sound").textContent = label;
    document.getElementById("btn-sound").setAttribute("aria-pressed", G.audio ? "true" : "false");
    document.getElementById("btn-sound-title").textContent = label;
    document.getElementById("btn-sound-title").setAttribute("aria-pressed", G.audio ? "true" : "false");
  }

  function toggleAudio() {
    G.audio = !G.audio;
    saveAudio();
    syncAudioButtons();
    if (G.audio) sfx("ui");
  }

  const HOT = { run: null, hoe: "action", carry: null, roller: null, plow: null };

  function syncUI() {
    document.body.dataset.mode = G.mode;
    document.body.dataset.segment = String(G.segment);
    if (G.mode !== "play") return;
    const c = courseNow();
    const hud = document.getElementById("hud");
    hud.dataset.kind = c.kind;
    document.getElementById("hud-kicker").textContent = c.kicker;
    document.getElementById("hud-name").textContent = c.name;
    document.getElementById("hud-time").textContent = fmt(G.elapsed);
    document.getElementById("hud-fill").style.width = `${Math.round(progress01() * 100)}%`;
    let detail = "";
    let hot = null;
    if (c.type === "run" && G.run) {
      detail = `${Math.floor(G.run.distance)} / 1000 米`;
      const next = G.run.obstacles.find((o) => !o.resolved && o.m > G.run.distance);
      if (next && next.m - G.run.distance < 55) hot = next.kind === "branch" ? "down" : "action";
    } else if (c.type === "hoe" && G.hoe) {
      detail = `土块 ${G.hoe.hits} / ${TUNE.hoeNeed}`;
      hot = G.hoe.lastPos >= TUNE.hoeSweet ? "action" : null;
    } else if (c.type === "carry" && G.carry) {
      detail = `送到 ${Math.floor(G.carry.progress)}%`;
      if (G.carry.tilt > 8) hot = "left";
      else if (G.carry.tilt < -8) hot = "right";
    } else if (c.type === "roller" && G.roller) {
      detail = `连击 ${G.roller.combo} · ${G.roller.hits} / ${TUNE.rollerNeed}`;
      hot = G.roller.side === 0 ? "left" : "right";
    } else if (c.type === "plow" && G.plow) {
      detail = `第 ${Math.min(TUNE.plowRows, G.plow.row + 1)} / ${TUNE.plowRows} 垄`;
      if (G.plow.turning <= 0) {
        const look = plowTarget(Math.min(0.98, G.plow.dist + 0.05), G.plow.row);
        if (G.plow.x < look - 12) hot = "right";
        else if (G.plow.x > look + 12) hot = "left";
      }
    }
    document.getElementById("hud-detail").textContent = detail;
    const bar = document.getElementById("touchbar");
    bar.dataset.layout = c.type;
    const labels = {
      run: { down: "蹲下", action: "跳" },
      hoe: { action: "挥锄" },
      carry: { left: "向左压", right: "向右压" },
      roller: { left: "左推", right: "右推" },
      plow: { left: "犁向左", right: "犁向右" },
    }[c.type];
    ["left", "right", "down", "action"].forEach((name) => {
      const el = document.getElementById("t-" + name);
      if (labels[name]) el.textContent = labels[name];
      el.classList.toggle("hot", hot === name);
    });
    document.querySelectorAll("#pips li").forEach((li, i) => {
      li.classList.toggle("done", i < G.segment);
      li.classList.toggle("now", i === G.segment);
    });
    void HOT;
  }

  function buildStatic() {
    const pips = document.getElementById("pips");
    pips.innerHTML = COURSE.map((c) => `<li>${c.short}</li>`).join("");
    const help = document.getElementById("help-course");
    help.innerHTML = COURSE.map((c, i) => `<li><b>${i + 1} ${c.name}</b><span>${c.blurb}</span></li>`).join("");
  }

  function wire() {
    document.getElementById("btn-start").addEventListener("click", startRace);
    document.getElementById("btn-help").addEventListener("click", () => setMode("help"));
    document.getElementById("btn-help-back").addEventListener("click", () => setMode("title"));
    document.getElementById("btn-go").addEventListener("click", startSegment);
    document.getElementById("btn-resume").addEventListener("click", () => setMode("play"));
    document.getElementById("btn-quit").addEventListener("click", () => setMode("title"));
    document.getElementById("btn-retry").addEventListener("click", startRace);
    document.getElementById("btn-finish-title").addEventListener("click", () => { refreshBest(); setMode("title"); });
    document.getElementById("btn-pause").addEventListener("click", () => {
      document.getElementById("pause-name").textContent = courseNow().name;
      document.getElementById("pause-tip").textContent = courseNow().tip;
      setMode("pause");
    });
    document.getElementById("btn-sound").addEventListener("click", toggleAudio);
    document.getElementById("btn-sound-title").addEventListener("click", toggleAudio);
  }

  function loop(ts) {
    if (G.prev == null) G.prev = ts;
    const raw = Math.min(0.05, (ts - G.prev) / 1000);
    G.prev = ts;
    const steps = DEBUG ? G.scale : 1;
    for (let i = 0; i < steps; i++) update(raw);
    render();
    syncUI();
    if (!document.body.dataset.ready) document.body.dataset.ready = "1";
    requestAnimationFrame(loop);
  }

  window.addEventListener("error", (e) => {
    const el = document.getElementById("boot-error");
    el.hidden = false;
    el.textContent = "画面脚本出错了：" + (e.message || "未知错误");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && G.mode === "play") {
      document.getElementById("pause-name").textContent = courseNow().name;
      document.getElementById("pause-tip").textContent = courseNow().tip;
      setMode("pause");
    }
  });

  G.audio = loadAudio();
  buildStatic();
  wire();
  syncAudioButtons();
  refreshBest();
  setMode("title");

  if (DEBUG) {
    window.__HYROX__ = {
      G,
      COURSE,
      TUNE,
      setBot(v) { G.bot = !!v; },
      setScale(n) { G.scale = Math.max(0, n | 0); },
      step(dt, draw) {
        update(dt);
        if (draw !== false) {
          render();
          syncUI();
        } else {
          document.body.dataset.mode = G.mode;
          document.body.dataset.segment = String(G.segment);
        }
      },
      fmt,
    };
  }

  document.fonts.ready.then(() => requestAnimationFrame(loop));
})();
