// The simulation: one turkey, one farmer, and everything trying to turn the turkey
// into Thanksgiving dinner. The farmer chases what he sees, searches where he last
// saw it, and cuts corners when the turkey hugs a wall. Hay hides the turkey, ovens
// burn, thrown carving knives punish a straight line, and corn buys score and stamina.

import { COMBO, CORN, FARMER, FIELD, GATE, HAY, KNIFE, LIVES, OVEN, STAGES, TURKEY } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_SPOTTED = 4;
export const EVENT_DASH = 8;
export const EVENT_NEARMISS = 16;
export const EVENT_STAGE = 32;
export const EVENT_ESCAPED = 64;
export const EVENT_CAUGHT = 128;
export const EVENT_VENT = 256;
export const EVENT_COMBO = 512;

const TOP = FIELD.hudH + 18;
const BOTTOM = FIELD.height - FIELD.wall;
const LEFT = FIELD.wall;
const RIGHT = FIELD.width - FIELD.wall;
const METER = 28;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function createWorld(random) {
  const state = {
    time: 0,
    stageIndex: 0,
    score: 0,
    distance: 0,
    stageDistance: 0,
    lives: LIVES,
    over: null,
    turkey: null,
    farmer: null,
    ovens: [],
    hay: [],
    trees: [],
    pumpkins: [],
    corns: [],
    knives: [],
    particles: [],
    floaters: [],
    combo: { steps: 0, t: 0 },
    stats: { corn: 0, nearMiss: 0, dashes: 0 },
    gate: { x: FIELD.width / 2, y: TOP + GATE.height / 2, open: false },
    cornTimer: 0,
    message: { text: '', t: 0 },
    demoWaypoint: { x: 900, y: 420 },
  };

  function placeAway(count, radius, minGap) {
    const spots = [];
    let guard = 0;
    while (spots.length < count && guard < 300) {
      guard += 1;
      const spot = {
        x: random.range(LEFT + 90, RIGHT - 90),
        y: random.range(TOP + 110, BOTTOM - 90),
        r: radius,
      };
      const placed = [...state.ovens, ...state.hay, ...state.trees, ...state.pumpkins];
      const clear =
        Math.hypot(spot.x - state.turkey.x, spot.y - state.turkey.y) > 170 &&
        Math.hypot(spot.x - state.farmer.x, spot.y - state.farmer.y) > 150 &&
        Math.hypot(spot.x - state.gate.x, spot.y - state.gate.y) > 150 &&
        spots.every((s) => Math.hypot(s.x - spot.x, s.y - spot.y) > minGap) &&
        placed.every((s) => Math.hypot(s.x - spot.x, s.y - spot.y) > 110);
      if (clear) spots.push(spot);
    }
    return spots;
  }

  function loadStage(index) {
    const stage = STAGES[index];
    state.stageIndex = index;
    state.stageDistance = 0;
    state.gate.open = false;
    state.turkey = {
      x: FIELD.width / 2,
      y: BOTTOM - 80,
      vx: 0,
      vy: 0,
      face: -Math.PI / 2,
      stamina: TURKEY.staminaMax,
      dashT: 0,
      dashCd: 0,
      dashX: 0,
      dashY: -1,
      invuln: 0,
      knockX: 0,
      knockY: 0,
      hidden: false,
      moving: false,
      runPhase: 0,
    };
    state.farmer = {
      x: LEFT + 90,
      y: TOP + 90,
      vx: 0,
      vy: 0,
      face: Math.PI / 4,
      mode: 'search',
      lastSeenX: FIELD.width / 2,
      lastSeenY: BOTTOM - 80,
      searchT: 0,
      wanderX: 900,
      wanderY: 300,
      knifeT: 1.6,
      windup: false,
      stunT: 0,
      sees: false,
      runPhase: 0,
    };
    state.ovens = placeAway(stage.ovens, OVEN.radius, 210);
    for (let i = 0; i < state.ovens.length; i += 1) {
      // Stagger the vent cycles so the kitchen never bursts all at once.
      state.ovens[i].ventOffset = (i * OVEN.ventPeriod) / Math.max(1, state.ovens.length) + random.range(0, 0.8);
      state.ovens[i].ventPhase = 'idle';
    }
    state.hay = placeAway(stage.hay, HAY.radius, 190);
    state.trees = placeAway(stage.trees, 30, 200);
    state.pumpkins = placeAway(stage.pumpkins || 0, 20, 150);
    state.corns = [];
    state.knives = [];
    state.particles = [];
    state.floaters = [];
    state.combo = { steps: 0, t: 0 };
    state.cornTimer = 0.4;
    state.message = { text: stage.name + ' — run ' + stage.distanceGoal + ' m, then take the gate!', t: 3.2 };
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.over = null;
    state.stats = { corn: 0, nearMiss: 0, dashes: 0 };
    loadStage(0);
  }

  // A rising score tag ("+25", "NEAR MISS +15") so every reward reads at once.
  function floater(x, y, text, kind) {
    state.floaters.push({ x, y, text, kind: kind || 'score', t: 0, life: 1.15 });
  }

  // One combo step: pays the base points plus a growing bonus, refreshes the
  // combo window, and reports whether this step reached a new combo tier.
  function comboScore(base) {
    state.combo.steps = Math.min(COMBO.maxSteps, state.combo.steps + 1);
    state.combo.t = COMBO.window;
    return base + (state.combo.steps - 1) * COMBO.stepBonus;
  }

  // The oven's live danger radius: the wide vent ring only while it bursts.
  function ovenHeatRadius(oven) {
    return oven.ventPhase === 'vent' ? OVEN.ventRadius : OVEN.heatRadius;
  }

  function burst(x, y, kind, count) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const s = random.range(40, 190);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        t: 0,
        life: random.range(0.4, 0.9),
        kind,
        spin: random.range(-6, 6),
        angle: a,
      });
    }
  }

  function pushOutOf(entity, circle, radius) {
    const dx = entity.x - circle.x;
    const dy = entity.y - circle.y;
    const d = Math.hypot(dx, dy);
    const min = radius + circle.r;
    if (d > 0.001 && d < min) {
      entity.x = circle.x + (dx / d) * min;
      entity.y = circle.y + (dy / d) * min;
    }
  }

  function keepInField(entity, radius) {
    entity.x = clamp(entity.x, LEFT + radius, RIGHT - radius);
    entity.y = clamp(entity.y, TOP + radius, BOTTOM - radius);
  }

  function hurt(fromX, fromY) {
    const t = state.turkey;
    state.lives -= 1;
    state.combo.steps = 0;
    state.combo.t = 0;
    floater(t.x, t.y - 34, '-1 LIFE', 'hurt');
    t.invuln = TURKEY.invulnerable;
    const dx = t.x - fromX;
    const dy = t.y - fromY;
    const d = Math.max(1, Math.hypot(dx, dy));
    t.knockX = (dx / d) * TURKEY.knockback;
    t.knockY = (dy / d) * TURKEY.knockback;
    burst(t.x, t.y, 'feather', 12);
    if (state.lives <= 0) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    state.message = { text: state.lives === 1 ? 'Ouch! One life left — run!' : 'Ouch! ' + state.lives + ' lives left!', t: 1.8 };
    return EVENT_HIT;
  }

  function farmerStep(dt, demo) {
    const f = state.farmer;
    const t = state.turkey;
    let events = 0;
    if (f.stunT > 0) {
      f.stunT -= dt;
      f.vx = 0;
      f.vy = 0;
      return events;
    }
    const d = dist(f, t);
    const sees = !demo && d < FARMER.sightRange && !t.hidden;
    if (sees && !f.sees) {
      events |= EVENT_SPOTTED;
      state.message = {
        text: state.stageIndex === 2 ? 'Spotted! Break away or hide behind the crates!' : 'Spotted! Break away or hide in the hay!',
        t: 1.6,
      };
    }
    f.sees = sees;
    let tx;
    let ty;
    let speed;
    const stageBoost = state.stageIndex * FARMER.speedPerStage;
    if (demo) {
      tx = t.x;
      ty = t.y;
      speed = 150;
      f.mode = 'chase';
    } else if (sees) {
      f.lastSeenX = t.x;
      f.lastSeenY = t.y;
      const nearWall = t.x < LEFT + 150 || t.x > RIGHT - 150 || t.y < TOP + 150 || t.y > BOTTOM - 150;
      if (nearWall) {
        f.mode = 'corner';
        tx = t.x + t.vx * 0.35;
        ty = t.y + t.vy * 0.35;
        speed = FARMER.cornerSpeed + stageBoost;
      } else {
        f.mode = 'chase';
        tx = t.x + t.vx * 0.18;
        ty = t.y + t.vy * 0.18;
        speed = FARMER.chaseSpeed + stageBoost;
      }
    } else {
      f.mode = 'search';
      speed = FARMER.searchSpeed + stageBoost;
      const toLast = Math.hypot(f.lastSeenX - f.x, f.lastSeenY - f.y);
      if (toLast > 30) {
        tx = f.lastSeenX;
        ty = f.lastSeenY;
        f.searchT = 0;
      } else {
        f.searchT += dt;
        tx = f.wanderX;
        ty = f.wanderY;
        if (f.searchT > 1.1 || Math.hypot(tx - f.x, ty - f.y) < 36) {
          f.wanderX = random.range(LEFT + 120, RIGHT - 120);
          f.wanderY = random.range(TOP + 120, BOTTOM - 120);
          f.searchT = 0;
        }
      }
    }
    const dx = tx - f.x;
    const dy = ty - f.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    f.vx = (dx / len) * speed;
    f.vy = (dy / len) * speed;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.face = Math.atan2(f.vy, f.vx);
    f.runPhase += dt * 9;
    for (const oven of state.ovens) pushOutOf(f, oven, FARMER.radius);
    for (const tree of state.trees) pushOutOf(f, tree, FARMER.radius);
    for (const hay of state.hay) pushOutOf(f, hay, FARMER.radius);
    keepInField(f, FARMER.radius);

    // The throw is telegraphed: the farmer raises the carving knife for a beat
    // before it flies, so a dash timed on the windup always beats the throw.
    f.windup = !demo && sees && d < 540 && f.knifeT <= 0.45;
    if (!demo && sees && d < 540) {
      f.knifeT -= dt;
      if (f.knifeT <= 0) {
        f.knifeT = FARMER.knifeInterval * (1 - state.stageIndex * 0.13);
        const px = t.x + t.vx * 0.32;
        const py = t.y + t.vy * 0.32;
        const kx = px - f.x;
        const ky = py - f.y;
        const kl = Math.max(1, Math.hypot(kx, ky));
        state.knives.push({
          x: f.x,
          y: f.y,
          vx: (kx / kl) * FARMER.knifeSpeed,
          vy: (ky / kl) * FARMER.knifeSpeed,
          spin: 0,
          life: KNIFE.life,
          nearMissed: false,
        });
      }
    }
    return events;
  }

  function step(dt, steer, wantDash, sprint, demo) {
    state.time += dt;
    let events = 0;
    const t = state.turkey;
    if (state.message.t > 0) state.message.t -= dt;

    let sx = steer.x;
    let sy = steer.y;
    if (demo) {
      const dx = state.demoWaypoint.x - t.x;
      const dy = state.demoWaypoint.y - t.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      sx = dx / d;
      sy = dy / d;
      if (d < 60) {
        state.demoWaypoint = { x: random.range(200, 1080), y: random.range(240, 600) };
      }
    }

    t.hidden = state.hay.some((h) => Math.hypot(h.x - t.x, h.y - t.y) < HAY.hideRadius);
    t.moving = Math.hypot(sx, sy) > 0.05;

    if (wantDash && !demo && t.dashCd <= 0 && t.stamina >= TURKEY.dashCost) {
      t.dashT = TURKEY.dashTime;
      t.dashCd = TURKEY.dashCooldown;
      t.stamina -= TURKEY.dashCost;
      const dx = t.moving ? sx : Math.cos(t.face);
      const dy = t.moving ? sy : Math.sin(t.face);
      const len = Math.max(0.001, Math.hypot(dx, dy));
      t.dashX = dx / len;
      t.dashY = dy / len;
      events |= EVENT_DASH;
      state.stats.dashes += 1;
      burst(t.x, t.y, 'feather', 5);
    }
    t.dashCd = Math.max(0, t.dashCd - dt);
    t.invuln = Math.max(0, t.invuln - dt);

    const sprinting = sprint && t.moving && t.stamina > 1 && t.dashT <= 0;
    if (sprinting) t.stamina = Math.max(0, t.stamina - TURKEY.staminaDrain * dt);
    else t.stamina = Math.min(TURKEY.staminaMax, t.stamina + TURKEY.staminaRegen * dt);

    const speed = t.dashT > 0 ? TURKEY.dashSpeed : sprinting ? TURKEY.sprintSpeed : TURKEY.walkSpeed;
    if (t.dashT > 0) {
      t.dashT -= dt;
      t.vx = t.dashX * speed;
      t.vy = t.dashY * speed;
    } else {
      t.vx = sx * speed;
      t.vy = sy * speed;
    }
    const oldX = t.x;
    const oldY = t.y;
    t.x += (t.vx + t.knockX) * dt;
    t.y += (t.vy + t.knockY) * dt;
    t.knockX *= Math.max(0, 1 - dt * 7);
    t.knockY *= Math.max(0, 1 - dt * 7);
    if (t.moving) t.face = Math.atan2(sy, sx);
    if (t.moving) t.runPhase += dt * (sprinting || t.dashT > 0 ? 16 : 11);
    for (const oven of state.ovens) pushOutOf(t, oven, TURKEY.radius);
    for (const tree of state.trees) pushOutOf(t, tree, TURKEY.radius);
    keepInField(t, TURKEY.radius);

    if (!demo) {
      const moved = Math.hypot(t.x - oldX, t.y - oldY) / METER;
      state.distance += moved;
      state.stageDistance += moved;
      state.score += moved * 2;
      if (!state.gate.open && state.stageDistance >= STAGES[state.stageIndex].distanceGoal) {
        state.gate.open = true;
        state.message = { text: 'The escape gate is open — get to the top!', t: 2.6 };
      }
      const inGate =
        Math.abs(t.x - state.gate.x) < GATE.width / 2 && Math.abs(t.y - state.gate.y) < GATE.height / 2 + 14;
      if (state.gate.open && inGate) {
        if (state.stageIndex >= STAGES.length - 1) {
          state.over = 'escaped';
          state.score += 300 + state.lives * 100;
          burst(t.x, t.y, 'sparkle', 26);
          return events | EVENT_ESCAPED;
        }
        state.score += 150;
        loadStage(state.stageIndex + 1);
        return events | EVENT_STAGE;
      }
    }

    // Oven vent cycle: idle, then a steam warning, then the wide burst.
    for (const oven of state.ovens) {
      const cycle = (state.time + oven.ventOffset) % OVEN.ventPeriod;
      const phase = cycle > OVEN.ventPeriod - OVEN.ventTime ? 'vent' : cycle > OVEN.ventPeriod - OVEN.ventTime - OVEN.ventWarn ? 'warn' : 'idle';
      if (phase === 'vent' && oven.ventPhase !== 'vent') {
        events |= EVENT_VENT;
        burst(oven.x, oven.y - 30, 'steam', 7);
      }
      if (phase === 'warn' && Math.floor(state.time * 8) % 2 === 0) burst(oven.x, oven.y - 34, 'steam', 1);
      oven.ventPhase = phase;
    }
    if (state.combo.t > 0) {
      state.combo.t -= dt;
      if (state.combo.t <= 0) state.combo.steps = 0;
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const fl = state.floaters[i];
      fl.t += dt;
      fl.y -= 42 * dt;
      if (fl.t >= fl.life) state.floaters.splice(i, 1);
    }

    events |= farmerStep(dt, demo);

    if (!demo && state.over === null) {
      const f = state.farmer;
      if (t.invuln <= 0 && t.dashT <= 0 && dist(f, t) < FARMER.catchRange && f.stunT <= 0) {
        events |= hurt(f.x, f.y);
        f.stunT = 1.3;
        if (state.over) return events;
      }
      for (const oven of state.ovens) {
        if (t.invuln <= 0 && t.dashT <= 0 && Math.hypot(oven.x - t.x, oven.y - t.y) < ovenHeatRadius(oven)) {
          events |= hurt(oven.x, oven.y);
          if (state.over) return events;
          break;
        }
      }
    }

    state.cornTimer -= dt;
    if (state.cornTimer <= 0 && state.corns.length < CORN.maxOnField) {
      state.cornTimer = CORN.spawnEvery * random.range(0.7, 1.3);
      state.corns.push({
        x: random.range(LEFT + 70, RIGHT - 70),
        y: random.range(TOP + 90, BOTTOM - 70),
        t: 0,
      });
    }
    for (let i = state.corns.length - 1; i >= 0; i -= 1) {
      const corn = state.corns[i];
      corn.t += dt;
      if (!demo && Math.hypot(corn.x - t.x, corn.y - t.y) < CORN.radius + TURKEY.radius) {
        state.corns.splice(i, 1);
        const gained = comboScore(CORN.points);
        state.score += gained;
        state.stats.corn += 1;
        t.stamina = Math.min(TURKEY.staminaMax, t.stamina + CORN.stamina);
        burst(corn.x, corn.y, 'sparkle', 8);
        floater(corn.x, corn.y - 22, '+' + gained, 'score');
        if (state.combo.steps >= 3) events |= EVENT_COMBO;
        events |= EVENT_PICKUP;
      }
    }

    for (let i = state.knives.length - 1; i >= 0; i -= 1) {
      const knife = state.knives[i];
      knife.x += knife.vx * dt;
      knife.y += knife.vy * dt;
      knife.spin += dt * 14;
      knife.life -= dt;
      const d = Math.hypot(knife.x - t.x, knife.y - t.y);
      if (!demo && state.over === null && d < KNIFE.radius + TURKEY.radius - 4) {
        state.knives.splice(i, 1);
        if (t.invuln <= 0 && t.dashT <= 0) {
          events |= hurt(knife.x - knife.vx * 0.05, knife.y - knife.vy * 0.05);
          if (state.over) return events;
        } else if (!knife.nearMissed) {
          knife.nearMissed = true;
          const gained = comboScore(KNIFE.nearMissPoints);
          state.score += gained;
          state.stats.nearMiss += 1;
          floater(t.x, t.y - 36, 'NEAR MISS +' + gained, 'nearmiss');
          if (state.combo.steps >= 3) events |= EVENT_COMBO;
          events |= EVENT_NEARMISS;
        }
        continue;
      }
      if (!demo && !knife.nearMissed && d < KNIFE.nearMissDist && t.dashT > 0) {
        knife.nearMissed = true;
        const gained = comboScore(KNIFE.nearMissPoints);
        state.score += gained;
        state.stats.nearMiss += 1;
        floater(t.x, t.y - 36, 'NEAR MISS +' + gained, 'nearmiss');
        if (state.combo.steps >= 3) events |= EVENT_COMBO;
        events |= EVENT_NEARMISS;
      }
      if (knife.life <= 0 || knife.x < LEFT - 30 || knife.x > RIGHT + 30 || knife.y < TOP - 30 || knife.y > BOTTOM + 30) {
        state.knives.splice(i, 1);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.angle += p.spin * dt;
      if (p.t >= p.life) state.particles.splice(i, 1);
    }
    return events;
  }

  reset();
  return { state, step, reset, loadStage };
}
