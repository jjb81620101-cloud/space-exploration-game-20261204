// Screenshot scenes (?shot=start|play|discovery|end). Each scene flies the
// real rules with a simple autopilot, so the frame is what a real survey
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function nearestTarget(state) {
  const ship = state.ship;
  if (state.charted >= state.goal) return state.home;
  let best = null;
  let bestDist = Infinity;
  for (const site of state.sites) {
    if (site.charted) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < bestDist) { bestDist = d; best = site; }
  }
  if (state.fuel < 30) {
    const depot = state.sites.find((s) => s.kind === 'depot' && !s.charted);
    if (depot) return depot;
  }
  return best || state.home;
}

function autopilot(state) {
  const ship = state.ship;
  const target = nearestTarget(state);
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.hypot(ship.vx, ship.vy);
  const desired = Math.min(170, Math.max(28, dist * 0.9));
  let tx = 0;
  let ty = 0;
  let brake = false;
  if (speed < desired || dist > 120) {
    tx = dx / dist;
    ty = dy / dist;
  }
  if (dist < 70 && speed > 55) brake = true;
  return { tx, ty, brake, scan: state.scanCooldown === 0, waypoint: null };
}

function fly(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilot(world.state));
    if (world.state.over) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    fly(world, 26);
    return { screen: SCREEN_PLAY, best: world.state.data };
  }
  if (name === 'discovery') {
    fly(world, 55);
    world.step(STEP, { tx: 0, ty: 0, brake: true, scan: true, waypoint: null });
    fly(world, 2);
    return { screen: SCREEN_PLAY, best: world.state.data };
  }
  if (name === 'end') {
    fly(world, 235);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.data };
  }
  fly(world, 3);
  return { screen: SCREEN_TITLE, best: 0 };
}
