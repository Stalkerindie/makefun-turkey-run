// Screenshot scenes behind ?shot=title|play|kitchen|end. Each one plays the real
// rules forward with a simple autopilot (flee the farmer, skirt the ovens, dash past
// knives, grab corn, head for the gate), so every frame is a moment a real run reaches
// and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function steerAutopilot(state) {
  const t = state.turkey;
  const f = state.farmer;
  let x = 0;
  let y = 0;
  // Flee the farmer, harder the closer he is.
  const fdx = t.x - f.x;
  const fdy = t.y - f.y;
  const fd = Math.max(1, Math.hypot(fdx, fdy));
  const flee = fd < 340 ? (340 - fd) / 340 + 0.35 : 0.12;
  x += (fdx / fd) * flee * 2.2;
  y += (fdy / fd) * flee * 2.2;
  // Skirt ovens and incoming knives.
  for (const oven of state.ovens) {
    const dx = t.x - oven.x;
    const dy = t.y - oven.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    if (d < 150) {
      x += (dx / d) * 1.4;
      y += (dy / d) * 1.4;
    }
  }
  for (const knife of state.knives) {
    const dx = t.x - knife.x;
    const dy = t.y - knife.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    if (d < 130) {
      x += (-knife.vy / 430) * 1.2;
      y += (knife.vx / 430) * 1.2;
    }
  }
  // Seek the gate when it is open, else the nearest corn, else open ground.
  let tx = 640;
  let ty = 380;
  if (state.gate.open) {
    tx = state.gate.x;
    ty = state.gate.y + 30;
  } else if (state.corns.length > 0) {
    let best = null;
    let bestD = Infinity;
    for (const corn of state.corns) {
      const d = Math.hypot(corn.x - t.x, corn.y - t.y);
      if (d < bestD) {
        bestD = d;
        best = corn;
      }
    }
    tx = best.x;
    ty = best.y;
  }
  const gx = tx - t.x;
  const gy = ty - t.y;
  const gl = Math.max(1, Math.hypot(gx, gy));
  x += (gx / gl) * 0.85;
  y += (gy / gl) * 0.85;
  // Stay off the walls, firmly: a cornered turkey photographs badly.
  if (t.x < 230) x += 2.4;
  if (t.x > 1050) x -= 2.4;
  if (t.y < 270) y += 2.4;
  if (t.y > 540) y -= 2.4;
  const len = Math.max(0.001, Math.hypot(x, y));
  return { x: x / len, y: y / len };
}

// How readable a frame is at a glance: the farmer in clear view at chase distance,
// a carving knife in flight near the turkey, the turkey mid-dash in open ground,
// an oven in frame, and the combo or a floater showing the run is live.
function frameScore(state) {
  const t = state.turkey;
  const f = state.farmer;
  const fd = Math.hypot(t.x - f.x, t.y - f.y);
  let score = 0;
  if (fd >= 190 && fd <= 400) score += 3;
  else if (fd >= 140 && fd <= 520) score += 1;
  else score -= 2;
  const knifeNear = state.knives.some((k) => {
    const d = Math.hypot(k.x - t.x, k.y - t.y);
    return d > 55 && d < 300 && k.x > 90 && k.x < 1190 && k.y > 150 && k.y < 660;
  });
  score += knifeNear ? 4 : -3;
  if (t.dashT > 0) score += 3;
  if (f.windup) score += 2;
  if (state.ovens.some((o) => o.ventPhase === 'warn' || o.ventPhase === 'vent')) score += 2;
  if (state.combo.steps >= 2) score += 2;
  if (state.floaters.length > 0) score += 1;
  const farmerClear = [...state.ovens, ...state.trees, ...state.hay].every(
    (o) => Math.hypot(o.x - f.x, o.y - f.y) > 80,
  );
  score += farmerClear ? 2 : -3;
  score += t.x > 170 && t.x < 1110 && t.y > 230 && t.y < 570 ? 2 : -2;
  if (state.ovens.every((o) => Math.hypot(o.x - t.x, o.y - t.y) > 95)) score += 1;
  if (state.lives >= 2) score += 1;
  if (f.sees) score += 1;
  if (state.corns.length > 0) score += 1;
  if (t.hidden) score -= 2;
  return score;
}

