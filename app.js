import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.166.1/build/three.module.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const els = {
  canvas: $("#bloom-canvas"),
  mainMenu: $("#main-menu"),
  menuNote: $("#menu-note"),
  startGame: $("#start-game-button"),
  continueGame: $("#continue-button"),
  settings: $("#settings-button"),
  credits: $("#credits-button"),
  stardust: $("#stardust-count"),
  day: $("#day-count"),
  seeds: $("#seed-count"),
  energy: $("#energy-count"),
  relics: $("#relic-count"),
  rating: $("#ship-rating"),
  cupcake: $("#cupcake-mark"),
  moduleCount: $("#module-count"),
  stats: {
    thrust: $("#stat-thrust"),
    hull: $("#stat-hull"),
    garden: $("#stat-garden"),
    sensor: $("#stat-sensor"),
    quantum: $("#stat-quantum"),
  },
  risk: $("#risk-label"),
  harmonyLabel: $("#harmony-label"),
  harmonyMeter: $("#harmony-meter"),
  knowledgeLabel: $("#knowledge-label"),
  knowledgeMeter: $("#knowledge-meter"),
  moduleShop: $("#module-shop"),
  missionList: $("#mission-list"),
  questList: $("#quest-list"),
  npcList: $("#npc-list"),
  speakerCard: $("#speaker-card"),
  speakerAvatar: $("#speaker-avatar"),
  speakerName: $("#speaker-name"),
  speakerRole: $("#speaker-role"),
  pipLine: $("#pip-line"),
  storyLog: $("#story-log"),
  launchOverlay: $("#launch-overlay"),
  launchTitle: $("#launch-title"),
  launchBar: $("#launch-bar"),
};

const SAVE_KEY = "quantum-bloom-save-v3";

const state = freshState();

function freshState() {
  return {
    stardust: 64,
    seeds: 7,
    energy: 5,
    relics: 0,
    day: 1,
    harmony: 28,
    knowledge: 12,
    activeLayer: "sky",
    installed: [],
    crops: [],
    quantumCupcake: false,
    claimedQuests: [],
    talkedTo: {},
    progress: {
      planted: 0,
      harvested: 0,
      rootsHealed: 0,
      successfulMissions: 0,
      missionWins: {},
    },
    currentMission: null,
    launchProgress: 0,
    unlocked: {
      sky: true,
      rootweb: false,
      hollow: false,
      core: false,
    },
  };
}

const layerCopy = {
  sky: {
    pip: "Pip says the sky is wide, dramatic, and probably taxable.",
    log: "The Sky Islands glitter with loose Stardust and suspiciously helpful winds.",
    fog: 0x99dff5,
    ground: 0x92d76e,
    light: 0xffffff,
  },
  rootweb: {
    pip: "The Bloomroot can feel the ship through its keel. It is trying not to giggle.",
    log: "Root bridges wake beneath the island and hum through the hull.",
    fog: 0x4dcf91,
    ground: 0x4a9367,
    light: 0xcaffd7,
  },
  hollow: {
    pip: "Astra's echo is clearer here. She remembers a city under every seed.",
    log: "Luminae towers flicker inside the Deep Hollow like old thoughts learning to stand.",
    fog: 0x5b4a8d,
    ground: 0x463568,
    light: 0xd9c8ff,
  },
  core: {
    pip: "Time is doing loop-de-loops. Hold the rail and do not insult causality.",
    log: "The Quantum Core folds stars into soil and soil into possible futures.",
    fog: 0xff77aa,
    ground: 0x2b255b,
    light: 0xffd4ec,
  },
};

const moduleCatalog = [
  {
    id: "stardust-sail",
    name: "Stardust Sail",
    cost: 14,
    slot: "mast",
    blurb: "A glowing sail for faster sky crossings and happier clouds.",
    stats: { thrust: 2, sensor: 1 },
    unlock: "sky",
  },
  {
    id: "root-keel",
    name: "Bloomroot Keel",
    cost: 18,
    slot: "keel",
    blurb: "Lets the ship speak politely to living roots.",
    stats: { hull: 1, garden: 2 },
    unlock: "rootweb",
  },
  {
    id: "garden-pod",
    name: "Garden Pod",
    cost: 16,
    slot: "left",
    blurb: "A cosy greenhouse bolted to the hull. Extremely reasonable.",
    stats: { garden: 3 },
    unlock: "sky",
  },
  {
    id: "quantum-cupcake",
    name: "Quantum Cupcake",
    cost: 20,
    slot: "seal",
    blurb: "Your edible ownership seal. It hums, sparkles, and refuses to be generic.",
    stats: { garden: 2, quantum: 2, sensor: 1 },
    unlock: "sky",
  },
  {
    id: "luminae-scanner",
    name: "Luminae Scanner",
    cost: 22,
    slot: "nose",
    blurb: "Reads murals, ruins, and machines that are being evasive.",
    stats: { sensor: 3, quantum: 1 },
    unlock: "hollow",
  },
  {
    id: "crystal-hull",
    name: "Crystal Hull",
    cost: 24,
    slot: "right",
    blurb: "Reinforced with cave glass and Orro's silent approval.",
    stats: { hull: 3, sensor: 1 },
    unlock: "hollow",
  },
  {
    id: "quantum-stabilizer",
    name: "Quantum Stabilizer",
    cost: 32,
    slot: "core",
    blurb: "Stops the ship from becoming a rumor during Core jumps.",
    stats: { quantum: 4, hull: 1 },
    unlock: "core",
  },
  {
    id: "ember-kettle",
    name: "Ember Kettle",
    cost: 12,
    slot: "aft",
    blurb: "A tiny engine with tea-making side effects.",
    stats: { thrust: 1, hull: 1 },
    unlock: "sky",
  },
];

const missions = [
  {
    id: "sky-reef",
    name: "Survey the Sky Reef",
    layer: "sky",
    requirement: { thrust: 2 },
    reward: { stardust: 18, seeds: 2, harmony: 4, knowledge: 2 },
    risk: 1,
    success:
      "You skim the Sky Reef, collect Stardust, and teach a cloud not to chew the rudder.",
    fail:
      "The ship coughs halfway through the reef. Pip writes 'more sail' in the log, underlined twice.",
  },
  {
    id: "root-bridge",
    name: "Grow a Root Bridge",
    layer: "rootweb",
    requirement: { garden: 3, hull: 2 },
    reward: { stardust: 22, harmony: 12, knowledge: 4, unlock: "rootweb" },
    risk: 2,
    success:
      "The Bloomroot accepts your keel-song and grows a bridge to the lower islands.",
    fail:
      "The roots listen, consider the proposal, and gently reject your structural optimism.",
  },
  {
    id: "luminae-door",
    name: "Decode a Luminae Door",
    layer: "hollow",
    requirement: { sensor: 4, hull: 3 },
    reward: { stardust: 28, harmony: 4, knowledge: 16, relics: 1, unlock: "hollow" },
    risk: 3,
    success:
      "Astra remembers the door-name. The Deep Hollow opens with a soft blue sigh.",
    fail:
      "The door displays a symbol that roughly translates to 'come back with better instruments.'",
  },
  {
    id: "core-stabilize",
    name: "Stabilize a Quantum Rift",
    layer: "core",
    requirement: { quantum: 4, thrust: 3, sensor: 3 },
    reward: { stardust: 42, harmony: 10, knowledge: 20, relics: 2, energy: 2, unlock: "core" },
    risk: 5,
    success:
      "The rift settles into a glowing seed. Veya is thrilled, which is not always comforting.",
    fail:
      "The rift briefly turns the ship inside out emotionally. Nothing physical complains.",
  },
];

const questCatalog = [
  {
    id: "wake-skyship",
    title: "Wake Beneath the Sky",
    note: "Turn the crash into a ship people can believe in.",
    reward: { stardust: 10, knowledge: 2 },
    goals: () => [
      { text: "Talk to Pip", done: Boolean(state.talkedTo.pip) },
      { text: "Install any skyship module", done: state.installed.length > 0 },
    ],
  },
  {
    id: "first-bloom",
    title: "First Bloom",
    note: "Grow proof that the floating island wants to live.",
    reward: { stardust: 12, seeds: 3, harmony: 5 },
    goals: () => [
      { text: "Sow a crop", done: state.progress.planted >= 1 },
      { text: "Harvest a ripe bloom", done: state.progress.harvested >= 1 },
    ],
  },
  {
    id: "owners-frosting",
    title: "Owner's Frosting",
    note: "Bake the Quantum Cupcake seal into the ship registry.",
    reward: { relics: 1, energy: 1, knowledge: 4 },
    goals: () => [
      { text: "Install the Quantum Cupcake", done: state.quantumCupcake },
      { text: "Ask Luma to witness the seal", done: Boolean(state.talkedTo.luma) },
    ],
  },
  {
    id: "root-memory",
    title: "The Root That Remembers",
    note: "Help the Bloomroot trust the skyship before descending.",
    reward: { stardust: 18, harmony: 10, knowledge: 5 },
    goals: () => [
      { text: "Heal the Bloomroot once", done: state.progress.rootsHealed >= 1 },
      { text: "Grow a Root Bridge", done: Boolean(state.progress.missionWins["root-bridge"]) || state.unlocked.rootweb },
    ],
  },
  {
    id: "luminae-signal",
    title: "The Luminae Signal",
    note: "Follow Astra's fragments into the ruins below the gardens.",
    reward: { stardust: 20, relics: 1, knowledge: 8 },
    goals: () => [
      { text: "Install the Luminae Scanner", done: state.installed.includes("luminae-scanner") },
      { text: "Decode a Luminae Door", done: Boolean(state.progress.missionWins["luminae-door"]) || state.unlocked.hollow },
    ],
  },
];

