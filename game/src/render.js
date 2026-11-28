// Everything the player sees, drawn with plain canvas shapes: the autumn farm, the
// kitchen, Wattle the turkey, the farmer and his net, glowing ovens, spinning carving
// knives, and the title, HUD, pause and end screens. No image files anywhere.

import { COMBO, FIELD, FONT, GATE, OVEN, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

export const START_BUTTON = { x: 490, y: 536, w: 300, h: 62 };
export const RESTART_BUTTON = { x: 490, y: 512, w: 300, h: 62 };

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align, weight) {
  ctx.font = (weight || '700') + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  // Fallen leaves scattered once, the same every frame.
  const leaves = [];
  let leafSeed = 1234567;
  function leafRand() {
    leafSeed = (leafSeed * 1103515245 + 12345) % 2147483648;
    return leafSeed / 2147483648;
  }
  for (let i = 0; i < 90; i += 1) {
    leaves.push({ x: leafRand() * 1280, y: 80 + leafRand() * 620, a: leafRand() * 6.28, c: i % 3 });
  }

  function drawGround(state) {
    const stage = state.stageIndex;
    if (stage === 2) {
      ctx.fillStyle = PALETTE.kitchenFloor;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = PALETTE.kitchenTile;
      for (let y = 0; y < 15; y += 1) {
        for (let x = 0; x < 26; x += 1) {
          if ((x + y) % 2 === 0) ctx.fillRect(x * 50, y * 50, 50, 50);
        }
      }
      // A worn rug in the middle of the kitchen floor.
      ctx.fillStyle = PALETTE.rug;
      rounded(ctx, 505, 395, 270, 110, 12);
      ctx.fill();
      ctx.strokeStyle = '#e8d5bd';
      ctx.lineWidth = 3;
      rounded(ctx, 519, 407, 242, 86, 9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(640, 418);
      ctx.lineTo(690, 450);
      ctx.lineTo(640, 482);
      ctx.lineTo(590, 450);
      ctx.closePath();
      ctx.stroke();
      drawKitchenProps(state);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, 720);
      if (stage === 0) {
        grad.addColorStop(0, PALETTE.skyTop);
        grad.addColorStop(1, PALETTE.skyBottom);
      } else {
        grad.addColorStop(0, PALETTE.duskTop);
        grad.addColorStop(1, PALETTE.duskBottom);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = stage === 0 ? PALETTE.ground : '#7a4a3a';
      ctx.fillRect(0, 150, 1280, 570);
      ctx.fillStyle = stage === 0 ? PALETTE.groundDark : '#6b3f31';
      ctx.fillRect(0, 150, 1280, 10);
      drawBarnAndSilo(stage);
      // A dirt path worn across the yard, and corn stalks along the edges.
      ctx.fillStyle = PALETTE.dirtPath;
      ctx.beginPath();
      ctx.ellipse(640, 470, 620, 66, 0, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = stage === 0 ? PALETTE.ground : '#7a4a3a';
      ctx.beginPath();
      ctx.ellipse(640, 470, 620, 44, 0, 0, 6.29);
      ctx.fill();
      drawCornStalks(stage);
      const leafColors = [PALETTE.leafA, PALETTE.leafB, PALETTE.leafC];
      for (const leaf of leaves) {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.a);
        ctx.fillStyle = leafColors[leaf.c];
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 4, 0, 0, 6.29);
        ctx.fill();
        ctx.restore();
      }
    }
    // Arena fence / kitchen wall.
    ctx.strokeStyle = stage === 2 ? '#6b5a44' : PALETTE.fence;
    ctx.lineWidth = 10;
    ctx.strokeRect(FIELD.wall - 6, FIELD.hudH + 12, 1280 - FIELD.wall * 2 + 12, 720 - FIELD.hudH - FIELD.wall - 12);
    if (stage !== 2) {
      ctx.fillStyle = PALETTE.fence;
      for (let x = FIELD.wall; x < 1280 - FIELD.wall; x += 64) {
        ctx.fillRect(x, FIELD.hudH + 4, 8, 24);
        ctx.fillRect(x, 720 - FIELD.wall - 16, 8, 24);
      }
    }
  }

  // The red barn and its silo on the horizon strip above the fence.
  function drawBarnAndSilo(stage) {
    ctx.save();
    ctx.fillStyle = PALETTE.silo;
    ctx.fillRect(1052, 96, 44, 54);
    ctx.beginPath();
    ctx.arc(1074, 96, 22, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(120, 104, 150, 46);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(108, 106);
    ctx.lineTo(195, 76);
    ctx.lineTo(282, 106);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f4ead8';
    ctx.lineWidth = 4;
    ctx.strokeRect(174, 112, 42, 38);
    ctx.beginPath();
    ctx.moveTo(174, 112);
    ctx.lineTo(216, 150);
    ctx.moveTo(216, 112);
    ctx.lineTo(174, 150);
    ctx.stroke();
    if (stage === 1) {
      // Dusk lanterns strung along the fence line.
      for (let x = 90; x < 1220; x += 130) {
        ctx.fillStyle = 'rgba(255,209,102,0.25)';
        ctx.beginPath();
        ctx.arc(x, 168, 20, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = PALETTE.flameHot;
        ctx.beginPath();
        ctx.arc(x, 168, 6, 0, 6.29);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Corn stalks standing along the side fences.
  function drawCornStalks(stage) {
    ctx.save();
    ctx.strokeStyle = PALETTE.stalk;
    ctx.lineWidth = 4;
    for (let i = 0; i < 7; i += 1) {
      const y = 220 + i * 68;
      for (const x of [58, 1222]) {
        ctx.beginPath();
        ctx.moveTo(x, y + 22);
        ctx.lineTo(x, y - 20);
        ctx.stroke();
        ctx.fillStyle = PALETTE.corn;
        ctx.beginPath();
        ctx.ellipse(x + (x < 640 ? 8 : -8), y - 6, 5, 10, 0.4, 0, 6.29);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // The kitchen around the arena: counter with hanging pots, a fridge, and a
  // set table waiting for a dinner that must never happen.
  function drawKitchenProps(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.counter;
    ctx.fillRect(0, 64, 1280, 30);
    ctx.fillStyle = PALETTE.counterTop;
    ctx.fillRect(0, 64, 1280, 8);
    for (let x = 120; x < 1200; x += 170) {
      ctx.strokeStyle = PALETTE.pot;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 94);
      ctx.lineTo(x, 108);
      ctx.stroke();
      ctx.fillStyle = PALETTE.pot;
      ctx.beginPath();
      ctx.arc(x, 120, 13, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#6f7c88';
      ctx.fillRect(x - 13, 106, 26, 5);
    }
    ctx.fillStyle = PALETTE.fridge;
    rounded(ctx, 1178, 150, 66, 120, 8);
    ctx.fill();
    ctx.strokeStyle = '#9fb0ba';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1178, 196);
    ctx.lineTo(1244, 196);
    ctx.stroke();
    text(ctx, 'FRIDGE', 1211, 248, 12, '#5d6d77');
    ctx.fillStyle = '#8a5f2e';
    rounded(ctx, 52, 560, 190, 96, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.plate;
    for (const px of [92, 147, 202]) {
      ctx.beginPath();
      ctx.arc(px, 600, 17, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#cbb894';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, 600, 10, 0, 6.29);
      ctx.stroke();
    }
    text(ctx, 'DINNER TABLE', 147, 640, 12, '#f4ead8');
    ctx.restore();
  }

  function drawPumpkin(pumpkin) {
    ctx.save();
    ctx.translate(pumpkin.x, pumpkin.y);
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 14, 22, 7, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 16, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = PALETTE.pumpkinDark;
    ctx.lineWidth = 2.5;
    for (const off of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.ellipse(off, 0, 7, 15, 0, 0, 6.29);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.stalk;
    ctx.fillRect(-3, -21, 6, 8);
    ctx.restore();
  }

  // In the kitchen the hiding spots are stacked crates, not hay.
  function drawCrate(hay, turkeyHiddenHere) {
    ctx.save();
    ctx.translate(hay.x, hay.y);
    ctx.globalAlpha = turkeyHiddenHere ? 0.75 : 1;
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 30, 38, 9, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.crate;
    rounded(ctx, -34, -26, 68, 56, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.crateDark;
    ctx.lineWidth = 4;
    rounded(ctx, -34, -26, 68, 56, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-34, -26);
    ctx.lineTo(34, 30);
    ctx.moveTo(34, -26);
    ctx.lineTo(-34, 30);
    ctx.stroke();
    ctx.restore();
  }

  function drawShadow(x, y, rx) {
    ctx.save();
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.32, 0, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }

  function drawGate(state) {
    const g = state.gate;
    const open = g.open;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-GATE.width / 2 - 10, -GATE.height / 2, 14, GATE.height + 18);
    ctx.fillRect(GATE.width / 2 - 4, -GATE.height / 2, 14, GATE.height + 18);
    ctx.fillRect(-GATE.width / 2 - 14, -GATE.height / 2 - 12, GATE.width + 28, 14);
    ctx.fillStyle = open ? PALETTE.good : '#8a8f98';
    rounded(ctx, -GATE.width / 2, -GATE.height / 2 + 4, GATE.width, GATE.height - 4, 8);
    ctx.fill();
    text(ctx, 'ESCAPE GATE', 0, -8, 17, '#ffffff');
    if (open) {
      text(ctx, 'OPEN ↑', 0, 13, 17, '#ffffff');
    } else {
      const goal = STAGES[state.stageIndex].distanceGoal;
      text(ctx, Math.floor(state.stageDistance) + ' / ' + goal + ' m', 0, 13, 17, '#ffffff');
    }
    ctx.restore();
  }

  function drawOven(state, oven) {
    const flicker = 0.75 + Math.sin(state.time * 11 + oven.x) * 0.25;
    const venting = oven.ventPhase === 'vent';
    const warning = oven.ventPhase === 'warn';
    ctx.save();
    ctx.translate(oven.x, oven.y);
    drawShadow(0, 40, 46);
    // The heat ring: dashed at rest, pulsing wider while the vent warns, and a
    // solid wide ring for the burst itself, so the danger always reads first.
    if (venting) {
      ctx.strokeStyle = 'rgba(255,110,60,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, OVEN.ventRadius, 0, 6.29);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,140,66,0.10)';
      ctx.beginPath();
      ctx.arc(0, 0, OVEN.ventRadius, 0, 6.29);
      ctx.fill();
    } else {
      ctx.strokeStyle = warning ? 'rgba(255,170,60,0.9)' : 'rgba(229,83,75,0.55)';
      ctx.lineWidth = warning ? 4 : 3;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, warning ? OVEN.heatRadius + Math.sin(state.time * 14) * 5 : OVEN.heatRadius, 0, 6.29);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (warning || venting) text(ctx, venting ? 'VENT!' : '…', 0, -66, 15, venting ? PALETTE.danger : PALETTE.flameHot);
    ctx.fillStyle = PALETTE.ovenBody;
    rounded(ctx, -40, -38, 80, 76, 10);
    ctx.fill();
    ctx.fillStyle = '#33363d';
    ctx.fillRect(-8, -58, 16, 22);
    ctx.fillStyle = PALETTE.ovenDoor;
    rounded(ctx, -28, -18, 56, 42, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.ellipse(0, 12, 17 * flicker, 12 * flicker, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.flameHot;
    ctx.beginPath();
    ctx.ellipse(0, 14, 9 * flicker, 7 * flicker, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#d7dde8';
    ctx.fillRect(-28, -28, 56, 6);
    text(ctx, 'OVEN', 0, 32, 13, '#ffffff');
    ctx.restore();
  }

  function drawHay(hay, turkeyHiddenHere) {
    ctx.save();
    ctx.translate(hay.x, hay.y);
    ctx.globalAlpha = turkeyHiddenHere ? 0.72 : 1;
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 3;
    for (let r = 10; r <= 30; r += 9) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.4, 5.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTree(tree) {
    ctx.save();
    ctx.translate(tree.x, tree.y);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-5, 8, 10, 26);
    const colors = [PALETTE.leafA, PALETTE.leafB, PALETTE.leafC];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * 6.28;
      ctx.fillStyle = colors[i % 3];
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 16, Math.sin(a) * 13 - 8, 19, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.leafB;
    ctx.beginPath();
    ctx.arc(0, -10, 20, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }

  function drawCorn(state, corn) {
    const bob = Math.sin(state.time * 4 + corn.x) * 3;
    ctx.save();
    ctx.translate(corn.x, corn.y + bob);
    ctx.scale(1.25, 1.25);
    ctx.fillStyle = PALETTE.cornLeaf;
    ctx.beginPath();
    ctx.ellipse(-8, 8, 12, 5, -0.7, 0, 6.29);
    ctx.ellipse(8, 8, 12, 5, 0.7, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 16, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#d9a62e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.moveTo(-7, -2);
    ctx.lineTo(7, -2);
    ctx.moveTo(-6, 6);
    ctx.lineTo(6, 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawKnife(knife) {
    // A pale motion trail behind the spinning carving knife.
    ctx.save();
    ctx.strokeStyle = 'rgba(240,246,255,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(knife.x - knife.vx * 0.09, knife.y - knife.vy * 0.09);
    ctx.lineTo(knife.x, knife.y);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(knife.x, knife.y);
    ctx.rotate(knife.spin);
    ctx.scale(2.2, 2.2);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(6, 2);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8d99a6';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-3, 2, 6, 13);
    ctx.restore();
  }

  function drawTurkey(state) {
    const t = state.turkey;
    drawShadow(t.x, t.y + 26, 34);
    if (t.dashT > 0) {
      // Speed lines trailing the dash so the dodge reads in a still frame.
      ctx.save();
      ctx.strokeStyle = 'rgba(255,247,234,0.75)';
      ctx.lineWidth = 4;
      for (const off of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(t.x - t.dashX * 34 - t.dashY * off, t.y - t.dashY * 34 + t.dashX * off);
        ctx.lineTo(t.x - t.dashX * 78 - t.dashY * off, t.y - t.dashY * 78 + t.dashX * off);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(t.x, t.y);
    if (t.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    const bob = t.moving ? Math.sin(t.runPhase) * 2.5 : 0;
    ctx.translate(0, bob);
    ctx.scale(1.7, 1.7);
    ctx.rotate(t.face);
    // Tail fan.
    const tailColors = [PALETTE.tailC, PALETTE.tailA, PALETTE.tailB, PALETTE.tailA, PALETTE.tailC];
    for (let i = 0; i < 5; i += 1) {
      const a = Math.PI + (i - 2) * 0.34;
      ctx.fillStyle = tailColors[i];
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 26, Math.sin(a) * 26, 17, 8, a, 0, 6.29);
      ctx.fill();
    }
    // Feet.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 3;
    const step = t.moving ? Math.sin(t.runPhase) * 7 : 0;
    ctx.beginPath();
    ctx.moveTo(-2, 8);
    ctx.lineTo(-2 + step, 17);
    ctx.moveTo(6, 8);
    ctx.lineTo(6 - step, 17);
    ctx.stroke();
    // Body and head, outlined so the turkey reads at screenshot size.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 18, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = PALETTE.turkeyBelly;
    ctx.beginPath();
    ctx.ellipse(5, 4, 14, 10, 0, 0, 6.29);
    ctx.fill();
    // A flapping wing while running.
    ctx.fillStyle = PALETTE.tailC;
    ctx.beginPath();
    ctx.ellipse(-4, 2 + (t.moving ? Math.sin(t.runPhase * 1.4) * 3 : 0), 12, 6, -0.5, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(22, -6, 10, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(30, -8);
    ctx.lineTo(41, -4);
    ctx.lineTo(30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(27, 3, 4, 7, 0.3, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#22252b';
    ctx.beginPath();
    ctx.arc(25, -9, 2.2, 0, 6.29);
    ctx.fill();
    ctx.restore();
    if (t.hidden) text(ctx, 'hidden', t.x, t.y - 42, 15, PALETTE.good);
    if (t.dashT > 0) {
      ctx.strokeStyle = 'rgba(255,247,234,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 30, 0, 6.29);
      ctx.stroke();
    }
  }

  function drawFarmer(state) {
    const f = state.farmer;
    drawShadow(f.x, f.y + 30, 36);
    ctx.save();
    ctx.translate(f.x, f.y);
    const bob = Math.sin(f.runPhase) * 2;
    ctx.translate(0, bob);
    // Upright with a horizontal flip toward his run direction: a person with a
    // hat and a net reads at a glance, a rotated oval does not.
    ctx.scale(Math.cos(f.face) < 0 ? -1.75 : 1.75, 1.75);
    // Legs and body.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 7;
    const step = Math.sin(f.runPhase) * 8;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-6 + step, 20);
    ctx.moveTo(0, 6);
    ctx.lineTo(6 - step, 20);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 16, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerPants;
    ctx.fillRect(-13, 4, 26, 10);
    // Head, hat and a determined face.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(14, -8, 10, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#22252b';
    ctx.beginPath();
    ctx.arc(19, -10, 1.8, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15, -3);
    ctx.lineTo(23, -3);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(14, -13, 15, 5, 0, 0, 6.29);
    ctx.fill();
    ctx.fillRect(6, -22, 16, 9);
    // Net out front, big enough to read as a net at a glance.
    ctx.strokeStyle = '#8a5a30';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.lineTo(36, 10);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,247,234,0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(50, 12, 17, 0, 6.29);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(36, 2);
    ctx.lineTo(64, 22);
    ctx.moveTo(64, 2);
    ctx.lineTo(36, 22);
    ctx.moveTo(50, -5);
    ctx.lineTo(50, 29);
    ctx.stroke();
    // During the windup the carving knife is raised and glinting.
    if (f.windup) {
      ctx.save();
      ctx.translate(6, -16);
      ctx.rotate(-0.7 + Math.sin(state.time * 30) * 0.08);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(5, 2);
      ctx.lineTo(-5, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-2.5, 2, 5, 11);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2, -30, 2.6, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
    if (f.stunT > 0) text(ctx, '★ ★', f.x, f.y - 44, 20, PALETTE.gold);
    else if (f.sees) text(ctx, '!', f.x, f.y - 46, 30, PALETTE.danger);
    else if (f.mode === 'search') text(ctx, '?', f.x, f.y - 46, 26, PALETTE.text);
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = 1 - p.t / p.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.kind === 'feather') {
        ctx.fillStyle = PALETTE.tailB;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4, 0, 0, 6.29);
        ctx.fill();
      } else if (p.kind === 'steam') {
        ctx.fillStyle = PALETTE.steam;
        ctx.beginPath();
        ctx.arc(0, 0, 7 + p.t * 14, 0, 6.29);
        ctx.fill();
      } else {
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(-3, -3, 6, 6);
      }
      ctx.restore();
    }
  }

  // Rising score tags: every reward and every hit announces itself in place.
  function drawFloaters(state) {
    for (const fl of state.floaters) {
      const alpha = Math.max(0, 1 - fl.t / fl.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      const color = fl.kind === 'hurt' ? PALETTE.danger : fl.kind === 'nearmiss' ? '#ffffff' : PALETTE.gold;
      text(ctx, fl.text, fl.x, fl.y, fl.kind === 'nearmiss' ? 22 : 20, color);
      ctx.restore();
    }
  }

  // A red edge glow while the farmer has eyes on the turkey; a soft green
  // ring while hidden, so danger and safety read without reading the HUD.
  function drawDangerVignette(state) {
    if (state.farmer.sees) {
      const pulse = 0.16 + Math.sin(state.time * 6) * 0.05;
      const grad = ctx.createRadialGradient(640, 360, 330, 640, 360, 760);
      grad.addColorStop(0, 'rgba(229,83,75,0)');
      grad.addColorStop(1, 'rgba(229,83,75,' + pulse.toFixed(3) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);
    }
    if (state.turkey.hidden) {
      ctx.save();
      ctx.strokeStyle = 'rgba(127,176,105,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.turkey.x, state.turkey.y, 46, 0, 6.29);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHud(state, best, muted, screen) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, 1280, FIELD.hudH);
    text(ctx, 'SCORE ' + Math.floor(state.score), 150, 26, 26, PALETTE.text, 'center');
    if (state.combo.steps >= 2) {
      text(ctx, 'COMBO x' + state.combo.steps + '  +' + (state.combo.steps - 1) * COMBO.stepBonus, 150, 52, 15, PALETTE.gold);
    }
    const goal = STAGES[state.stageIndex].distanceGoal;
    text(ctx, 'DISTANCE ' + Math.floor(state.stageDistance) + ' / ' + goal + ' m', 430, 24, 24, PALETTE.text);
    // Gate progress bar under the distance readout.
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rounded(ctx, 330, 42, 200, 9, 5);
    ctx.fill();
    ctx.fillStyle = state.gate.open ? PALETTE.good : PALETTE.gold;
    rounded(ctx, 330, 42, 200 * Math.min(1, state.stageDistance / goal), 9, 5);
    ctx.fill();
    text(ctx, STAGES[state.stageIndex].name, 720, 32, 22, PALETTE.gold);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const x = 920 + i * 38;
      ctx.fillStyle = i < state.lives ? PALETTE.danger : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x - 6, 28, 7, 0, 6.29);
      ctx.arc(x + 6, 28, 7, 0, 6.29);
      ctx.moveTo(x - 12, 31);
      ctx.lineTo(x, 45);
      ctx.lineTo(x + 12, 31);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, 'LIVES', 920, 54, 12, PALETTE.muted);
    // Stamina bar.
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rounded(ctx, 1060, 20, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = state.turkey.stamina > 26 ? PALETTE.good : PALETTE.danger;
    rounded(ctx, 1060, 20, 150 * (state.turkey.stamina / TURKEY.staminaMax), 14, 7);
    ctx.fill();
    text(ctx, 'STAMINA', 1135, 48, 12, PALETTE.muted);
    if (state.farmer.sees) text(ctx, 'SPOTTED!', 1135, 12, 13, PALETTE.danger);
    else if (state.turkey.hidden) text(ctx, 'HIDDEN', 1135, 12, 13, PALETTE.good);
    if (muted) text(ctx, 'MUTED (M)', 60, 54, 12, PALETTE.muted);
    if (best > 0 && state.combo.steps < 2) text(ctx, 'BEST ' + best, 150, 52, 12, PALETTE.muted);
    if (screen === SCREEN_PLAY && state.message.t > 0 && state.message.text) {
      ctx.fillStyle = 'rgba(43,30,20,0.82)';
      const w = Math.min(920, 24 + state.message.text.length * 11);
      rounded(ctx, 640 - w / 2, 160, w, 40, 10);
      ctx.fill();
      text(ctx, state.message.text, 640, 180, 21, PALETTE.text);
    }
  }

  function drawButton(button, label) {
    ctx.fillStyle = PALETTE.good;
    rounded(ctx, button.x, button.y, button.w, button.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    rounded(ctx, button.x, button.y, button.w, button.h, 14);
    ctx.stroke();
    text(ctx, label, button.x + button.w / 2, button.y + button.h / 2, 28, '#ffffff');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(43,30,20,0.45)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = PALETTE.panelLight;
    rounded(ctx, 320, 84, 640, 552, 24);
    ctx.fill();
    text(ctx, 'GOBBLE DASH', 640, 154, 62, PALETTE.ink);
    text(ctx, 'The Great Thanksgiving Escape', 640, 202, 26, '#b23a48');
    text(ctx, 'You are Wattle the turkey. The farmer wants', 640, 248, 20, PALETTE.ink, 'center', '600');
    text(ctx, 'you for dinner — outrun his net, dodge the', 640, 276, 20, PALETTE.ink, 'center', '600');
    text(ctx, 'carving knives, mind the venting ovens!', 640, 304, 20, PALETTE.ink, 'center', '600');
    text(ctx, 'Run the distance, then take the escape gate.', 640, 336, 19, PALETTE.ink, 'center', '600');
    text(ctx, 'Move: WASD / arrows / mouse   Sprint: Shift', 640, 384, 19, PALETTE.ink, 'center', '600');
    text(ctx, 'Dash: Space / click   Pause: P   Restart: R', 640, 412, 19, PALETTE.ink, 'center', '600');
    text(ctx, 'Corn + combo pays more · Near-miss dash +15', 640, 448, 18, '#6b4a2a', 'center', '600');
    text(ctx, 'Watch the knife windup and the oven steam!', 640, 474, 18, '#6b4a2a', 'center', '600');
    if (best > 0) text(ctx, 'Best score: ' + best, 640, 502, 19, '#6b4a2a');
    drawButton(START_BUTTON, '▶  START ESCAPE');
    text(ctx, 'Farmyard → Barnyard Dusk → The Kitchen', 640, 622, 16, '#6b4a2a', 'center', '600');
  }

  function drawEnd(state, best) {
    const escaped = state.over === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(43,80,40,0.55)' : 'rgba(60,25,20,0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = PALETTE.panelLight;
    rounded(ctx, 290, 110, 700, 500, 24);
    ctx.fill();
    text(ctx, escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 196, 66, escaped ? '#3f7a34' : '#b23a48');
    text(
      ctx,
      escaped ? 'Wattle is free — Thanksgiving is safe this year.' : 'The farmer got his dinner. The oven wins… this time.',
      640,
      252,
      22,
      PALETTE.ink,
      'center',
      '600',
    );
    text(ctx, 'Score: ' + Math.floor(state.score), 640, 306, 32, PALETTE.ink);
    text(ctx, 'Distance run: ' + Math.floor(state.distance) + ' m', 640, 348, 24, PALETTE.ink, 'center', '600');
    text(ctx, 'Stage reached: ' + STAGES[state.stageIndex].name, 640, 382, 22, PALETTE.ink, 'center', '600');
    text(ctx, 'Corn grabbed: ' + state.stats.corn + '    Knife near-misses: ' + state.stats.nearMiss, 640, 416, 21, PALETTE.ink, 'center', '600');
    text(ctx, 'Lives left: ' + Math.max(0, state.lives) + '    Best: ' + best, 640, 450, 22, PALETTE.ink, 'center', '600');
    drawButton(RESTART_BUTTON, '↻  RUN AGAIN');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(43,30,20,0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = PALETTE.panelLight;
    rounded(ctx, 440, 250, 400, 200, 20);
    ctx.fill();
    text(ctx, 'PAUSED', 640, 322, 44, PALETTE.ink);
    text(ctx, 'Press P or click to keep running', 640, 380, 20, PALETTE.ink, 'center', '600');
  }

  function draw(state, screen, best, muted) {
    drawGround(state);
    drawGate(state);
    for (const pumpkin of state.pumpkins) drawPumpkin(pumpkin);
    for (const tree of state.trees) drawTree(tree);
    for (const oven of state.ovens) drawOven(state, oven);
    for (const corn of state.corns) drawCorn(state, corn);
    drawFarmer(state);
    drawTurkey(state);
    for (const hay of state.hay) {
      const hidesTurkey = state.turkey.hidden && Math.hypot(hay.x - state.turkey.x, hay.y - state.turkey.y) < 52;
      if (state.stageIndex === 2) drawCrate(hay, hidesTurkey);
      else drawHay(hay, hidesTurkey);
    }
    for (const knife of state.knives) drawKnife(knife);
    drawParticles(state);
    drawFloaters(state);
    if (screen === SCREEN_PLAY) drawDangerVignette(state);
    drawHud(state, best, muted, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawEnd(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
