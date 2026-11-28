// Screenshot staging: the same autopilot that a careful player would use, stepping the
// real simulation forward until a scene is ready. ?shot=start shows the title over the
// farmyard, ?shot=play a mid-run chase with the farmer close behind and a fence ahead,
// ?shot=hide the turkey hidden behind a scarecrow while the farmer searches, and
// ?shot=end the escaped ending. Every shot uses seed 1 unless the query says otherwise.

import { makeRng } from './rng.js';
import { createRun, EV_CAUGHT } from './run.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './paint.js';

const STEP = 1 / 60;

function autopilot(run, pace) {
  const state = run.state;
  // 'band' keeps the farmer close but not catching: sprint when the gap is small,
  // ease off when it is wide, so a cover spot can actually be used.
  const band = pace === 'band';
  const sprint = band ? state.gap < 17 : pace !== 'brake';
  const brake = band ? state.gap > 21 : pace === 'brake';
  const input = { sprint, brake, jump: false, slide: false, attract: false };
  // The nearest obstacle that still matters.
  let next = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.resolved || obstacle.done) continue;
    if (obstacle.at + obstacle.len < state.distance - 2) continue;
    next = obstacle;
    break;
  }
  if (next) {
    const ahead = next.at - state.distance;
    if (next.kind === 'fence' || next.kind === 'hay') {
      if (ahead < 4.5 && ahead > -1 && state.y === 0) input.jump = true;
    } else if (next.kind === 'branch') {
      if (ahead < 4.2 && ahead > -1) input.slide = true;
    } else if (next.kind === 'steam') {
      if (ahead < 4.8 && ahead > -1 && state.y === 0) input.jump = true;
    } else if (next.kind === 'cover') {
      if (ahead < 3.4 && ahead > -1 && state.gap < 24) input.slide = true;
    } else if (next.kind === 'knife') {
      if (ahead < 3.2 && ahead > -1 && state.y === 0) input.jump = true;
    }
  }
  // A high corn cob just ahead with nothing to dodge: hop for it.
  if (!input.jump) {
    for (const pickup of state.pickups) {
      if (pickup.taken || pickup.height < 100) continue;
      const ahead = pickup.at - state.distance;
      if (ahead > 1 && ahead < 3.4 && state.y === 0) {
        input.jump = true;
        break;
      }
    }
  }
  return input;
}

function stepUntil(run, done, maxSeconds, pace) {
  const steps = Math.floor(maxSeconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const events = run.step(STEP, autopilot(run, pace));
    if (events & EV_CAUGHT) break;
    if (done(run)) break;
  }
  return run;
}

export function stageShot(kind, seed) {
  const run = createRun(makeRng(seed));
  if (kind === 'start') {
    for (let index = 0; index < 24; index += 1) run.step(STEP, { attract: true });
    return { run, screen: SCREEN_TITLE };
  }
  if (kind === 'play') {
    // Sprint clear of the start, then ease off so the farmer closes in and is
    // properly visible behind the turkey, with an obstacle ahead.
    stepUntil(run, (r) => r.state.distance >= 100, 30, 'sprint');
    stepUntil(run, (r) => r.state.gap <= 17, 30, 'brake');
    for (let index = 0; index < 18; index += 1) run.step(STEP, autopilot(run, 'sprint'));
    // Never freeze on a blink frame: let a stumble's invulnerability wear off first.
    stepUntil(run, (r) => r.state.invulnerable === 0, 3, 'sprint');
    return { run, screen: SCREEN_PLAY };
  }
  if (kind === 'hide') {
    // Ease off from the start so the farmer stays close enough for a cover spot
    // to work, then keep the gap in band until the turkey ducks behind one.
    stepUntil(run, (r) => r.state.hidden > 0, 110, 'band');
    // Hold the hidden moment for a few frames so the banner and the searching
    // farmer are both on screen.
    for (let index = 0; index < 12 && run.state.hidden > 0; index += 1) {
      run.step(STEP, { sprint: false, brake: false, jump: false, slide: false, attract: false });
    }
    return { run, screen: SCREEN_PLAY };
  }
  // end: run the whole escape.
  stepUntil(run, (r) => r.state.finished === 'escaped', 120, 'sprint');
  return { run, screen: SCREEN_OVER };
}
