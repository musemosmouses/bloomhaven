// WebAudio synth effects — no audio files. The context is created lazily on
// the first sound (a browser needs a gesture first), and everything is a
// no-op when sound is off or muted.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, delay = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    plant() {
      tone(520, 0.12, 'sine', 0.16, 0, 780);
    },
    water() {
      tone(900, 0.18, 'sine', 0.1, 0, 420);
      tone(700, 0.16, 'sine', 0.08, 0.06, 380);
    },
    harvest() {
      tone(660, 0.14, 'triangle', 0.16);
      tone(880, 0.16, 'triangle', 0.16, 0.08);
      tone(1320, 0.2, 'triangle', 0.12, 0.16);
    },
    coin() {
      tone(1180, 0.1, 'square', 0.07);
      tone(1560, 0.16, 'square', 0.07, 0.09);
    },
    error() {
      tone(160, 0.22, 'sawtooth', 0.1, 0, 110);
    },
    sleep() {
      tone(392, 0.3, 'sine', 0.12);
      tone(330, 0.3, 'sine', 0.12, 0.25);
      tone(262, 0.5, 'sine', 0.12, 0.5);
    },
    fanfare() {
      tone(523, 0.16, 'triangle', 0.16);
      tone(659, 0.16, 'triangle', 0.16, 0.14);
      tone(784, 0.16, 'triangle', 0.16, 0.28);
      tone(1047, 0.4, 'triangle', 0.18, 0.42);
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
  };
}
