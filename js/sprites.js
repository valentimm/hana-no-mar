/* Pixel-art gerado em canvas — sem imagens externas. */
(function (global) {
  const PAL = {
    ink: "#1b2430",
    white: "#f7f1e4",
    cream: "#e8d7b0",
    gray: "#8b93a0",
    grayD: "#5c6570",
    black: "#2a3038",
    blue: "#3ec6ff",
    blueD: "#1a6f9a",
    red: "#d64545",
    teal: "#2a9d8f",
    wood: "#8a5a32",
    woodD: "#5c3a20",
    woodL: "#c48a4a",
    sail: "#f3ead2",
    sailD: "#d9c89a",
    sand: "#e6c98a",
    sandD: "#c9a45e",
    grass: "#3f9a4a",
    grassD: "#2b6e34",
    grassL: "#6ec45a",
    water: "#1d7a8c",
    waterD: "#0f4d5c",
    foam: "#d7f4f2",
    coral: "#e36b5a",
    coralD: "#b8444a",
    snow: "#eef6fb",
    snowD: "#c5d7e6",
    ice: "#9fd0e8",
    pine: "#1f5a3a",
    pineD: "#143d28",
    palm: "#2f8a3a",
    trunk: "#7a4a28",
    gold: "#f0c14a",
    rock: "#6d7380",
    rockD: "#454b56",
    house: "#d9b07a",
    roof: "#b5443a",
    night: "#163044",
  };

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function px(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function fromRows(rows, map) {
    const h = rows.length;
    const w = rows[0].length;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === "." || ch === " ") continue;
        px(ctx, x, y, map[ch] || PAL.ink);
      }
    }
    return c;
  }

  const HANA = {
    K: PAL.ink,
    W: PAL.white,
    C: PAL.cream,
    G: PAL.gray,
    D: PAL.grayD,
    B: PAL.black,
    E: PAL.blue,
    N: PAL.blueD,
    R: PAL.red,
    T: PAL.teal,
    P: "#f0a0a8",
  };

  function hanaDown(frame, mood) {
    const step = frame % 2;
    const bark = mood === "bark";
    const dig = mood === "dig";
    const rows = [
      "................................",
      "..........KK......KK............",
      ".........KBBK....KBBK...........",
      "........KBDDK....KDDBK..........",
      "........KDDGGKKKKGGDDK..........",
      ".......KDGGWWWWWWWWGGDK.........",
      ".......KGWWWWWWWWWWWWGK.........",
      ".......KGWWKEEWWEEWWWGK.........",
      ".......KGWWKNNWWNNWWWGK.........",
      ".......KWWWWWWWWWWWWWWK.........",
      ".......KWWWWWKBBKWWWWWK.........",
      bark
        ? ".......KWWWWWPPPPWWWWWK........."
        : ".......KWWWWWWPPWWWWWWK.........",
      "........KWWWWWWWWWWWWK..........",
      "........KRRRRRRRRRRRRK..........",
      ".........KRRTTTTRRRRK...........",
      "........KGWWWWWWWWWWGK..........",
      ".......KGGWWWWWWWWWWGGK.........",
      ".......KGWWWWWWWWWWWWGK.........",
      dig
        ? ".......KGWWWWWWWWWWWWGKK........"
        : ".......KGWWWWWWWWWWWWGK.KK......",
      ".......KWWWWWWWWWWWWWWKKWWK.....",
      ".......KWWWWWWWWWWWWWWK.KWK.....",
      step
        ? ".......KWWWKWWWWWWKWWWK..KK....."
        : ".......KWWWWKWWWWKWWWWK.........",
      step
        ? "........KKK.KKKKKK.KKK.........."
        : "........KKK..KKKK..KKK..........",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
    ];
    return fromRows(rows, HANA);
  }

  function hanaUp(frame) {
    const step = frame % 2;
    const rows = [
      "................................",
      "..........KK......KK............",
      ".........KBBK....KBBK...........",
      "........KBDDK....KDDBK..........",
      "........KDDGGKKKKGGDDK..........",
      ".......KDGGGGGGGGGGGGDK.........",
      ".......KGGGGGGGGGGGGGGK.........",
      ".......KGGGGWWWWWWGGGGK.........",
      ".......KGGGWWWWWWWWGGGK.........",
      ".......KGGWWWWWWWWWWGGK.........",
      ".......KGWWWWWWWWWWWWGK.........",
      ".......KWWWWWWWWWWWWWWK.........",
      "........KWWWWWWWWWWWWK..........",
      "........KRRRRRRRRRRRRK..........",
      ".........KRRTTTTRRRRK...........",
      "........KGGWWWWWWWWGGK..........",
      ".......KGGGWWWWWWWWGGGK.........",
      ".......KGGWWWWWWWWWWGGK.........",
      ".......KGGWWWWWWWWWWGGK.KK......",
      ".......KGWWWWWWWWWWWWGKKWWK.....",
      ".......KWWWWWWWWWWWWWWK.KWK.....",
      step
        ? ".......KWWWKWWWWWWKWWWK..KK....."
        : ".......KWWWWKWWWWKWWWWK.........",
      "........KKK..KKKK..KKK..........",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
    ];
    return fromRows(rows, HANA);
  }

  function hanaSide(frame, flip) {
    const step = frame % 2;
    const rows = [
      "................................",
      ".............KKKK...............",
      "............KBBBBK..............",
      "...........KBDDDDK..............",
      "..........KDDGGGGGKK............",
      ".........KDGGWWWWWWK............",
      ".........KGWWWWWWWWWK...........",
      ".........KGWWKEEWWWWK...........",
      ".........KGWWKNNWWWWK...........",
      ".........KWWWWWWWKBBK...........",
      ".........KWWWWWWWPPK............",
      "..........KWWWWWWWWK............",
      "..........KRRRRRRRRK............",
      "...........KRRTTRRK.............",
      "..........KGWWWWWWGK............",
      ".........KGGWWWWWWGGK...........",
      ".........KGWWWWWWWWGK...........",
      "....KK...KGWWWWWWWWGK...........",
      "...KWWK..KWWWWWWWWWWK...........",
      "...KWWKKKKWWWWWWWWWWK...........",
      "....KKK.KWWWWWWWWWWWK...........",
      step
        ? "........KWWKWWWWKWWK............"
        : "........KWWWWKWWWWWK............",
      ".........KKK.KKKK.KK............",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
      "................................",
    ];
    const c = fromRows(rows, HANA);
    if (!flip) return c;
    const out = makeCanvas(32, 32);
    const ctx = out.getContext("2d");
    ctx.translate(32, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(c, 0, 0);
    return out;
  }

  function boatSprite(boost) {
    const c = makeCanvas(48, 36);
    const ctx = c.getContext("2d");
    // wake hint
    rect(ctx, 2, 28, 10, 2, PAL.foam);
    // hull
    rect(ctx, 8, 20, 32, 8, PAL.wood);
    rect(ctx, 10, 18, 28, 3, PAL.woodL);
    rect(ctx, 6, 24, 36, 4, PAL.woodD);
    rect(ctx, 8, 28, 32, 2, PAL.ink);
    rect(ctx, 6, 20, 2, 8, PAL.ink);
    rect(ctx, 40, 20, 2, 8, PAL.ink);
    // mast
    rect(ctx, 23, 4, 2, 16, PAL.woodD);
    // sail
    const sail = boost ? PAL.white : PAL.sail;
    rect(ctx, 25, 5, 12, 12, sail);
    rect(ctx, 25, 5, 12, 2, PAL.sailD);
    rect(ctx, 36, 6, 2, 10, PAL.ink);
    rect(ctx, 25, 16, 13, 1, PAL.ink);
    // Hana at helm
    rect(ctx, 16, 12, 8, 7, PAL.gray);
    rect(ctx, 17, 11, 6, 3, PAL.white);
    rect(ctx, 16, 10, 2, 3, PAL.black);
    rect(ctx, 22, 10, 2, 3, PAL.black);
    px(ctx, 18, 13, PAL.blue);
    px(ctx, 21, 13, PAL.blue);
    rect(ctx, 17, 18, 6, 2, PAL.red);
    px(ctx, 19, 18, PAL.teal);
    // bandana flutter
    rect(ctx, 14, 18, 2, 2, PAL.red);
    return c;
  }

  function npcPelican() {
    return fromRows([
      "................",
      "......KKKK......",
      ".....KWWWWK.....",
      "....KWWWWWWK....",
      "....KWKEEKWK....",
      "....KWWWWWWK....",
      ".....KWWWWKKKK..",
      "......KWWKYYYYK.",
      ".....KKKKKYYYK..",
      "....KWWWWWWK....",
      "...KWWWWWWWWK...",
      "...KWWWWWWWWK...",
      "....KWWWWWWK....",
      ".....KYK.KYK....",
      ".....KK...KK....",
      "................",
    ], { K: PAL.ink, W: PAL.white, E: PAL.blueD, Y: "#e0a030" });
  }

  function npcCrab() {
    return fromRows([
      "................",
      "..K..........K..",
      ".KRK........KRK.",
      ".KRRKKKKKKKKRRK.",
      "..KRRRRRRRRRRK..",
      "..KRKEERRKEERK..",
      "..KRRRRRRRRRRK..",
      "...KRRRRRRRRK...",
      "..KK.KK..KK.KK..",
      ".KK...K..K...KK.",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ], { K: PAL.ink, R: PAL.coral, E: PAL.white });
  }

  function npcKeeper() {
    return fromRows([
      "................",
      "......KKKK......",
      ".....KCCCCK.....",
      ".....KCEECCK....",
      ".....KCCCCK.....",
      "......KCCK......",
      ".....KYYYYK.....",
      "....KYYYYYYK....",
      "....KYKYYKYK....",
      ".....KYYYYK.....",
      ".....KYYYYK.....",
      ".....KY..YK.....",
      ".....KK..KK.....",
      "................",
      "................",
      "................",
    ], { K: PAL.ink, C: PAL.cream, E: PAL.blueD, Y: "#3d6d8a" });
  }

  function npcFox() {
    return fromRows([
      "................",
      "....KK....KK....",
      "...KWWK..KWWK...",
      "...KWWWWWWWWK...",
      "...KWKEWWKEWK...",
      "...KWWWWWWWWK...",
      "....KWWPPWWK....",
      ".....KWWWWK.....",
      "....KWWWWWWK....",
      "....KWWWWWWKK...",
      "....KWWWWWWKWK..",
      ".....KWKKWK.K...",
      ".....KK..KK.....",
      "................",
      "................",
      "................",
    ], { K: PAL.ink, W: "#f0d8c0", E: PAL.blueD, P: "#e09090" });
  }

  function tilePalm(frame) {
    const sway = frame % 2;
    const c = makeCanvas(16, 24);
    const ctx = c.getContext("2d");
    rect(ctx, 7, 10, 2, 14, PAL.trunk);
    rect(ctx, 6, 22, 4, 2, PAL.woodD);
    const ox = sway ? 1 : 0;
    rect(ctx, 2 + ox, 6, 12, 3, PAL.palm);
    rect(ctx, 1 + ox, 8, 5, 3, PAL.grassD);
    rect(ctx, 10 + ox, 8, 5, 3, PAL.grass);
    rect(ctx, 4 + ox, 3, 8, 4, PAL.grassL);
    rect(ctx, 7 + ox, 2, 2, 3, PAL.palm);
    return c;
  }

  function tilePine(frame) {
    const sway = frame % 2;
    const c = makeCanvas(16, 24);
    const ctx = c.getContext("2d");
    rect(ctx, 7, 16, 2, 8, PAL.trunk);
    const ox = sway ? 1 : 0;
    rect(ctx, 4 + ox, 12, 8, 5, PAL.pine);
    rect(ctx, 5 + ox, 8, 6, 5, PAL.pineD);
    rect(ctx, 6 + ox, 4, 4, 5, PAL.pine);
    rect(ctx, 7 + ox, 2, 2, 3, PAL.grassL);
    return c;
  }

  function tileHouse() {
    const c = makeCanvas(32, 28);
    const ctx = c.getContext("2d");
    rect(ctx, 4, 12, 24, 14, PAL.house);
    rect(ctx, 2, 8, 28, 6, PAL.roof);
    rect(ctx, 6, 4, 20, 5, PAL.roof);
    rect(ctx, 14, 18, 6, 8, PAL.woodD);
    rect(ctx, 8, 16, 4, 4, PAL.blueD);
    rect(ctx, 22, 16, 4, 4, PAL.blueD);
    rect(ctx, 4, 26, 24, 2, PAL.ink);
    return c;
  }

  function tileShop() {
    const c = makeCanvas(36, 30);
    const ctx = c.getContext("2d");
    rect(ctx, 3, 12, 30, 16, PAL.woodL);
    rect(ctx, 1, 8, 34, 6, PAL.teal);
    rect(ctx, 4, 4, 28, 5, PAL.teal);
    rect(ctx, 14, 18, 8, 10, PAL.woodD);
    rect(ctx, 6, 16, 6, 5, PAL.gold);
    rect(ctx, 24, 16, 6, 5, PAL.gold);
    rect(ctx, 8, 2, 20, 3, PAL.red);
    return c;
  }

  function tileLighthouse(frame) {
    const c = makeCanvas(20, 40);
    const ctx = c.getContext("2d");
    rect(ctx, 6, 10, 8, 28, PAL.white);
    rect(ctx, 6, 16, 8, 4, PAL.red);
    rect(ctx, 6, 26, 8, 4, PAL.red);
    rect(ctx, 4, 6, 12, 5, PAL.gold);
    rect(ctx, 7, 2, 6, 5, frame % 2 ? "#fff6b0" : PAL.gold);
    rect(ctx, 8, 32, 4, 6, PAL.woodD);
    rect(ctx, 5, 38, 10, 2, PAL.ink);
    return c;
  }

  function tileWreck() {
    const c = makeCanvas(36, 20);
    const ctx = c.getContext("2d");
    rect(ctx, 2, 10, 28, 6, PAL.woodD);
    rect(ctx, 6, 6, 16, 5, PAL.wood);
    rect(ctx, 22, 4, 3, 10, PAL.woodD);
    rect(ctx, 24, 3, 8, 3, PAL.sailD);
    rect(ctx, 4, 16, 26, 2, PAL.ink);
    return c;
  }

  function tileDock() {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext("2d");
    rect(ctx, 0, 4, 16, 8, PAL.wood);
    rect(ctx, 0, 4, 16, 2, PAL.woodL);
    rect(ctx, 2, 12, 2, 4, PAL.woodD);
    rect(ctx, 12, 12, 2, 4, PAL.woodD);
    return c;
  }

  function iconShell() {
    return fromRows([
      "........",
      "..KKKK..",
      ".KCCCCK.",
      "KCCYYCCK",
      "KCYYYYCK",
      ".KCCCCK.",
      "..KKKK..",
      "........",
    ], { K: PAL.ink, C: "#f0d0b0", Y: "#e8a070" });
  }

  function iconFragment() {
    return fromRows([
      "........",
      "...KK...",
      "..KGGK..",
      ".KGYYGK.",
      ".KGYYGK.",
      "..KGGK..",
      "...KK...",
      "........",
    ], { K: PAL.ink, G: PAL.gold, Y: "#fff4b0" });
  }

  function iconBarrel() {
    return fromRows([
      "........",
      ".KKKKKK.",
      "KWWWWWWK",
      "KWDWWDWK",
      "KWWWWWWK",
      "KWDWWDWK",
      ".KKKKKK.",
      "........",
    ], { K: PAL.ink, W: PAL.woodL, D: PAL.woodD });
  }

  function iconBuoy() {
    return fromRows([
      "........",
      "...KK...",
      "..KRRK..",
      "..KWWK..",
      "..KRRK..",
      "...KK...",
      "...KK...",
      "........",
    ], { K: PAL.ink, R: PAL.red, W: PAL.white });
  }

  function iconFish() {
    return fromRows([
      "........",
      "........",
      "..KKK.K.",
      ".KBBBKCK",
      "..KKK.K.",
      "........",
      "........",
      "........",
    ], { K: PAL.ink, B: "#f0a040", C: PAL.white });
  }

  function build() {
    const hana = {
      down: [hanaDown(0), hanaDown(1)],
      up: [hanaUp(0), hanaUp(1)],
      left: [hanaSide(0, true), hanaSide(1, true)],
      right: [hanaSide(0, false), hanaSide(1, false)],
      bark: hanaDown(0, "bark"),
      dig: hanaDown(0, "dig"),
      happy: hanaDown(1, "bark"),
    };
    return {
      PAL,
      hana,
      boat: boatSprite(false),
      boatBoost: boatSprite(true),
      pelican: npcPelican(),
      crab: npcCrab(),
      keeper: npcKeeper(),
      fox: npcFox(),
      palm: [tilePalm(0), tilePalm(1)],
      pine: [tilePine(0), tilePine(1)],
      house: tileHouse(),
      shop: tileShop(),
      lighthouse: [tileLighthouse(0), tileLighthouse(1)],
      wreck: tileWreck(),
      dock: tileDock(),
      shell: iconShell(),
      fragment: iconFragment(),
      barrel: iconBarrel(),
      buoy: iconBuoy(),
      fish: iconFish(),
    };
  }

  global.HanaSprites = { PAL, build, makeCanvas };
})(window);
