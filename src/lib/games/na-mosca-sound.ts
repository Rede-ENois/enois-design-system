/**
 * Sons sintetizados do Na Mosca (WebAudio, sem arquivo/asset).
 *
 * O AudioContext só nasce no primeiro toque (gesto do usuário): antes disso não há contexto,
 * então SSR e testes em jsdom não tocam nada e não quebram.
 */
export function createNaMoscaSound() {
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
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    slideTo?: number,
  ) {
    const audio = ensure();
    if (!audio) return;
    if (audio.state === "suspended") void audio.resume();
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
    oscillator.stop(start + duration + 0.02);
  }

  return {
    start() {
      tone(392, 0.09, "triangle", 0.04, 0, 587.33);
    },
    hit(kind: "fly" | "gold", combo: number) {
      const base = 440 + Math.min(combo, 12) * 32;
      tone(base, 0.09, "triangle", 0.045);
      tone(base * 1.5, 0.07, "sine", 0.022, 0.015);
      if (kind === "gold") {
        tone(base * 2, 0.12, "triangle", 0.04, 0.04);
        tone(base * 2.5, 0.16, "sine", 0.03, 0.08);
      }
    },
    miss() {
      tone(150, 0.1, "sawtooth", 0.025, 0, 95);
    },
    escape() {
      tone(360, 0.14, "sine", 0.02, 0, 210);
    },
    sting() {
      tone(190, 0.2, "sawtooth", 0.035, 0, 110);
      tone(170, 0.16, "square", 0.02, 0.07, 90);
    },
    finish() {
      tone(523.25, 0.14, "triangle", 0.045);
      tone(659.25, 0.14, "triangle", 0.04, 0.12);
      tone(783.99, 0.28, "triangle", 0.045, 0.24);
    },
  };
}
