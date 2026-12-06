// Keyboard and mouse, read fresh every frame. Keys held give a thrust
// vector; a click on the map sets the autopilot, a click on a drawn button
// presses it. The renderer owns the button rectangles; input only reports
// where the pointer went down and which keys are held.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_SCAN = 'scan';

/** Attach listeners to the canvas and return the live input state. */
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    click: null,
    clickLogical: null,
    pressed: new Set(),
    pointer: { x: FIELD.width / 2, y: FIELD.height / 2 },
  };

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Enter: ACTION_CONFIRM, Space: ACTION_CONFIRM,
    KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
    KeyM: ACTION_MUTE,
    KeyE: ACTION_SCAN,
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  canvas.addEventListener('keydown', (event) => {
    const action = keyMap[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) input.pressed.add(action);
    input.keys.add(action);
  });
  canvas.addEventListener('keyup', (event) => {
    const action = keyMap[event.code];
    if (action !== undefined) input.keys.delete(action);
  });
  canvas.addEventListener('blur', () => {
    input.keys.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    input.click = { x: event.clientX, y: event.clientY };
    input.clickLogical = point;
    input.pointer = point;
  });
  canvas.addEventListener('pointermove', (event) => {
    input.pointer = toLogical(event);
  });
  canvas.setAttribute('tabindex', '0');
  return input;
}

/** The thrust vector from the keys held this frame, or null. */
export function thrustVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x === 0 && y === 0) return null;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

/** True once for each press of `action` since the last frame; consumes it. */
export function consumePress(input, action) {
  if (!input.pressed.has(action)) return false;
  input.pressed.delete(action);
  return true;
}

/** True once for each pointer-down since the last frame; consumes it. */
export function consumeClick(input) {
  if (input.clickLogical === null) return null;
  const point = input.clickLogical;
  input.click = null;
  input.clickLogical = null;
  return point;
}

/** Is a logical point inside a rectangle? */
export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.height;
}
