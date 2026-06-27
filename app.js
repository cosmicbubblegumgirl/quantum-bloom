import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.166.1/build/three.module.js";

const canvas = document.querySelector("#bloom-canvas");
const stardustCount = document.querySelector("#stardust-count");
const seedCount = document.querySelector("#seed-count");
const dayCount = document.querySelector("#day-count");
const harmonyLabel = document.querySelector("#harmony-label");
const knowledgeLabel = document.querySelector("#knowledge-label");
const harmonyMeter = document.querySelector("#harmony-meter");
const knowledgeMeter = document.querySelector("#knowledge-meter");
const storyLog = document.querySelector("#story-log");
const pipLine = document.querySelector("#pip-line");
const layerTabs = [...document.querySelectorAll(".layer-tab")];

const state = {
  stardust: 24,
  seeds: 6,
  day: 1,
  harmony: 32,
  knowledge: 8,
  activeLayer: "sky",
  cropsHarvested: 0,
  rootsSungTo: 0,
  oddmentsBuilt: 0,
};

const layerCopy = {
  sky: {
    pip: "The island likes you. It is pretending to be casual.",
    log: "Cloud sheep have respectfully declined to explain gravity.",
    fog: 0xc7edf7,
    grassTint: 0xffffff,
    hemisphere: 0xffffff,
    ground: 0x8abf87,
  },
  rootweb: {
    pip: "The Bloomroot heard that. It is blushing under the soil.",
    log: "A root shrine flickers like a kettle about to sing.",
    fog: 0xa8ead5,
    grassTint: 0xdbffe9,
    hemisphere: 0xc9ffda,
    ground: 0x4f8767,
  },
  hollow: {
    pip: "Astra says the old city remembers every seed by name.",
    log: "Deep below, Luminae glass hums in tidy little chords.",
    fog: 0x4b466f,
    grassTint: 0xb6b3ff,
    hemisphere: 0xdad0ff,
    ground: 0x37304d,
  },
  core: {
    pip: "Time is folding napkins in the Quantum Core. Best not interrupt.",
    log: "A backwards waterfall politely reconsiders becoming rain.",
    fog: 0x181c39,
    grassTint: 0xffc8e5,
    hemisphere: 0xffd8ef,
    ground: 0x1f274d,
  },
};

const cropNames = [
  "Glow Carrot",
  "Cloud Wheat",
  "Phase Apple",
  "Bubble Berry",
  "Rift Melon",
  "Tiny Suspicious Bean",
];

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc7edf7, 13, 34);

const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 100);
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const world = new THREE.Group();
const groundPlane = new THREE.Group();
const cropLayer = new THREE.Group();
const layerGroups = {
  sky: new THREE.Group(),
  rootweb: new THREE.Group(),
  hollow: new THREE.Group(),
  core: new THREE.Group(),
};
scene.add(world);
world.add(groundPlane);
world.add(cropLayer);
Object.values(layerGroups).forEach((group) => world.add(group));

const clickablePlots = [];
const bobbingThings = [];
const spinningThings = [];
const crops = [];
const rootLights = [];
const sprites = [];
const butterflies = [];
let hoverTarget = null;
let dragStart = null;
let dragDistance = 0;
let yaw = -0.74;
let pitch = 0.62;
let cameraRadius = 12.5;
let orthoZoom = 1;

const pixelTextures = createPixelTextures();
const spriteTextures = createSpriteTextures();
const materials = createMaterials(pixelTextures);

const fillLight = new THREE.HemisphereLight(0xffffff, 0x8abf87, 2.05);
scene.add(fillLight);