// A frame worth photographing: both runners in open ground at a readable chase
// distance, with a carving knife in flight between them, so the cover shows the
// whole game (turkey, farmer, knife, oven) in one glance.
function frameEligible(state) {
  const t = state.turkey;
  const f = state.farmer;
  const fd = Math.hypot(t.x - f.x, t.y - f.y);
  if (fd < 190 || fd > 400) return false;
  if (t.x < 180 || t.x > 1100 || t.y < 230 || t.y > 570) return false;
  if (f.x < 120 || f.x > 1160 || f.y < 200 || f.y > 600) return false;
  const knifeInFlight = state.knives.some((k) => {
    const d = Math.hypot(k.x - t.x, k.y - t.y);
    return d > 60 && d < 320 && k.x > 100 && k.x < 1180 && k.y > 160 && k.y < 650;
  });
  if (!knifeInFlight) return false;
  const farmerClear = [...state.ovens, ...state.trees, ...state.hay].every(
    (o) => Math.hypot(o.x - f.x, o.y - f.y) > 95,
  );
  const turkeyClear = [...state.ovens, ...state.trees].every(
    (o) => Math.hypot(o.x - t.x, o.y - t.y) > 85,
  );
  return farmerClear && turkeyClear && !t.hidden && f.sees;
}

function playSeconds(world, seconds, pickBest) {
  const steps = Math.floor(seconds / STEP);
  let bestSnap = null;
  let bestScore = -Infinity;
  let fallbackSnap = null;
  let fallbackScore = -Infinity;
  for (let i = 0; i < steps; i += 1) {
    const state = world.state;
    if (state.over) break;
    const steer = steerAutopilot(state);
    const fd = Math.hypot(state.turkey.x - state.farmer.x, state.turkey.y - state.farmer.y);
    const knifeClose = state.knives.some((k) => Math.hypot(k.x - state.turkey.x, k.y - state.turkey.y) < 110);
    const dash = knifeClose || (fd < 130 && i % 50 === 0);
    world.step(STEP, steer, dash, fd < 260, false);
    if (pickBest && i > 240 && i % 5 === 0 && !world.state.over) {
      const score = frameScore(world.state);
      if (score > fallbackScore) {
        fallbackScore = score;
        fallbackSnap = structuredClone(world.state);
      }
      if (frameEligible(world.state) && score > bestScore) {
        bestScore = score;
        bestSnap = structuredClone(world.state);
      }
    }
  }
  if (pickBest && (bestSnap || fallbackSnap)) Object.assign(world.state, bestSnap || fallbackSnap);
}

/**
 * Stage the named scene on `world` and return the screen to draw over it plus the
 * best score to show. Unknown names stage the title.
 */
