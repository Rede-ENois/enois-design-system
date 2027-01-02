/**
 * Sons sintetizados da Pescaria de Bolso (WebAudio, sem assets). O AudioContext só nasce no
 * primeiro gesto; em SSR e jsdom nada toca.
 */
export function createPescariaSound() {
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
    endFrequency?: number,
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
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFrequency),
        start + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  return {
    cast() {
      tone(520, 110, "sine", 0.035, 0, 260);
      tone(300, 90, "triangle", 0.025, 0.08);
    },
    bite() {
      tone(660, 70, "square", 0.04);
      tone(880, 90, "triangle", 0.045, 0.07);
    },
    hook() {
      tone(440, 80, "triangle", 0.045);
      tone(587.33, 120, "triangle", 0.045, 0.08);
    },
    miss() {
      tone(240, 140, "sawtooth", 0.03, 0, 170);
      tone(160, 180, "triangle", 0.03, 0.12);
    },
    reel() {
      tone(330, 45, "square", 0.03);
      tone(360, 45, "square", 0.026, 0.06);
    },
    capture() {
      tone(523.25, 110, "triangle", 0.05);
      tone(659.25, 110, "triangle", 0.05, 0.09);
      tone(783.99, 180, "triangle", 0.055, 0.18);
      tone(1046.5, 220, "triangle", 0.045, 0.3);
    },
    sell() {
      tone(880, 70, "triangle", 0.04);
      tone(1174.66, 90, "triangle", 0.04, 0.07);
      tone(1318.51, 140, "triangle", 0.04, 0.15);
    },
    buy() {
      tone(392, 90, "triangle", 0.045);
      tone(523.25, 130, "triangle", 0.045, 0.08);
    },
    claim() {
      tone(783.99, 90, "triangle", 0.045);
      tone(987.77, 90, "triangle", 0.045, 0.07);
      tone(1174.66, 180, "triangle", 0.05, 0.14);
    },
    select() {
      tone(360, 50, "triangle", 0.03);
    },
    error() {
      tone(140, 120, "square", 0.035);
      tone(110, 140, "square", 0.03, 0.05);
    },
  };
}
