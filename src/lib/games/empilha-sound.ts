/** Sons sintetizados do Empilha (WebAudio, sem assets); o contexto nasce só no primeiro gesto. */
export function createEmpilhaSound() {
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
      tone(392, 110, "triangle", 0.04, 0, 523.25);
    },
    place(perfect: boolean, combo: number) {
      const base = 330 + Math.min(combo, 10) * 28;
      tone(base, 0.09, "triangle", 0.045);
      if (perfect) {
        tone(base * 1.5, 0.09, "sine", 0.03, 0.02);
        tone(base * 2, 0.14, "triangle", 0.035, 0.06);
      }
    },
    miss() {
      tone(160, 0.18, "sawtooth", 0.035, 0, 85);
    },
    finish() {
      tone(523.25, 0.14, "triangle", 0.045);
      tone(659.25, 0.14, "triangle", 0.04, 0.12);
      tone(783.99, 0.26, "triangle", 0.045, 0.24);
    },
  };
}