const sun = new THREE.DirectionalLight(0xfff2c9, 3.25);
sun.position.set(5, 9, 5.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12;
sun.shadow.camera.bottom = -12;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 26;
scene.add(sun);

const roseLight = new THREE.PointLight(0xff91bd, 1.2, 14);
roseLight.position.set(-4.8, 3.4, -4);
scene.add(roseLight);

function createPixelTextures() {
  return {
    grass: makeTileTexture("grass", 64, (ctx, size) => {
      fill(ctx, "#7fbe64", size);
      speckles(ctx, size, ["#98d87d", "#6ead5b", "#b4e68a", "#5f9a52"], 360, 1, 4);
      grassTufts(ctx, size, "#447f44", 42);
      edgeDither(ctx, size, "#d7f1a7", 0.18);
    }, 3, 3),
    soil: makeTileTexture("soil", 64, (ctx, size) => {
      fill(ctx, "#7c5438", size);
      speckles(ctx, size, ["#9a6a43", "#5f3b2a", "#b0794b", "#6d4931"], 300, 1, 3);
      for (let y = 8; y < size; y += 12) {
        stripe(ctx, 0, y, size, 2, "#68432e", 0.45);
      }
    }, 2, 2),
    clay: makeTileTexture("clay", 64, (ctx, size) => {
      fill(ctx, "#b97958", size);
      speckles(ctx, size, ["#cf8e63", "#8d593d", "#e0a577"], 250, 1, 4);
      for (let y = 4; y < size; y += 10) stripe(ctx, 0, y, size, 2, "#8c5d40", 0.3);
    }, 2, 3),
    stone: makeTileTexture("stone", 64, (ctx, size) => {
      fill(ctx, "#817d8b", size);
      speckles(ctx, size, ["#9a95a3", "#666373", "#b3aeba"], 260, 1, 3);
      for (let i = 0; i < 11; i += 1) {
        const x = randomInt(0, size - 12);
        const y = randomInt(0, size - 8);
        rect(ctx, x, y, randomInt(7, 15), 1, "#615d6e");
      }
    }, 2, 2),
    path: makeTileTexture("path", 64, (ctx, size) => {
      fill(ctx, "#d4a768", size);
      speckles(ctx, size, ["#bd8952", "#e7c780", "#a87546", "#f3d89a"], 330, 1, 4);
      for (let i = 0; i < 16; i += 1) {
        rect(ctx, randomInt(0, size - 10), randomInt(0, size - 6), randomInt(4, 12), 1, "#9f7045");
      }
    }, 2, 2),
    wood: makeTileTexture("wood", 64, (ctx, size) => {
      fill(ctx, "#a97149", size);
      speckles(ctx, size, ["#bf8555", "#7b4d32", "#d19a68"], 230, 1, 3);
      for (let x = 6; x < size; x += 12) stripe(ctx, x, 0, 2, size, "#7b4d32", 0.4);
    }, 1, 2),
    roof: makeTileTexture("roof", 64, (ctx, size) => {
      fill(ctx, "#d96786", size);
      for (let y = 0; y < size; y += 8) {
        stripe(ctx, 0, y, size, 2, "#f18ca5", 0.75);
        stripe(ctx, 0, y + 5, size, 1, "#9f405b", 0.45);
      }
      speckles(ctx, size, ["#b64b68", "#ffacc1"], 90, 1, 3);
    }, 2, 2),
    house: makeTileTexture("house", 64, (ctx, size) => {
      fill(ctx, "#ffd9a6", size);
      speckles(ctx, size, ["#ffe8c3", "#dca26d", "#f7c786"], 180, 1, 3);
      for (let y = 12; y < size; y += 16) stripe(ctx, 0, y, size, 1, "#dca26d", 0.44);
    }, 1, 1),
    water: makeTileTexture("water", 64, (ctx, size) => {
      fill(ctx, "#74d5ef", size);
      for (let y = 4; y < size; y += 12) {
        stripe(ctx, randomInt(0, 8), y, randomInt(28, 56), 2, "#b5eff8", 0.8);
        stripe(ctx, randomInt(8, 20), y + 5, randomInt(18, 42), 1, "#399bc4", 0.5);
      }
    }, 1, 3),
    crystal: makeTileTexture("crystal", 64, (ctx, size) => {
      fill(ctx, "#91e9ff", size);
      stripe(ctx, 8, 0, 6, size, "#d7fbff", 0.9);
      stripe(ctx, 28, 0, 4, size, "#5abbd3", 0.5);
      speckles(ctx, size, ["#ffffff", "#74ccff", "#c2a7ff"], 120, 1, 2);
    }, 1, 1),
    stardust: makeTileTexture("stardust", 32, (ctx, size) => {
      fill(ctx, "#ffd86d", size);
      speckles(ctx, size, ["#fff6b0", "#ffae4a", "#ffffff"], 80, 1, 2);
    }, 1, 1),
    umbra: makeTileTexture("umbra", 64, (ctx, size) => {
      fill(ctx, "#34254a", size);
      speckles(ctx, size, ["#5f477a", "#21182e", "#7f66a7"], 240, 1, 4);
    }, 2, 2),
  };
}

function createMaterials(textures) {
  const common = { roughness: 0.86, flatShading: true };
  return {
    grass: new THREE.MeshStandardMaterial({ map: textures.grass, color: 0xffffff, ...common }),
    soil: new THREE.MeshStandardMaterial({ map: textures.soil, color: 0xffffff, roughness: 0.96, flatShading: true }),
    clay: new THREE.MeshStandardMaterial({ map: textures.clay, color: 0xffffff, roughness: 0.92, flatShading: true }),
    root: new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x8a6544, roughness: 0.86, flatShading: true }),
    wood: new THREE.MeshStandardMaterial({ map: textures.wood, color: 0xffffff, roughness: 0.8, flatShading: true }),
    house: new THREE.MeshStandardMaterial({ map: textures.house, color: 0xffffff, roughness: 0.82, flatShading: true }),
    roof: new THREE.MeshStandardMaterial({ map: textures.roof, color: 0xffffff, roughness: 0.78, flatShading: true }),
    path: new THREE.MeshStandardMaterial({ map: textures.path, color: 0xffffff, roughness: 0.9, flatShading: true }),
    stone: new THREE.MeshStandardMaterial({ map: textures.stone, color: 0xffffff, roughness: 0.92, flatShading: true }),
    crystal: new THREE.MeshStandardMaterial({
      map: textures.crystal,
      color: 0xffffff,
      emissive: 0x2b91b2,
      emissiveIntensity: 0.34,
      roughness: 0.35,
      flatShading: true,
    }),
    stardust: new THREE.MeshStandardMaterial({
      map: textures.stardust,
      color: 0xffffff,
      emissive: 0xd9942e,
      emissiveIntensity: 0.64,
      roughness: 0.35,
      flatShading: true,
    }),
    corruption: new THREE.MeshStandardMaterial({
      map: textures.umbra,
      color: 0xffffff,
      emissive: 0x151022,
      emissiveIntensity: 0.26,
      roughness: 0.7,
      flatShading: true,
    }),
    bloom: new THREE.MeshStandardMaterial({
      color: 0xff7aa7,
      emissive: 0xff477f,
      emissiveIntensity: 0.32,
      roughness: 0.58,
      flatShading: true,
    }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x54b778, roughness: 0.78, flatShading: true }),
    water: new THREE.MeshStandardMaterial({
      map: textures.water,
      color: 0xffffff,
      emissive: 0x3a9fc4,
      emissiveIntensity: 0.24,
      roughness: 0.2,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xa89aff,
      emissive: 0x5a4ac5,
      emissiveIntensity: 0.36,
      roughness: 0.25,
      transparent: true,
      opacity: 0.68,
      flatShading: true,
    }),
  };
}

