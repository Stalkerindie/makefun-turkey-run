// Keyboard and mouse, folded into one small state the world can read each step.
// Move with WASD or the arrow keys, or hold the mouse and the turkey runs to the pointer.
// Shift sprints, Space or a click dashes, P pauses, R restarts, M mutes.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const UP = ['KeyW', 'ArrowUp'];
const DOWN = ['KeyS', 'ArrowDown'];

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let dashQueued = false;
  const mouse = { x: 640, y: 360, down: false, clicked: null, seen: false };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.includes(event.code) || RIGHT.includes(event.code) || UP.includes(event.code) || DOWN.includes(event.code) || event.code === 'Space') {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Space') {
      dashQueued = true;
      actions |= ACTION_CONFIRM;
    }
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.seen = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = p;
    dashQueued = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  function any(list) {
    return list.some((code) => held.has(code));
  }

  return {
    mouse,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const click = mouse.clicked;
      mouse.clicked = null;
      return click;
    },
    takeDash() {
      const dash = dashQueued;
      dashQueued = false;
      return dash;
    },
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    // The turkey's steering for this step: keys first, else run toward a held pointer.
    steer(turkey) {
      let x = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0);
      let y = (any(DOWN) ? 1 : 0) - (any(UP) ? 1 : 0);
      if (x === 0 && y === 0 && mouse.down) {
        const dx = mouse.x - turkey.x;
        const dy = mouse.y - turkey.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          x = dx / d;
          y = dy / d;
        }
      }
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },
  };
}
