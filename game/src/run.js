// The run itself: no drawing, no browser. A fixed-step simulation of one escape attempt:
// the turkey's run toward the forest gate, the farmer closing in behind, the seeded
// obstacle and corn schedule, feathers as health, and the hide-and-seek cover spots.
// step() advances one step and returns what happened as bit flags, so the caller can
// play sounds and update the screen without the simulation knowing about either.

import { GOAL, TURKEY, SPEED, FARMER, HEALTH, SCORE, OBSTACLE, ACTS } from './tuning.js';

export const EV_CORN = 1;
export const EV_STUMBLE = 2;
export const EV_HIDE = 4;
export const EV_ESCAPED = 8;
export const EV_CAUGHT = 16;
export const EV_FEATHER = 32;
export const EV_DODGE = 64;

function actIndexAt(distance) {
  for (let index = 0; index < ACTS.length; index += 1) {
    if (distance < ACTS[index].until) return index;
  }
  return ACTS.length - 1;
}

function pickKind(random, act) {
  const pools = [
    ['fence', 'fence', 'hay', 'branch', 'mud', 'cover', 'fence', 'hay'],
    ['fence', 'hay', 'branch', 'mud', 'steam', 'knife', 'cover', 'steam', 'knife'],
    ['fence', 'hay', 'branch', 'branch', 'mud', 'steam', 'knife', 'knife', 'cover'],
  ];
  const pool = pools[act];
  return pool[Math.floor(random() * pool.length)];
}

function buildSchedule(random) {
  const obstacles = [];
  const pickups = [];
  let at = 82;
  while (at < 972) {
    const act = actIndexAt(at);
    const kind = pickKind(random, act);
    const len = OBSTACLE[kind].len;
    obstacles.push({ kind, at, len, resolved: false, phase: random() * 2.5, triggered: false, fall: 0, done: false });
    at += len + 24 + random() * 30;
  }
  // Corn sprinkled along the gaps, some low, some high enough to need a jump.
  for (let distance = 38; distance < 985; distance += 19 + random() * 13) {
    const blocked = obstacles.some((o) => distance > o.at - 5 && distance < o.at + o.len + 5);
    if (!blocked) pickups.push({ kind: 'corn', at: distance, height: random() < 0.55 ? 42 : 112, taken: false });
  }
  // Two feather pickups, one in each later act, restore a lost feather.
  for (const base of [468, 828]) {
    const distance = base + random() * 24;
    pickups.push({ kind: 'feather', at: distance, height: 42, taken: false });
  }
  pickups.sort((a, b) => a.at - b.at);
  return { obstacles, pickups };
}