function createSpriteTextures() {
  return {
    pip: spriteTexture("pip", 32, 32, (ctx) => {
      px(ctx, 12, 4, 8, 4, "#9ff27c");
      px(ctx, 10, 8, 12, 4, "#7bd96a");
      px(ctx, 8, 12, 16, 10, "#62bf5e");
      px(ctx, 10, 22, 12, 4, "#45994d");
      px(ctx, 13, 13, 2, 2, "#1f332c");
      px(ctx, 19, 13, 2, 2, "#1f332c");
      px(ctx, 16, 18, 2, 1, "#1f332c");
      px(ctx, 8, 9, 4, 3, "#caff98");
      px(ctx, 21, 10, 3, 3, "#caff98");
      px(ctx, 14, 2, 4, 2, "#f6ffd1");
    }),
    player: spriteTexture("player", 32, 40, (ctx) => {
      px(ctx, 11, 3, 10, 5, "#a45d41");
      px(ctx, 10, 8, 12, 9, "#f0b58b");
      px(ctx, 8, 16, 16, 9, "#5eb7c7");
      px(ctx, 10, 25, 5, 10, "#426f9f");
      px(ctx, 17, 25, 5, 10, "#426f9f");
      px(ctx, 7, 18, 4, 10, "#f0b58b");
      px(ctx, 22, 18, 4, 10, "#f0b58b");
      px(ctx, 13, 12, 2, 2, "#17252b");
      px(ctx, 19, 12, 2, 2, "#17252b");
      px(ctx, 13, 35, 5, 3, "#6b4637");
      px(ctx, 19, 35, 5, 3, "#6b4637");
      px(ctx, 7, 2, 18, 3, "#ffcf62");
      px(ctx, 10, 0, 12, 2, "#ffe391");
    }),
    sign: spriteTexture("sign", 32, 28, (ctx) => {
      px(ctx, 7, 4, 18, 10, "#b87a4a");
      px(ctx, 9, 6, 14, 1, "#e6b36d");
      px(ctx, 11, 10, 10, 1, "#70462f");
      px(ctx, 14, 14, 4, 12, "#7c4e34");
      px(ctx, 12, 25, 8, 2, "#5b382a");
    }),
    flowerPink: spriteTexture("flowerPink", 24, 24, (ctx) => {
      px(ctx, 11, 9, 2, 10, "#438b4e");
      px(ctx, 7, 6, 5, 5, "#ff87b1");
      px(ctx, 12, 5, 5, 5, "#ff6c9f");
      px(ctx, 10, 10, 5, 5, "#ffe8a1");
      px(ctx, 6, 17, 5, 3, "#57ad61");
      px(ctx, 13, 18, 5, 3, "#57ad61");
    }),
    flowerBlue: spriteTexture("flowerBlue", 24, 24, (ctx) => {
      px(ctx, 11, 9, 2, 10, "#438b4e");
      px(ctx, 7, 6, 5, 5, "#83d5ff");
      px(ctx, 12, 5, 5, 5, "#65b9ff");
      px(ctx, 10, 10, 5, 5, "#fff7b8");
      px(ctx, 6, 17, 5, 3, "#57ad61");
      px(ctx, 13, 18, 5, 3, "#57ad61");
    }),
    butterfly: spriteTexture("butterfly", 24, 20, (ctx) => {
      px(ctx, 11, 6, 2, 8, "#312448");
      px(ctx, 5, 4, 6, 6, "#ff8ab8");
      px(ctx, 13, 4, 6, 6, "#ffc369");
      px(ctx, 7, 11, 4, 5, "#c984ff");
      px(ctx, 13, 11, 4, 5, "#7edbff");
      px(ctx, 9, 3, 1, 2, "#312448");
      px(ctx, 14, 3, 1, 2, "#312448");
    }),
    star: spriteTexture("star", 24, 24, (ctx) => {
      px(ctx, 11, 1, 2, 6, "#fff7bf");
      px(ctx, 11, 17, 2, 6, "#ffbf55");
      px(ctx, 1, 11, 6, 2, "#ffd66d");
      px(ctx, 17, 11, 6, 2, "#fff1a2");
      px(ctx, 8, 8, 8, 8, "#ffd66d");
      px(ctx, 10, 10, 4, 4, "#ffffff");
    }),
    seedling: spriteTexture("seedling", 24, 24, (ctx) => {
      px(ctx, 11, 11, 2, 9, "#3d8448");
      px(ctx, 7, 9, 5, 4, "#61bd62");
      px(ctx, 12, 7, 6, 5, "#7bdd6f");
      px(ctx, 9, 18, 6, 3, "#2f6d3e");
    }),
    sprout: spriteTexture("sprout", 24, 24, (ctx) => {
      px(ctx, 11, 7, 2, 12, "#3d8448");
      px(ctx, 6, 9, 7, 5, "#61bd62");
      px(ctx, 13, 6, 7, 5, "#7bdd6f");
      px(ctx, 8, 4, 4, 4, "#c5ff91");
      px(ctx, 9, 18, 7, 3, "#2f6d3e");
    }),
    bloom: spriteTexture("bloom", 28, 30, (ctx) => {
      px(ctx, 13, 12, 2, 11, "#3d8448");
      px(ctx, 7, 14, 7, 4, "#61bd62");
      px(ctx, 15, 15, 7, 4, "#7bdd6f");
      px(ctx, 8, 4, 6, 6, "#ff7aa7");
      px(ctx, 14, 3, 6, 6, "#ff9cc2");
      px(ctx, 10, 10, 8, 7, "#ffd86d");
      px(ctx, 12, 12, 4, 3, "#fff7bd");
      px(ctx, 10, 22, 8, 3, "#2f6d3e");
    }),
  };
}

function addRoundedIsland() {
  const island = new THREE.Group();

  const top = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.9, 0.72, 16, 1), materials.grass);
  top.position.y = 0;
  top.castShadow = true;
  top.receiveShadow = true;
  island.add(top);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(4.76, 4.28, 0.55, 16, 1), materials.clay);
  skirt.position.y = -0.58;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  island.add(skirt);

  const belly = new THREE.Mesh(new THREE.ConeGeometry(4.22, 2.95, 16, 1), materials.clay);
  belly.position.y = -2.18;
  belly.castShadow = true;
  belly.receiveShadow = true;
  island.add(belly);

  const lowerStone = new THREE.Mesh(new THREE.ConeGeometry(1.58, 1.72, 9, 1), materials.stone);
  lowerStone.position.y = -4.02;
  lowerStone.castShadow = true;
  island.add(lowerStone);

  for (let i = 0; i < 25; i += 1) {
    const angle = (i / 25) * Math.PI * 2;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.17 + seeded(i) * 0.15, 0),
      i % 3 === 0 ? materials.stone : materials.clay,
    );
    rock.position.set(Math.cos(angle) * (4.28 + seeded(i + 8) * 0.22), -0.36 - seeded(i + 5) * 0.14, Math.sin(angle) * (4.28 + seeded(i + 4) * 0.22));
    rock.rotation.set(seeded(i) * Math.PI, seeded(i + 2) * Math.PI, seeded(i + 4) * Math.PI);
    rock.castShadow = true;
    island.add(rock);
  }

  world.add(island);
}