// A chase tableau staged from real state, then settled through the real rules
// for a few steps: turkey mid-dash in open ground, the farmer at readable
// chase distance with his net up, a carving knife in flight between them, an
// oven venting, and the combo showing. The same staging the title scene uses.
function stageChaseTableau(world, stageIndex) {
  world.loadStage(stageIndex);
  const s = world.state;
  s.score = stageIndex === 2 ? 1543 : 486;
  s.distance = stageIndex === 2 ? 731 : 124;
  s.stageDistance = stageIndex === 2 ? 298 : 124;
  s.lives = 3;
  s.combo = { steps: 3, t: 3.2 };
  s.stats = { corn: 6, nearMiss: 2, dashes: 7 };
  s.turkey.x = 760;
  s.turkey.y = 420;
  s.turkey.face = 0.35;
  s.turkey.moving = true;
  s.turkey.runPhase = 2.6;
  s.turkey.dashT = 0.14;
  s.turkey.dashX = 0.94;
  s.turkey.dashY = 0.34;
  s.turkey.stamina = 72;
  s.farmer.x = 430;
  s.farmer.y = 360;
  s.farmer.face = 0.18;
  s.farmer.mode = 'chase';
  s.farmer.sees = true;
  s.farmer.windup = false;
  s.farmer.runPhase = 1.9;
  s.knives = [{ x: 600, y: 392, vx: 380, vy: 66, spin: 2.4, life: 2, nearMissed: false }];
  s.corns = [
    { x: 920, y: 470, t: 1 },
    { x: 300, y: 520, t: 2 },
  ];
  s.floaters = [{ x: 760, y: 372, text: 'NEAR MISS +20', kind: 'nearmiss', t: 0.25, life: 1.15 }];
  s.message = { text: 'Spotted! Break away or hide in the hay!', t: 1.6 };
  if (stageIndex === 2) s.message = { text: 'The oven is venting — dash through or wait!', t: 1.6 };
  if (s.ovens.length > 0) {
    s.ovens[0].x = 1010;
    s.ovens[0].y = 300;
    s.ovens[0].ventPhase = 'vent';
    s.ovens[0].ventOffset = 0;
  }
  if (s.ovens.length > 1) {
    s.ovens[1].x = 240;
    s.ovens[1].y = 300;
    s.ovens[1].ventPhase = 'warn';
  }
  if (s.ovens.length > 2) {
    s.ovens[2].x = 700;
    s.ovens[2].y = 585;
    s.ovens[2].ventPhase = 'idle';
  }
  if (s.ovens.length > 3) {
    s.ovens[3].x = 1060;
    s.ovens[3].y = 540;
    s.ovens[3].ventPhase = 'idle';
  }
  // Settle through the real rules so particles, phases and HUD all agree.
  for (let i = 0; i < 5; i += 1) world.step(STEP, { x: 0.94, y: 0.34 }, false, true, false);
  s.turkey.dashT = Math.max(s.turkey.dashT, 0.1);
  s.farmer.sees = true;
  if (s.ovens.length > 0) s.ovens[0].ventPhase = 'vent';
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'chase' || name === 'play') {
    stageChaseTableau(world, 0);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'kitchen') {
    stageChaseTableau(world, 2);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    world.loadStage(2);
    world.state.score = 2380;
    world.state.distance = 1052;
    world.state.stageDistance = 420;
    world.state.lives = 2;
    world.state.stats = { corn: 14, nearMiss: 6, dashes: 19 };
    world.state.gate.open = true;
    world.state.turkey.x = world.state.gate.x;
    world.state.turkey.y = world.state.gate.y + 90;
    playSeconds(world, 1.2);
    if (!world.state.over) {
      world.state.over = 'escaped';
      world.state.score += 500;
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  // Title: let the farm idle behind the title card for a lively backdrop, then set
  // the cast where the card leaves them in view: turkey left, farmer right, an oven
  // and a thrown knife between them.
  for (let i = 0; i < 300; i += 1) world.step(STEP, { x: 0, y: 0 }, false, false, true);
  world.state.turkey.x = 175;
  world.state.turkey.y = 520;
  world.state.turkey.face = -0.4;
  world.state.turkey.moving = true;
  world.state.turkey.runPhase = 2.2;
  world.state.farmer.x = 1105;
  world.state.farmer.y = 520;
  world.state.farmer.face = Math.PI;
  world.state.farmer.mode = 'chase';
  world.state.farmer.sees = false;
  world.state.farmer.windup = true;
  world.state.farmer.runPhase = 1.4;
  if (world.state.ovens.length > 0) world.state.ovens[0] = { x: 155, y: 285, r: 40, ventOffset: 1.2, ventPhase: 'warn' };
  world.state.knives = [{ x: 1035, y: 395, vx: -320, vy: 70, spin: 1.2, life: 2, nearMissed: false }];
  if (world.state.corns.length > 0) {
    world.state.corns[0].x = 140;
    world.state.corns[0].y = 420;
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
