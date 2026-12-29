/* Hana no Mar — loop principal, física, exploração e UI. */
(function () {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const chartCanvas = document.getElementById("chart-canvas");
  const chartCtx = chartCanvas.getContext("2d");
  const sprites = HanaSprites.build();
  const audio = HanaAudio.create();
  const W = HanaWorld;
  const SAVE_KEY = "hana-no-mar-save-v1";
  const VIEW_W = 480;
  const VIEW_H = 270;

  const keys = new Set();
  const just = new Set();
  const touch = {
    active: false,
    pointerId: null,
    x: 0,
    y: 0,
    boost: false,
    shown: false,
  };

  const ui = {
    hud: document.getElementById("hud"),
    title: document.getElementById("title"),
    help: document.getElementById("help"),
    pause: document.getElementById("pause"),
    dialogue: document.getElementById("dialogue"),
    shop: document.getElementById("shop"),
    chart: document.getElementById("chart"),
    ending: document.getElementById("ending"),
    prompt: document.getElementById("prompt"),
    toast: document.getElementById("toast"),
    place: document.getElementById("hud-place"),
    quest: document.getElementById("hud-quest"),
    coins: document.getElementById("hud-coins"),
    hull: document.getElementById("hud-hull"),
    mute: document.getElementById("btn-mute"),
    continueBtn: document.getElementById("btn-continue"),
    dlgName: document.getElementById("dlg-name"),
    dlgText: document.getElementById("dlg-text"),
    shopCoins: document.getElementById("shop-coins"),
    shopList: document.getElementById("shop-list"),
  };

  const maps = W.islandMaps();
  let toastTimer = 0;
  let last = performance.now();
  let waveT = 0;
  let footT = 0;

  function animFrame() {
    return Math.floor(waveT * 2) & 1;
  }

  function defaultState() {
    return {
      mode: "title",
      paused: false,
      x: 780,
      y: 2140,
      angle: -Math.PI / 2,
      speed: 0,
      hull: 100,
      coins: 8,
      shells: 0,
      fragments: [],
      upgrades: { sails: false, hull: false, lantern: false, nose: false },
      salvaged: {},
      dug: {},
      picked: {},
      talked: {},
      islandId: null,
      hx: 0,
      hy: 0,
      facing: "down",
      walk: 0,
      barkT: 0,
      digT: 0,
      boostT: 0,
      invuln: 0,
      fog: new Uint8Array(Math.ceil(W.WORLD_W / W.FOG) * Math.ceil(W.WORLD_H / W.FOG)),
      seenEnding: false,
      auroraOpen: false,
    };
  }

  let state = defaultState();
  let dialogueQueue = [];
  let dialogueName = "";

  function fogIndex(x, y) {
    const cols = Math.ceil(W.WORLD_W / W.FOG);
    const cx = Math.max(0, Math.min(cols - 1, Math.floor(x / W.FOG)));
    const cy = Math.max(0, Math.min(Math.ceil(W.WORLD_H / W.FOG) - 1, Math.floor(y / W.FOG)));
    return cy * cols + cx;
  }

  function revealFog(x, y, radius) {
    const r = radius || 3;
    const cols = Math.ceil(W.WORLD_W / W.FOG);
    const rows = Math.ceil(W.WORLD_H / W.FOG);
    const cx = Math.floor(x / W.FOG);
    const cy = Math.floor(y / W.FOG);
    for (let j = cy - r; j <= cy + r; j++) {
      for (let i = cx - r; i <= cx + r; i++) {
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) state.fog[j * cols + i] = 1;
      }
    }
  }

  function saveGame() {
    if (state.mode === "title") return;
    const data = {
      ...state,
      fog: Array.from(state.fog),
      mode: state.islandId ? "island" : "sea",
      paused: false,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      state = defaultState();
      Object.assign(state, data);
      state.fog = Uint8Array.from(data.fog || []);
      if (state.fog.length !== defaultState().fog.length) state.fog = defaultState().fog;
      state.paused = false;
      state.mode = data.islandId ? "island" : "sea";
      return true;
    } catch (err) {
      return false;
    }
  }

  function hasSave() {
    return !!localStorage.getItem(SAVE_KEY);
  }

  function show(el) { el.classList.remove("hidden"); }
  function hide(el) { el.classList.add("hidden"); }

  function toast(msg) {
    ui.toast.textContent = msg;
    show(ui.toast);
    toastTimer = 2.4;
  }

  function promptText(hit) {
    if (!document.body.classList.contains("touch-ui")) return hit.text;
    return hit.text.replace(/^E \/ Espaço — /, "");
  }

  function setPrompt(msg) {
    if (!msg) hide(ui.prompt);
    else {
      ui.prompt.textContent = msg;
      show(ui.prompt);
    }
  }

  function updateHud() {
    ui.place.textContent = state.islandId
      ? (W.ISLANDS.find((i) => i.id === state.islandId) || {}).name
      : "Mar Aberto";
    ui.quest.textContent = "Fragmentos " + state.fragments.length + "/4";
    ui.coins.textContent = "Conchas " + state.coins;
    ui.hull.textContent = "Casco " + Math.round(state.hull);
    ui.mute.textContent = audio.isMuted() ? "×" : "♪";
  }

  function hideOverlays() {
    hide(ui.title);
    hide(ui.help);
    hide(ui.pause);
    hide(ui.dialogue);
    hide(ui.shop);
    hide(ui.chart);
    hide(ui.ending);
  }

  function startPlay(fromSave) {
    audio.unlock();
    hideOverlays();
    show(ui.hud);
    if (!fromSave) {
      state = defaultState();
      state.mode = "sea";
      revealFog(state.x, state.y, 4);
      toast("Bem-vinda ao mar, Hana! Siga até o cais do Porto Patinha.");
    } else {
      state.mode = state.islandId ? "island" : "sea";
    }
    updateHud();
    saveGame();
    setTouchVisible(touch.shown || isTouchPreferred());
  }

  function islandAt(x, y) {
    return W.ISLANDS.find((isl) => {
      const dx = (x - isl.x) / isl.rx;
      const dy = (y - isl.y) / isl.ry;
      return dx * dx + dy * dy <= 1;
    });
  }

  function nearDock(isl) {
    const dx = state.x - isl.dockX;
    const dy = state.y - isl.dockY;
    return dx * dx + dy * dy < 46 * 46;
  }

  function auroraBlocked() {
    return state.fragments.length < 4;
  }

  function maxSpeed() {
    return state.upgrades.sails ? 118 : 88;
  }

  function hullMax() {
    return state.upgrades.hull ? 140 : 100;
  }

  function damage(amount) {
    if (state.invuln > 0) return;
    const dmg = state.upgrades.hull ? amount * 0.45 : amount;
    state.hull = Math.max(0, state.hull - dmg);
    state.invuln = 0.8;
    audio.bump();
    if (state.hull <= 0) {
      state.hull = hullMax() * 0.6;
      state.x = 780;
      state.y = 2140;
      state.speed = 0;
      toast("O casco cedeu! A maré trouxe a Hana de volta ao porto.");
    } else {
      toast("Cuidado com o recife!");
    }
  }

  function collectFragment(id) {
    if (state.fragments.includes(id)) return;
    state.fragments.push(id);
    audio.treasure();
    toast("Fragmento da Bússola Estelar recuperado! (" + state.fragments.length + "/4)");
    if (state.fragments.length >= 4) {
      state.auroraOpen = true;
      toast("A névoa do norte se abre. A Ilha da Aurora espera.");
    }
    saveGame();
  }

  function openDialogue(name, lines) {
    dialogueName = name;
    dialogueQueue = lines.slice();
    ui.dlgName.textContent = name;
    ui.dlgText.textContent = dialogueQueue.shift() || "";
    document.getElementById("btn-dlg").textContent = dialogueQueue.length ? "Continuar" : "Fechar";
    show(ui.dialogue);
    setPrompt("");
    state.paused = true;
  }

  function advanceDialogue() {
    if (dialogueQueue.length) {
      ui.dlgText.textContent = dialogueQueue.shift();
      document.getElementById("btn-dlg").textContent = dialogueQueue.length ? "Continuar" : "Fechar";
      return;
    }
    hide(ui.dialogue);
    state.paused = false;
  }

  function openShop() {
    ui.shopCoins.textContent = "Conchas: " + state.coins;
    ui.shopList.innerHTML = "";
    W.SHOP.forEach((item) => {
      const owned = state.upgrades[item.id];
      const row = document.createElement("div");
      row.className = "shop-item";
      row.innerHTML = "<div><b>" + item.name + "</b><small>" + item.desc + "</small></div>";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = owned ? "Comprado" : item.cost + " conchas";
      btn.disabled = owned || state.coins < item.cost;
      btn.addEventListener("click", () => {
        if (state.upgrades[item.id] || state.coins < item.cost) return;
        state.coins -= item.cost;
        state.upgrades[item.id] = true;
        if (item.id === "hull") state.hull = Math.min(hullMax(), state.hull + 40);
        audio.buy();
        toast(item.name + " instalada no veleiro!");
        openShop();
        updateHud();
        saveGame();
      });
      row.appendChild(btn);
      ui.shopList.appendChild(row);
    });
    show(ui.shop);
    setPrompt("");
    state.paused = true;
  }

  function drawChart() {
    const cw = chartCanvas.width;
    const ch = chartCanvas.height;
    chartCtx.fillStyle = "#0d3c4a";
    chartCtx.fillRect(0, 0, cw, ch);
    const cols = Math.ceil(W.WORLD_W / W.FOG);
    const rows = Math.ceil(W.WORLD_H / W.FOG);
    const sx = cw / cols;
    const sy = ch / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!state.fog[y * cols + x]) {
          chartCtx.fillStyle = "#071820";
          chartCtx.fillRect(x * sx, y * sy, sx + 0.5, sy + 0.5);
        }
      }
    }
    W.ISLANDS.forEach((isl) => {
      const revealed = state.fog[fogIndex(isl.x, isl.y)];
      if (!revealed && isl.id !== "porto") return;
      chartCtx.fillStyle = isl.biome === "aurora" ? "#d7eef8" : isl.biome === "coral" ? "#e36b5a" : "#e6c98a";
      chartCtx.beginPath();
      chartCtx.ellipse(isl.x / W.WORLD_W * cw, isl.y / W.WORLD_H * ch, 10, 7, 0, 0, Math.PI * 2);
      chartCtx.fill();
      chartCtx.fillStyle = "#f4e7c8";
      chartCtx.font = "8px sans-serif";
      chartCtx.fillText(isl.name, isl.x / W.WORLD_W * cw - 18, isl.y / W.WORLD_H * ch - 10);
    });
    chartCtx.fillStyle = "#f0c14a";
    chartCtx.fillRect(state.x / W.WORLD_W * cw - 2, state.y / W.WORLD_H * ch - 2, 4, 4);
  }

  function openChart() {
    drawChart();
    show(ui.chart);
    setPrompt("");
    state.paused = true;
  }

  function closeChart() {
    hide(ui.chart);
    state.paused = false;
  }

  function tileSolid(ch) {
    return ch === "~" || ch === "T" || ch === "P" || ch === "H" || ch === "h" || ch === "O" || ch === "o" || ch === "L" || ch === "l" || ch === "W" || ch === "w" || ch === "R";
  }

  function mapOf() {
    return maps[state.islandId];
  }

  function tileAt(px, py) {
    const m = mapOf();
    const tx = Math.floor(px / W.TILE);
    const ty = Math.floor(py / W.TILE);
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return "~";
    return m.tiles[ty][tx];
  }

  function canWalk(nx, ny) {
    const pts = [
      [nx - 6, ny - 2],
      [nx + 6, ny - 2],
      [nx - 6, ny + 8],
      [nx + 6, ny + 8],
    ];
    return pts.every(([x, y]) => !tileSolid(tileAt(x, y)));
  }

  function nearbyInteract() {
    if (state.mode === "sea") {
      for (const isl of W.ISLANDS) {
        if (nearDock(isl)) {
          if (isl.id === "aurora" && auroraBlocked()) {
            return { kind: "locked", text: "A névoa impede a atracação. Reúna os 4 fragmentos." };
          }
          return { kind: "dock", island: isl, text: "E / Espaço — Atracar em " + isl.name };
        }
      }
      return null;
    }
    const m = mapOf();
    const tx = Math.floor(state.hx / W.TILE);
    const ty = Math.floor(state.hy / W.TILE);
    for (let y = ty - 1; y <= ty + 1; y++) {
      for (let x = tx - 1; x <= tx + 1; x++) {
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
        const ch = m.tiles[y][x];
        const key = state.islandId + ":" + x + ":" + y;
        if (ch === "D") return { kind: "board", text: "E / Espaço — Embarcar" };
        if (ch === "O") return { kind: "shop", text: "E / Espaço — Entrar na loja" };
        if (W.NPCS[ch]) return { kind: "npc", ch, x, y, text: "E / Espaço — Falar com " + W.NPCS[ch].name };
        if (ch === "X" && !state.dug[key]) return { kind: "dig", x, y, key, text: "E / Espaço — Cavar" };
        if (ch === "S" && !state.picked[key]) return { kind: "shell", x, y, key, text: "E / Espaço — Pegar concha" };
        if (ch === "F" && !state.picked[key]) return { kind: "frag", x, y, key, text: "E / Espaço — Pegar fragmento" };
        if (ch === "C" && !state.picked[key]) return { kind: "chest", x, y, key, text: "E / Espaço — Abrir baú" };
      }
    }
    return null;
  }

  function doInteract() {
    const hit = nearbyInteract();
    if (!hit) return;
    if (hit.kind === "locked") {
      toast(hit.text);
      return;
    }
    if (hit.kind === "dock") {
      if (hit.island.id === "aurora" && auroraBlocked()) {
        toast("A passagem da Aurora ainda está fechada.");
        return;
      }
      state.mode = "island";
      state.islandId = hit.island.id;
      const m = mapOf();
      state.hx = m.spawnX;
      state.hy = m.spawnY;
      state.facing = "up";
      state.speed = 0;
      audio.dock();
      toast("Hana desembarca em " + hit.island.name + ".");
      saveGame();
      return;
    }
    if (hit.kind === "board") {
      const isl = W.ISLANDS.find((i) => i.id === state.islandId);
      state.mode = "sea";
      state.islandId = null;
      state.x = isl.dockX;
      state.y = isl.dockY + 18;
      state.angle = Math.PI / 2;
      state.speed = 0;
      audio.dock();
      toast("De volta ao veleiro!");
      saveGame();
      return;
    }
    if (hit.kind === "shop") {
      openShop();
      return;
    }
    if (hit.kind === "npc") {
      const npc = W.NPCS[hit.ch];
      state.talked[state.islandId + ":" + hit.ch] = true;
      openDialogue(npc.name, npc.lines);
      if (state.islandId === "aurora" && !state.seenEnding) {
        state.seenEnding = true;
      }
      saveGame();
      return;
    }
    if (hit.kind === "dig") {
      state.dug[hit.key] = true;
      state.digT = 0.45;
      audio.dig();
      const reward = 5 + Math.floor(Math.random() * 4);
      state.coins += reward;
      toast("Hana cavou e achou " + reward + " conchas!");
      audio.coin();
      saveGame();
      return;
    }
    if (hit.kind === "shell") {
      state.picked[hit.key] = true;
      state.coins += 3;
      audio.coin();
      toast("Uma concha brilhante!");
      saveGame();
      return;
    }
    if (hit.kind === "frag") {
      state.picked[hit.key] = true;
      collectFragment(state.islandId);
      saveGame();
      return;
    }
    if (hit.kind === "chest") {
      state.picked[hit.key] = true;
      state.coins += 12;
      audio.treasure();
      toast("O baú da Aurora guarda 12 conchas e um vento bom.");
      if (!state.seenEnding) {
        state.seenEnding = true;
        show(ui.ending);
        state.paused = true;
      }
      saveGame();
    }
  }

  function bark() {
    if (state.mode === "title" || state.paused) return;
    state.barkT = 0.4;
    audio.bark();
    if (state.mode === "island") {
      const m = mapOf();
      let found = false;
      for (let y = 0; y < m.h; y++) {
        for (let x = 0; x < m.w; x++) {
          const ch = m.tiles[y][x];
          const key = state.islandId + ":" + x + ":" + y;
          const dx = x * W.TILE - state.hx;
          const dy = y * W.TILE - state.hy;
          if (dx * dx + dy * dy > 70 * 70) continue;
          if ((ch === "X" && !state.dug[key]) || (ch === "F" && !state.picked[key]) || (ch === "S" && !state.picked[key])) {
            found = true;
          }
        }
      }
      toast(found ? "Au! O faro da Hana sentiu algo enterrado por perto." : "Au au! Só vento e maresia.");
    } else {
      toast("Au! A Hana late para as gaivotas.");
    }
  }

  function stickMag() {
    return Math.hypot(touch.x, touch.y);
  }

  function updateSea(dt) {
    const left = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
    const right = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
    const up = keys.has("ArrowUp") || keys.has("w") || keys.has("W");
    const down = keys.has("ArrowDown") || keys.has("s") || keys.has("S");
    const boost = keys.has("Shift") || touch.boost;
    const mag = stickMag();

    if (left) state.angle -= 2.3 * dt;
    if (right) state.angle += 2.3 * dt;
    if (up) state.speed += (boost ? 90 : 62) * dt;
    if (down) state.speed -= 70 * dt;

    if (mag > 0.18) {
      const target = Math.atan2(touch.y, touch.x);
      let diff = target - state.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-3.4 * dt, Math.min(3.4 * dt, diff));
      state.angle += turn;
      const aligned = Math.max(0.25, Math.cos(diff));
      state.speed += (boost ? 96 : 68) * mag * aligned * dt;
    }

    if (boost && (up || mag > 0.18)) {
      state.boostT = 0.2;
      if (Math.random() < 0.08) audio.sail();
    }
    state.speed *= Math.pow(0.28, dt);
    const cap = maxSpeed() * (boost ? 1.28 : 1);
    state.speed = Math.max(-28, Math.min(cap, state.speed));

    let nx = state.x + Math.cos(state.angle) * state.speed * dt;
    let ny = state.y + Math.sin(state.angle) * state.speed * dt;

    W.SEA_POIS.forEach((p) => {
      if (p.type === "current" && nx > p.x && nx < p.x + p.w && ny > p.y && ny < p.y + p.h) {
        nx += p.vx * dt;
        ny += p.vy * dt;
      }
      if (p.type === "whirl") {
        const dx = nx - p.x;
        const dy = ny - p.y;
        const d = Math.hypot(dx, dy);
        if (d < p.r && d > 4) {
          nx -= (dx / d) * 28 * dt;
          ny -= (dy / d) * 28 * dt;
          state.angle += 1.4 * dt;
        }
      }
      if (p.type === "reef") {
        const d = Math.hypot(nx - p.x, ny - p.y);
        if (d < p.r + 10) {
          const push = (p.r + 10 - d) || 1;
          nx += ((nx - p.x) / (d || 1)) * push;
          ny += ((ny - p.y) / (d || 1)) * push;
          if (Math.abs(state.speed) > 30) damage(10);
          state.speed *= 0.4;
        }
      }
      if (p.type === "barrel" && !state.salvaged[p.id]) {
        if (Math.hypot(nx - p.x, ny - p.y) < 18) {
          state.salvaged[p.id] = true;
          state.coins += p.coins;
          audio.coin();
          toast("Salvou um barril: +" + p.coins + " conchas.");
          saveGame();
        }
      }
    });

    const hit = islandAt(nx, ny);
    if (hit) {
      const docking = nearDock(hit) || Math.hypot(nx - hit.dockX, ny - hit.dockY) < 50;
      if (!docking) {
        const dx = nx - hit.x;
        const dy = ny - hit.y;
        const ang = Math.atan2(dy / hit.ry, dx / hit.rx);
        nx = hit.x + Math.cos(ang) * hit.rx * 1.02;
        ny = hit.y + Math.sin(ang) * hit.ry * 1.02;
        if (Math.abs(state.speed) > 40) damage(8);
        state.speed *= 0.3;
      }
    }

    if (auroraBlocked()) {
      const aurora = W.ISLANDS.find((i) => i.id === "aurora");
      if (Math.hypot(nx - aurora.x, ny - aurora.y) < 340) {
        if (!state.upgrades.lantern) {
          nx = state.x;
          ny = state.y;
          state.speed *= 0.2;
          if (Math.random() < 0.02) toast("Uma névoa densa esconde o norte. A bússola ainda está incompleta.");
        }
      }
    }

    state.x = Math.max(40, Math.min(W.WORLD_W - 40, nx));
    state.y = Math.max(40, Math.min(W.WORLD_H - 40, ny));
    revealFog(state.x, state.y, state.upgrades.lantern ? 5 : 3);
    if (Math.abs(state.speed) > 20 && Math.random() < 0.03) audio.wave();
    if (state.invuln > 0) state.invuln -= dt;
    if (state.boostT > 0) state.boostT -= dt;
  }

  function updateIsland(dt) {
    const left = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
    const right = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
    const up = keys.has("ArrowUp") || keys.has("w") || keys.has("W");
    const down = keys.has("ArrowDown") || keys.has("s") || keys.has("S");
    const dash = keys.has("Shift") || touch.boost;
    let vx = 0;
    let vy = 0;
    if (left) vx -= 1;
    if (right) vx += 1;
    if (up) vy -= 1;
    if (down) vy += 1;
    const mag = stickMag();
    if (mag > 0.18) {
      vx = touch.x;
      vy = touch.y;
    }
    if (vx || vy) {
      const len = Math.hypot(vx, vy) || 1;
      const strength = mag > 0.18 ? Math.min(1, mag) : 1;
      const spd = (dash ? 92 : 64) * strength;
      const nx = state.hx + (vx / len) * spd * dt;
      const ny = state.hy + (vy / len) * spd * dt;
      if (canWalk(nx, state.hy)) state.hx = nx;
      if (canWalk(state.hx, ny)) state.hy = ny;
      if (Math.abs(vx) > Math.abs(vy)) state.facing = vx < 0 ? "left" : "right";
      else state.facing = vy < 0 ? "up" : "down";
      state.walk += dt * 8;
      footT += dt;
      if (footT > 0.28) {
        footT = 0;
        audio.step();
      }
    }
    if (state.digT > 0) state.digT -= dt;
    if (state.barkT > 0) state.barkT -= dt;

    if (state.islandId === "aurora" && state.seenEnding && !ui.ending.classList.contains("hidden") === false) {
      /* ending handled on chest */
    }
  }

  function camSea() {
    return {
      x: Math.max(0, Math.min(W.WORLD_W - VIEW_W, state.x - VIEW_W / 2)),
      y: Math.max(0, Math.min(W.WORLD_H - VIEW_H, state.y - VIEW_H / 2)),
    };
  }

  function camIsland() {
    const m = mapOf();
    const mw = m.w * W.TILE;
    const mh = m.h * W.TILE;
    return {
      x: Math.max(0, Math.min(Math.max(0, mw - VIEW_W), state.hx - VIEW_W / 2)),
      y: Math.max(0, Math.min(Math.max(0, mh - VIEW_H), state.hy - VIEW_H / 2)),
    };
  }

  function drawWater(cam) {
    ctx.fillStyle = "#187888";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const drift = Math.floor(waveT * 10);
    for (let y = -8; y < VIEW_H + 8; y += 8) {
      for (let x = -12; x < VIEW_W + 12; x += 12) {
        const wx = x + cam.x;
        const wy = y + cam.y;
        const band = ((Math.floor(wx / 12) + Math.floor(wy / 8) + Math.floor(drift / 6)) & 3);
        if (band === 0) {
          ctx.fillStyle = "#1f8b9a";
          ctx.fillRect(x, y, 12, 8);
        } else if (band === 2) {
          ctx.fillStyle = "#146e7e";
          ctx.fillRect(x + 3, y + 2, 5, 2);
        }
        const foam = Math.sin((wx + drift) * 0.08 + wy * 0.05);
        if (foam > 0.92) {
          ctx.fillStyle = "#d7f4f2";
          ctx.fillRect(x + ((drift + x) & 3), y + 3, 4, 1);
        }
      }
    }
  }

  function drawIslandSea(isl, cam) {
    const x = isl.x - cam.x;
    const y = isl.y - cam.y;
    if (x < -isl.rx - 40 || y < -isl.ry - 40 || x > VIEW_W + isl.rx || y > VIEW_H + isl.ry) return;
    ctx.fillStyle = "#d7f4f2";
    ctx.beginPath();
    ctx.ellipse(x, y, isl.rx + 10, isl.ry + 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isl.biome === "aurora" ? "#d5e6f2" : "#e6c98a";
    ctx.beginPath();
    ctx.ellipse(x, y, isl.rx, isl.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isl.biome === "aurora" ? "#eef6fb" : isl.biome === "coral" ? "#e89a8a" : isl.biome === "wreck" ? "#c9a45e" : "#3f9a4a";
    ctx.beginPath();
    ctx.ellipse(x, y - 6, isl.rx * 0.72, isl.ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    const frame = animFrame();
    const tree = (isl.biome === "aurora" || isl.biome === "farol") ? sprites.pine[frame] : sprites.palm[frame];
    [[-48, -18], [-22, -36], [10, -40], [36, -16], [-8, 8], [28, 18], [-40, 16]].forEach(([ox, oy]) => {
      ctx.drawImage(tree, x + ox, y + oy);
    });
    if (isl.id === "porto") ctx.drawImage(sprites.shop, x - 10, y - 24);
    if (isl.id === "farol") ctx.drawImage(sprites.lighthouse[frame], x - 8, y - 40);
    if (isl.id === "naufragios") ctx.drawImage(sprites.wreck, x - 20, y - 8);
    ctx.drawImage(sprites.dock, isl.dockX - cam.x - 8, isl.dockY - cam.y - 8);
    ctx.fillStyle = "#fff4d2";
    ctx.font = "8px sans-serif";
    ctx.fillText(isl.name, x - 28, y - isl.ry - 8);

    if (isl.id === "aurora" && auroraBlocked()) {
      ctx.fillStyle = state.upgrades.lantern ? "rgba(220,230,240,0.28)" : "rgba(210,220,230,0.62)";
      ctx.beginPath();
      ctx.ellipse(x, y, isl.rx + 80, isl.ry + 70, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSea() {
    const cam = camSea();
    drawWater(cam);

    // clouds
    ctx.fillStyle = "rgba(244,247,250,0.55)";
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 420 + waveT * 12) % (W.WORLD_W + 80)) - cam.x;
      const cy = 30 + (i * 37) % 80;
      ctx.fillRect(cx, cy, 28, 8);
      ctx.fillRect(cx + 8, cy - 4, 16, 6);
    }
    // birds
    ctx.fillStyle = "#f4e7c8";
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 510 + waveT * 28) % (W.WORLD_W + 40)) - cam.x;
      const by = 50 + Math.sin(waveT + i) * 10 + i * 12;
      ctx.fillRect(bx, by, 3, 1);
      ctx.fillRect(bx + 3, by - 1, 2, 1);
    }

    W.SEA_POIS.forEach((p) => {
      const x = p.x - cam.x;
      const y = p.y - cam.y;
      if (p.type === "current") {
        ctx.fillStyle = "rgba(180, 240, 230, 0.18)";
        ctx.fillRect(p.x - cam.x, p.y - cam.y, p.w, p.h);
      } else if (p.type === "whirl") {
        ctx.strokeStyle = "rgba(220,240,255,0.55)";
        ctx.beginPath();
        ctx.arc(x, y, p.r * (0.6 + 0.1 * Math.sin(waveT * 3)), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === "reef") {
        ctx.fillStyle = "#6d7380";
        ctx.beginPath();
        ctx.ellipse(x, y, p.r, p.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#454b56";
        ctx.fillRect(x - 4, y - 6, 6, 5);
      } else if (p.type === "barrel" && !state.salvaged[p.id]) {
        ctx.drawImage(sprites.barrel, x - 4, y - 4);
      } else if (p.type === "buoy") {
        ctx.drawImage(sprites.buoy, x - 4, y - 6 + Math.sin(waveT * 3 + p.x) * 1.5);
      } else if (p.type === "fish") {
        const jump = Math.max(0, Math.sin(waveT * 2 + p.x));
        if (jump > 0.4) ctx.drawImage(sprites.fish, x, y - jump * 10);
      }
    });

    W.ISLANDS.forEach((isl) => drawIslandSea(isl, cam));

    // wake
    ctx.fillStyle = "rgba(215,244,242,0.55)";
    for (let i = 1; i <= 5; i++) {
      const wx = state.x - Math.cos(state.angle) * i * 8 - cam.x;
      const wy = state.y - Math.sin(state.angle) * i * 8 - cam.y;
      ctx.fillRect(wx, wy, 3, 2);
    }

    ctx.save();
    ctx.translate(state.x - cam.x, state.y - cam.y + Math.sin(waveT * 3) * 1.2);
    ctx.rotate(state.angle + Math.PI / 2);
    ctx.drawImage(state.boostT > 0 ? sprites.boatBoost : sprites.boat, -24, -20);
    ctx.restore();

    // minimap
    const mm = 54;
    ctx.fillStyle = "rgba(8,20,28,0.7)";
    ctx.fillRect(VIEW_W - mm - 6, VIEW_H - mm - 6, mm, mm);
    W.ISLANDS.forEach((isl) => {
      if (!state.fog[fogIndex(isl.x, isl.y)] && isl.id !== "porto") return;
      ctx.fillStyle = "#e6c98a";
      ctx.fillRect(VIEW_W - mm - 6 + (isl.x / W.WORLD_W) * mm, VIEW_H - mm - 6 + (isl.y / W.WORLD_H) * mm, 3, 3);
    });
    ctx.fillStyle = "#f0c14a";
    ctx.fillRect(VIEW_W - mm - 6 + (state.x / W.WORLD_W) * mm, VIEW_H - mm - 6 + (state.y / W.WORLD_H) * mm, 2, 2);
  }

  function tileColor(ch, biome) {
    if (ch === "~") return "#1d7a8c";
    if (ch === "s" || ch === "d") return "#e6c98a";
    if (ch === "i") return "#d5e6f2";
    if (ch === "n") return "#eef6fb";
    if (ch === "c") return "#e7b0a0";
    if (ch === "g") return biome === "wreck" ? "#6a8a48" : "#3f9a4a";
    if (ch === "D") return "#8a5a32";
    if (ch === "h" || ch === "o" || ch === "l" || ch === "w") return biome === "aurora" ? "#eef6fb" : "#3f9a4a";
    return biome === "aurora" ? "#eef6fb" : "#3f9a4a";
  }

  function drawIsland() {
    const m = mapOf();
    const isl = W.ISLANDS.find((i) => i.id === state.islandId);
    const cam = camIsland();
    ctx.fillStyle = "#146878";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const frame = animFrame();
    for (let y = 0; y < m.h; y++) {
      for (let x = 0; x < m.w; x++) {
        const ch = m.tiles[y][x];
        const px = x * W.TILE - cam.x;
        const py = y * W.TILE - cam.y;
        if (px < -16 || py < -24 || px > VIEW_W || py > VIEW_H) continue;
        ctx.fillStyle = tileColor(ch, isl.biome);
        ctx.fillRect(px, py, W.TILE, W.TILE);
        if (ch === "g" || ch === "c" || ch === "n") {
          ctx.fillStyle = ch === "n" ? "#d5e6f2" : ch === "c" ? "#f0c2b4" : "#4eae56";
          if (((x * 3 + y * 5) & 3) === 0) ctx.fillRect(px + 4, py + 6, 2, 2);
          if (((x * 7 + y) & 5) === 0) ctx.fillRect(px + 10, py + 3, 2, 1);
        }
        if (ch === "~" && ((x + y + Math.floor(waveT * 2)) % 5 === 0)) {
          ctx.fillStyle = "#d7f4f2";
          ctx.fillRect(px + 4, py + 7, 4, 1);
        }
        if (ch === "T") ctx.drawImage(sprites.palm[frame], px, py - 8);
        if (ch === "P") ctx.drawImage(sprites.pine[frame], px, py - 8);
        if (ch === "H") ctx.drawImage(sprites.house, px - 8, py - 28, 48, 42);
        if (ch === "O") ctx.drawImage(sprites.shop, px - 6, py - 30, 54, 45);
        if (ch === "L") ctx.drawImage(sprites.lighthouse[frame], px - 6, py - 48, 30, 60);
        if (ch === "W") ctx.drawImage(sprites.wreck, px - 8, py - 8, 54, 30);
        if (ch === "R") {
          ctx.fillStyle = "#e36b5a";
          ctx.fillRect(px + 3, py + 6, 10, 7);
        }
        if (ch === "D") ctx.drawImage(sprites.dock, px, py);
        const key = state.islandId + ":" + x + ":" + y;
        if (ch === "S" && !state.picked[key]) ctx.drawImage(sprites.shell, px + 4, py + 4);
        if (ch === "F" && !state.picked[key]) ctx.drawImage(sprites.fragment, px + 4, py + 4);
        if (ch === "C" && !state.picked[key]) {
          ctx.fillStyle = "#f0c14a";
          ctx.fillRect(px + 3, py + 5, 10, 8);
        }
        if (ch === "X" && !state.dug[key] && (state.upgrades.nose || state.barkT > 0)) {
          ctx.fillStyle = "#f0c14a";
          ctx.fillRect(px + 6, py + 6, 4, 4);
          ctx.fillStyle = "#1b2430";
          ctx.fillRect(px + 7, py + 7, 2, 2);
        }
        if (W.NPCS[ch]) {
          const spr = sprites[W.NPCS[ch].sprite];
          ctx.drawImage(spr, px - 4, py - 10, 24, 24);
        }
      }
    }

    let hanaSpr;
    if (state.digT > 0) hanaSpr = sprites.hana.dig;
    else if (state.barkT > 0) hanaSpr = sprites.hana.bark;
    else {
      const frames = sprites.hana[state.facing] || sprites.hana.down;
      hanaSpr = frames[Math.floor(state.walk) % 2];
    }
    ctx.drawImage(hanaSpr, state.hx - cam.x - 16, state.hy - cam.y - 22);
  }

  function drawTitleBackdrop() {
    const cam = { x: 0, y: 0 };
    drawWater(cam);
    // Cena de título em escala própria, para o arquipélago caber na tela.
    ctx.fillStyle = "#d7f4f2";
    ctx.beginPath();
    ctx.ellipse(92, 168, 70, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6c98a";
    ctx.beginPath();
    ctx.ellipse(92, 166, 60, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3f9a4a";
    ctx.beginPath();
    ctx.ellipse(92, 160, 42, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    const frame = animFrame();
    ctx.drawImage(sprites.palm[frame], 58, 132);
    ctx.drawImage(sprites.shop, 78, 138);
    ctx.drawImage(sprites.palm[frame], 112, 136);

    ctx.fillStyle = "#d7f4f2";
    ctx.beginPath();
    ctx.ellipse(400, 78, 54, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d5e6f2";
    ctx.beginPath();
    ctx.ellipse(400, 76, 46, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#eef6fb";
    ctx.beginPath();
    ctx.ellipse(400, 72, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprites.pine[frame], 372, 48);
    ctx.drawImage(sprites.lighthouse[frame], 404, 36);
    ctx.drawImage(sprites.pine[frame], 418, 52);

    ctx.save();
    ctx.translate(78, 78 + Math.sin(waveT * 2.2) * 2);
    ctx.rotate(-0.25);
    ctx.drawImage(sprites.boat, -24, -20);
    ctx.restore();
    ctx.drawImage(sprites.hana.down[Math.floor(waveT * 3) & 1], 400, 168);
    ctx.drawImage(sprites.hana.bark, 436, 176);
  }

  function handleJust() {
    if (just.has("v") || just.has("V")) {
      audio.unlock();
      audio.toggle();
      updateHud();
    }
    if (state.mode === "title") {
      just.clear();
      return;
    }
    if (just.has("Escape")) {
      if (!ui.chart.classList.contains("hidden")) closeChart();
      else if (!ui.shop.classList.contains("hidden")) {
        hide(ui.shop);
        state.paused = false;
      } else if (!ui.dialogue.classList.contains("hidden")) advanceDialogue();
      else if (!ui.help.classList.contains("hidden")) hide(ui.help);
      else if (!ui.ending.classList.contains("hidden")) {
        hide(ui.ending);
        state.paused = false;
      } else if (state.paused) {
        hide(ui.pause);
        state.paused = false;
      } else {
        show(ui.pause);
        setPrompt("");
        state.paused = true;
      }
    }
    if ((just.has("m") || just.has("M") || just.has("Tab")) && ui.dialogue.classList.contains("hidden") && ui.shop.classList.contains("hidden")) {
      if (ui.chart.classList.contains("hidden")) openChart();
      else closeChart();
    }
    if (!state.paused) {
      if (just.has("e") || just.has("E") || just.has(" ")) doInteract();
      if (just.has("f") || just.has("F")) bark();
    } else if (!ui.dialogue.classList.contains("hidden") && (just.has("e") || just.has("E") || just.has(" ") || just.has("Enter"))) {
      advanceDialogue();
    }
    just.clear();
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
    last = now;
    waveT += dt;
    try {
      handleJust();

      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) hide(ui.toast);
      }

      if (state.mode === "title") {
        drawTitleBackdrop();
      } else {
        if (!state.paused) {
          if (state.mode === "sea") updateSea(dt);
          else if (state.mode === "island") updateIsland(dt);
        }
        if (state.mode === "sea") drawSea();
        else drawIsland();
        if (state.paused) setPrompt("");
        else {
          const hit = nearbyInteract();
          setPrompt(hit ? promptText(hit) : "");
        }
        updateHud();
        updateTouchUi();
      }
    } catch (err) {
      console.error(err);
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Tab"].includes(e.key)) e.preventDefault();
    if (!keys.has(e.key)) just.add(e.key);
    keys.add(e.key);
    audio.unlock();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key));

  function unlockAudio() {
    audio.unlock();
  }
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  window.addEventListener("touchstart", unlockAudio, { passive: true });

  function isTouchPreferred() {
    return window.matchMedia("(pointer: coarse)").matches
      || window.matchMedia("(max-width: 900px)").matches
      || navigator.maxTouchPoints > 0 && window.matchMedia("(hover: none)").matches;
  }

  function setTouchVisible(on) {
    const el = document.getElementById("touch-controls");
    const playing = state.mode === "sea" || state.mode === "island";
    const showControls = on && playing && !state.paused;
    el.classList.toggle("hidden", !showControls);
    el.setAttribute("aria-hidden", showControls ? "false" : "true");
    document.body.classList.toggle("touch-ui", on);
    touch.shown = on;
  }

  function updateTouchUi() {
    if (!touch.shown) return;
    setTouchVisible(true);
    const btn = document.getElementById("btn-act");
    if (!ui.dialogue.classList.contains("hidden")) {
      btn.textContent = "Continuar";
      return;
    }
    const hit = state.mode === "title" ? null : nearbyInteract();
    if (!hit) btn.textContent = "Interagir";
    else if (hit.kind === "dock") btn.textContent = "Atracar";
    else if (hit.kind === "board") btn.textContent = "Embarcar";
    else if (hit.kind === "dig") btn.textContent = "Cavar";
    else if (hit.kind === "shop") btn.textContent = "Loja";
    else if (hit.kind === "npc") btn.textContent = "Falar";
    else btn.textContent = "Interagir";
  }

  function bindTouchControls() {
    const zone = document.getElementById("joystick");
    const knob = document.getElementById("joystick-knob");

    function setKnob(dx, dy) {
      knob.style.transform = "translate(" + dx + "px, " + dy + "px)";
    }

    function releaseStick(pointerId) {
      if (touch.pointerId !== pointerId) return;
      touch.pointerId = null;
      touch.x = 0;
      touch.y = 0;
      setKnob(0, 0);
    }

    function moveStick(e) {
      if (touch.pointerId !== e.pointerId) return;
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const max = rect.width * 0.36;
      const len = Math.hypot(dx, dy) || 1;
      if (len > max) {
        dx = dx / len * max;
        dy = dy / len * max;
      }
      touch.x = dx / max;
      touch.y = dy / max;
      setKnob(dx, dy);
    }

    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      unlockAudio();
      if (touch.pointerId !== null) return;
      touch.pointerId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      moveStick(e);
    });
    zone.addEventListener("pointermove", (e) => {
      if (touch.pointerId !== e.pointerId) return;
      e.preventDefault();
      moveStick(e);
    });
    zone.addEventListener("pointerup", (e) => releaseStick(e.pointerId));
    zone.addEventListener("pointercancel", (e) => releaseStick(e.pointerId));

    const boostBtn = document.getElementById("btn-boost");
    const setBoost = (on) => {
      touch.boost = on;
      boostBtn.classList.toggle("is-held", on);
    };
    boostBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      unlockAudio();
      boostBtn.setPointerCapture(e.pointerId);
      setBoost(true);
    });
    boostBtn.addEventListener("pointerup", () => setBoost(false));
    boostBtn.addEventListener("pointercancel", () => setBoost(false));
    boostBtn.addEventListener("lostpointercapture", () => setBoost(false));

    document.getElementById("btn-act").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      unlockAudio();
      if (state.mode === "title") return;
      if (!ui.dialogue.classList.contains("hidden")) {
        advanceDialogue();
        return;
      }
      if (!state.paused) doInteract();
    });
    document.getElementById("btn-bark").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      unlockAudio();
      bark();
    });

    const reveal = (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") setTouchVisible(true);
    };
    window.addEventListener("pointerdown", reveal, { passive: true });

    document.addEventListener("touchmove", (e) => {
      if (e.target.closest && e.target.closest(".panel")) return;
      e.preventDefault();
    }, { passive: false });

    setTouchVisible(isTouchPreferred());
    window.addEventListener("resize", () => {
      if (isTouchPreferred()) setTouchVisible(true);
    });
  }

  bindTouchControls();

  document.getElementById("btn-new").addEventListener("click", () => {
    localStorage.removeItem(SAVE_KEY);
    startPlay(false);
  });
  document.getElementById("btn-continue").addEventListener("click", () => {
    if (loadGame()) startPlay(true);
  });
  document.getElementById("btn-help").addEventListener("click", () => show(ui.help));
  document.getElementById("btn-help-close").addEventListener("click", () => hide(ui.help));
  document.getElementById("btn-resume").addEventListener("click", () => {
    hide(ui.pause);
    state.paused = false;
  });
  document.getElementById("btn-pause-help").addEventListener("click", () => {
    hide(ui.pause);
    show(ui.help);
  });
  document.getElementById("btn-title").addEventListener("click", () => {
    saveGame();
    state.mode = "title";
    hideOverlays();
    hide(ui.hud);
    show(ui.title);
    if (hasSave()) show(ui.continueBtn);
    setPrompt("");
    setTouchVisible(touch.shown || isTouchPreferred());
  });
  document.getElementById("btn-dlg").addEventListener("click", advanceDialogue);
  document.getElementById("btn-shop-close").addEventListener("click", () => {
    hide(ui.shop);
    state.paused = false;
  });
  document.getElementById("btn-chart-close").addEventListener("click", closeChart);
  document.getElementById("btn-ending").addEventListener("click", () => {
    hide(ui.ending);
    state.paused = false;
  });
  document.getElementById("btn-mute").addEventListener("click", () => {
    audio.unlock();
    audio.toggle();
    updateHud();
  });
  document.getElementById("btn-map").addEventListener("click", () => {
    if (state.mode === "title") return;
    if (ui.chart.classList.contains("hidden")) openChart();
    else closeChart();
  });
  document.getElementById("btn-pause").addEventListener("click", () => {
    if (state.mode === "title") return;
    show(ui.pause);
    setPrompt("");
    state.paused = true;
  });

  if (hasSave()) show(ui.continueBtn);
  requestAnimationFrame(frame);

  // autosave
  setInterval(() => {
    if (state.mode !== "title") saveGame();
  }, 8000);
})();