function addPathsAndFarmPlots() {
  const pathPieces = [
    [0, 0.52, -0.34, 0.96, 3.2, 0.06],
    [-1.55, 0.53, -0.75, 1.85, 0.72, -0.12],
    [1.42, 0.53, -0.78, 1.65, 0.7, 0.16],
    [2.58, 0.54, 0.46, 0.78, 1.9, -0.28],
  ];

  pathPieces.forEach(([x, y, z, width, depth, rot]) => {
    const path = new THREE.Mesh(new THREE.BoxGeometry(width, 0.055, depth), materials.path);
    path.position.set(x, y, z);
    path.rotation.y = rot;
    path.receiveShadow = true;
    groundPlane.add(path);
  });

  const positions = [
    [-1.95, 0.6, 1.48],
    [-0.92, 0.61, 1.62],
    [0.12, 0.61, 1.58],
    [1.16, 0.6, 1.4],
    [-1.52, 0.62, 0.54],
    [-0.46, 0.63, 0.62],
    [0.6, 0.62, 0.54],
    [1.64, 0.6, 0.28],
  ];

  positions.forEach((position, index) => {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.66), materials.soil);
    plot.position.set(...position);
    plot.rotation.y = (index % 2 === 0 ? 0.045 : -0.045);
    plot.castShadow = true;
    plot.receiveShadow = true;
    plot.userData = { kind: "plot", cropStage: 0, cropName: null, index };
    clickablePlots.push(plot);
    groundPlane.add(plot);
  });
}

function addHouseAndVillageBits() {
  const cottage = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.08, 1.18), materials.house);
  body.position.y = 1.12;
  body.castShadow = true;
  body.receiveShadow = true;
  cottage.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.04, 0.76, 4), materials.roof);
  roof.position.y = 2.02;
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  cottage.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.6, 0.07), materials.wood);
  door.position.set(0, 0.9, 0.63);
  door.castShadow = true;
  cottage.add(door);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x94e9ff,
    emissive: 0x4eb5d4,
    emissiveIntensity: 0.32,
    roughness: 0.35,
  });
  [
    [-0.38, 1.18, 0.64],
    [0.38, 1.18, 0.64],
  ].forEach((pos) => {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.08), windowMat);
    window.position.set(...pos);
    cottage.add(window);
  });

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.18), materials.stone);
  chimney.position.set(0.32, 2.26, -0.1);
  chimney.rotation.y = 0.2;
  chimney.castShadow = true;
  cottage.add(chimney);

  cottage.position.set(-2.42, 0.08, -1.54);
  cottage.rotation.y = 0.44;
  world.add(cottage);

  const sign = makeSprite("sign", 0.62, [-1.44, 0.9, -0.48]);
  sprites.push(sign);
  world.add(sign);

  addWindmill();
  addBridge();
  addFenceLine();
}

function addWindmill() {
  const windmill = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.82, 8), materials.wood);
  pole.position.y = 1.22;
  pole.castShadow = true;
  windmill.add(pole);

  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), materials.stardust);
  hub.position.y = 2.18;
  hub.castShadow = true;
  windmill.add(hub);

  const blades = new THREE.Group();
  blades.position.y = 2.18;
  for (let i = 0; i < 4; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.86, 0.045), materials.house);
    blade.position.y = 0.38;
    blade.rotation.z = (Math.PI / 2) * i;
    blade.castShadow = true;
    blades.add(blade);
  }
  windmill.add(blades);
  windmill.position.set(2.72, 0.1, -1.66);
  windmill.rotation.y = -0.28;
  spinningThings.push(blades);
  world.add(windmill);
}

function addBridge() {
  const bridge = new THREE.Group();

  for (let i = 0; i < 9; i += 1) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.72), materials.wood);
    plank.position.set(-4.0 - i * 0.32, 0.22 - i * 0.055, -0.18 + Math.sin(i) * 0.06);
    plank.rotation.set(0.08, 0.28, -0.1);
    plank.castShadow = true;
    bridge.add(plank);
  }

  const leftRoot = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.04, 6, 36, Math.PI), materials.root);
  leftRoot.position.set(-4.86, 0.18, -0.6);
  leftRoot.rotation.set(0.12, 0.72, -0.28);
  bridge.add(leftRoot);

  const rightRoot = leftRoot.clone();
  rightRoot.position.z = 0.25;
  bridge.add(rightRoot);

  world.add(bridge);
}

function addFenceLine() {
  const fenceGroup = new THREE.Group();
  const posts = [
    [-3.3, -0.3],
    [-2.65, 0.24],
    [-2.0, 0.62],
    [-1.4, 2.22],
    [-0.72, 2.42],
    [0.0, 2.48],
    [0.74, 2.36],
    [1.46, 2.12],
    [2.16, 1.62],
  ];

  posts.forEach(([x, z], index) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), materials.wood);
    post.position.set(x, 0.82, z);
    post.castShadow = true;
    fenceGroup.add(post);

    if (index > 0) {
      const [prevX, prevZ] = posts[index - 1];
      const dx = x - prevX;
      const dz = z - prevZ;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx, dz), 0.09, 0.08), materials.wood);
      rail.position.set((x + prevX) / 2, 0.94, (z + prevZ) / 2);
      rail.rotation.y = -Math.atan2(dz, dx);
      rail.castShadow = true;
      fenceGroup.add(rail);
    }
  });

  world.add(fenceGroup);
}

