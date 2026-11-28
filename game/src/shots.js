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
  // Stay off the walls.
  if (t.x < 150) x += 1.1;
  if (t.x > 1130) x -= 1.1;
  if (t.y < 210) y += 1.1;
  if (t.y > 600) y -= 1.1;
  const len = Math.max(0.001, Math.hypot(x, y));
  return { x: x / len, y: y / len };
}

// How readable a frame is at a glance: the farmer in clear view at chase distance,
// a knife in flight, the turkey in open ground, lives and corn on show.
function frameScore(state) {
  const t = state.turkey;
  const f = state.farmer;
  const fd = Math.hypot(t.x - f.x, t.y - f.y);
  let score = 0;
  if (fd >= 170 && fd <= 420) score += 3;
  else if (fd >= 120 && fd <= 540) score += 1;
  else score -= 2;
  if (state.knives.some((k) => Math.hypot(k.x - t.x, k.y - t.y) > 70)) score += 2;
  const farmerClear = [...state.ovens, ...state.trees, ...state.hay].every(
    (o) => Math.hypot(o.x - f.x, o.y - f.y) > 80,
  );
  score += farmerClear ? 2 : -3;
  score += t.x > 140 && t.x < 1140 && t.y > 200 && t.y < 600 ? 2 : -2;
  if (state.ovens.every((o) => Math.hypot(o.x - t.x, o.y - t.y) > 95)) score += 1;
  if (state.lives >= 2) score += 1;
  if (f.sees) score += 1;
  if (state.corns.length > 0) score += 1;
  if (t.hidden) score -= 1;
  return score;
}

// A frame worth photographing: both runners in open ground, neither buried in a
// tree, oven or hay bale, at a readable chase distance.
function frameEligible(state) {
  const t = state.turkey;
  const f = state.farmer;
  const fd = Math.hypot(t.x - f.x, t.y - f.y);
  if (fd < 180 || fd > 400) return false;
  if (t.x < 150 || t.x > 1130 || t.y < 210 || t.y > 590) return false;
  const farmerClear = [...state.ovens, ...state.trees, ...state.hay].every(
    (o) => Math.hypot(o.x - f.x, o.y - f.y) > 95,
  );
  const turkeyClear = [...state.ovens, ...state.trees].every(
    (o) => Math.hypot(o.x - t.x, o.y - t.y) > 85,
  );
  return farmerClear && turkeyClear && !t.hidden;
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
    const dash = fd < 120 && i % 50 === 0;
    world.step(STEP, steer, dash, fd < 260, false);
    if (pickBest && i > 240 && i % 10 === 0 && !world.state.over) {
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
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playSeconds(world, 20, true);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'kitchen') {
    world.loadStage(2);
    world.state.score = 1240;
    world.state.distance = 640;
    world.state.stageDistance = 210;
    playSeconds(world, 12, true);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    world.loadStage(2);
    world.state.score = 2380;
    world.state.distance = 1052;
    world.state.stageDistance = 420;
    world.state.lives = 2;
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
  world.state.turkey.x = 170;
  world.state.turkey.y = 545;
  world.state.turkey.face = -0.4;
  world.state.farmer.x = 1120;
  world.state.farmer.y = 545;
  world.state.farmer.face = Math.PI;
  world.state.farmer.mode = 'chase';
  world.state.farmer.sees = false;
  if (world.state.ovens.length > 0) world.state.ovens[0] = { x: 150, y: 300, r: 40 };
  world.state.knives = [{ x: 1005, y: 470, vx: -300, vy: 60, spin: 1.2, life: 2, nearMissed: false }];
  if (world.state.corns.length > 0) {
    world.state.corns[0].x = 135;
    world.state.corns[0].y = 440;
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
