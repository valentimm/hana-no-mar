/* Arquipélago, ilhas a pé e pontos de interesse. */
(function (global) {
  const WORLD_W = 3600;
  const WORLD_H = 2600;
  const TILE = 16;
  const FOG = 40;

  const ISLANDS = [
    {
      id: "porto",
      name: "Porto Patinha",
      biome: "porto",
      x: 780,
      y: 1880,
      rx: 250,
      ry: 180,
      dockX: 780,
      dockY: 2088,
      locked: false,
      blurb: "Cais de madeira, loja e cheiro de maresia.",
    },
    {
      id: "corais",
      name: "Ilha dos Corais",
      biome: "coral",
      x: 2680,
      y: 1680,
      rx: 230,
      ry: 170,
      dockX: 2680,
      dockY: 1878,
      locked: false,
      blurb: "Águas rosadas e recifes cantantes.",
    },
    {
      id: "farol",
      name: "Ilha do Farol Antigo",
      biome: "farol",
      x: 1760,
      y: 620,
      rx: 210,
      ry: 160,
      dockX: 1760,
      dockY: 808,
      locked: false,
      blurb: "Um farol teimoso ainda pisca no norte.",
    },
    {
      id: "naufragios",
      name: "Enseada dos Naufrágios",
      biome: "wreck",
      x: 520,
      y: 720,
      rx: 240,
      ry: 170,
      dockX: 520,
      dockY: 918,
      locked: false,
      blurb: "Cascos partidos e baús meio enterrados.",
    },
    {
      id: "aurora",
      name: "Ilha da Aurora",
      biome: "aurora",
      x: 3080,
      y: 380,
      rx: 260,
      ry: 190,
      dockX: 3080,
      dockY: 598,
      locked: true,
      blurb: "Neve, pinheiros e um céu que dança.",
    },
  ];

  const SEA_POIS = [
    { id: "b1", type: "barrel", x: 1200, y: 1500, coins: 4 },
    { id: "b2", type: "barrel", x: 2100, y: 1300, coins: 5 },
    { id: "b3", type: "barrel", x: 1500, y: 900, coins: 3 },
    { id: "b4", type: "barrel", x: 2900, y: 1100, coins: 6 },
    { id: "b5", type: "barrel", x: 980, y: 1100, coins: 4 },
    { id: "u1", type: "buoy", x: 1100, y: 1700 },
    { id: "u2", type: "buoy", x: 2300, y: 1500 },
    { id: "u3", type: "buoy", x: 1400, y: 700 },
    { id: "r1", type: "reef", x: 2000, y: 1750, r: 28 },
    { id: "r2", type: "reef", x: 2400, y: 1400, r: 24 },
    { id: "r3", type: "reef", x: 900, y: 1300, r: 26 },
    { id: "r4", type: "reef", x: 1600, y: 1100, r: 22 },
    { id: "r5", type: "reef", x: 3000, y: 900, r: 30 },
    { id: "w1", type: "whirl", x: 2500, y: 800, r: 70 },
    { id: "c1", type: "current", x: 1400, y: 1600, w: 220, h: 70, vx: 40, vy: -10 },
    { id: "c2", type: "current", x: 2200, y: 1000, w: 180, h: 60, vx: -30, vy: -20 },
    { id: "f1", type: "fish", x: 1300, y: 1400 },
    { id: "f2", type: "fish", x: 1900, y: 1200 },
    { id: "f3", type: "fish", x: 2600, y: 1900 },
  ];

  function emptyMap(w, h, fill) {
    return Array.from({ length: h }, () => Array(w).fill(fill));
  }

  function paintRect(map, x, y, w, h, ch) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (map[j] && map[j][i] !== undefined) map[j][i] = ch;
      }
    }
  }

  function paintEllipse(map, cx, cy, rx, ry, ch) {
    for (let y = 0; y < map.length; y++) {
      for (let x = 0; x < map[0].length; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) map[y][x] = ch;
      }
    }
  }

  function makeIslandMap(island) {
    const w = 42;
    const h = 30;
    const map = emptyMap(w, h, "~");
    const ground = island.biome === "aurora" ? "n" : island.biome === "coral" ? "c" : "g";
    const shore = island.biome === "aurora" ? "i" : "s";
    paintEllipse(map, 21, 14, 18, 12, shore);
    paintEllipse(map, 21, 13, 15, 9, ground);
    // path to dock
    paintRect(map, 20, 20, 3, 8, island.biome === "aurora" ? "i" : "d");
    paintRect(map, 19, 27, 5, 2, "D");
    map[28][21] = "D";

    const trees = island.biome === "aurora" || island.biome === "farol" ? "P" : "T";
    const spots = [
      [8, 8], [12, 6], [30, 7], [33, 11], [10, 16], [32, 17], [14, 18], [28, 19],
    ];
    spots.forEach(([x, y]) => {
      if (map[y][x] === ground || map[y][x] === shore) map[y][x] = trees;
    });

    if (island.id === "porto") {
      paintRect(map, 16, 10, 4, 3, "h");
      map[10][16] = "H";
      paintRect(map, 24, 9, 5, 3, "o");
      map[9][24] = "O";
      map[16][18] = "1";
      map[14][27] = "X";
      map[12][12] = "S";
      map[18][30] = "S";
      map[11][22] = "F";
    } else if (island.id === "corais") {
      map[10][16] = "R";
      map[12][26] = "R";
      map[15][20] = "2";
      map[9][22] = "X";
      map[17][12] = "S";
      map[8][30] = "S";
      map[13][14] = "F";
    } else if (island.id === "farol") {
      map[8][20] = "L";
      map[9][20] = "l";
      map[10][20] = "l";
      map[14][18] = "3";
      map[12][26] = "X";
      map[16][12] = "S";
      map[10][28] = "S";
      map[11][16] = "F";
    } else if (island.id === "naufragios") {
      map[10][14] = "W";
      map[10][15] = "w";
      map[11][14] = "w";
      map[12][28] = "W";
      map[12][29] = "w";
      map[13][28] = "w";
      map[16][20] = "4";
      map[9][24] = "X";
      map[15][10] = "S";
      map[18][30] = "S";
      map[13][22] = "F";
    } else if (island.id === "aurora") {
      map[8][18] = "P";
      map[9][24] = "P";
      map[14][16] = "5";
      map[12][26] = "X";
      map[16][12] = "S";
      map[10][30] = "S";
      map[11][20] = "C";
    }
    return { w, h, tiles: map, spawnX: 21 * TILE + 8, spawnY: 26 * TILE };
  }

  const NPCS = {
    "1": {
      name: "Pelicano Pipo",
      sprite: "pelican",
      lines: [
        "Au-au? Não, eu digo: bem-vinda ao Porto Patinha, Hana!",
        "A Bússola Estelar se partiu numa noite de vento. Quatro fragmentos, quatro ilhas.",
        "Troque conchas na loja. Velas boas fazem o mar parecer menor.",
      ],
    },
    "2": {
      name: "Caranguejo Caco",
      sprite: "crab",
      lines: [
        "Cuidado com os recifes, capitã de quatro patas!",
        "Enterrei um brilho perto das pedras cor-de-rosa. Seu faro acha o resto.",
        "Se ouvir o coral cantar, é maré boa pra cavar.",
      ],
    },
    "3": {
      name: "Faroleiro Lume",
      sprite: "keeper",
      lines: [
        "O farol antigo ainda lembra o caminho da Aurora.",
        "Um fragmento dorme perto da torre. Late se a névoa enganar seus olhos.",
        "Quando a bússola voltar a girar, eu acendo a luz mais alta.",
      ],
    },
    "4": {
      name: "Gaivota Gilda",
      sprite: "pelican",
      lines: [
        "Esta enseada engole navios e cospe histórias.",
        "No casco partido há madeira, e debaixo da areia, um pedaço de estrela.",
        "Não deixe o redemoinho te levar. Ele não devolve mapas.",
      ],
    },
    "5": {
      name: "Raposa da Neve",
      sprite: "fox",
      lines: [
        "Você veio de muito longe, husky do sul.",
        "A Aurora guarda o último silêncio da bússola. O norte reconhece o seu faro.",
        "Leve este calor no peito: você encontrou o caminho de casa.",
      ],
    },
  };

  const SHOP = [
    { id: "sails", name: "Velas Reforçadas", cost: 18, desc: "Veleja mais rápido no mar aberto." },
    { id: "hull", name: "Casco de Carvalho", cost: 22, desc: "Aguenta melhor recifes e batidas." },
    { id: "lantern", name: "Lanterna do Farol", cost: 26, desc: "Abre a névoa em volta da Ilha da Aurora." },
    { id: "nose", name: "Faro Aguçado", cost: 16, desc: "Mostra tesouros enterrados nas ilhas." },
  ];

  const FRAGMENT_ISLAND = {
    porto: "porto",
    corais: "corais",
    farol: "farol",
    naufragios: "naufragios",
  };

  function islandMaps() {
    const out = {};
    ISLANDS.forEach((isl) => {
      out[isl.id] = makeIslandMap(isl);
    });
    return out;
  }

  global.HanaWorld = {
    WORLD_W,
    WORLD_H,
    TILE,
    FOG,
    ISLANDS,
    SEA_POIS,
    NPCS,
    SHOP,
    FRAGMENT_ISLAND,
    islandMaps,
  };
})(window);