function addTreesFlowersAndSprites() {
  [
    [-3.22, -2.68, 1.05],
    [3.38, -2.38, 0.9],
    [3.64, 0.98, 0.68],
    [-3.42, 1.42, 0.78],
    [0.92, -3.23, 0.82],
  ].forEach(([x, z, scale]) => addTree(x, z, scale));

  const flowerPositions = [
    [-3.06, 0.72, "flowerPink"],
    [-2.72, 0.98, "flowerBlue"],
    [2.68, 1.52, "flowerPink"],
    [3.12, 1.1, "flowerBlue"],
    [-0.68, -2.44, "flowerPink"],
    [0.0, -2.74, "flowerBlue"],
    [1.88, -2.72, "flowerPink"],
    [-2.88, -2.14, "flowerBlue"],
    [2.92, -0.24, "flowerPink"],
    [-3.28, -0.92, "flowerPink"],
  ];

  flowerPositions.forEach(([x, z, texture], index) => {
    const flower = makeSprite(texture, 0.32 + (index % 3) * 0.05, [x, 0.83, z]);
    flower.userData.baseY = flower.position.y;
    sprites.push(flower);
    bobbingThings.push(flower);
    world.add(flower);
  });

  const pip = makeSprite("pip", 0.72, [-1.02, 1.02, -0.02]);
  pip.userData.baseY = pip.position.y;
  pip.userData.bobStrength = 0.06;
  sprites.push(pip);
  bobbingThings.push(pip);
  world.add(pip);

  const player = makeSprite("player", 0.86, [0.82, 1.02, -0.74]);
  player.userData.baseY = player.position.y;
  player.userData.bobStrength = 0.025;
  sprites.push(player);
  bobbingThings.push(player);
  world.add(player);

  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const butterfly = makeSprite("butterfly", 0.34, [
      Math.cos(angle) * (2.5 + seeded(i) * 1.2),
      1.5 + seeded(i + 3) * 0.9,
      Math.sin(angle) * (2.1 + seeded(i + 7) * 1.0),
    ]);
    butterfly.userData = {
      angle,
      radius: 2.3 + seeded(i) * 1.3,
      baseY: butterfly.position.y,
      speed: 0.35 + seeded(i + 4) * 0.36,
    };
    butterflies.push(butterfly);
    sprites.push(butterfly);
    scene.add(butterfly);
  }
}

function addTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.18 * scale, 0.95 * scale, 7), materials.wood);
  trunk.position.y = 0.98 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  const leafColors = [0x5fab64, 0x73c06e, 0x8bd37a];
  for (let i = 0; i < 4; i += 1) {
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry((0.42 + seeded(i + x) * 0.18) * scale, 0),
      new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.86, flatShading: true }),
    );
    crown.position.set(
      (seeded(i + 2 + z) - 0.5) * 0.36 * scale,
      (1.52 + i * 0.16) * scale,
      (seeded(i + 5 + x) - 0.5) * 0.32 * scale,
    );
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);
  }

  tree.position.set(x, 0.18, z);
  tree.rotation.y = seeded(x + z) * Math.PI;
  world.add(tree);
}

function addRootWeb() {
  const rootGroup = layerGroups.rootweb;

  for (let i = 0; i < 12; i += 1) {
    const root = new THREE.Mesh(new THREE.CapsuleGeometry(0.055 + i * 0.004, 2.1 + Math.sin(i) * 0.45, 4, 8), materials.root);
    const angle = (i / 12) * Math.PI * 2;
    root.position.set(Math.cos(angle) * 1.75, -1.08 - seeded(i) * 0.55, Math.sin(angle) * 1.75);
    root.rotation.set(1.3 + seeded(i + 8) * 0.4, angle + 0.2, 0.5);
    root.castShadow = true;
    rootGroup.add(root);
  }

  for (let i = 0; i < 7; i += 1) {
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), materials.stardust);
    const angle = (i / 7) * Math.PI * 2 + 0.25;
    node.position.set(Math.cos(angle) * 2.25, -1.36 - i * 0.1, Math.sin(angle) * 2.25);
    node.userData = { baseY: node.position.y };
    rootLights.push(node);
    rootGroup.add(node);

    const glow = new THREE.PointLight(0xffca6b, 0.95, 3.2);
    glow.position.copy(node.position);
    rootGroup.add(glow);
  }

  const shrine = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.28, 8), materials.stone);
  base.position.y = 0.72;
  shrine.add(base);
  const sap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), materials.stardust);
  sap.position.y = 1.02;
  sap.userData.baseY = sap.position.y;
  rootLights.push(sap);
  shrine.add(sap);
  shrine.position.set(-2.85, 0, 0.95);
  rootGroup.add(shrine);
}

function addWaterfallAndClouds() {
  const water = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.25, 0.18), materials.water);
  water.position.set(3.78, -1.08, 1.86);
  water.rotation.z = -0.06;
  world.add(water);

  for (let i = 0; i < 13; i += 1) {
    const cloud = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      transparent: true,
      opacity: 0.86,
      flatShading: true,
    });

    for (let puff = 0; puff < 5; puff += 1) {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.3 + seeded(i + puff) * 0.24, 10, 8), cloudMat);
      sphere.position.set((puff - 2) * 0.27, seeded(i + puff + 3) * 0.16, Math.sin(puff) * 0.16);
      cloud.add(sphere);
    }

    const angle = (i / 13) * Math.PI * 2;
    cloud.position.set(Math.cos(angle) * (7.0 + seeded(i) * 3.4), -0.7 + seeded(i + 2) * 3, Math.sin(angle) * (6.4 + seeded(i + 7) * 3));
    cloud.userData = {
      baseY: cloud.position.y,
      drift: 0.12 + seeded(i + 4) * 0.24,
      angle,
      bobStrength: 0.08,
    };
    bobbingThings.push(cloud);
    scene.add(cloud);
  }
}