const npcCatalog = [
  {
    id: "pip",
    name: "Pip",
    role: "Crash-cartographer",
    initial: "P",
    accent: 0xffd86d,
    secondary: 0x72d9ff,
    position: [-0.7, 0.7, -0.42],
    scale: 0.92,
    hook: "Keeps the route map folded in a way maps do not enjoy.",
    line: (talks) =>
      talks === 0
        ? "The island is not lost. It is just refusing to stand still. Start with one sturdy module."
        : "If the ship hums back, hum politely. That is engineering.",
    firstReward: { knowledge: 1 },
  },
  {
    id: "luma",
    name: "Luma",
    role: "Cupcake witness",
    initial: "L",
    accent: 0xff77aa,
    secondary: 0xffd86d,
    position: [-2.18, 0.73, -0.76],
    scale: 0.94,
    hook: "Can tell ownership magic from ordinary frosting at fifty paces.",
    line: () =>
      state.quantumCupcake
        ? "That cupcake seal has your sparkle in it. The ship knows its person now."
        : "Bake the Quantum Cupcake when you can. A world should know who loved it first.",
    firstReward: { seeds: 2, harmony: 2 },
  },
  {
    id: "brindle",
    name: "Brindle",
    role: "Dockside tinkerer",
    initial: "B",
    accent: 0xc17f51,
    secondary: 0x8ce8ff,
    position: [2.95, 0.7, -0.48],
    scale: 1,
    hook: "Trades terrible advice for excellent spare parts.",
    line: (talks) =>
      talks === 0
        ? "A sail gives you courage, a hull gives you forgiveness. Buy both when Stardust allows."
        : "Shipbuilding is just gardening with more bolts.",
    firstReward: { stardust: 6 },
  },
  {
    id: "moss",
    name: "Moss",
    role: "Bloomroot listener",
    initial: "M",
    accent: 0x65c970,
    secondary: 0xba8354,
    position: [-3.25, 0.67, 0.36],
    scale: 1.04,
    hook: "Speaks slowly because the roots answer in seasons.",
    line: () =>
      state.progress.rootsHealed > 0
        ? "The roots remember your hands. Keep going and the lower bridges will open."
        : "Healing is not a side chore here. It is the road.",
    firstReward: { harmony: 4 },
  },
  {
    id: "astra",
    name: "Astra",
    role: "Luminae echo",
    initial: "A",
    accent: 0x8ce8ff,
    secondary: 0xa98cff,
    position: [2.55, 0.72, -2.0],
    scale: 0.98,
    hook: "A voice from the buried city, faint but getting braver.",
    line: () =>
      state.installed.includes("luminae-scanner") || state.unlocked.hollow
        ? "The scanner hears me clearly. Beneath the gardens, a door is waiting for your name."
        : "I am mostly static without the Luminae Scanner, but I know there was a city here.",
    firstReward: { knowledge: 3 },
  },
];

const cropNames = ["Glow Carrot", "Cloud Wheat", "Phase Apple", "Bubble Berry", "Rift Melon"];

const renderer = new THREE.WebGLRenderer({
  canvas: els.canvas,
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
scene.fog = new THREE.Fog(0x99dff5, 12, 34);

const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 100);
const clock = new THREE.Clock();
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

const world = new THREE.Group();
const shipGroup = new THREE.Group();
const farmGroup = new THREE.Group();
const sceneryGroup = new THREE.Group();
const characterGroup = new THREE.Group();
const particleGroup = new THREE.Group();
scene.add(world, particleGroup);
world.add(sceneryGroup, farmGroup, characterGroup, shipGroup);

const textures = createTextures();
const materials = createMaterials(textures);
const clickablePlots = [];
const clickableCharacters = [];
const cropSprites = [];
const moduleMeshes = new Map();
const characterActors = [];
const bobbers = [];
const rotators = [];
const stars = [];

let hoverTarget = null;
let dragging = null;
let yaw = -0.72;
let pitch = 0.62;
let cameraRadius = 12.5;
let zoom = 1;

const hemi = new THREE.HemisphereLight(0xffffff, 0x92d76e, 2.0);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffefc7, 3.4);
sun.position.set(6, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12;
sun.shadow.camera.bottom = -12;
scene.add(sun);

const coreGlow = new THREE.PointLight(0xff77aa, 1.3, 16);
coreGlow.position.set(-3.8, 3.2, -3.4);
scene.add(coreGlow);

function boot() {
  buildWorld();
  buildShip();
  buildFarm();
  buildCharacters();
  buildParticles();
  renderModuleShop();
  renderMissions();
  bindEvents();
  setLayer("sky", { silent: true });
  addLog("Pip finds the ship blueprint under a lettuce crate. It is only mildly damp.");
  addLog("Stardust is now your only currency. Everything else is either friendship or consequences.");
  setSpeaker(npcCatalog[0], els.pipLine.textContent);
  syncHud();
  refreshMenu();
  resize();
  renderScene();
}

function refreshMenu() {
  const hasSave = Boolean(readSave());
  els.continueGame.disabled = !hasSave;
  els.continueGame.textContent = hasSave ? "Continue" : "No Save Yet";
}

function startNewGame() {
  localStorage.removeItem(SAVE_KEY);
  applySavedState(freshState());
  addLog("New crash log started. The island is pretending this happens all the time.");
  els.menuNote.textContent = "Autosave is on. Bake the Quantum Cupcake to mark the world as yours.";
  closeMenu();
}

function continueGame() {
  const save = readSave();
  if (!save) {
    els.menuNote.textContent = "No save yet. Start a new world first.";
    return;
  }

  applySavedState(save);
  addLog("Save restored. Pip claims nothing weird happened while you were away.");
  closeMenu();
}

function closeMenu() {
  els.mainMenu.classList.add("is-hidden");
  resetScroll();
  window.requestAnimationFrame(resetScroll);
}

function resetScroll() {
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveGame() {
  const save = {
    stardust: state.stardust,
    seeds: state.seeds,
    energy: state.energy,
    relics: state.relics,
    day: state.day,
    harmony: state.harmony,
    knowledge: state.knowledge,
    activeLayer: state.activeLayer,
    installed: [...state.installed],
    quantumCupcake: state.quantumCupcake,
    claimedQuests: [...state.claimedQuests],
    talkedTo: { ...state.talkedTo },
    progress: {
      ...state.progress,
      missionWins: { ...state.progress.missionWins },
    },
    unlocked: { ...state.unlocked },
    crops: clickablePlots.map((plot) => ({
      index: plot.userData.index,
      cropStage: plot.userData.cropStage,
      cropName: plot.userData.cropName,
    })),
  };

  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    addLog("Autosave failed. The ship blames browser storage gobbled by the void.");
  }
  refreshMenu();
}

function applySavedState(saved) {
  const base = freshState();
  const next = {
    ...base,
    ...saved,
    claimedQuests: [...(saved.claimedQuests ?? [])],
    talkedTo: { ...base.talkedTo, ...(saved.talkedTo ?? {}) },
    progress: {
      ...base.progress,
      ...(saved.progress ?? {}),
      missionWins: {
        ...base.progress.missionWins,
        ...(saved.progress?.missionWins ?? {}),
      },
    },
    unlocked: { ...base.unlocked, ...(saved.unlocked ?? {}) },
  };

  moduleMeshes.forEach((mesh) => shipGroup.remove(mesh));
  moduleMeshes.clear();
  for (let i = bobbers.length - 1; i >= 0; i -= 1) {
    if (bobbers[i].object !== shipGroup) bobbers.splice(i, 1);
  }

  cropSprites.forEach((crop) => farmGroup.remove(crop));
  cropSprites.length = 0;
  clickablePlots.forEach((plot) => {
    plot.userData.cropStage = 0;
    plot.userData.cropName = null;
  });

  Object.assign(state, next);
  state.energy = clamp(state.energy, 0, getMaxEnergy());
  document.body.dataset.ownerMark = state.quantumCupcake ? "quantum-cupcake" : "";

  state.installed.forEach((id) => {
    const module = moduleCatalog.find((item) => item.id === id);
    if (module) addModuleMesh(module);
  });

  (saved.crops ?? []).forEach((cropSave) => {
    const plot = clickablePlots[cropSave.index];
    if (!plot || !cropSave.cropStage) return;
    plot.userData.cropStage = cropSave.cropStage;
    plot.userData.cropName = cropSave.cropName ?? cropNames[0];
    const crop = makeCropSprite(cropSave.cropStage);
    crop.position.copy(plot.position);
    crop.position.y += 0.3;
    crop.userData = { plot, stage: cropSave.cropStage, cropName: plot.userData.cropName };
    cropSprites.push(crop);
    farmGroup.add(crop);
  });

  setLayer(state.activeLayer, { silent: true, force: true });
  syncHud();
  renderModuleShop();
  renderMissions();
}

function buildWorld() {
  const island = new THREE.Group();

  const top = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.15, 0.72, 18, 1), materials.grass);
  top.castShadow = true;
  top.receiveShadow = true;
  island.add(top);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 4.44, 0.56, 18, 1), materials.clay);
  skirt.position.y = -0.62;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  island.add(skirt);

  const belly = new THREE.Mesh(new THREE.ConeGeometry(4.34, 3.1, 18, 1), materials.clay);
  belly.position.y = -2.32;
  belly.castShadow = true;
  belly.receiveShadow = true;
  island.add(belly);

  const crystalTip = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.5, 8, 1), materials.stone);
  crystalTip.position.y = -4.2;
  crystalTip.castShadow = true;
  island.add(crystalTip);
  sceneryGroup.add(island);

  addPath(-1.15, 0.52, -0.2, 3.2, 0.72, -0.08);
  addPath(1.52, 0.53, -0.8, 2.0, 0.72, 0.25);
  addPath(0.2, 0.54, 1.12, 3.6, 0.68, 0.02);

  addCottage(-2.9, -1.4);
  addTrees();
  addRootBridge();
  addLuminaeGate();
}

