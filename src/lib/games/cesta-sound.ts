/** WebAudio synth for Cesta; the context is created only on the first gesture. */
export function createCestaSound() {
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
      tone(246.94, 120, "triangle", 0.035, 0, 493.88);
      tone(392, 120, "sine", 0.03, 0.09);
      tone(587.33, 150, "triangle", 0.028, 0.18);
    },
    shoot() {
      tone(220, 120, "sine", 0.035, 0, 520);
    },
    rim() {
      tone(180, 70, "square", 0.025, 0, 140);
    },
    basket() {
      tone(523.25, 110, "triangle", 0.045);
      tone(659.25, 110, "sine", 0.04, 0.07);
      tone(783.99, 170, "triangle", 0.04, 0.14);
    },
    swish() {
      tone(783.99, 90, "sine", 0.045);
      tone(1_046.5, 110, "triangle", 0.04, 0.06);
      tone(1_318.51, 170, "sine", 0.035, 0.12);
    },
    miss() {
      tone(150, 220, "sawtooth", 0.04, 0, 70);
      tone(85, 180, "square", 0.028, 0.02, 50);
    },
    finish() {
      tone(392, 140, "triangle", 0.045);
      tone(523.25, 140, "triangle", 0.04, 0.12);
      tone(659.25, 260, "triangle", 0.045, 0.24);
    },
  };
}