function addLuminaeAndCoreScenery() {
  const hollow = layerGroups.hollow;
  const core = layerGroups.core;

  for (let i = 0; i < 5; i += 1) {
    const tower = new THREE.Group();
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.2 + i * 0.15, 6), materials.stone);
    column.position.y = 1.05 + i * 0.08;
    column.rotation.z = i === 2 ? 0.18 : -0.04;
    column.castShadow = true;
    tower.add(column);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.2 + i * 0.012, 0), materials.crystal);
    crystal.position.y = column.position.y + 0.78;
    crystal.castShadow = true;
    crystal.userData = { baseY: crystal.position.y };
    rootLights.push(crystal);
    tower.add(crystal);

    tower.position.set(1.7 + i * 0.34, 0.06, -2.38 + Math.sin(i) * 0.16);
    hollow.add(tower);
  }

  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.22), materials.stone);
  const archRight = archLeft.clone();
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.22), materials.stone);
  archLeft.position.set(-2.95, 1.18, -2.18);
  archRight.position.set(-2.18, 1.18, -2.18);
  archTop.position.set(-2.56, 1.84, -2.18);
  hollow.add(archLeft, archRight, archTop);

  const gateGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.0), new THREE.MeshBasicMaterial({
    color: 0x8beaff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  }));
  gateGlow.position.set(-2.56, 1.22, -2.17);
  gateGlow.rotation.y = 0.18;
  hollow.add(gateGlow);

  for (let i = 0; i < 9; i += 1) {
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2 + seeded(i) * 0.24, 0),
      i % 2 === 0 ? materials.glass : materials.stardust,
    );
    const angle = (i / 9) * Math.PI * 2;
    shard.position.set(Math.cos(angle) * (2.15 + seeded(i + 3) * 1.1), 1.12 + seeded(i + 1) * 1.5, Math.sin(angle) * (1.9 + seeded(i + 5) * 1.0));
    shard.rotation.set(seeded(i) * Math.PI, seeded(i + 3) * Math.PI, seeded(i + 7) * Math.PI);
    shard.userData = { baseY: shard.position.y, bobStrength: 0.12 };
    bobbingThings.push(shard);
    core.add(shard);
  }

  const corePool = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.055, 8, 36), materials.glass);
  corePool.position.set(0, 0.72, -2.46);
  corePool.rotation.x = Math.PI / 2;
  spinningThings.push(corePool);
  core.add(corePool);
}

function addStars() {
  for (let i = 0; i < 120; i += 1) {
    const star = makeSprite("star", 0.12 + seeded(i) * 0.16, [
      Math.cos(seeded(i + 3) * Math.PI * 2) * (6 + seeded(i) * 15),
      seeded(i + 2) * 9 - 2.2,
      Math.sin(seeded(i + 3) * Math.PI * 2) * (6 + seeded(i + 4) * 15),
    ]);
    star.userData = {
      twinkle: seeded(i + 8) * 8,
      baseScale: star.scale.x,
      baseY: star.position.y,
      bobStrength: 0.08,
    };
    bobbingThings.push(star);
    scene.add(star);
  }
}

function plantCropOnPlot(plot) {
  const crop = new THREE.Group();
  const cropName = cropNames[Math.floor(Math.random() * cropNames.length)];
  const sprite = makeSprite("seedling", 0.46, [0, 0.34, 0]);
  sprite.userData.cropSprite = true;
  crop.add(sprite);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 16),
    new THREE.MeshBasicMaterial({ color: 0x244027, transparent: true, opacity: 0.18 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  crop.add(shadow);

  crop.position.copy(plot.position);
  crop.position.y += 0.08;
  crop.userData = {
    plot,
    sprite,
    stage: 1,
    cropName,
  };

  crops.push(crop);
  cropLayer.add(crop);
  plot.userData.cropStage = 1;
  plot.userData.cropName = cropName;
}

function growCrops(amount = 1) {
  crops.forEach((crop) => {
    crop.userData.stage = Math.min(3, crop.userData.stage + amount);
    const stageTexture = crop.userData.stage === 1 ? "seedling" : crop.userData.stage === 2 ? "sprout" : "bloom";
    crop.userData.sprite.material.map = spriteTextures[stageTexture];
    crop.userData.sprite.material.needsUpdate = true;
    crop.userData.sprite.scale.setScalar(0.42 + crop.userData.stage * 0.16);
    crop.userData.plot.userData.cropStage = crop.userData.stage;
  });
}

function makeOddment() {
  const oddment = new THREE.Group();
  const pick = state.oddmentsBuilt % 3;

  if (pick === 0) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.74, 8), materials.wood);
    stem.position.y = 0.78;
    oddment.add(stem);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.38, 9), materials.stardust);
    shade.position.y = 1.28;
    oddment.add(shade);
    const light = new THREE.PointLight(0xffd86d, 0.8, 2.4);
    light.position.y = 1.12;
    oddment.add(light);
  } else if (pick === 1) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.32, 8), materials.root);
    base.position.y = 0.55;
    oddment.add(base);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), materials.glass);
    orb.position.y = 0.9;
    oddment.add(orb);
  } else {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 7, 30), materials.crystal);
    rail.position.y = 0.72;
    rail.rotation.x = Math.PI / 2;
    oddment.add(rail);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.54, 6), materials.stardust);
    spike.position.y = 1.06;
    oddment.add(spike);
  }

  const angle = state.oddmentsBuilt * 1.9 + 0.4;
  const radius = 2.75 + (state.oddmentsBuilt % 2) * 0.45;
  oddment.position.set(Math.cos(angle) * radius, 0.18, Math.sin(angle) * radius);
  oddment.rotation.y = -angle + 0.3;
  oddment.traverse((piece) => {
    if (piece.isMesh) {
      piece.castShadow = true;
      piece.receiveShadow = true;
    }
  });
  oddment.userData = { baseY: oddment.position.y, bobStrength: 0.04 };
  bobbingThings.push(oddment);
  world.add(oddment);
}

function updateCamera() {
  pitch = clamp(pitch, 0.42, 0.92);
  cameraRadius = clamp(cameraRadius, 9.5, 15.5);
  orthoZoom = clamp(orthoZoom, 0.76, 1.46);

  camera.position.x = Math.sin(yaw) * Math.cos(pitch) * cameraRadius;
  camera.position.y = Math.sin(pitch) * cameraRadius + 0.65;
  camera.position.z = Math.cos(yaw) * Math.cos(pitch) * cameraRadius;
  camera.lookAt(0, 0.25, 0);
  camera.zoom = orthoZoom;
  camera.updateProjectionMatrix();
}

