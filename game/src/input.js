// Keyboard and mouse input: WASD/arrows thrust, Shift brakes, Space scans,
// P pauses. Holding the mouse thrusts toward the pointer; a click also drops
// a waypoint marker the renderer draws.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas, toLogical) {
  const held = new Set();
  let actions = 0;
  let pointer = null;
  let pointerDown = false;
  let waypoint = null;

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
      if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    }
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); pointerDown = false; });

  canvas.addEventListener('pointermove', (event) => { pointer = toLogical(event); });
  canvas.addEventListener('pointerdown', (event) => {
    pointer = toLogical(event);
    pointerDown = true;
    waypoint = pointer;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { pointerDown = false; });

  return {
    read(ship) {
      let tx = 0;
      let ty = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) tx -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) tx += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) ty -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) ty += 1;
      if (pointerDown && pointer) {
        const dx = pointer.x - ship.x;
        const dy = pointer.y - ship.y;
        const d = Math.hypot(dx, dy);
        if (d > 12) { tx = dx / d; ty = dy / d; }
      }
      const takenWaypoint = waypoint;
      waypoint = null;
      return {
        tx,
        ty,
        brake: held.has('ShiftLeft') || held.has('ShiftRight'),
        scan: held.has('Space'),
        waypoint: takenWaypoint,
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