function addPath(x, y, z, width, depth, rotation) {
  const path = new THREE.Mesh(new THREE.BoxGeometry(width, 0.055, depth), materials.path);
  path.position.set(x, y, z);
  path.rotation.y = rotation;
  path.receiveShadow = true;
  sceneryGroup.add(path);
}

function addCottage(x, z) {
  const cottage = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.0, 1.08), materials.house);
  body.position.y = 1.06;
  body.castShadow = true;
  cottage.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.96, 0.68, 4), materials.roof);
  roof.position.y = 1.9;
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  cottage.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.54, 0.07), materials.wood);
  door.position.set(0, 0.85, 0.58);
  cottage.add(door);

  cottage.position.set(x, 0.08, z);
  cottage.rotation.y = 0.42;
  sceneryGroup.add(cottage);
}

function addTrees() {
  [
    [-3.6, 1.5, 0.86],
    [-3.35, -2.7, 0.92],
    [3.62, 1.22, 0.78],
    [3.3, -2.52, 0.9],
    [0.12, -3.2, 0.72],
  ].forEach(([x, z, scale]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 0.9 * scale, 7), materials.wood);
    trunk.position.y = 0.96 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    for (let i = 0; i < 4; i += 1) {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry((0.38 + seeded(x + z + i) * 0.18) * scale, 0),
        materials.leaf,
      );
      crown.position.set(
        (seeded(i + x) - 0.5) * 0.35 * scale,
        (1.45 + i * 0.15) * scale,
        (seeded(i + z) - 0.5) * 0.3 * scale,
      );
      crown.castShadow = true;
      tree.add(crown);
    }

    tree.position.set(x, 0.18, z);
    sceneryGroup.add(tree);
  });
}

function addRootBridge() {
  const bridge = new THREE.Group();
  for (let i = 0; i < 9; i += 1) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.72), materials.wood);
    plank.position.set(-4.0 - i * 0.32, 0.22 - i * 0.055, -0.18 + Math.sin(i) * 0.06);
    plank.rotation.set(0.08, 0.28, -0.1);
    plank.castShadow = true;
    bridge.add(plank);
  }

  const rootLeft = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.04, 6, 36, Math.PI), materials.root);
  rootLeft.position.set(-4.86, 0.18, -0.6);
  rootLeft.rotation.set(0.12, 0.72, -0.28);
  bridge.add(rootLeft);

  const rootRight = rootLeft.clone();
  rootRight.position.z = 0.25;
  bridge.add(rootRight);
  sceneryGroup.add(bridge);
}

function addLuminaeGate() {
  const gate = new THREE.Group();
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.22), materials.stone);
  const right = left.clone();
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.22), materials.stone);
  left.position.set(-0.32, 0.96, 0);
  right.position.set(0.32, 0.96, 0);
  top.position.set(0, 1.58, 0);
  gate.add(left, right, top);

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.9),
    new THREE.MeshBasicMaterial({ color: 0x80e8ff, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
  );
  glow.position.y = 1.0;
  gate.add(glow);
  rotators.push(glow);

  gate.position.set(2.8, 0.08, -2.25);
  gate.rotation.y = -0.3;
  sceneryGroup.add(gate);
}

function buildCharacters() {
  npcCatalog.forEach((npc) => {
    const actor = makeCharacterActor(npc);
    actor.group.position.set(...npc.position);
    actor.group.scale.setScalar(npc.scale);
    actor.group.userData.baseScale = npc.scale;
    actor.group.rotation.y = npc.id === "astra" ? -0.25 : 0.28 + seeded(npc.name.length) * 0.8;

    clickableCharacters.push(actor.group);
    characterActors.push({ ...actor, baseY: actor.group.position.y, seed: seeded(npc.name.length + 12) * 10 });
    characterGroup.add(actor.group);
  });
}

function makeCharacterActor(npc) {
  const group = new THREE.Group();
  group.userData = { npcId: npc.id, baseScale: npc.scale };

  const isEcho = npc.id === "astra";
  const accent = makeCharacterMaterial(npc.accent, isEcho ? 0.5 : 0.16, isEcho);
  const secondary = makeCharacterMaterial(npc.secondary, isEcho ? 0.38 : 0.1, isEcho);
  const skin = makeCharacterMaterial(0xffd6aa, 0.04);
  const dark = makeCharacterMaterial(0x17242b, 0.02);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 20),
    new THREE.MeshBasicMaterial({ color: 0x071014, transparent: true, opacity: 0.24 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 5, 9), accent);
  body.position.y = 0.45;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), npc.id === "astra" ? secondary : skin);
  head.position.y = 0.84;
  head.castShadow = true;
  group.add(head);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.13), secondary);
  scarf.position.set(0.02, 0.65, 0.08);
  scarf.rotation.y = -0.14;
  scarf.castShadow = true;
  group.add(scarf);

  addCharacterEyes(group, dark);
  addCharacterMotif(group, npc, accent, secondary, dark);

  const nameplate = makeNameplate(npc.name, npc.accent);
  nameplate.position.y = 1.28;
  group.add(nameplate);

  group.traverse((piece) => {
    piece.userData.npcId = npc.id;
    if (piece.isMesh) {
      piece.castShadow = !piece.userData.nameplate && piece !== shadow;
      piece.receiveShadow = !piece.userData.nameplate;
    }
  });

  return { group, nameplate };
}

function addCharacterEyes(group, material) {
  const eyeGeo = new THREE.SphereGeometry(0.025, 8, 6);
  const left = new THREE.Mesh(eyeGeo, material);
  const right = new THREE.Mesh(eyeGeo, material);
  left.position.set(-0.065, 0.87, 0.16);
  right.position.set(0.065, 0.87, 0.16);
  group.add(left, right);
}

function addCharacterMotif(group, npc, accent, secondary, dark) {
  if (npc.id === "pip") {
    const map = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.025), materials.sail);
    map.position.set(-0.25, 0.54, 0.08);
    map.rotation.set(0.05, -0.35, 0.22);
    group.add(map);
  }

  if (npc.id === "luma") {
    const frostingHat = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), materials.frosting);
    frostingHat.position.y = 1.01;
    frostingHat.scale.set(1, 0.58, 1);
    group.add(frostingHat);

    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 16), materials.cupcakeCase);
    tray.position.set(0.28, 0.5, 0.1);
    tray.rotation.z = Math.PI / 2;
    group.add(tray);
  }

  if (npc.id === "brindle") {
    const goggles = new THREE.Group();
    [-0.06, 0.06].forEach((x) => {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), secondary);
      lens.position.set(x, 0.89, 0.16);
      lens.rotation.y = Math.PI / 2;
      goggles.add(lens);
    });
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.03), dark);
    strap.position.set(0, 0.89, 0.13);
    goggles.add(strap);
    group.add(goggles);
  }

  if (npc.id === "moss") {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.88, 7), materials.root);
    staff.position.set(0.3, 0.48, 0.02);
    staff.rotation.z = -0.12;
    group.add(staff);

    const sprout = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), materials.leaf);
    sprout.position.set(0.33, 0.96, 0.02);
    group.add(sprout);
  }

  if (npc.id === "astra") {
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.018, 8, 32),
      new THREE.MeshBasicMaterial({ color: npc.secondary, transparent: true, opacity: 0.55 }),
    );
    aura.position.y = 0.58;
    aura.rotation.x = Math.PI / 2;
    group.add(aura);
    rotators.push(aura);

    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), accent);
    shard.position.set(0, 1.08, 0);
    group.add(shard);
    rotators.push(shard);
  }
}

