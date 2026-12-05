// SLINGSHOT THE VEIL — input.js
// Keyboard + mouse + autopilot waypoints. WASD/arrows thrust, SPACE brakes,
// E fires the scan ping, click sets an autopilot waypoint the ship steers
// toward on its own. Any key or click also counts as the gesture that
// enables synthesized audio.

export function newInput() {
  return {
    keys: new Set(),
    waypoint: null,
    clicked: false,
    clickX: 0,
    clickY: 0,
    scanPressed: false,
    anyGesture: false,
  };
}

export function attachInput(input, canvas, toWorld) {
  const keymap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
    KeyR: 'restart',
  };
  window.addEventListener('keydown', (e) => {
    input.anyGesture = true;
    if (e.code === 'KeyE' && !e.repeat) input.scanPressed = true;
    const action = keymap[e.code];
    if (action) {
      input.keys.add(action);
      e.preventDefault();
    }
    if (e.code === 'Enter') input.enterPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const action = keymap[e.code];
    if (action) input.keys.delete(action);
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.anyGesture = true;
    const rect = canvas.getBoundingClientRect();
    const world = toWorld(e.clientX - rect.left, e.clientY - rect.top);
    input.waypoint = { x: world.x, y: world.y };
    input.clicked = true;
    input.clickX = world.x;
    input.clickY = world.y;
  });
  window.addEventListener('blur', () => input.keys.clear());
}

export function thrustVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    const len = Math.hypot(x, y);
    x /= len;
    y /= len;
  }
  return { x, y, active: x !== 0 || y !== 0 };
}

export function consumeScan(input) {
  const pressed = input.scanPressed;
  input.scanPressed = false;
  return pressed;
}

export function consumeEnter(input) {
  const pressed = input.enterPressed;
  input.enterPressed = false;
  return pressed;
}
