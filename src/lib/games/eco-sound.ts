/**
 * Sons sintetizados do Eco (WebAudio, sem assets). Cada pad tem sua nota; o AudioContext só
 * nasce no primeiro gesto para SSR e testes em jsdom não tocarem nada.
 */
const PAD_FREQUENCIES = [261.63, 329.63, 392.0, 523.25] as const;

export function createEcoSound() {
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
    const duration = Math.max(0.05, durationMs / 1_000);
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  return {
    start() {
      tone(392, 110, "triangle", 0.04, 0, 523.25);
    },
    pad(index: number, durationMs: number) {
      const frequency = PAD_FREQUENCIES[index] ?? PAD_FREQUENCIES[0];
      tone(frequency, durationMs, "triangle", 0.05);
      tone(frequency * 2, durationMs * 0.8, "sine", 0.018, 0.01);
    },
    turn() {
      tone(659.25, 90, "sine", 0.03);
    },
    wrong() {
      tone(150, 180, "sawtooth", 0.035, 0.04, 90);
    },
    level() {
      tone(523.25, 100, "triangle", 0.04);
      tone(659.25, 100, "triangle", 0.04, 0.08);
      tone(783.99, 160, "triangle", 0.045, 0.16);
    },
    finish() {
      tone(783.99, 140, "triangle", 0.045);
      tone(659.25, 140, "triangle", 0.04, 0.12);
      tone(523.25, 260, "triangle", 0.045, 0.24);
    },
  };
}