function makeCharacterMaterial(color, glow = 0.12, transparent = false) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    roughness: 0.68,
    flatShading: true,
    transparent,
    opacity: transparent ? 0.72 : 1,
  });
}

function makeNameplate(name, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "rgba(7, 16, 20, 0.78)";
  ctx.fillRect(6, 7, 180, 34);
  ctx.strokeStyle = hexToCss(color);
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 7, 180, 34);
  ctx.fillStyle = "#f7fbef";
  ctx.font = "900 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, 96, 25);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.24),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  label.userData.nameplate = true;
  return label;
}

function buildFarm() {
  const positions = [
    [-1.75, 0.62, 1.55],
    [-0.74, 0.63, 1.62],
    [0.28, 0.62, 1.55],
    [1.28, 0.61, 1.36],
    [-1.25, 0.64, 0.62],
    [-0.22, 0.64, 0.7],
    [0.82, 0.63, 0.6],
    [1.86, 0.61, 0.32],
  ];

  positions.forEach((position, index) => {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.62), materials.soil);
    plot.position.set(...position);
    plot.rotation.y = index % 2 ? -0.04 : 0.05;
    plot.castShadow = true;
    plot.receiveShadow = true;
    plot.userData = { index, cropStage: 0, cropName: null };
    clickablePlots.push(plot);
    farmGroup.add(plot);
  });
}

function buildShip() {
  shipGroup.position.set(1.8, 0.74, -0.82);
  shipGroup.rotation.y = -0.42;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.35, 0.78), materials.shipHull);
  hull.castShadow = true;
  hull.receiveShadow = true;
  shipGroup.add(hull);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.43, 0.65, 4), materials.shipNose);
  nose.position.x = 1.05;
  nose.rotation.z = -Math.PI / 2;
  nose.rotation.y = Math.PI * 0.25;
  nose.castShadow = true;
  shipGroup.add(nose);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.42), materials.glass);
  cabin.position.set(0.08, 0.34, 0);
  cabin.castShadow = true;
  shipGroup.add(cabin);

  const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.28, 10), materials.engine);
  engine.position.x = -0.93;
  engine.rotation.z = Math.PI / 2;
  engine.castShadow = true;
  shipGroup.add(engine);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x081016, transparent: true, opacity: 0.28 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.54;
  shipGroup.add(shadow);

  addSlotMarker("mast", [0.0, 0.72, 0]);
  addSlotMarker("left", [0.1, 0.16, 0.62]);
  addSlotMarker("right", [0.1, 0.16, -0.62]);
  addSlotMarker("keel", [-0.05, -0.36, 0]);
  addSlotMarker("nose", [1.55, 0.18, 0]);
  addSlotMarker("aft", [-1.26, 0.08, 0]);
  addSlotMarker("core", [0.2, 0.08, 0]);
  addSlotMarker("seal", [-0.42, 0.5, 0]);

  bobbers.push({ object: shipGroup, baseY: shipGroup.position.y, strength: 0.05 });
}

function addSlotMarker(slot, position) {
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), materials.slot);
  marker.position.set(...position);
  marker.userData = { slot };
  marker.visible = false;
  shipGroup.add(marker);
}

function buildParticles() {
  const starGeo = new THREE.OctahedronGeometry(0.04, 0);
  for (let i = 0; i < 110; i += 1) {
    const star = new THREE.Mesh(starGeo, materials.stardust);
    const angle = seeded(i) * Math.PI * 2;
    const radius = 6 + seeded(i + 8) * 16;
    star.position.set(Math.cos(angle) * radius, seeded(i + 4) * 9 - 2.5, Math.sin(angle) * radius);
    star.scale.setScalar(0.8 + seeded(i + 2) * 1.7);
    star.userData = { base: star.scale.x, seed: seeded(i + 7) * 10 };
    stars.push(star);
    particleGroup.add(star);
  }
}

function renderModuleShop() {
  els.moduleShop.innerHTML = "";
  const stats = getShipStats();

  moduleCatalog.forEach((module) => {
    const installed = state.installed.includes(module.id);
    const unlocked = isModuleAvailable(module);
    const affordable = state.stardust >= module.cost;
    const replacedModule = moduleCatalog.find((candidate) => state.installed.includes(candidate.id) && candidate.slot === module.slot);
    const button = document.createElement("button");
    button.className = "module-card";
    button.type = "button";
    button.disabled = !unlocked || installed || !affordable;
    button.innerHTML = `
      <span>
        <span class="module-title">${module.name}</span>
        <small>${module.blurb}</small>
        <span class="module-stats">${formatStats(module.stats)}</span>
        ${replacedModule && !installed ? `<small>Replaces ${replacedModule.name}</small>` : ""}
      </span>
      <span class="module-cost">${module.cost}</span>
    `;
    button.addEventListener("click", () => installModule(module.id));

    if (!unlocked) button.title = `Needs ${module.unlock}`;
    if (!affordable) button.title = `Needs ${module.cost} Stardust`;
    if (installed) button.title = "Already installed";

    els.moduleShop.append(button);
  });

  els.risk.textContent = getRiskLabel(stats);
}

function renderMissions() {
  els.missionList.innerHTML = "";
  const stats = getShipStats();

  missions.forEach((mission) => {
    const ready = meetsRequirement(stats, mission.requirement);
    const button = document.createElement("button");
    button.className = `mission-card ${ready && state.energy > 0 ? "is-ready" : ""}`;
    button.type = "button";
    button.innerHTML = `
      <span class="mission-title">${mission.name}</span>
      <small>${missionText(mission, ready)}</small>
      <span class="mission-stats">${formatRequirement(mission.requirement)}</span>
    `;
    button.addEventListener("click", () => launchMission(mission.id));
    els.missionList.append(button);
  });
}

function missionText(mission, ready) {
  if (state.energy <= 0) return "Crew energy is empty. Sleep before launching again.";
  if (ready) return `Spend 1 energy to launch to ${layerLabel(mission.layer)}. Reward: ${formatReward(mission.reward)}.`;
  return `Risky launch. Needs ${formatRequirementText(mission.requirement)}.`;
}

function renderQuests() {
  els.questList.innerHTML = "";

  questCatalog.forEach((quest) => {
    const goals = quest.goals();
    const doneCount = goals.filter((goal) => goal.done).length;
    const complete = doneCount === goals.length;
    const claimed = state.claimedQuests.includes(quest.id);
    const percent = Math.round((doneCount / goals.length) * 100);
    const card = document.createElement("article");
    card.className = `quest-card ${complete ? "is-ready" : ""} ${claimed ? "is-claimed" : ""}`;
    card.innerHTML = `
      <span class="quest-title">${quest.title}</span>
      <p>${quest.note}</p>
      <ul class="quest-goals">
        ${goals.map((goal) => `<li class="${goal.done ? "is-done" : ""}">${goal.text}</li>`).join("")}
      </ul>
      <div class="quest-progress" aria-label="${quest.title} progress">
        <span style="width: ${percent}%"></span>
      </div>
      <div class="quest-footer">
        <small>${claimed ? "Reward claimed" : `Reward: ${formatReward(quest.reward)}`}</small>
        <button class="quest-claim" type="button" ${complete && !claimed ? "" : "disabled"}>
          ${claimed ? "Claimed" : "Claim"}
        </button>
      </div>
    `;
    card.querySelector(".quest-claim").addEventListener("click", () => claimQuest(quest.id));
    els.questList.append(card);
  });
}

function claimQuest(questId) {
  const quest = questCatalog.find((item) => item.id === questId);
  if (!quest || state.claimedQuests.includes(quest.id)) return;

  const goals = quest.goals();
  if (!goals.every((goal) => goal.done)) {
    toastish("That quest still has one more little knot in it.");
    return;
  }

  state.claimedQuests.push(quest.id);
  applyReward(quest.reward);
  addLog(`${quest.title} complete. You claim ${formatReward(quest.reward)}.`);
  pulseWorld();
  saveGame();
  syncHud();
  renderModuleShop();
  renderMissions();
}

