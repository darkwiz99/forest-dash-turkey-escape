// Boot: screens, the fixed-step loop, screenshot mode, and the status line. A run is
// created fresh from its seed for every attempt, so restarting never reuses a stale
// schedule. In ?shot= mode the scene is staged synchronously, painted twice, and
// window.__shotReady is set, the same protocol the starter game uses.

import { makeRng, seedFromQuery } from './rng.js';
import { createRun, EV_CORN, EV_STUMBLE, EV_HIDE, EV_ESCAPED, EV_CAUGHT, EV_FEATHER, EV_DODGE } from './run.js';
import { createControls, ACT_CONFIRM, ACT_PAUSE, ACT_JUMP, ACT_MUTE, ACT_RESTART } from './controls.js';
import { createPainter, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './paint.js';
import { createSfx } from './audio.js';
import { stageShot } from './stage.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const painter = createPainter();
const sfx = createSfx();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = seedFromQuery(window.location.search);

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}

function paint(run, screen, muted) {
  const ctx = canvas.getContext('2d');
  painter.draw(ctx, canvas.width, canvas.height, run.state, screen, { muted });
}

function announce(run, screen) {
  const state = run.state;
  if (screen === SCREEN_TITLE) status.textContent = 'Forest Dash. Tekan Spasi untuk mulai.';
  else if (screen === SCREEN_OVER) {
    status.textContent =
      state.finished === 'escaped'
        ? `Kamu lolos! Skor ${state.score}.`
        : `Ketangkap di ${Math.floor(state.distance)} meter. Skor ${state.score}.`;
  } else {
    status.textContent = `Jarak ${Math.floor(state.distance)} meter, skor ${state.score}, bulu ${state.feathers}.`;
  }
}

if (shot) {
  // Screenshot mode: no loop, no sound, no input. Paint twice, then signal readiness.
  resize();
  const staged = stageShot(shot, seed);
  paint(staged.run, staged.screen, false);
  paint(staged.run, staged.screen, false);
  announce(staged.run, staged.screen);
  window.__shotReady = true;
} else {
  const controls = createControls(canvas);
  let run = createRun(makeRng(seed));
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let announcedAt = 0;

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  function startRun() {
    run = createRun(makeRng(seed));
    screen = SCREEN_PLAY;
    accumulator = 0;
    sfx.gobble();
    announce(run, screen);
  }

  function react(events) {
    if (events & EV_CORN) sfx.corn();
    if (events & EV_FEATHER) sfx.corn();
    if (events & EV_DODGE) sfx.corn();
    if (events & EV_HIDE) sfx.hide();
    if (events & EV_STUMBLE) sfx.thud();
    if (events & EV_ESCAPED) {
      screen = SCREEN_OVER;
      sfx.win();
      announce(run, screen);
    }
    if (events & EV_CAUGHT) {
      screen = SCREEN_OVER;
      sfx.lose();
      announce(run, screen);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    const queued = controls.takeQueued();
    if (queued & ACT_MUTE) {
      const muted = sfx.toggleMute();
      paint(run, screen, muted);
      return;
    }
    if (queued & ACT_RESTART && screen !== SCREEN_TITLE) {
      startRun();
      return;
    }
    if (queued & ACT_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (queued & (ACT_CONFIRM | ACT_JUMP)) {
      sfx.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startRun();
    }
    if (screen !== SCREEN_PLAY) {
      if (screen === SCREEN_TITLE) {
        // The title's backdrop idles: the turkey bobs, nothing moves forward.
        run.step(STEP, { attract: true });
      }
      paint(run, screen, sfx.muted);
      return;
    }
    accumulator += elapsed;
    const held = controls.held();
    let jumped = Boolean(queued & ACT_JUMP);
    while (accumulator >= STEP) {
      const events = run.step(STEP, {
        sprint: held.sprint,
        brake: held.brake,
        jump: jumped,
        slide: held.slide,
        attract: false,
      });
      jumped = false;
      accumulator -= STEP;
      react(events);
      if (screen !== SCREEN_PLAY) break;
    }
    paint(run, screen, sfx.muted);
    if (now - announcedAt > 4000) {
      announcedAt = now;
      announce(run, screen);
    }
  }

  paint(run, screen, false);
  announce(run, screen);
  requestAnimationFrame(frame);
}
