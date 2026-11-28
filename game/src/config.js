// Gobble Dash tuning: every number and colour the game uses, in one place.
// The arena is a fixed 1280x720 logical field; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720, wall: 36, hudH: 64 };

export const STEP = 1 / 60;

export const TURKEY = {
  radius: 24,
  walkSpeed: 255,
  sprintSpeed: 385,
  dashSpeed: 640,
  dashTime: 0.22,
  dashCooldown: 0.9,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 22,
  dashCost: 26,
  invulnerable: 1.6,
  knockback: 320,
};

export const FARMER = {
  radius: 27,
  chaseSpeed: 292,
  searchSpeed: 205,
  cornerSpeed: 318,
  sightRange: 430,
  catchRange: 44,
  knifeInterval: 2.6,
  knifeSpeed: 430,
  speedPerStage: 26,
};

export const LIVES = 3;

export const CORN = { radius: 15, points: 25, stamina: 30, spawnEvery: 2.2, maxOnField: 5 };

export const KNIFE = { radius: 13, life: 2.4, nearMissDist: 52, nearMissPoints: 15 };

// heatRadius reaches past the solid body (40 + turkey 24 = 64 contact), so
// brushing an oven burns; dashing through the ring is the safe way past.
// Every oven also vents on a telegraphed cycle: a short steam warning (the ring
// pulses and puffs), then a wider burst of heat. The warning makes the wider
// ring fair: cross it with a dash, or wait for the vent to die down.
export const OVEN = { radius: 40, heatRadius: 72, ventRadius: 112, ventPeriod: 5.2, ventWarn: 0.9, ventTime: 0.85 };

// Grabbing corn or dashing past a knife builds a combo; each step inside the
// window pays a little more and refreshes the timer. Getting hit breaks it.
export const COMBO = { window: 4.0, stepBonus: 5, maxSteps: 6 };

export const HAY = { radius: 34, hideRadius: 52 };

export const GATE = { width: 150, height: 54 };

export const STAGES = [
  { name: 'Stage 1 · Farmyard', distanceGoal: 260, ovens: 2, hay: 3, trees: 5, pumpkins: 6 },
  { name: 'Stage 2 · Barnyard Dusk', distanceGoal: 340, ovens: 3, hay: 4, trees: 4, pumpkins: 4 },
  { name: 'Stage 3 · The Kitchen', distanceGoal: 420, ovens: 4, hay: 3, trees: 0, pumpkins: 0 },
];

export const PALETTE = {
  skyTop: '#f7b267',
  skyBottom: '#f4845f',
  ground: '#a9713f',
  groundDark: '#8a5a30',
  duskTop: '#7d5ba6',
  duskBottom: '#e07a5f',
  kitchenFloor: '#cdbfa7',
  kitchenTile: '#b8a888',
  wall: '#6b4226',
  fence: '#8a5a30',
  turkeyBody: '#8a5230',
  turkeyBelly: '#c98d54',
  tailA: '#d2691e',
  tailB: '#e8a33c',
  tailC: '#a0522d',
  head: '#dfe6f2',
  beak: '#f2c94c',
  wattle: '#e5534b',
  farmerSkin: '#f2c29b',
  farmerHat: '#f2c94c',
  farmerShirt: '#b23a48',
  farmerPants: '#35507a',
  ovenBody: '#4a4e57',
  ovenDoor: '#2b2e35',
  flame: '#ff8c42',
  flameHot: '#ffd166',
  knifeBlade: '#d7dde8',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornLeaf: '#6a994e',
  hay: '#e9c46a',
  hayDark: '#d4a94e',
  leafA: '#e07a5f',
  leafB: '#f2a65a',
  leafC: '#c1443c',
  panel: 'rgba(43, 30, 20, 0.88)',
  panelLight: 'rgba(255, 243, 224, 0.94)',
  text: '#fff7ea',
  ink: '#3a2415',
  muted: '#e8d5bd',
  good: '#7fb069',
  danger: '#e5534b',
  gold: '#f2c94c',
  outline: '#2e1c10',
  barnRed: '#a83a32',
  barnRoof: '#6e3b2a',
  silo: '#b9c2cc',
  pumpkin: '#e07b2a',
  pumpkinDark: '#b85c1c',
  stalk: '#7a9a3d',
  dirtPath: '#c08a4e',
  grassTuft: '#8a6a35',
  counter: '#7a5c3e',
  counterTop: '#a8845c',
  fridge: '#cfd8de',
  pot: '#8d99a6',
  plate: '#f4ead8',
  rug: '#b23a48',
  crate: '#b07d42',
  crateDark: '#8a5f2e',
  steam: 'rgba(255,250,240,0.75)',
  shadow: 'rgba(40,22,8,0.28)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'gobble-dash.best';