function renderNpcs() {
  els.npcList.innerHTML = "";

  npcCatalog.forEach((npc) => {
    const talks = state.talkedTo[npc.id] ?? 0;
    const bond = getBondPercent(talks);
    const card = document.createElement("article");
    card.className = `npc-card ${talks ? "is-met" : ""}`;
    card.innerHTML = `
      <span class="npc-avatar" style="--avatar: ${hexToCss(npc.accent)}">${npc.initial}</span>
      <span class="npc-info">
        <span class="npc-name">${npc.name}</span>
        <small>${npc.role} / ${getBondLabel(talks)}</small>
      </span>
      <button class="npc-talk" type="button">${talks ? "Talk" : "Meet"}</button>
      <p>${npc.hook}</p>
      <span class="npc-bond" aria-label="${npc.name} bond">
        <span style="width: ${bond}%"></span>
      </span>
    `;
    card.querySelector(".npc-talk").addEventListener("click", () => talkToNpc(npc.id));
    els.npcList.append(card);
  });
}

function talkToNpc(npcId) {
  const npc = npcCatalog.find((item) => item.id === npcId);
  if (!npc) return;

  const talks = state.talkedTo[npc.id] ?? 0;
  state.talkedTo[npc.id] = talks + 1;

  const line = npc.line(talks);
  addLog(`${npc.name}: ${line}`);
  setSpeaker(npc, line);
  focusCharacter(npc.id);

  if (talks === 0 && npc.firstReward) {
    applyReward(npc.firstReward);
    addLog(`${npc.name} gives you ${formatReward(npc.firstReward)}.`);
  }

  saveGame();
  syncHud();
  renderModuleShop();
  renderMissions();
}

function installModule(moduleId) {
  const module = moduleCatalog.find((item) => item.id === moduleId);
  if (!module || !isModuleAvailable(module) || state.installed.includes(module.id)) return;

  if (state.stardust < module.cost) {
    toastish("Not enough Stardust. The shipyard refuses payment in enthusiasm.");
    return;
  }

  const oldModule = moduleCatalog.find((candidate) => state.installed.includes(candidate.id) && candidate.slot === module.slot);
  if (oldModule) {
    state.installed = state.installed.filter((id) => id !== oldModule.id);
    removeModuleMesh(oldModule);
    state.stardust += Math.floor(oldModule.cost * 0.45);
    addLog(`${oldModule.name} was traded back for spare Stardust and one dignified nod.`);
  }

  state.stardust -= module.cost;
  state.installed.push(module.id);
  if (module.id === "quantum-cupcake") {
    state.quantumCupcake = true;
    state.energy = Math.min(getMaxEnergy(), state.energy + 1);
    document.body.dataset.ownerMark = "quantum-cupcake";
  }
  addModuleMesh(module);
  addLog(
    module.id === "quantum-cupcake"
      ? "The Quantum Cupcake seal is baked into the ship registry. This world now knows who it belongs to."
      : `${module.name} installed. The skyship looks less like a crash and more like a decision.`,
  );
  els.pipLine.textContent = modulePipLine(module.id);
  pulseShip();
  saveGame();
  syncHud();
  renderModuleShop();
  renderMissions();
}

function addModuleMesh(module) {
  const group = new THREE.Group();
  const mat = module.id.includes("quantum")
    ? materials.quantum
    : module.id.includes("root") || module.id.includes("garden")
      ? materials.leaf
      : module.id.includes("crystal") || module.id.includes("scanner")
        ? materials.crystal
        : materials.stardust;

  if (module.id === "quantum-cupcake") {
    group.add(makeQuantumCupcake());
  } else if (module.slot === "mast") {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.95, 8), materials.wood);
    mast.position.y = 0.48;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.62), materials.sail);
    sail.position.set(0.18, 0.72, 0.02);
    sail.rotation.y = -0.18;
    group.add(mast, sail);
  } else if (module.slot === "keel") {
    const keel = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.9, 4, 8), materials.root);
    keel.rotation.z = Math.PI / 2;
    keel.position.y = -0.38;
    group.add(keel);
  } else if (module.slot === "left" || module.slot === "right") {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.38), mat);
    pod.castShadow = true;
    group.add(pod);
  } else if (module.slot === "nose") {
    const scanner = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mat);
    group.add(scanner);
    rotators.push(scanner);
  } else if (module.slot === "aft") {
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.45, 9), mat);
    kettle.rotation.z = Math.PI / 2;
    group.add(kettle);
  } else if (module.slot === "core") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 32), mat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    rotators.push(ring);
  }

  group.position.copy(getSlotPosition(module.slot));
  if (module.id === "quantum-cupcake") {
    bobbers.push({ object: group, baseY: group.position.y, strength: 0.025 });
  }
  group.traverse((piece) => {
    if (piece.isMesh) {
      piece.castShadow = true;
      piece.receiveShadow = true;
    }
  });
  moduleMeshes.set(module.id, group);
  shipGroup.add(group);
}

function removeModuleMesh(module) {
  const mesh = moduleMeshes.get(module.id);
  if (!mesh) return;
  shipGroup.remove(mesh);
  moduleMeshes.delete(module.id);
}

function getSlotPosition(slot) {
  const slots = {
    mast: new THREE.Vector3(0, 0.32, 0),
    left: new THREE.Vector3(0.04, 0.1, 0.62),
    right: new THREE.Vector3(0.04, 0.1, -0.62),
    keel: new THREE.Vector3(-0.04, 0, 0),
    nose: new THREE.Vector3(1.5, 0.2, 0),
    aft: new THREE.Vector3(-1.16, 0.08, 0),
    core: new THREE.Vector3(0.18, 0.26, 0),
    seal: new THREE.Vector3(-0.42, 0.54, 0),
  };
  return slots[slot] ?? new THREE.Vector3();
}

function makeQuantumCupcake() {
  const cupcake = new THREE.Group();

  const wrapper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.22, 12), materials.cupcakeCase);
  wrapper.position.y = 0.06;
  wrapper.castShadow = true;
  cupcake.add(wrapper);

  const frosting = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), materials.frosting);
  frosting.scale.set(1, 0.62, 1);
  frosting.position.y = 0.23;
  frosting.castShadow = true;
  cupcake.add(frosting);

  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), materials.stardust);
  candle.position.y = 0.46;
  candle.castShadow = true;
  cupcake.add(candle);

  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), materials.quantum);
  flame.position.y = 0.61;
  flame.userData = { twinkle: true };
  cupcake.add(flame);
  rotators.push(flame);

  const sprinkleColors = [materials.stardust, materials.crystal, materials.quantum, materials.leaf];
  for (let i = 0; i < 10; i += 1) {
    const sprinkle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.018), sprinkleColors[i % sprinkleColors.length]);
    const angle = (i / 10) * Math.PI * 2;
    sprinkle.position.set(Math.cos(angle) * 0.13, 0.35 + seeded(i) * 0.05, Math.sin(angle) * 0.13);
    sprinkle.rotation.set(seeded(i + 2) * Math.PI, angle, seeded(i + 4) * Math.PI);
    cupcake.add(sprinkle);
  }

  cupcake.scale.setScalar(1.15);
  return cupcake;
}

function launchMission(missionId) {
  if (state.currentMission) return;
  const mission = missions.find((item) => item.id === missionId);
  if (!mission) return;
  const stats = getShipStats();
  if (state.energy < 1) {
    toastish("The crew is out of energy. Sleep, snack, or let the ship stop making that noise.");
    return;
  }

  state.energy -= 1;
  state.currentMission = mission;
  state.launchProgress = 0;
  els.launchTitle.textContent = mission.name;
  els.launchBar.style.width = "0%";
  els.launchOverlay.classList.add("is-active");
  els.pipLine.textContent = `Pip is checking every bolt twice. The second check is mostly emotional.`;
  saveGame();
  syncHud();

  const launchTimer = window.setInterval(() => {
    state.launchProgress += 5 + Math.min(7, stats.thrust);
    els.launchBar.style.width = `${Math.min(100, state.launchProgress)}%`;
    shipGroup.position.y += 0.018;
    shipGroup.rotation.z = Math.sin(state.launchProgress * 0.18) * 0.045;

    if (state.launchProgress >= 100) {
      window.clearInterval(launchTimer);
      finishMission(mission);
    }
  }, 90);
}

