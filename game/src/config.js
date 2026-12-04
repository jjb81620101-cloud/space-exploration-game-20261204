// Tuning for Starlane Cartographer. The logical playfield is 1280x720; the
// renderer scales it to the window, so rules never depend on screen size.

export const FIELD = { width: 1280, height: 720, mapWidth: 920 };

export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  thrust: 150,
  maxSpeed: 230,
  drag: 0.12,
  brakeDrag: 2.6,
  fuelPerSecond: 2.1,
  dockSpeed: 95,
};

export const RUN = {
  fuel: 100,
  hull: 100,
  seconds: 240,
  goal: 8,
  scanRadius: 210,
  scanCooldown: 2.2,
};

export const SITE_KINDS = {
  planet: { label: 'Planet', data: 120, color: '#7dd7ff' },
  anomaly: { label: 'Anomaly', data: 190, color: '#c792ff' },
  derelict: { label: 'Derelict', data: 90, color: '#ffd166' },
  depot: { label: 'Fuel depot', data: 25, color: '#8dff9a' },
};

export const PALETTE = {
  backdrop: '#05070f',
  space: '#0a1024',
  panel: 'rgba(10, 18, 38, 0.92)',
  panelEdge: '#2b4a7a',
  text: '#eef6ff',
  muted: '#9db8d8',
  accent: '#ffd166',
  danger: '#ff7a7a',
  good: '#8dff9a',
  ship: '#f4fbff',
  flame: '#ffb347',
  home: '#8dff9a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
