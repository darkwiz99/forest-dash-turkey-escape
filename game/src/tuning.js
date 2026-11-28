// Tuning: every number that shapes how Forest Dash feels, in one place. Distances are
// metres along the run, heights are canvas pixels, times are seconds. Nothing here touches
// the DOM, so the simulation can be stepped headlessly and still match the browser exactly.

export const VIEW = { width: 1280, height: 720, groundY: 600, horizonY: 330 };

export const GOAL = 1000;
export const PX_PER_M = 11;
export const TURKEY_X = 330;

export const TURKEY = {
  width: 74,
  height: 64,
  jumpSpeed: 900,
  gravity: 2450,
  slideTime: 0.48,
  invulnerableTime: 1.25,
  stumbleSlowTime: 0.8,
};

export const SPEED = {
  base: 12,
  sprintBonus: 4,
  brakePenalty: 5,
  min: 5,
  mudFactor: 0.55,
  stumbleFactor: 0.6,
  // Pace steps as the run progresses: 1x, then 1.3x past 35%, then 1.6x past 70%.
  stepAt: [0.35, 0.7],
  stepMult: [1, 1.3, 1.6],
};

export const FARMER = {
  startGap: 26,
  maxGap: 40,
  baseSpeed: 11.4,
  speedPerProgress: 2.6,
  grabGap: 0,
  stumbleLoss: 6,
  hideGain: 9,
  warnGap: 9,
};

export const HEALTH = { feathers: 3 };

export const SCORE = { cornBase: 25, comboCap: 5, featherBonus: 50, dodgeBonus: 10 };

export const OBSTACLE = {
  fence: { len: 2.2, clear: 72 },
  hay: { len: 3.4, clear: 56 },
  branch: { len: 3.0, clear: 92 },
  mud: { len: 7 },
  steam: { len: 6, clear: 82, onTime: 1.15, offTime: 1.35 },
  knife: { trigger: 11, fallTime: 0.55, hitRadius: 1.7, dodgeHeight: 55 },
  cover: { len: 3.2 },
};

export const FONT = '"DejaVu Sans", system-ui, sans-serif';

export const ACTS = [
  { until: 333, name: 'Babak 1 · Halaman Peternakan', skyTop: '#ffb347', skyBottom: '#fff0b8', sun: '#fff7d6', hill: '#7fae4c', hillFar: '#a8c97a', ground: '#c98f4e', groundTop: '#e8b96a', barn: '#b8452f' },
  { until: 666, name: 'Babak 2 · Dapur Petani', skyTop: '#e86a4e', skyBottom: '#ffd9a0', sun: '#ffe9c4', hill: '#8a7a4a', hillFar: '#b3a06a', ground: '#b57a44', groundTop: '#d99a58', barn: '#7a3b2e' },
  { until: GOAL, name: 'Babak 3 · Tepi Hutan', skyTop: '#2e6f6a', skyBottom: '#bfe3b0', sun: '#fdf6d8', hill: '#3f7a4e', hillFar: '#6aa86a', ground: '#8a6a3e', groundTop: '#a8844c', barn: '#4a5a3a' },
];