function finishMission(mission) {
  const stats = getShipStats();
  const ready = meetsRequirement(stats, mission.requirement);
  const margin = requirementMargin(stats, mission.requirement);
  const stability = stats.hull + stats.quantum + stats.sensor + Math.floor(state.harmony / 25);
  const score = margin + stability - mission.risk;
  const success = ready && score >= 0;

  state.currentMission = null;
  shipGroup.position.y = 0.74;
  shipGroup.rotation.z = 0;
  els.launchOverlay.classList.remove("is-active");

  if (success) {
    applyReward(mission.reward);
    state.progress.successfulMissions += 1;
    state.progress.missionWins[mission.id] = (state.progress.missionWins[mission.id] ?? 0) + 1;
    setLayer(mission.layer);
    addLog(mission.success);
    els.pipLine.textContent = successPipLine(mission.id);
  } else {
    const consolation = Math.max(4, mission.risk * 3);
    state.stardust += consolation;
    state.harmony = clamp(state.harmony - mission.risk, 0, 100);
    addLog(`${mission.fail} You salvage ${consolation} Stardust from the attempt.`);
    els.pipLine.textContent = "Pip writes 'not a disaster' in the log, then adds a question mark.";
  }

  saveGame();
  syncHud();
  renderModuleShop();
  renderMissions();
}

function applyReward(reward) {
  state.stardust += reward.stardust ?? 0;
  state.seeds += reward.seeds ?? 0;
  state.relics += reward.relics ?? 0;
  state.harmony = clamp(state.harmony + (reward.harmony ?? 0), 0, 100);
  state.knowledge = clamp(state.knowledge + (reward.knowledge ?? 0), 0, 100);
  state.energy = clamp(state.energy + (reward.energy ?? 0), 0, getMaxEnergy());
  if (reward.unlock) state.unlocked[reward.unlock] = true;
}

function plantCrop() {
  const plot = clickablePlots.find((item) => item.userData.cropStage === 0);
  if (!plot) {
    toastish("Every soil patch is busy inventing dinner.");
    return;
  }
  if (state.stardust < 3 || state.seeds < 1) {
    toastish("You need 3 Stardust and 1 seed to sow.");
    return;
  }

  state.stardust -= 3;
  state.seeds -= 1;
  state.progress.planted += 1;
  const cropName = cropNames[Math.floor(Math.random() * cropNames.length)];
  plot.userData.cropStage = 1;
  plot.userData.cropName = cropName;
  const crop = makeCropSprite(1);
  crop.position.copy(plot.position);
  crop.position.y += 0.3;
  crop.userData = { plot, stage: 1, cropName };
  cropSprites.push(crop);
  farmGroup.add(crop);
  addLog(`${cropName} planted with Stardust. It immediately develops opinions.`);
  saveGame();
  syncHud();
}

function harvestCrops() {
  const ready = cropSprites.filter((crop) => crop.userData.stage >= 3);
  if (ready.length === 0) {
    toastish("Nothing is ripe yet. The vegetables are rehearsing.");
    return;
  }

  let earned = 0;
  ready.forEach((crop) => {
    earned += 7 + Math.floor(Math.random() * 5);
    crop.userData.plot.userData.cropStage = 0;
    crop.userData.plot.userData.cropName = null;
    farmGroup.remove(crop);
    cropSprites.splice(cropSprites.indexOf(crop), 1);
  });

  state.stardust += earned;
  state.seeds += Math.max(1, Math.floor(ready.length / 2));
  state.harmony = clamp(state.harmony + ready.length * 2, 0, 100);
  state.progress.harvested += ready.length;
  addLog(`Harvested ${ready.length} bloom${ready.length > 1 ? "s" : ""} for ${earned} Stardust.`);
  els.pipLine.textContent = "Pip insists this counts as ship maintenance because snacks are structural.";
  saveGame();
  syncHud();
  renderModuleShop();
}

function healRoots() {
  const cost = state.activeLayer === "core" ? 8 : 5;
  if (state.stardust < cost) {
    toastish(`Healing roots needs ${cost} Stardust.`);
    return;
  }

  state.stardust -= cost;
  state.harmony = clamp(state.harmony + 10, 0, 100);
  state.progress.rootsHealed += 1;
  addLog(`The Bloomroot drinks ${cost} Stardust and sends a warm pulse through the island.`);
  els.pipLine.textContent = "The roots approve. They are trying to be subtle about it.";
  pulseWorld();
  saveGame();
  syncHud();
  renderModuleShop();
}

function nextDay() {
  state.day += 1;
  state.stardust += 5 + getShipStats().garden;
  state.seeds += state.day % 2 === 0 ? 2 : 1;
  state.energy = Math.min(getMaxEnergy(), state.energy + 2);
  cropSprites.forEach((crop) => {
    crop.userData.stage = Math.min(3, crop.userData.stage + 1);
    farmGroup.remove(crop);
    const replacement = makeCropSprite(crop.userData.stage);
    replacement.position.copy(crop.position);
    replacement.userData = crop.userData;
    farmGroup.add(replacement);
    cropSprites[cropSprites.indexOf(crop)] = replacement;
    crop.userData.plot.userData.cropStage = replacement.userData.stage;
  });

  if (state.day % 3 === 0) {
    state.knowledge = clamp(state.knowledge + 3 + getShipStats().sensor, 0, 100);
    addLog("A meteor shower taps the roof. The scanner translates it as 'try not to overbloom again.'");
  } else {
    addLog("Morning arrives with fresh Stardust dew and one new dent in the ship.");
  }

  els.pipLine.textContent = nextPipLine();
  saveGame();
  syncHud();
  renderModuleShop();
  renderMissions();
}

function reroutePower() {
  if (state.stardust < 4) {
    toastish("Rerouting power costs 4 Stardust.");
    return;
  }
  state.stardust -= 4;
  state.knowledge = clamp(state.knowledge + 3, 0, 100);
  state.harmony = clamp(state.harmony + (Math.random() > 0.45 ? 2 : -1), 0, 100);
  pulseShip();
  addLog("Power rerouted through the Bloom Engine. Veya says the sparks are educational.");
  els.pipLine.textContent = "Pip has labeled the big switch 'probably fine.'";
  saveGame();
  syncHud();
  renderModuleShop();
  renderMissions();
}

function setLayer(layerName, options = {}) {
  if (!state.unlocked[layerName] && !options.force && layerName !== "sky") {
    toastish(`${layerLabel(layerName)} is still locked. Build and launch deeper.`);
    return;
  }

  state.activeLayer = layerName;
  const layer = layerCopy[layerName];
  document.body.dataset.layer = layerName;
  scene.fog.color.setHex(layer.fog);
  materials.grass.color.setHex(layer.ground);
  hemi.color.setHex(layer.light);
  hemi.groundColor.setHex(layer.ground);

  $$(".layer-tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.layer === layerName);
  });

  if (!options.silent) {
    addLog(layer.log);
    els.pipLine.textContent = layer.pip;
  }
}

function syncHud() {
  const stats = getShipStats();
  els.stardust.textContent = state.stardust;
  els.day.textContent = state.day;
  els.seeds.textContent = state.seeds;
  els.energy.textContent = `${state.energy}/${getMaxEnergy()}`;
  els.relics.textContent = state.relics;
  els.rating.textContent = getShipRating(stats);
  els.cupcake.textContent = state.quantumCupcake ? "Baked" : "Unbaked";
  els.moduleCount.textContent = `${state.installed.length}/${moduleCatalog.length}`;
  Object.entries(els.stats).forEach(([key, el]) => {
    el.textContent = stats[key];
  });
  els.risk.textContent = getRiskLabel(stats);
  els.harmonyLabel.textContent = `${state.harmony}%`;
  els.knowledgeLabel.textContent = `${state.knowledge}%`;
  els.harmonyMeter.style.width = `${state.harmony}%`;
  els.knowledgeMeter.style.width = `${state.knowledge}%`;
  renderQuests();
  renderNpcs();
}

function setSpeaker(npc, line) {
  els.speakerAvatar.textContent = npc.initial;
  els.speakerAvatar.style.setProperty("--avatar", hexToCss(npc.accent));
  els.speakerName.textContent = npc.name;
  els.speakerRole.textContent = npc.role;
  els.pipLine.textContent = line;
  els.speakerCard.classList.add("is-speaking");
  window.setTimeout(() => els.speakerCard.classList.remove("is-speaking"), 380);
}

function focusCharacter(npcId) {
  const group = getCharacterGroup(npcId);
  if (!group) return;
  const baseScale = group.userData.baseScale ?? 1;
  group.scale.setScalar(baseScale * 1.18);
  window.setTimeout(() => {
    if (hoverTarget === group) return;
    group.scale.setScalar(baseScale);
  }, 180);
}

function setHoverTarget(next) {
  if (hoverTarget && hoverTarget !== next) {
    const baseScale = hoverTarget.userData.baseScale ?? 1;
    hoverTarget.scale.setScalar(baseScale);
  }
  if (next && hoverTarget !== next) {
    const baseScale = next.userData.baseScale ?? 1;
    next.scale.setScalar(baseScale * 1.08);
  }
  hoverTarget = next;
}

function findNpcId(object) {
  let current = object;
  while (current) {
    if (current.userData?.npcId) return current.userData.npcId;
    current = current.parent;
  }
  return null;
}

