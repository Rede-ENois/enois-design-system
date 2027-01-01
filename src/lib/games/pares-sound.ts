/** Sons sintetizados do Pares (WebAudio, sem assets); o contexto nasce no primeiro gesto. */
export function createParesSound() {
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
      tone(392, 100, "triangle", 0.04, 0, 523.25);
    },
    flip() {
      tone(520, 70, "triangle", 0.03, 0, 690);
    },
    match(combo: number) {
      const base = 523.25 + Math.min(combo, 8) * 32;
      tone(base, 120, "triangle", 0.05);
      tone(base * 1.5, 140, "sine", 0.03, 0.04);
    },
    mismatch() {
      tone(180, 160, "sawtooth", 0.035, 0, 100);
    },
    finish() {
      tone(523.25, 140, "triangle", 0.045);
      tone(659.25, 140, "triangle", 0.04, 0.12);
      tone(783.99, 260, "triangle", 0.045, 0.24);
    },
  };
}
