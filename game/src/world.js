// Starlane Cartographer rules: a survey ship with thrust and drift, a star map
// of planets and sites, fuel and hull to manage, scans that reveal what is
// near, and a discovery log. No drawing and no browser APIs live here.
import { FIELD, RUN, SHIP, SITE_KINDS } from './config.js';
import { pick, range } from './random.js';

export const EVENT_DISCOVERY = 1;
export const EVENT_REFUEL = 2;
export const EVENT_HAZARD = 4;
export const EVENT_SCAN = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSE = 32;

const NAMES = [
  'Vesperine', 'Ondara', 'Kitefall', 'Marisol', 'Tessell', 'Auriga Minor',
  'Brine', 'Caldera', 'Ionmere', 'Sable', 'Orison', 'Fenwick', 'Lumen',
  'Halcyon', 'Rook', 'Meridian', 'Cinder', 'Alder', 'Noctua', 'Pell',
];

const FINDS = {
  planet: ['breathable valleys', 'ringed oceans', 'crystal deserts', 'twin moons', 'aurora storms'],
  anomaly: ['a singing void', 'folded starlight', 'a slow time eddy', 'echoes of a lost fleet'],
  derelict: ['a silent freighter', 'a chart vault', 'a cold engine core', 'a beacon still blinking'],
  depot: ['a stocked fuel cache', 'a repair buoy', 'a solar tender'],
};

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function createWorld(random) {
  const home = { x: 120, y: 360, radius: 26, name: 'Home Beacon' };
  const ship = { x: home.x + 46, y: home.y, vx: 0, vy: 0, angle: 0, thrusting: false };
  const state = {
    ship,
    home,
    sites: [],
    stars: [],
    hazards: [],
    fuel: RUN.fuel,
    hull: RUN.hull,
    data: 0,
    charted: 0,
    goal: RUN.goal,
    timeLeft: RUN.seconds,
    elapsed: 0,
    scanCooldown: 0,
    scanPulse: 0,
    scanX: ship.x,
    scanY: ship.y,
    waypoint: null,
    log: [],
    over: false,
    won: false,
    message: 'Chart 8 discoveries, then return to the Home Beacon.',
  };

  function addLog(text) {
    state.log.unshift(text);
    if (state.log.length > 7) state.log.length = 7;
  }

  function buildMap() {
    state.sites.length = 0;
    state.stars.length = 0;
    state.hazards.length = 0;
    for (let i = 0; i < 170; i += 1) {
      state.stars.push({ x: random() * FIELD.mapWidth, y: random() * FIELD.height, r: range(random, 0.6, 2.1), tw: random() * 6.28 });
    }
    const kinds = ['planet', 'planet', 'planet', 'planet', 'anomaly', 'anomaly', 'derelict', 'derelict', 'planet', 'anomaly', 'derelict', 'planet', 'depot', 'depot'];
    for (let i = 0; i < kinds.length; i += 1) {
      let x = 0;
      let y = 0;
      let ok = false;
      for (let tries = 0; tries < 80 && !ok; tries += 1) {
        x = range(random, 210, FIELD.mapWidth - 60);
        y = range(random, 70, FIELD.height - 70);
        ok = state.sites.every((s) => Math.hypot(s.x - x, s.y - y) > 105) && Math.hypot(home.x - x, home.y - y) > 150;
      }
      const kind = kinds[i];
      state.sites.push({
        id: i,
        kind,
        name: NAMES[i % NAMES.length],
        x,
        y,
        radius: kind === 'planet' ? range(random, 17, 27) : range(random, 11, 17),
        hue: Math.floor(range(random, 0, 360)),
        ring: kind === 'planet' && random() > 0.55,
        charted: false,
        revealed: kind === 'depot',
        find: pick(random, FINDS[kind]),
      });
    }
    for (let i = 0; i < 4; i += 1) {
      state.hazards.push({ x: range(random, 260, FIELD.mapWidth - 80), y: range(random, 90, FIELD.height - 90), radius: range(random, 46, 78), pull: range(random, 18, 34) });
    }
  }

  function reset() {
    buildMap();
    ship.x = home.x + 46;
    ship.y = home.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.thrusting = false;
    state.fuel = RUN.fuel;
    state.hull = RUN.hull;
    state.data = 0;
    state.charted = 0;
    state.timeLeft = RUN.seconds;
    state.elapsed = 0;
    state.scanCooldown = 0;
    state.scanPulse = 0;
    state.waypoint = null;
    state.log.length = 0;
    state.over = false;
    state.won = false;
    state.message = 'Chart 8 discoveries, then return to the Home Beacon.';
    addLog('Survey begun at Home Beacon.');
    revealNear(ship.x, ship.y, 150);
  }

  function revealNear(x, y, radius) {
    let found = 0;
    for (const site of state.sites) {
      if (!site.revealed && Math.hypot(site.x - x, site.y - y) <= radius) {
        site.revealed = true;
        found += 1;
      }
    }
    return found;
  }

  function scan() {
    if (state.scanCooldown > 0 || state.over) return 0;
    state.scanCooldown = RUN.scanCooldown;
    state.scanPulse = 1;
    state.scanX = ship.x;
    state.scanY = ship.y;
    const found = revealNear(ship.x, ship.y, RUN.scanRadius);
    state.message = found > 0 ? `Scan answered: ${found} site${found === 1 ? '' : 's'} revealed.` : 'Scan answered: nothing new in range.';
    if (found > 0) addLog(`Scan revealed ${found} nearby site${found === 1 ? '' : 's'}.`);
    return EVENT_SCAN;
  }

  function collect(site) {
    site.charted = true;
    site.revealed = true;
    state.charted += 1;
    const info = SITE_KINDS[site.kind];
    state.data += info.data;
    let events = EVENT_DISCOVERY;
    if (site.kind === 'depot') {
      state.fuel = RUN.fuel;
      state.hull = Math.min(RUN.hull, state.hull + 18);
      events |= EVENT_REFUEL;
      state.message = `${site.name}: fuel restored, hull patched.`;
      addLog(`${site.name} — ${site.find}; fuel restored.`);
    } else if (site.kind === 'anomaly') {
      state.hull = Math.max(1, state.hull - 7);
      state.message = `${site.name}: ${site.find}. Hull stressed by the anomaly.`;
      addLog(`${site.name} — ${site.find} (+${info.data} data).`);
    } else if (site.kind === 'derelict') {
      state.fuel = Math.min(RUN.fuel, state.fuel + 16);
      state.message = `${site.name}: ${site.find}. Salvaged fuel cells.`;
      addLog(`${site.name} — ${site.find} (+${info.data} data).`);
    } else {
      state.message = `${site.name}: ${site.find}.`;
      addLog(`${site.name} — ${site.find} (+${info.data} data).`);
    }
    if (state.charted >= state.goal) state.message = 'Chart complete. Return to the Home Beacon.';
    return events;
  }

  function finish(won, message) {
    state.over = true;
    state.won = won;
    state.message = message;
    addLog(message);
    return won ? EVENT_WIN : EVENT_LOSE;
  }

  function step(dt, input) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - dt);
    if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt * 0.8);
    if (input.scan) events |= scan();
    if (input.waypoint) state.waypoint = input.waypoint;

    let tx = input.tx || 0;
    let ty = input.ty || 0;
    const mag = Math.hypot(tx, ty);
    if (mag > 1) { tx /= mag; ty /= mag; }
    ship.thrusting = mag > 0.05 && state.fuel > 0;
    if (ship.thrusting) {
      ship.vx += tx * SHIP.thrust * dt;
      ship.vy += ty * SHIP.thrust * dt;
      ship.angle = Math.atan2(ty, tx);
      state.fuel = Math.max(0, state.fuel - SHIP.fuelPerSecond * dt * Math.min(1, mag));
    }
    const drag = input.brake ? SHIP.brakeDrag : SHIP.drag;
    const keep = Math.max(0, 1 - drag * dt);
    ship.vx *= keep;
    ship.vy *= keep;

    for (const hazard of state.hazards) {
      const d = distance(ship, hazard);
      if (d < hazard.radius + 30 && d > 1) {
        ship.vx += ((hazard.x - ship.x) / d) * hazard.pull * dt;
        ship.vy += ((hazard.y - ship.y) / d) * hazard.pull * dt;
        if (d < hazard.radius) {
          state.hull = Math.max(0, state.hull - 9 * dt);
          events |= EVENT_HAZARD;
        }
      }
    }

    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 18) { ship.x = 18; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.mapWidth - 18) { ship.x = FIELD.mapWidth - 18; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 18) { ship.y = 18; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - 18) { ship.y = FIELD.height - 18; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (speed > 4 && !ship.thrusting) ship.angle = Math.atan2(ship.vy, ship.vx);

    revealNear(ship.x, ship.y, 92);
    const slow = Math.hypot(ship.vx, ship.vy) < SHIP.dockSpeed;
    if (slow) {
      for (const site of state.sites) {
        if (!site.charted && distance(ship, site) < site.radius + 22) {
          events |= collect(site);
          break;
        }
      }
    }
    if (state.charted >= state.goal && distance(ship, home) < home.radius + 24 && slow) {
      events |= finish(true, 'Survey complete. The starlane is charted.');
      return events;
    }
    if (state.hull <= 0) events |= finish(false, 'Hull failure. The survey ship went dark.');
    else if (state.timeLeft <= 0) events |= finish(false, 'The survey window closed.');
    else if (state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6) events |= finish(false, 'Out of fuel, drifting between stars.');
    return events;
  }

  reset();
  return { state, reset, step, scan };
}
