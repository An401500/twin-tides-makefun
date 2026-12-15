'use strict';
/* Twin Tides — game logic.
   Two pictures of the same harbour; seven props on the right have
   been quietly changed. Click either picture to claim a change. */

(() => {
  const { W, H, SCENES } = TT;
  const canvas = document.getElementById('board');
  const g = canvas.getContext('2d');
  const PANEL_Y = 5, LEFT_X = 8, RIGHT_X = 652;
  const DIFF_COUNT = 7, HIT_R = 42;
  const RECOLOURS = ['#e4572e', '#14707a', '#f2b134', '#7a5fa0', '#4e9b47', '#ef6f9c', '#33566e'];
  const FLIPPABLE = new Set(['boat', 'cat', 'lamp', 'flag', 'kite', 'palm', 'house', 'tree', 'sign', 'cart', 'snowman', 'anchor']);

  /* seeded rng so a harbour can be replayed or shared */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const params = new URLSearchParams(location.search);
  const shotMode = params.has('shot');

  const state = {
    level: 0, seed: 1, diffs: [], found: new Set(), hints: 3,
    score: 0, mistakes: 0, combo: 0, startedAt: 0, elapsed: 0,
    running: false, won: false, lens: false, mouse: null,
    shakeUntil: 0, hintAt: null, sparkles: [], daily: false,
    doneLevels: new Set(),
  };

  const els = {
    found: document.getElementById('found'),
    clock: document.getElementById('clock'),
    score: document.getElementById('score'),
    hintBtn: document.getElementById('hintBtn'),
    lensBtn: document.getElementById('lensBtn'),
    dailyBtn: document.getElementById('dailyBtn'),
    sceneName: document.getElementById('sceneName'),
    sceneSub: document.getElementById('sceneSub'),
    dots: document.getElementById('dots'),
    overlay: document.getElementById('overlay'),
    ovTitle: document.getElementById('ovTitle'),
    ovStars: document.getElementById('ovStars'),
    ovText: document.getElementById('ovText'),
  };

  /* offscreen renders of each picture, repainted when the round changes */
  const leftCanvas = document.createElement('canvas');
  const rightCanvas = document.createElement('canvas');
  leftCanvas.width = rightCanvas.width = W;
  leftCanvas.height = rightCanvas.height = H;

  function cloneItems(scene) {
    return scene.items.map(it => ({ ...it }));
  }

  /* choose seven well-spread props and mutate the right-hand copies */
  function buildDiffs(scene, seed) {
    const rnd = mulberry32(seed * 7919 + state.level * 104729 + 13);
    const order = scene.items.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const picked = [];
    for (const minDist of [150, 118, 92, 0]) {
      for (const i of order) {
        if (picked.length >= DIFF_COUNT) break;
        if (picked.includes(i)) continue;
        const it = scene.items[i];
        if (it.x < 46 || it.x > W - 46 || it.y < 40 || it.y > H - 34) continue;
        if (picked.every(j => {
          const o = scene.items[j];
          return Math.hypot(o.x - it.x, o.y - it.y) >= minDist;
        })) picked.push(i);
      }
      if (picked.length >= DIFF_COUNT) break;
    }
    const kinds = ['hide', 'recolor', 'move', 'scale', 'flip', 'recolor', 'hide'];
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const right = cloneItems(scene);
    const diffs = picked.map((itemIdx, n) => {
      const orig = scene.items[itemIdx];
      const copy = right[itemIdx];
      let kind = kinds[n % kinds.length];
      if (kind === 'flip' && !FLIPPABLE.has(orig.k)) kind = 'recolor';
      let cx = orig.x, cy = orig.y;
      if (kind === 'hide') {
        copy.hidden = true;
      } else if (kind === 'recolor') {
        const pool = RECOLOURS.filter(c => c !== orig.c);
        copy.c = pool[Math.floor(rnd() * pool.length)];
        if (orig.c2) copy.c2 = pool[Math.floor(rnd() * pool.length)];
      } else if (kind === 'move') {
        const dx = (orig.x > W / 2 ? -1 : 1) * (30 + rnd() * 14);
        copy.x = orig.x + dx;
        cx = orig.x + dx / 2;
      } else if (kind === 'scale') {
        copy.s = (orig.s || 1) * (rnd() < 0.5 ? 1.42 : 0.66);
      } else if (kind === 'flip') {
        copy.flip = !orig.flip;
      }
      return { itemIdx, kind, x: cx, y: cy, r: HIT_R };
    });
    return { right, diffs };
  }

  function renderPanel(target, scene, items) {
    const c = target.getContext('2d');
    c.clearRect(0, 0, W, H);
    c.save();
    c.beginPath();
    c.roundRect(0, 0, W, H, 12);
    c.clip();
    TT.backdrop(c, scene, state.level);
    for (const it of items) if (!it.hidden) TT.paint(c, it);
    c.restore();
    c.strokeStyle = 'rgba(23,50,74,.65)';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(1.5, 1.5, W - 3, H - 3, 12);
    c.stroke();
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function syncHud() {
    els.found.textContent = state.found.size;
    els.score.textContent = state.score;
    els.clock.textContent = fmtTime(state.elapsed);
    els.hintBtn.textContent = 'Hint ×' + state.hints;
    els.hintBtn.disabled = state.hints <= 0 || state.won;
    els.lensBtn.classList.toggle('on', state.lens);
    els.dailyBtn.classList.toggle('on', state.daily);
    [...els.dots.children].forEach((d, i) => {
      d.className = 'dot' + (i === state.level ? ' cur' : state.doneLevels.has(i) ? ' done' : '');
    });
  }

  function startLevel(level, seed) {
    state.level = level;
    state.seed = seed;
    const scene = SCENES[level];
    const { right, diffs } = buildDiffs(scene, seed);
    state.diffs = diffs;
    state.found = new Set();
    state.hints = 3;
    state.score = 0;
    state.mistakes = 0;
    state.combo = 0;
    state.elapsed = 0;
    state.won = false;
    state.hintAt = null;
    state.sparkles = [];
    state.startedAt = performance.now();
    state.running = !shotMode;
    renderPanel(leftCanvas, scene, cloneItems(scene));
    renderPanel(rightCanvas, scene, right);
    els.sceneName.textContent = (level + 1) + '. ' + scene.name;
    els.sceneSub.textContent = scene.sub;
    els.overlay.classList.remove('show');
    syncHud();
  }

  function burst(x, y) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      state.sparkles.push({
        x, y, vx: Math.cos(a) * (0.7 + Math.random()),
        vy: Math.sin(a) * (0.7 + Math.random()) - 0.4,
        life: 1,
      });
    }
  }

  function ring(x, y, r, colour, width) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = width + 3.5;
    g.stroke();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.stroke();
  }

  function draw(now) {
    g.clearRect(0, 0, canvas.width, canvas.height);
    let dx = 0;
    if (now < state.shakeUntil) dx = Math.sin(now / 16) * 5;
    g.drawImage(leftCanvas, LEFT_X + dx, PANEL_Y);
    g.drawImage(rightCanvas, RIGHT_X + dx, PANEL_Y);

    /* found markers on both pictures */
    for (const i of state.found) {
      const d = state.diffs[i];
      for (const px of [LEFT_X, RIGHT_X]) {
        ring(px + d.x + dx, PANEL_Y + d.y, 30, '#e4572e', 4);
        g.beginPath();
        g.arc(px + d.x + 22 + dx, PANEL_Y + d.y - 22, 11, 0, Math.PI * 2);
        g.fillStyle = '#4e9b47'; g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
        g.beginPath();
        g.moveTo(px + d.x + 17 + dx, PANEL_Y + d.y - 22);
        g.lineTo(px + d.x + 21 + dx, PANEL_Y + d.y - 18);
        g.lineTo(px + d.x + 28 + dx, PANEL_Y + d.y - 27);
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
      }
    }

    /* hint pulse */
    if (state.hintAt && now < state.hintAt.until) {
      const d = state.diffs[state.hintAt.idx];
      const r = 34 + Math.sin(now / 130) * 7;
      for (const px of [LEFT_X, RIGHT_X]) {
        ring(px + d.x + dx, PANEL_Y + d.y, r, '#f2b134', 4.5);
      }
    }

    /* sparkles */
    state.sparkles = state.sparkles.filter(s => s.life > 0);
    for (const s of state.sparkles) {
      s.x += s.vx * 2.2; s.y += s.vy * 2.2; s.vy += 0.03; s.life -= 0.022;
      g.beginPath();
      g.arc(s.x, s.y, 3.4 * s.life + 0.6, 0, Math.PI * 2);
      g.fillStyle = 'rgba(242,177,52,' + Math.max(s.life, 0) + ')';
      g.fill();
    }

    /* magnifier */
    if (state.lens && state.mouse) {
      const { x, y } = state.mouse;
      const onLeft = x < RIGHT_X;
      const px = onLeft ? LEFT_X : RIGHT_X;
      const src = onLeft ? leftCanvas : rightCanvas;
      const lx = x - px, ly = y - PANEL_Y;
      if (lx >= 0 && lx <= W && ly >= 0 && ly <= H) {
        const R = 92, zoom = 2.1, half = R / zoom;
        g.save();
        g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#fff'; g.fillRect(x - R, y - R, R * 2, R * 2);
        g.drawImage(src, lx - half, ly - half, half * 2, half * 2, x - R, y - R, R * 2, R * 2);
        g.restore();
        g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2);
        g.strokeStyle = '#17324a'; g.lineWidth = 5; g.stroke();
        g.beginPath(); g.arc(x, y, R - 4, 0, Math.PI * 2);
        g.strokeStyle = '#f2b134'; g.lineWidth = 3; g.stroke();
        g.beginPath();
        g.moveTo(x + R * 0.72, y + R * 0.72);
        g.lineTo(x + R * 0.72 + 34, y + R * 0.72 + 34);
        g.strokeStyle = '#17324a'; g.lineWidth = 13; g.lineCap = 'round'; g.stroke();
      }
    }
    requestAnimationFrame(draw);
  }

  function starsFor() {
    const t = state.elapsed + state.mistakes * 12 + (3 - state.hints) * 15;
    return t <= 75 ? 3 : t <= 150 ? 2 : 1;
  }

  function win() {
    state.won = true;
    state.running = false;
    state.doneLevels.add(state.level);
    const bonus = Math.max(0, 300 - Math.floor(state.elapsed) * 2);
    state.score += bonus;
    const stars = starsFor();
    els.ovTitle.textContent = SCENES[state.level].name + ' cleared!';
    els.ovStars.innerHTML = '★'.repeat(stars) + '<span class="off">' + '★'.repeat(3 - stars) + '</span>';
    els.ovText.innerHTML =
      'All seven changes found in <b>' + fmtTime(state.elapsed) + '</b>' +
      (state.mistakes ? ' with ' + state.mistakes + ' wrong tap' + (state.mistakes > 1 ? 's' : '') : ', not one wrong tap') +
      '.<br>Score <b>' + state.score + '</b> (includes a ' + bonus + ' speed bonus).';
    document.getElementById('ovNext').textContent =
      state.level < SCENES.length - 1 ? 'Next harbour →' : 'Back to Dawn Fisherfolk';
    els.overlay.classList.add('show');
    TTAudio.win();
    syncHud();
  }

  function claim(x, y) {
    if (state.won) return;
    const onLeft = x >= LEFT_X && x < LEFT_X + W;
    const onRight = x >= RIGHT_X && x < RIGHT_X + W;
    if (!onLeft && !onRight) return;
    const lx = x - (onLeft ? LEFT_X : RIGHT_X);
    const ly = y - PANEL_Y;
    if (ly < 0 || ly > H) return;
    let best = -1, bestDist = 1e9;
    state.diffs.forEach((d, i) => {
      if (state.found.has(i)) return;
      const dist = Math.hypot(d.x - lx, d.y - ly);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    if (best >= 0 && bestDist <= state.diffs[best].r) {
      state.found.add(best);
      state.combo += 1;
      state.score += 100 + (state.combo - 1) * 20;
      const d = state.diffs[best];
      burst(LEFT_X + d.x, PANEL_Y + d.y);
      burst(RIGHT_X + d.x, PANEL_Y + d.y);
      if (state.hintAt && state.hintAt.idx === best) state.hintAt = null;
      TTAudio.found(state.combo);
      syncHud();
      if (state.found.size >= DIFF_COUNT) setTimeout(win, 650);
    } else {
      state.mistakes += 1;
      state.combo = 0;
      state.score = Math.max(0, state.score - 25);
      state.elapsed += 5;
      state.shakeUntil = performance.now() + 320;
      TTAudio.wrong();
      syncHud();
    }
  }

  function canvasPos(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * canvas.width / rect.width,
      y: (ev.clientY - rect.top) * canvas.height / rect.height,
    };
  }

  canvas.addEventListener('pointerdown', ev => {
    const p = canvasPos(ev);
    claim(p.x, p.y);
  });
  canvas.addEventListener('pointermove', ev => { state.mouse = canvasPos(ev); });
  canvas.addEventListener('pointerleave', () => { state.mouse = null; });

  function useHint() {
    if (state.hints <= 0 || state.won) return;
    const remaining = state.diffs.map((_, i) => i).filter(i => !state.found.has(i));
    if (!remaining.length) return;
    state.hints -= 1;
    state.score = Math.max(0, state.score - 50);
    state.hintAt = {
      idx: remaining[Math.floor(Math.random() * remaining.length)],
      until: performance.now() + 2600,
    };
    TTAudio.hint();
    syncHud();
  }

  function dailySeed() {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  els.hintBtn.addEventListener('click', useHint);
  els.lensBtn.addEventListener('click', () => {
    state.lens = !state.lens;
    TTAudio.click();
    syncHud();
  });
  els.dailyBtn.addEventListener('click', () => {
    state.daily = !state.daily;
    startLevel(state.level, state.daily ? dailySeed() : Math.floor(Math.random() * 1e6));
  });
  document.getElementById('ovReplay').addEventListener('click', () => {
    startLevel(state.level, state.daily ? dailySeed() : Math.floor(Math.random() * 1e6));
  });
  document.getElementById('ovNext').addEventListener('click', () => {
    startLevel((state.level + 1) % SCENES.length,
      state.daily ? dailySeed() : Math.floor(Math.random() * 1e6));
  });

  SCENES.forEach((scene, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot';
    dot.title = scene.name;
    dot.addEventListener('click', () => {
      startLevel(i, state.daily ? dailySeed() : Math.floor(Math.random() * 1e6));
    });
    els.dots.appendChild(dot);
  });

  document.addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase();
    if (k === 'h') useHint();
    else if (k === 'm') { state.lens = !state.lens; syncHud(); }
    else if (k === 'r') startLevel(state.level, state.seed);
    else if (k >= '1' && k <= '5') {
      startLevel(Number(k) - 1, state.daily ? dailySeed() : Math.floor(Math.random() * 1e6));
    }
  });

  /* clock */
  setInterval(() => {
    if (state.running && !state.won) {
      state.elapsed += 0.25;
      els.clock.textContent = fmtTime(state.elapsed);
    }
  }, 250);

  /* ---------- boot (shot mode stages a deterministic frame) ---------- */
  const bootLevel = Math.min(SCENES.length - 1, Math.max(0, Number(params.get('level') || 0)));
  const bootSeed = Number(params.get('seed') || 7);
  startLevel(bootLevel, bootSeed);
  if (shotMode) {
    const preFound = Math.min(DIFF_COUNT, Number(params.get('found') || 0));
    for (let i = 0; i < preFound; i++) state.found.add(i);
    state.score = preFound * 120;
    state.elapsed = Number(params.get('time') || 47);
    if (params.get('lens')) {
      state.lens = true;
      const d = state.diffs[Math.min(preFound, DIFF_COUNT - 1)];
      state.mouse = { x: RIGHT_X + d.x, y: PANEL_Y + d.y };
    }
    if (params.get('win')) {
      for (let i = 0; i < DIFF_COUNT; i++) state.found.add(i);
      state.score = 940;
      state.elapsed = 58;
      win();
    }
    syncHud();
  }
  requestAnimationFrame(draw);
})();