function renderScene() {
  const elapsed = clock.getElapsedTime();
  world.rotation.y = Math.sin(elapsed * 0.11) * 0.025;

  spinningThings.forEach((thing, index) => {
    thing.rotation.z += 0.012 + index * 0.002;
    if (thing.geometry?.type === "TorusGeometry") thing.rotation.y += 0.008;
  });

  bobbingThings.forEach((thing, index) => {
    const strength = thing.userData.bobStrength ?? 0.045;
    if (typeof thing.userData.baseY === "number") {
      thing.position.y = thing.userData.baseY + Math.sin(elapsed * 1.35 + index) * strength;
    }

    if (typeof thing.userData.twinkle === "number") {
      const pulse = 0.82 + Math.sin(elapsed * 2.3 + thing.userData.twinkle) * 0.18;
      thing.scale.setScalar(thing.userData.baseScale * pulse);
    }
  });

  butterflies.forEach((butterfly, index) => {
    const angle = butterfly.userData.angle + elapsed * butterfly.userData.speed;
    butterfly.position.x = Math.cos(angle) * butterfly.userData.radius;
    butterfly.position.z = Math.sin(angle) * (butterfly.userData.radius * 0.72);
    butterfly.position.y = butterfly.userData.baseY + Math.sin(elapsed * 4 + index) * 0.18;
    butterfly.scale.x = Math.abs(Math.sin(elapsed * 8 + index)) * 0.16 + 0.22;
  });

  rootLights.forEach((node, index) => {
    node.position.y = node.userData.baseY + Math.sin(elapsed * 1.9 + index) * 0.035;
    node.rotation.y += 0.011;
  });

  crops.forEach((crop, index) => {
    crop.rotation.y = Math.sin(elapsed * 1.4 + index) * 0.06;
  });

  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(renderScene);
}

function setLayer(layerName) {
  state.activeLayer = layerName;
  const layer = layerCopy[layerName];
  document.body.dataset.layer = layerName;

  layerTabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.layer === layerName);
  });

  Object.entries(layerGroups).forEach(([name, group]) => {
    group.visible = name === layerName;
  });

  materials.grass.color.setHex(layer.grassTint);
  fillLight.color.setHex(layer.hemisphere);
  fillLight.groundColor.setHex(layer.ground);
  scene.fog.color.setHex(layer.fog);
  pipLine.textContent = layer.pip;

  if (layerName === "hollow") {
    state.knowledge = clamp(state.knowledge + 5, 0, 100);
  }

  if (layerName === "core") {
    state.knowledge = clamp(state.knowledge + 8, 0, 100);
    state.harmony = clamp(state.harmony - 2, 0, 100);
  }

  addLog(layer.log);
  syncHud();
}

function syncHud() {
  stardustCount.textContent = state.stardust;
  seedCount.textContent = state.seeds;
  dayCount.textContent = state.day;
  harmonyLabel.textContent = `${state.harmony}%`;
  knowledgeLabel.textContent = `${state.knowledge}%`;
  harmonyMeter.style.width = `${state.harmony}%`;
  knowledgeMeter.style.width = `${state.knowledge}%`;
}

function addLog(message) {
  const item = document.createElement("li");
  item.textContent = message;
  storyLog.prepend(item);

  while (storyLog.children.length > 5) {
    storyLog.lastElementChild.remove();
  }
}

function toast(message) {
  let toastNode = document.querySelector(".toast");
  if (!toastNode) {
    toastNode = document.createElement("div");
    toastNode.className = "toast";
    document.body.append(toastNode);
  }

  toastNode.textContent = message;
  toastNode.classList.add("is-visible");
  window.clearTimeout(toastNode.hideTimer);
  toastNode.hideTimer = window.setTimeout(() => {
    toastNode.classList.remove("is-visible");
  }, 1500);
}

function plantNextCrop() {
  const emptyPlot = clickablePlots.find((plot) => plot.userData.cropStage === 0);

  if (!emptyPlot) {
    toast("Every patch is already dreaming in green.");
    return;
  }

  if (state.stardust < 3) {
    toast("The stars are beautiful, but currently unpaid.");
    return;
  }

  if (state.seeds < 1) {
    toast("Pip found lint, not seeds. A tragic audit.");
    return;
  }

  state.stardust -= 3;
  state.seeds -= 1;
  plantCropOnPlot(emptyPlot);
  addLog(`${emptyPlot.userData.cropName} tucked into soil with 3 Stardust.`);
  syncHud();
}

function harvestReadyCrops() {
  const ready = crops.filter((crop) => crop.userData.stage >= 3);

  if (ready.length === 0) {
    toast("Nothing is ripe yet. The vegetables are being theatrical.");
    return;
  }

  let earned = 0;
  ready.forEach((crop) => {
    earned += 5 + Math.floor(Math.random() * 5);
    crop.userData.plot.userData.cropStage = 0;
    crop.userData.plot.userData.cropName = null;
    cropLayer.remove(crop);
    crops.splice(crops.indexOf(crop), 1);
  });

  state.stardust += earned;
  state.seeds += Math.max(1, Math.floor(ready.length / 2));
  state.harmony = clamp(state.harmony + ready.length * 2, 0, 100);
  state.cropsHarvested += ready.length;

  addLog(`Harvested ${ready.length} bloom${ready.length > 1 ? "s" : ""} for ${earned} Stardust.`);
  pipLine.textContent = "Pip insists the harvest was mostly teamwork, with a light dusting of genius.";
  syncHud();
}

function singToRoots() {
  const cost = state.activeLayer === "core" ? 7 : 4;

  if (state.stardust < cost) {
    toast("The Bloomroot accepts humming, but prefers prepaid humming.");
    return;
  }

  state.stardust -= cost;
  state.harmony = clamp(state.harmony + 9, 0, 100);
  state.rootsSungTo += 1;

  rootLights.forEach((node) => {
    node.scale.multiplyScalar(1.08);
    window.setTimeout(() => node.scale.multiplyScalar(1 / 1.08), 280);
  });

  addLog(`The roots glow brighter. ${cost} Stardust dissolves into the hum.`);
  pipLine.textContent = "The island made a tiny pleased sound. Nobody is making a fuss about it.";
  syncHud();
}

function buildOddment() {
  if (state.stardust < 8) {
    toast("Oddments cost 8 Stardust. Whimsy has overhead.");
    return;
  }

  state.stardust -= 8;
  state.harmony = clamp(state.harmony + 3, 0, 100);
  state.knowledge = clamp(state.knowledge + 2, 0, 100);
  state.oddmentsBuilt += 1;
  makeOddment();

  const oddmentNames = ["mushroom lamp", "root radio", "tiny sky rail"];
  addLog(`Built a ${oddmentNames[(state.oddmentsBuilt - 1) % oddmentNames.length]}. It has opinions.`);
  syncHud();
}

