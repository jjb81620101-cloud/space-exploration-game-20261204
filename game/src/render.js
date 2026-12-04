// Drawing only: the star map, ship, planets and sites, HUD resources, and the
// discovery log. The 1280x720 field is scaled to fit the window.
import { FIELD, FONT, PALETTE, RUN, SITE_KINDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function text(value, x, y, size, color, align = 'left', weight = '') {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(value, x, y);
  }

  function bar(x, y, w, label, value, max, color) {
    text(label, x, y - 2, 15, PALETTE.muted);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 52, y, w, 12);
    ctx.fillStyle = color;
    ctx.fillRect(x + 52, y, w * Math.max(0, Math.min(1, value / max)), 12);
    text(String(Math.ceil(value)), x + 58 + w, y - 2, 15, PALETTE.text);
  }

  function drawShip(ship, time) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 14 + Math.sin(time * 40) * 4;
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flicker, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-11, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#59b7ff';
    ctx.beginPath();
    ctx.arc(4, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSite(site, time) {
    const info = SITE_KINDS[site.kind];
    if (!site.revealed) {
      ctx.fillStyle = 'rgba(180,210,255,0.55)';
      ctx.beginPath();
      ctx.arc(site.x, site.y, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (site.kind === 'planet') {
      const grad = ctx.createRadialGradient(site.x - site.radius * 0.4, site.y - site.radius * 0.4, 2, site.x, site.y, site.radius);
      grad.addColorStop(0, `hsl(${site.hue} 85% 78%)`);
      grad.addColorStop(1, `hsl(${site.hue} 70% 34%)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
      ctx.fill();
      if (site.ring) {
        ctx.strokeStyle = 'rgba(255,230,170,0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(site.x, site.y, site.radius * 1.7, site.radius * 0.45, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (site.kind === 'anomaly') {
      ctx.strokeStyle = info.color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(site.x, site.y, site.radius - i * 4 + Math.sin(time * 2 + i) * 1.5, time * 0.7 + i, time * 0.7 + i + 4.2);
        ctx.stroke();
      }
    } else if (site.kind === 'derelict') {
      ctx.fillStyle = info.color;
      ctx.save();
      ctx.translate(site.x, site.y);
      ctx.rotate(0.6);
      ctx.fillRect(-site.radius, -5, site.radius * 2, 10);
      ctx.fillRect(-4, -site.radius, 8, site.radius * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = info.color;
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = info.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.radius + 4 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (site.charted) {
      ctx.strokeStyle = PALETTE.good;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    text(site.name, site.x, site.y + site.radius + 8, 13, site.charted ? PALETTE.good : PALETTE.text, 'center');
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const time = state.elapsed;

    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.mapWidth, FIELD.height);
    for (const star of state.stars) {
      ctx.fillStyle = `rgba(230,242,255,${0.45 + 0.35 * Math.sin(time * 2 + star.tw)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,140,220,0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= FIELD.mapWidth; x += 92) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.height); ctx.stroke(); }
    for (let y = 0; y <= FIELD.height; y += 92) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.mapWidth, y); ctx.stroke(); }

    for (const hazard of state.hazards) {
      const grad = ctx.createRadialGradient(hazard.x, hazard.y, 4, hazard.x, hazard.y, hazard.radius);
      grad.addColorStop(0, 'rgba(255,90,90,0.28)');
      grad.addColorStop(1, 'rgba(255,90,90,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.waypoint) {
      ctx.strokeStyle = 'rgba(255,209,102,0.7)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(state.ship.x, state.ship.y);
      ctx.lineTo(state.waypoint.x, state.waypoint.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.scanPulse > 0) {
      ctx.strokeStyle = `rgba(125,215,255,${state.scanPulse * 0.8})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.scanX, state.scanY, RUN.scanRadius * (1 - state.scanPulse) + 20, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = PALETTE.home;
    ctx.beginPath();
    ctx.arc(state.home.x, state.home.y, 10 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.home;
    ctx.beginPath();
    ctx.arc(state.home.x, state.home.y, state.home.radius, 0, Math.PI * 2);
    ctx.stroke();
    text('Home Beacon', state.home.x, state.home.y + 34, 13, PALETTE.good, 'center');

    for (const site of state.sites) drawSite(site, time);
    drawShip(state.ship, time);

    // Right panel: resources and the discovery log.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(FIELD.mapWidth, 0, FIELD.width - FIELD.mapWidth, FIELD.height);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(FIELD.mapWidth + 0.5, 0.5, FIELD.width - FIELD.mapWidth - 1, FIELD.height - 1);
    const px = FIELD.mapWidth + 22;
    text('STARLANE', px, 18, 24, PALETTE.text, 'left', '700');
    text('CARTOGRAPHER', px, 46, 24, PALETTE.accent, 'left', '700');
    bar(px, 92, 150, 'Fuel', state.fuel, RUN.fuel, state.fuel < 25 ? PALETTE.danger : PALETTE.accent);
    bar(px, 122, 150, 'Hull', state.hull, RUN.hull, state.hull < 30 ? PALETTE.danger : PALETTE.good);
    text(`Data ${state.data}`, px, 150, 19, PALETTE.text);
    text(`Charted ${state.charted} / ${state.goal}`, px, 178, 19, PALETTE.text);
    const mins = Math.floor(state.timeLeft / 60);
    const secs = Math.floor(state.timeLeft % 60);
    text(`Time ${mins}:${String(secs).padStart(2, '0')}`, px, 206, 19, state.timeLeft < 30 ? PALETTE.danger : PALETTE.text);
    text(state.charted >= state.goal ? 'Return to Home Beacon' : 'Slow near a site to chart it', px, 238, 15, PALETTE.accent);
    text('Discovery log', px, 278, 19, PALETTE.text, 'left', '700');
    state.log.forEach((line, i) => {
      const wrapped = line.length > 34 ? `${line.slice(0, 34)}…` : line;
      text(`• ${wrapped}`, px, 306 + i * 24, 14, i === 0 ? PALETTE.text : PALETTE.muted);
    });
    text('WASD / arrows: thrust', px, 560, 14, PALETTE.muted);
    text('Space: scan   Shift: brake', px, 582, 14, PALETTE.muted);
    text('Hold mouse: thrust to pointer', px, 604, 14, PALETTE.muted);
    text('P: pause', px, 626, 14, PALETTE.muted);
    text(state.message, 24, FIELD.height - 34, 17, PALETTE.text);

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(4,8,20,0.72)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('Starlane Cartographer', FIELD.width / 2, 210, 52, PALETTE.text, 'center', '700');
      text('Pilot the survey ship. Scan planets and sites, watch your fuel,', FIELD.width / 2, 286, 21, PALETTE.muted, 'center');
      text('chart 8 discoveries, and bring the map home.', FIELD.width / 2, 316, 21, PALETTE.muted, 'center');
      text(`Best data ${best}`, FIELD.width / 2, 356, 19, PALETTE.accent, 'center');
      text('Press Space or click to launch', FIELD.width / 2, 410, 24, PALETTE.good, 'center');
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(4,8,20,0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('Paused', FIELD.width / 2, 320, 44, PALETTE.text, 'center', '700');
      text('Press P to resume', FIELD.width / 2, 378, 20, PALETTE.muted, 'center');
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(4,8,20,0.68)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text(state.won ? 'Survey complete' : 'Survey lost', FIELD.width / 2, 250, 48, state.won ? PALETTE.good : PALETTE.danger, 'center', '700');
      text(state.message, FIELD.width / 2, 318, 21, PALETTE.text, 'center');
      text(`Data ${state.data}   Charted ${state.charted} / ${state.goal}   Best ${best}`, FIELD.width / 2, 356, 20, PALETTE.accent, 'center');
      text('Press Space or click to fly again', FIELD.width / 2, 404, 22, PALETTE.good, 'center');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
