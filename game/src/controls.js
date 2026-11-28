// Keyboard and pointer input. Held keys steer and slide; one-shot presses (jump,
// confirm, pause, mute, restart) are queued as flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. A key released while
// the tab is hidden never sends keyup, so blur lets go of everything.

export const ACT_CONFIRM = 1;
export const ACT_PAUSE = 2;
export const ACT_JUMP = 4;
export const ACT_MUTE = 8;
export const ACT_RESTART = 16;

const SPRINT = new Set(['ArrowRight', 'KeyD']);
const BRAKE = new Set(['ArrowLeft', 'KeyA']);
const SLIDE = new Set(['ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createControls(target) {
  let sprint = false;
  let brake = false;
  let slide = false;
  let queued = 0;

  function releaseAll() {
    sprint = false;
    brake = false;
    slide = false;
  }

  window.addEventListener('keydown', (event) => {
    if (SPRINT.has(event.code)) sprint = true;
    else if (BRAKE.has(event.code)) brake = true;
    else if (SLIDE.has(event.code)) slide = true;
    else if (JUMP.has(event.code)) {
      if (!event.repeat) queued |= ACT_JUMP | ACT_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) queued |= ACT_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) queued |= ACT_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) queued |= ACT_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) queued |= ACT_RESTART;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SPRINT.has(event.code)) sprint = false;
    else if (BRAKE.has(event.code)) brake = false;
    else if (SLIDE.has(event.code)) slide = false;
  });
  window.addEventListener('blur', releaseAll);
  // A click or tap is a jump in play and a confirm everywhere else.
  target.addEventListener('pointerdown', () => {
    queued |= ACT_JUMP | ACT_CONFIRM;
  });

  return {
    held() {
      return { sprint, brake, slide };
    },
    takeQueued() {
      const taken = queued;
      queued = 0;
      return taken;
    },
  };
}