export function createRun(random) {
  const schedule = buildSchedule(random);
  const state = {
    distance: 0,
    score: 0,
    corn: 0,
    combo: 1,
    feathers: HEALTH.feathers,
    elapsed: 0,
    speed: 0,
    speedMult: 1,
    gap: FARMER.startGap,
    act: 0,
    phase: 0,
    y: 0,
    vy: 0,
    slideTimer: 0,
    hidden: 0,
    invulnerable: 0,
    slowTimer: 0,
    inMud: false,
    finished: null,
    message: '',
    messageTime: 0,
    obstacles: schedule.obstacles,
    pickups: schedule.pickups,
  };

  function stumble(reason) {
    state.feathers -= 1;
    state.combo = 1;
    state.invulnerable = TURKEY.invulnerableTime;
    state.slowTimer = TURKEY.stumbleSlowTime;
    state.gap = Math.max(0, state.gap - FARMER.stumbleLoss);
    state.message = reason;
    state.messageTime = 2;
    if (state.feathers <= 0) {
      state.finished = 'caught';
      return EV_STUMBLE | EV_CAUGHT;
    }
    if (state.gap <= FARMER.grabGap) {
      state.finished = 'caught';
      return EV_STUMBLE | EV_CAUGHT;
    }
    return EV_STUMBLE;
  }

  function step(dt, input) {
    if (state.finished) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);

    if (input.attract) {
      state.phase += dt * 2.2;
      return 0;
    }

    // Mud underfoot slows this step; check it before speed is chosen.
    state.inMud = state.obstacles.some(
      (o) => o.kind === 'mud' && state.distance >= o.at && state.distance <= o.at + o.len,
    );

    const progress = state.distance / GOAL;
    state.speedMult = progress < SPEED.stepAt[0] ? SPEED.stepMult[0] : progress < SPEED.stepAt[1] ? SPEED.stepMult[1] : SPEED.stepMult[2];
    let speed = SPEED.base * state.speedMult;
    if (input.sprint) speed += SPEED.sprintBonus;
    if (input.brake) speed -= SPEED.brakePenalty;
    if (state.inMud) speed *= SPEED.mudFactor;
    if (state.slowTimer > 0) speed *= SPEED.stumbleFactor;
    if (state.hidden > 0) speed = 0;
    state.speed = Math.max(SPEED.min, speed);
    if (state.hidden > 0) state.speed = 0;

    // Vertical motion: a jump is an edge trigger from the caller, never a held key.
    if (input.jump && state.y === 0 && state.slideTimer === 0) {
      state.vy = TURKEY.jumpSpeed;
    }
    if (state.y > 0 || state.vy > 0) {
      state.vy -= TURKEY.gravity * dt;
      state.y += state.vy * dt;
      if (state.y <= 0) {
        state.y = 0;
        state.vy = 0;
      }
    }
    if (input.slide && state.y === 0) state.slideTimer = TURKEY.slideTime;
    else if (state.slideTimer > 0) state.slideTimer = Math.max(0, state.slideTimer - dt);

    state.distance += state.speed * dt;
    state.phase += state.speed * dt * 0.055;
    state.act = actIndexAt(state.distance);

    if (state.distance >= GOAL) {
      state.distance = GOAL;
      state.finished = 'escaped';
      state.message = 'Kamu lolos ke hutan!';
      return EV_ESCAPED;
    }

    // The farmer: gains whenever the turkey is slower, searches in place while hidden.
    if (state.hidden > 0) {
      state.gap = Math.min(FARMER.maxGap, state.gap + (FARMER.hideGain / 1.4) * dt);
    } else {
      const farmerSpeed = FARMER.baseSpeed + progress * FARMER.speedPerProgress;
      state.gap = Math.min(FARMER.maxGap, Math.max(0, state.gap + (state.speed - farmerSpeed) * dt));
    }
    if (state.hidden > 0) state.hidden = Math.max(0, state.hidden - dt);
    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);

    if (state.gap <= FARMER.grabGap && state.hidden === 0) {
      state.finished = 'caught';
      state.message = 'Petani menangkapmu!';
      return EV_CAUGHT;
    }

    // Obstacles near the turkey.
    for (const obstacle of state.obstacles) {
      if (obstacle.resolved || obstacle.at - state.distance > 40) continue;
      if (state.distance > obstacle.at + obstacle.len + 2) {
        obstacle.resolved = true;
        continue;
      }
      const inside = state.distance >= obstacle.at && state.distance <= obstacle.at + obstacle.len;
      if (obstacle.kind === 'knife') {
        if (!obstacle.triggered && state.distance > obstacle.at - OBSTACLE.knife.trigger) {
          obstacle.triggered = true;
          obstacle.fall = 0;
        }
        if (obstacle.triggered && !obstacle.done) {
          const before = obstacle.fall;
          obstacle.fall = Math.min(1, obstacle.fall + dt / OBSTACLE.knife.fallTime);
          if (before < 1 && obstacle.fall >= 1) {
            obstacle.done = true;
            const close = Math.abs(state.distance - obstacle.at) < OBSTACLE.knife.hitRadius;
            if (close && state.y < OBSTACLE.knife.dodgeHeight && state.invulnerable === 0 && state.hidden === 0) {
              events |= stumble('Pisau ukir itu nyaris kena!');
            } else if (close) {
              state.score += SCORE.dodgeBonus;
              events |= EV_DODGE;
            }
          }
        }
        continue;
      }
      if (!inside || state.hidden > 0 || state.invulnerable > 0) continue;
      if (obstacle.kind === 'cover') {
        if (input.slide && state.gap < 24) {
          obstacle.resolved = true;
          state.hidden = 1.4;
          state.message = 'Bersembunyi! Petani kehilangan jejak...';
          state.messageTime = 1.6;
          events |= EV_HIDE;
        }
        continue;
      }
      if (obstacle.kind === 'fence' || obstacle.kind === 'hay') {
        if (state.y < OBSTACLE[obstacle.kind].clear) {
          obstacle.resolved = true;
          events |= stumble(obstacle.kind === 'fence' ? 'Kamu menabrak pagar!' : 'Kamu tersandung tumpukan jerami!');
        }
      } else if (obstacle.kind === 'branch') {
        if (state.slideTimer === 0 && state.y < OBSTACLE.branch.clear) {
          obstacle.resolved = true;
          events |= stumble('Dahan rendah itu menghantammu!');
        }
      } else if (obstacle.kind === 'steam') {
        const cycle = OBSTACLE.steam.onTime + OBSTACLE.steam.offTime;
        const steamOn = ((state.elapsed + obstacle.phase) % cycle) < OBSTACLE.steam.onTime;
        if (steamOn && state.y < OBSTACLE.steam.clear) {
          obstacle.resolved = true;
          events |= stumble('Uap panas dari oven itu membakarmu!');
        }
      }
      if (state.finished) break;
    }

    // Pickups.
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      if (Math.abs(state.distance - pickup.at) < 1.6 && Math.abs(state.y - pickup.height) < 58) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          state.corn += 1;
          state.score += SCORE.cornBase * state.combo;
          state.combo = Math.min(SCORE.comboCap, state.combo + 1);
          events |= EV_CORN;
        } else {
          state.feathers = Math.min(HEALTH.feathers, state.feathers + 1);
          state.score += SCORE.featherBonus;
          events |= EV_FEATHER;
        }
      }
    }

    return events;
  }

  return { state, step };
}
