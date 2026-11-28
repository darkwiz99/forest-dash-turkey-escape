// Small synthesised sounds, no audio files: a gobble, a corn chime, a thud, a soft
// hide shimmer and two short end jingles, all from one oscillator helper. Audio
// starts only after a first key or pointer gesture, and M silences it entirely.

export function createSfx() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    if (audio.state === 'suspended') audio.resume();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      tone(520, 0.09, 'square', 0.05, 340);
      setTimeout(() => tone(640, 0.08, 'square', 0.04, 420), 70);
    },
    corn() {
      tone(880, 0.1, 'sine', 0.06, 1320);
    },
    thud() {
      tone(140, 0.18, 'triangle', 0.09, 60);
    },
    hide() {
      tone(420, 0.25, 'sine', 0.04, 840);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.16, 'triangle', 0.06), index * 110);
      });
    },
    lose() {
      [392, 330, 262].forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.2, 'triangle', 0.06), index * 140);
      });
    },
  };
}