function getCharacterGroup(npcId) {
  return characterActors.find((actor) => actor.group.userData.npcId === npcId)?.group ?? null;
}

function getBondPercent(talks) {
  return clamp(18 + talks * 28, 18, 100);
}

function getBondLabel(talks) {
  if (talks >= 4) return "Bonded";
  if (talks >= 2) return "Trusted";
  if (talks >= 1) return "Known";
  return "Stranger";
}

function getShipStats() {
  const stats = { thrust: 1, hull: 1, garden: 1, sensor: 0, quantum: 0 };
  state.installed.forEach((id) => {
    const module = moduleCatalog.find((item) => item.id === id);
    Object.entries(module?.stats ?? {}).forEach(([key, value]) => {
      stats[key] += value;
    });
  });
  if (state.harmony >= 60) stats.garden += 1;
  if (state.knowledge >= 45) stats.sensor += 1;
  return stats;
}

function getShipRating(stats) {
  const total = stats.thrust + stats.hull + stats.garden + stats.sensor + stats.quantum;
  if (total >= 17) return "S";
  if (total >= 13) return "A";
  if (total >= 9) return "B";
  return "C";
}

function getRiskLabel(stats) {
  const protection = stats.hull + stats.quantum + Math.floor(state.harmony / 35);
  if (protection >= 7) return "Low";
  if (protection >= 4) return "Med";
  return "High";
}

function getMaxEnergy() {
  const harmonyBoost = Math.min(3, Math.floor(state.harmony / 30));
  return 5 + harmonyBoost + (state.quantumCupcake ? 1 : 0);
}

function meetsRequirement(stats, requirement) {
  return Object.entries(requirement).every(([key, value]) => stats[key] >= value);
}

function requirementMargin(stats, requirement) {
  return Object.entries(requirement).reduce((sum, [key, value]) => sum + (stats[key] - value), 0);
}

function isModuleAvailable(module) {
  if (module.unlock === "sky") return true;
  if (module.unlock === "rootweb") return state.harmony >= 34 || state.unlocked.rootweb;
  if (module.unlock === "hollow") return state.knowledge >= 24 || state.unlocked.hollow;
  if (module.unlock === "core") return state.knowledge >= 52 || state.unlocked.core;
  return true;
}

function formatStats(stats) {
  return Object.entries(stats)
    .map(([key, value]) => `<span>+${value} ${key}</span>`)
    .join("");
}

function formatReward(reward) {
  const labels = {
    stardust: "Stardust",
    seeds: "Seeds",
    harmony: "Harmony",
    knowledge: "Knowledge",
    relics: "Relics",
    energy: "Energy",
  };
  return Object.entries(reward)
    .filter(([key, value]) => labels[key] && value)
    .map(([key, value]) => `${value} ${labels[key]}`)
    .join(", ");
}

function hexToCss(color) {
  return `#${color.toString(16).padStart(6, "0")}`;
}

function formatRequirement(requirement) {
  return Object.entries(requirement)
    .map(([key, value]) => `<span>${key} ${value}</span>`)
    .join("");
}

function formatRequirementText(requirement) {
  return Object.entries(requirement)
    .map(([key, value]) => `${key} ${value}`)
    .join(", ");
}

function layerLabel(layer) {
  return {
    sky: "Sky Islands",
    rootweb: "Rootweb",
    hollow: "Deep Hollow",
    core: "Quantum Core",
  }[layer];
}

function bindEvents() {
  els.startGame.addEventListener("click", startNewGame);
  els.continueGame.addEventListener("click", continueGame);
  els.settings.addEventListener("click", () => {
    els.menuNote.textContent = "Settings are tuned for the current prototype: cosy lighting, gentle shadows, and lively companion dialogue.";
  });
  els.credits.addEventListener("click", () => {
    els.menuNote.textContent = "Made for cosmicbubblegumgirl. Ownership mark: the Quantum Cupcake.";
  });

  $("#plant-button").addEventListener("click", plantCrop);
  $("#harvest-button").addEventListener("click", harvestCrops);
  $("#heal-button").addEventListener("click", healRoots);
  $("#next-day-button").addEventListener("click", nextDay);
  $("#reroute-button").addEventListener("click", reroutePower);

  $$(".layer-tab").forEach((tab) => {
    tab.addEventListener("click", () => setLayer(tab.dataset.layer));
  });

  els.canvas.addEventListener("click", handleCanvasClick);
  els.canvas.addEventListener("pointermove", handlePointerMove);
  els.canvas.addEventListener("pointerdown", (event) => {
    dragging = { x: event.clientX, y: event.clientY, moved: 0 };
    els.canvas.setPointerCapture(event.pointerId);
  });
  els.canvas.addEventListener("pointerup", (event) => {
    if (els.canvas.hasPointerCapture(event.pointerId)) els.canvas.releasePointerCapture(event.pointerId);
    window.setTimeout(() => {
      dragging = null;
    }, 0);
  });
  els.canvas.addEventListener("pointerleave", () => {
    dragging = null;
  });
  els.canvas.addEventListener(
    "wheel",
    (event) => {
      zoom = clamp(zoom - event.deltaY * 0.001, 0.78, 1.45);
    },
    { passive: true },
  );
  window.addEventListener("resize", resize);
}

function handleCanvasClick(event) {
  if (dragging?.moved > 6) return;
  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const characterHit = raycaster.intersectObjects(clickableCharacters, true)[0];
  const npcId = characterHit ? findNpcId(characterHit.object) : null;
  if (npcId) {
    talkToNpc(npcId);
    return;
  }

  const hit = raycaster.intersectObjects(clickablePlots, false)[0];
  if (!hit) return;

  const plot = hit.object;
  if (plot.userData.cropStage === 0) plantCrop();
  else if (plot.userData.cropStage >= 3) harvestCrops();
  else toastish(`${plot.userData.cropName} is still growing. It asked for patience and maybe music.`);
}

function handlePointerMove(event) {
  if (dragging) {
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    dragging.moved += Math.abs(dx) + Math.abs(dy);
    yaw -= dx * 0.004;
    pitch = clamp(pitch - dy * 0.0024, 0.42, 0.95);
    dragging.x = event.clientX;
    dragging.y = event.clientY;
    return;
  }

  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const characterHit = raycaster.intersectObjects(clickableCharacters, true)[0];
  const npcId = characterHit ? findNpcId(characterHit.object) : null;
  const characterTarget = npcId ? getCharacterGroup(npcId) : null;
  const plotHit = characterTarget ? null : raycaster.intersectObjects(clickablePlots, false)[0];
  const next = characterTarget ?? plotHit?.object ?? null;
  setHoverTarget(next);
  els.canvas.style.cursor = hoverTarget ? "pointer" : "grab";
}

function setPointer(event) {
  const box = els.canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1;
  pointer.y = -(((event.clientY - box.top) / box.height) * 2 - 1);
}

function renderScene() {
  const t = clock.getElapsedTime();
  world.rotation.y = Math.sin(t * 0.09) * 0.022;

  bobbers.forEach(({ object, baseY, strength }, index) => {
    object.position.y = baseY + Math.sin(t * 1.25 + index) * strength;
  });

  rotators.forEach((object, index) => {
    object.rotation.y += 0.011 + index * 0.001;
    object.rotation.z += 0.004;
  });

  cropSprites.forEach((crop, index) => {
    crop.position.y += Math.sin(t * 1.6 + index) * 0.0008;
    crop.rotation.z = Math.sin(t * 1.7 + index) * 0.05;
  });

  characterActors.forEach((actor, index) => {
    actor.group.position.y = actor.baseY + Math.sin(t * 1.4 + actor.seed) * 0.025;
    actor.group.rotation.z = Math.sin(t * 1.7 + index) * 0.018;
    actor.nameplate.lookAt(camera.position);
  });

  stars.forEach((star, index) => {
    const pulse = 0.76 + Math.sin(t * 2.2 + star.userData.seed) * 0.22;
    star.scale.setScalar(star.userData.base * pulse);
    star.rotation.y += 0.012 + index * 0.00002;
  });

  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(renderScene);
}

function updateCamera() {
  cameraRadius = clamp(cameraRadius, 9.5, 15.5);
  camera.position.x = Math.sin(yaw) * Math.cos(pitch) * cameraRadius;
  camera.position.y = Math.sin(pitch) * cameraRadius + 0.55;
  camera.position.z = Math.cos(yaw) * Math.cos(pitch) * cameraRadius;
  camera.lookAt(0, 0.2, 0);
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;
  const viewHeight = width < 760 ? 8.8 : 9.2;
  renderer.setSize(width, height, false);
  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();
}

