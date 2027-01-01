/** WebAudio synth for Labirinto; the context is created only on the first gesture. */
export function createLabirintoSound() {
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
      tone(196, 130, "triangle", 0.035, 0, 392);
      tone(392, 130, "sine", 0.03, 0.1);
      tone(587.33, 150, "triangle", 0.028, 0.2);
    },
    star() {
      tone(987.77, 90, "sine", 0.045);
      tone(1_318.51, 130, "triangle", 0.035, 0.06);
    },
    room() {
      tone(523.25, 110, "triangle", 0.04);
      tone(659.25, 110, "triangle", 0.038, 0.09);
      tone(783.99, 160, "triangle", 0.04, 0.18);
    },
    fall() {
      tone(170, 210, "sawtooth", 0.045, 0, 70);
      tone(90, 170, "square", 0.03, 0.02, 50);
    },
    finish() {
      tone(440, 140, "triangle", 0.045);
      tone(554.37, 140, "triangle", 0.04, 0.12);
      tone(659.25, 260, "triangle", 0.045, 0.24);
    },
  };
}
