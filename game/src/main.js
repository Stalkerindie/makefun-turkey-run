// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. Screens: title, play,
// paused and the end screen (caught or escaped), each with a working restart.
//
// ?seed=N fixes the farm layout. ?shot=title|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop and sets window.__shotReady.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld,
  EVENT_CAUGHT,
  EVENT_COMBO,
  EVENT_DASH,
  EVENT_ESCAPED,
  EVENT_HIT,
  EVENT_NEARMISS,
  EVENT_PICKUP,
  EVENT_SPOTTED,
  EVENT_STAGE,
  EVENT_VENT,
} from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, RESTART_BUTTON, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, START_BUTTON } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function inside(point, button) {
  return point && point.x >= button.x && point.x <= button.x + button.w && point.y >= button.y && point.y <= button.y + button.h;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce('Playing. Run the distance, then take the escape gate.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (world.state.over === 'escaped') audio.escaped();
    else audio.caught();
    announce((world.state.over === 'escaped' ? 'Escaped! ' : 'Caught! ') + 'Score ' + score + '. Best ' + best + '.');
  }

  function playEvents(events) {
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_DASH) audio.dash();
    if (events & EVENT_SPOTTED) audio.spotted();
    if (events & EVENT_NEARMISS) audio.nearMiss();
    if (events & EVENT_VENT) audio.vent();
    if (events & EVENT_COMBO) audio.combo();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_STAGE) audio.stageClear();
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) muted = audio.toggleMute();
    if (screen === SCREEN_TITLE) {
      if (inside(click, START_BUTTON) || actions & ACTION_CONFIRM) startGame();
    } else if (screen === SCREEN_OVER) {
      if (inside(click, RESTART_BUTTON) || actions & (ACTION_CONFIRM | ACTION_RESTART)) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (actions & ACTION_RESTART) startGame();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM) || click) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_TITLE) {
          world.step(STEP, { x: 0, y: 0 }, false, false, true);
        } else {
          const events = world.step(STEP, input.steer(world.state.turkey), input.takeDash(), input.sprinting(), false);
          playEvents(events);
          if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) endGame();
          else if (events & EVENT_HIT) announce(world.state.lives === 1 ? 'Hit. 1 life left.' : 'Hit. ' + world.state.lives + ' lives left.');
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      input.takeDash();
    }
    renderer.draw(world.state, screen, best, muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click Start to escape Thanksgiving dinner.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
