// Keyboard and pointer input. Held keys steer the gardener; one-shot presses
// (use tool, sleep, mute, pick a tool) are queued as actions and taken once by
// the loop, so a press between two frames is never lost or counted twice.

export const ACTION_USE = 1;
export const ACTION_SLEEP = 2;
export const ACTION_MUTE = 4;
export const ACTION_CLOSE = 8;
export const ACTION_CONFIRM = 16;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let toolPick = 0;
  const clicks = [];
  let hover = { x: 0, y: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (event.code === 'Space') {
      if (!event.repeat) actions |= ACTION_USE;
    } else if (event.code === 'KeyS') {
      if (!event.repeat) actions |= ACTION_SLEEP;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_CLOSE;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'Digit1') toolPick = 1;
    else if (event.code === 'Digit2') toolPick = 2;
    else if (event.code === 'Digit3') toolPick = 3;
    else if (event.code === 'Digit4') toolPick = 4;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toLogical(event);
  });

  return {
    /** Gardener steering: { dx, dy } each -1, 0 or 1. */
    direction() {
      return { dx: (right ? 1 : 0) - (left ? 1 : 0), dy: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Tool number 1-4 picked since the last call, or 0. */
    takeToolPick() {
      const picked = toolPick;
      toolPick = 0;
      return picked;
    },
    /** Clicks since the last call, in logical 1280x720 coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** Last pointer position, in logical coordinates. */
    hover() {
      return hover;
    },
  };
}
