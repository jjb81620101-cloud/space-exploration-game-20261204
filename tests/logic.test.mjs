import test from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/src/random.js';
import { createWorld, EVENT_DISCOVERY, EVENT_SCAN } from '../game/src/world.js';
import { STEP } from '../game/src/config.js';
import { stageShot } from '../game/src/shots.js';

function freshWorld(seed = 7) {
  return createWorld(createRandom(seed));
}

test('map has sites, home and resources', () => {
  const world = freshWorld();
  assert.equal(world.state.sites.length, 14);
  assert.equal(world.state.fuel, 100);
  assert.equal(world.state.charted, 0);
  assert.ok(world.state.log.length > 0);
});

test('thrust moves the ship and burns fuel', () => {
  const world = freshWorld();
  const x0 = world.state.ship.x;
  for (let i = 0; i < 60; i += 1) world.step(STEP, { tx: 1, ty: 0, brake: false, scan: false, waypoint: null });
  assert.ok(world.state.ship.x > x0 + 20);
  assert.ok(world.state.fuel < 100);
});

test('scan reveals nearby sites', () => {
  const world = freshWorld();
  const site = world.state.sites.find((s) => !s.revealed);
  world.state.ship.x = site.x - 120;
  world.state.ship.y = site.y;
  const events = world.step(STEP, { tx: 0, ty: 0, brake: true, scan: true, waypoint: null });
  assert.ok(events & EVENT_SCAN);
  assert.equal(site.revealed, true);
});

test('slow docking charts a discovery and logs it', () => {
  const world = freshWorld();
  const site = world.state.sites.find((s) => s.kind === 'planet');
  world.state.ship.x = site.x;
  world.state.ship.y = site.y;
  world.state.ship.vx = 0;
  world.state.ship.vy = 0;
  const events = world.step(STEP, { tx: 0, ty: 0, brake: true, scan: false, waypoint: null });
  assert.ok(events & EVENT_DISCOVERY);
  assert.equal(world.state.charted, 1);
  assert.ok(world.state.data > 0);
  assert.ok(world.state.log.some((line) => line.includes(site.name)));
});

test('autopilot play scene charts discoveries', () => {
  const world = freshWorld(1);
  stageShot('play', world);
  assert.ok(world.state.charted >= 1, `charted=${world.state.charted}`);
});

test('autopilot end scene finishes the survey', () => {
  const world = freshWorld(1);
  stageShot('end', world);
  assert.equal(world.state.over, true);
});
