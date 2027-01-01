/** WebAudio synth for Anzol; the context is created only on the first gesture. */
const CATCH_FREQUENCIES = {
  common: 440,
  fast: 587.33,
  golden: 659.25,
  trash: 180,
} as const;

export function createAnzolSound() {
  let context: AudioContext | null = null;

  function ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (context) return context;
    const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = audioWindow.AudioContext ?? audioWindow.webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
      return context;
    } catch {
      return null;
    }
  }

  function tone(
    frequency: number,
    durationMs: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    slideTo?: number,
  ) {
    const audio = ensure();
    if (!audio) return;
    if (audio.state === "suspended") void audio.resume();
    const duration = Math.max(0.04, durationMs / 1_000);
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  return {
    start() {
      tone(293.66, 110, "triangle", 0.035, 0, 440);
      tone(440, 120, "sine", 0.03, 0.08);
    },
    catch(species: keyof typeof CATCH_FREQUENCIES, perfect: boolean, combo: number) {
      const base = CATCH_FREQUENCIES[species];
      tone(base, 110, "triangle", 0.05);
      if (perfect) {
        tone(base * 1.5, 100, "sine", 0.03, 0.02);
        tone(base * 2, 140, "triangle", 0.032, 0.06);
      }
      if (species === "golden") {
        tone(base * 1.25, 120, "sine", 0.03, 0.1);
        tone(base * 1.5, 160, "sine", 0.03, 0.18);
      }
      if (combo >= 5) tone(base * 1.5, 80, "sine", 0.02, 0.04);
    },
    miss() {
      tone(170, 160, "sawtooth", 0.035, 0, 90);
    },
    trash() {
      tone(120, 180, "square", 0.03, 0, 80);
    },
    finish() {
      tone(523.25, 140, "triangle", 0.045);
      tone(659.25, 140, "triangle", 0.04, 0.12);
      tone(783.99, 260, "triangle", 0.045, 0.24);
    },
  };
}