function makeCropSprite(stage) {
  const colors = stage === 1 ? [0x62c86b, 0x9af57d] : stage === 2 ? [0x4fac62, 0xc7ff85] : [0xff77aa, 0xffd86d];
  const crop = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.28 + stage * 0.07, 7), materials.leaf);
  stem.position.y = 0.16;
  crop.add(stem);
  const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + stage * 0.03, 0), new THREE.MeshStandardMaterial({ color: colors[0], roughness: 0.78, flatShading: true }));
  leaf.position.set(-0.08, 0.32, 0);
  crop.add(leaf);
  const leaf2 = leaf.clone();
  leaf2.position.x = 0.09;
  crop.add(leaf2);
  if (stage >= 3) {
    const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: colors[1], emissive: colors[1], emissiveIntensity: 0.28, roughness: 0.46, flatShading: true }));
    bloom.position.y = 0.55;
    crop.add(bloom);
  }
  return crop;
}

function addLog(message) {
  const item = document.createElement("li");
  item.textContent = message;
  els.storyLog.prepend(item);
  while (els.storyLog.children.length > 6) els.storyLog.lastElementChild.remove();
}

function toastish(message) {
  els.pipLine.textContent = message;
  addLog(message);
}

function pulseShip() {
  shipGroup.scale.set(1.08, 1.08, 1.08);
  window.setTimeout(() => shipGroup.scale.set(1, 1, 1), 180);
}

function pulseWorld() {
  sceneryGroup.scale.set(1.015, 1.015, 1.015);
  window.setTimeout(() => sceneryGroup.scale.set(1, 1, 1), 220);
}

function modulePipLine(id) {
  return {
    "stardust-sail": "The ship has a sail now. Pip is calling it majestic and ignoring the patch job.",
    "root-keel": "The keel is alive. It keeps tapping the island like a polite doorbell.",
    "garden-pod": "A greenhouse on a spaceship is exactly the kind of nonsense this world needed.",
    "luminae-scanner": "Astra's voice sharpens in the scanner hum. The old city is getting closer.",
    "crystal-hull": "Orro would approve of that hull. Quietly. From a doorway.",
    "quantum-stabilizer": "The stabilizer is purring. Veya is purring back. This may be fine.",
    "ember-kettle": "The engine now makes tea, speed, and small confident noises.",
    "quantum-cupcake": "Pip says the Quantum Cupcake is legally binding because it has sprinkles.",
  }[id];
}

function successPipLine(id) {
  return {
    "sky-reef": "Pip has Stardust in their hair and refuses to explain how.",
    "root-bridge": "The Bloomroot trusts you a little more. That feels heavier than treasure.",
    "luminae-door": "Astra remembers the Luminae gardens. For a second, the ruins feel less empty.",
    "core-stabilize": "The Quantum Core did not explode. Pip would like that noted officially.",
  }[id];
}

function nextPipLine() {
  const lines = [
    "Pip says the ship needs a name. Pip also suggests Pipship, which is bold.",
    "Astra whispers that every crop stores memory. Your carrots are avoiding eye contact.",
    "Nox sent a flyer for cursed furniture. It has excellent typography.",
    "The Bloomroot says balance is a verb. The ship says balance is also expensive.",
  ];
  return lines[state.day % lines.length];
}

function createTextures() {
  return {
    grass: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#7fc867");
      speckles(ctx, size, ["#99e083", "#5baa56", "#baf092", "#6abf65"], 360, 1, 4);
    }, 3, 3),
    clay: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#b97958");
      speckles(ctx, size, ["#cf8e63", "#8d593d", "#e0a577"], 260, 1, 4);
      for (let y = 4; y < size; y += 10) stripe(ctx, 0, y, size, 2, "#8c5d40", 0.34);
    }, 2, 3),
    soil: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#7c5438");
      speckles(ctx, size, ["#9a6a43", "#5f3b2a", "#b0794b", "#6d4931"], 330, 1, 3);
      for (let y = 8; y < size; y += 12) stripe(ctx, 0, y, size, 2, "#68432e", 0.45);
    }, 2, 2),
    path: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#d4a768");
      speckles(ctx, size, ["#bd8952", "#e7c780", "#a87546", "#f3d89a"], 320, 1, 4);
    }, 2, 2),
    wood: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#a97149");
      speckles(ctx, size, ["#bf8555", "#7b4d32", "#d19a68"], 240, 1, 3);
      for (let x = 6; x < size; x += 12) stripe(ctx, x, 0, 2, size, "#7b4d32", 0.4);
    }, 1, 2),
    metal: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#6f8794");
      speckles(ctx, size, ["#9bb5c0", "#425763", "#c5d9dd"], 250, 1, 4);
      stripe(ctx, 8, 0, 2, size, "#d7edf0", 0.32);
    }, 1, 1),
    roof: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#d96786");
      for (let y = 0; y < size; y += 8) stripe(ctx, 0, y, size, 2, "#f18ca5", 0.72);
      speckles(ctx, size, ["#b64b68", "#ffacc1"], 90, 1, 3);
    }, 2, 2),
    house: makeTexture(64, (ctx, size) => {
      fill(ctx, size, "#ffd9a6");
      speckles(ctx, size, ["#ffe8c3", "#dca26d", "#f7c786"], 170, 1, 3);
    }, 1, 1),
  };
}

function createMaterials(texture) {
  const flat = { roughness: 0.82, flatShading: true };
  return {
    grass: new THREE.MeshStandardMaterial({ map: texture.grass, color: 0x92d76e, ...flat }),
    clay: new THREE.MeshStandardMaterial({ map: texture.clay, ...flat }),
    soil: new THREE.MeshStandardMaterial({ map: texture.soil, roughness: 0.96, flatShading: true }),
    path: new THREE.MeshStandardMaterial({ map: texture.path, ...flat }),
    wood: new THREE.MeshStandardMaterial({ map: texture.wood, ...flat }),
    root: new THREE.MeshStandardMaterial({ map: texture.wood, color: 0xba8354, roughness: 0.86, flatShading: true }),
    house: new THREE.MeshStandardMaterial({ map: texture.house, ...flat }),
    roof: new THREE.MeshStandardMaterial({ map: texture.roof, ...flat }),
    stone: new THREE.MeshStandardMaterial({ color: 0x807a8c, roughness: 0.9, flatShading: true }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x65c970, roughness: 0.76, flatShading: true }),
    shipHull: new THREE.MeshStandardMaterial({ map: texture.metal, color: 0xbfd6d8, metalness: 0.08, roughness: 0.58, flatShading: true }),
    shipNose: new THREE.MeshStandardMaterial({ color: 0xff77aa, emissive: 0x421225, emissiveIntensity: 0.18, roughness: 0.62, flatShading: true }),
    engine: new THREE.MeshStandardMaterial({ color: 0xffd86d, emissive: 0xffa94a, emissiveIntensity: 0.5, roughness: 0.45, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: 0x72d9ff, emissive: 0x2a88aa, emissiveIntensity: 0.34, roughness: 0.25, transparent: true, opacity: 0.78, flatShading: true }),
    crystal: new THREE.MeshStandardMaterial({ color: 0x8ce8ff, emissive: 0x2c8da8, emissiveIntensity: 0.42, roughness: 0.35, flatShading: true }),
    stardust: new THREE.MeshStandardMaterial({ color: 0xffd86d, emissive: 0xd9942e, emissiveIntensity: 0.68, roughness: 0.32, flatShading: true }),
    sail: new THREE.MeshStandardMaterial({ color: 0xfff2bd, emissive: 0xffc86d, emissiveIntensity: 0.18, roughness: 0.72, side: THREE.DoubleSide, flatShading: true }),
    quantum: new THREE.MeshStandardMaterial({ color: 0xff77aa, emissive: 0xa82f7d, emissiveIntensity: 0.56, roughness: 0.35, flatShading: true }),
    cupcakeCase: new THREE.MeshStandardMaterial({ color: 0x7fd5ff, emissive: 0x1d6780, emissiveIntensity: 0.18, roughness: 0.66, flatShading: true }),
    frosting: new THREE.MeshStandardMaterial({ color: 0xffb4d5, emissive: 0x7a2d55, emissiveIntensity: 0.2, roughness: 0.5, flatShading: true }),
    slot: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x72d9ff, emissiveIntensity: 0.35, roughness: 0.4, flatShading: true }),
  };
}

function makeTexture(size, painter, repeatX, repeatY) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  painter(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function fill(ctx, size, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
}

function stripe(ctx, x, y, w, h, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function speckles(ctx, size, colors, count, minSize, maxSize) {
  for (let i = 0; i < count; i += 1) {
    const block = minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
    stripe(ctx, Math.random() * size, Math.random() * size, block, block, colors[i % colors.length], 0.35 + Math.random() * 0.42);
  }
}

function seeded(value) {
  const raw = Math.sin(value * 127.1 + 311.7) * 43758.5453123;
  return raw - Math.floor(raw);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

boot();
