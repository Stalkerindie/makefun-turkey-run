// Little WebAudio sound effects, all synthesized: no audio files, nothing to load.
// The context opens on the first player gesture; M mutes.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    gobble() {
      tone(320, 0.09, 'square', 0.05, 210);
      tone(300, 0.09, 'square', 0.05, 190, 0.1);
      tone(340, 0.12, 'square', 0.05, 170, 0.2);
    },
    pickup() {
      tone(880, 0.08, 'sine', 0.08, 1320);
    },
    dash() {
      tone(240, 0.16, 'sawtooth', 0.04, 720);
    },
    spotted() {
      tone(660, 0.1, 'triangle', 0.09, 990);
    },
    hit() {
      tone(180, 0.22, 'sawtooth', 0.1, 60);
    },
    nearMiss() {
      tone(1200, 0.06, 'sine', 0.05, 1600);
    },
    vent() {
      tone(900, 0.3, 'sawtooth', 0.025, 300);
    },
    combo() {
      tone(990, 0.07, 'sine', 0.07, 1480);
      tone(1320, 0.09, 'sine', 0.06, 1760, 0.07);
    },
    stageClear() {
      tone(523, 0.12, 'triangle', 0.09);
      tone(659, 0.12, 'triangle', 0.09, null, 0.12);
      tone(784, 0.2, 'triangle', 0.09, null, 0.24);
    },
    escaped() {
      tone(523, 0.14, 'triangle', 0.1);
      tone(659, 0.14, 'triangle', 0.1, null, 0.14);
      tone(784, 0.14, 'triangle', 0.1, null, 0.28);
      tone(1046, 0.34, 'triangle', 0.1, null, 0.42);
    },
    caught() {
      tone(392, 0.18, 'triangle', 0.1, 330);
      tone(330, 0.18, 'triangle', 0.1, 262, 0.18);
      tone(262, 0.36, 'triangle', 0.1, 165, 0.36);
    },
  };
}
