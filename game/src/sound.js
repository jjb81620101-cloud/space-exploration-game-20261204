// Tiny synthesized sound effects (WebAudio, no files). Created lazily on the
// first user gesture; silent when audio is unavailable.

export function createSound() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
    } catch {
      return null;
    }
    return ctx;
  }
  function tone(freq, dur, type, gainValue, slideTo) {
    const audio = ensure();
    if (!audio) return;
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  return {
    scan() { tone(880, 0.35, 'sine', 0.08, 1320); },
    discovery() { tone(523, 0.16, 'triangle', 0.1); setTimeout(() => tone(784, 0.24, 'triangle', 0.1), 90); },
    refuel() { tone(392, 0.2, 'sine', 0.09, 587); },
    hazard() { tone(140, 0.2, 'sawtooth', 0.05, 90); },
    win() { tone(659, 0.3, 'triangle', 0.1); setTimeout(() => tone(988, 0.4, 'triangle', 0.1), 140); },
    lose() { tone(220, 0.5, 'sine', 0.09, 110); },
  };
}