function sleepUntilTomorrow() {
  state.day += 1;
  state.stardust += 4;
  state.seeds += state.day % 2 === 0 ? 2 : 1;
  growCrops(1);

  if (state.day % 3 === 0) {
    state.knowledge = clamp(state.knowledge + 4, 0, 100);
    addLog("A meteor shower leaves gossip and Stardust on the roof.");
  } else {
    addLog("Morning arrives wearing clean socks and suspicious optimism.");
  }

  pipLine.textContent = nextPipLine();
  syncHud();
}

function nextPipLine() {
  const lines = [
    "Pip counted the stars twice. The second number was friendlier.",
    "Astra left a note in old Luminae: water the impossible things.",
    "Nox is selling a chair that may be a curse. It is a very nice chair.",
    "The Bloomroot says balance is a verb. Pip says that sounds expensive.",
  ];
  return lines[state.day % lines.length];
}

function handleCanvasClick(event) {
  if (dragDistance > 6) return;

  setPointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickablePlots, false)[0];

  if (!hit) return;

  const plot = hit.object;
  if (plot.userData.cropStage === 0) {
    plantNextCrop();
  } else if (plot.userData.cropStage >= 3) {
    harvestReadyCrops();
  } else {
    toast(`${plot.userData.cropName} is still negotiating with daylight.`);
  }
}

function handlePointerMove(event) {
  if (dragStart) {
    const movementX = event.clientX - dragStart.x;
    const movementY = event.clientY - dragStart.y;
    dragDistance += Math.abs(movementX) + Math.abs(movementY);
    yaw -= movementX * 0.004;
    pitch -= movementY * 0.0026;
    dragStart = { x: event.clientX, y: event.clientY };
    return;
  }

  setPointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickablePlots, false)[0];
  const nextHover = hit?.object ?? null;

  if (hoverTarget && hoverTarget !== nextHover) {
    hoverTarget.scale.set(1, 1, 1);
  }

  if (nextHover && nextHover !== hoverTarget) {
    nextHover.scale.set(1.06, 1.12, 1.06);
  }

  hoverTarget = nextHover;
  canvas.style.cursor = hoverTarget ? "pointer" : "grab";
}

function setPointerFromEvent(event) {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -(((event.clientY - bounds.top) / bounds.height) * 2 - 1);
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;
  const viewHeight = width < 700 ? 8.5 : 9.2;

  renderer.setSize(width, height, false);
  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
}

function boot() {
  document.body.dataset.layer = "sky";
  addRoundedIsland();
  addPathsAndFarmPlots();
  addHouseAndVillageBits();
  addTreesFlowersAndSprites();
  addRootWeb();
  addWaterfallAndClouds();
  addLuminaeAndCoreScenery();
  addStars();
  setLayer("sky");

  document.querySelector("#plant-button").addEventListener("click", plantNextCrop);
  document.querySelector("#harvest-button").addEventListener("click", harvestReadyCrops);
  document.querySelector("#root-button").addEventListener("click", singToRoots);
  document.querySelector("#build-button").addEventListener("click", buildOddment);
  document.querySelector("#next-day-button").addEventListener("click", sleepUntilTomorrow);

  layerTabs.forEach((tab) => {
    tab.addEventListener("click", () => setLayer(tab.dataset.layer));
  });

  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerdown", (event) => {
    dragStart = { x: event.clientX, y: event.clientY };
    dragDistance = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointerup", (event) => {
    dragStart = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    window.setTimeout(() => {
      dragDistance = 0;
    }, 0);
  });
  canvas.addEventListener("pointerleave", () => {
    dragStart = null;
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      orthoZoom -= event.deltaY * 0.001;
    },
    { passive: true },
  );

  window.addEventListener("resize", resize);
  resize();
  syncHud();
  addLog("Pip found 24 Stardust in the crash crate and pretended this was normal.");
  addLog("First Bloomroot awake. It has excellent manners.");
  renderScene();
}

function makeSprite(name, scale, position) {
  const material = new THREE.SpriteMaterial({
    map: spriteTextures[name],
    transparent: true,
    alphaTest: 0.12,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, scale);
  sprite.position.set(...position);
  sprite.userData.spriteName = name;
  return sprite;
}

function makeTileTexture(name, size, painter, repeatX, repeatY) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  painter(ctx, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = name;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function spriteTexture(name, width, height, painter) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);
  painter(ctx);

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = name;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  return texture;
}

function fill(ctx, color, size) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
}

function rect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(width), Math.floor(height));
}

function px(ctx, x, y, width, height, color) {
  rect(ctx, x, y, width, height, color);
}

function stripe(ctx, x, y, width, height, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  rect(ctx, x, y, width, height, color);
  ctx.restore();
}

function speckles(ctx, size, colors, count, minSize, maxSize) {
  for (let i = 0; i < count; i += 1) {
    const color = colors[i % colors.length];
    const chunk = randomInt(minSize, maxSize);
    stripe(ctx, randomInt(0, size), randomInt(0, size), chunk, chunk, color, 0.42 + seeded(i) * 0.42);
  }
}

function grassTufts(ctx, size, color, count) {
  for (let i = 0; i < count; i += 1) {
    const x = randomInt(0, size - 4);
    const y = randomInt(0, size - 4);
    stripe(ctx, x, y + 2, 1, 3, color, 0.36);
    stripe(ctx, x + 1, y, 1, 5, color, 0.32);
    stripe(ctx, x + 2, y + 1, 1, 4, color, 0.32);
  }
}

function edgeDither(ctx, size, color, alpha) {
  for (let i = 0; i < size; i += 4) {
    stripe(ctx, i, 0, 2, 2, color, alpha);
    stripe(ctx, 0, i, 2, 2, color, alpha);
  }
}

function randomInt(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function seeded(value) {
  const raw = Math.sin(value * 127.1 + 311.7) * 43758.5453123;
  return raw - Math.floor(raw);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

boot();
