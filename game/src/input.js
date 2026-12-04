// input.js — keyboard + mouse input: thrust keys, waypoint clicks, scan,
// mute, restart. Keeps a plain key-state map the main loop reads each tick.
export function createInput(canvas) {
  const input = {
    keys: {},
    waypoint: null, // {x, y} in world coordinates, or null
    clicked: null,
    scanRequested: false,
    muteRequested: false,
    restartRequested: false,
    startRequested: false,
    mouse: { x: 0, y: 0 },
  };
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    input.keys[e.key.toLowerCase()] = true;
    if (e.key === "e" || e.key === "E") input.scanRequested = true;
    if (e.key === "m" || e.key === "M") input.muteRequested = true;
    if (e.key === "r" || e.key === "R") input.restartRequested = true;
    if (e.key === "Enter") input.startRequested = true;
  });
  window.addEventListener("keyup", (e) => { input.keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
    input.clicked = { sx: input.mouse.x, sy: input.mouse.y };
  });
  return input;
}

export function thrustDirection(input) {
  let dx = 0, dy = 0;
  if (input.keys["w"] || input.keys["arrowup"]) dy -= 1;
  if (input.keys["s"] || input.keys["arrowdown"]) dy += 1;
  return { dx, dy };
}

export function wantsBrake(input) {
  return !!input.keys[" "];
}
