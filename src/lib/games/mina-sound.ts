/**
 * Sons sintetizados da Mina Infinita (WebAudio, sem assets). O AudioContext só nasce no primeiro
 * gesto; em SSR e jsdom nada toca.
 */
export function createMinaSound() {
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
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  return {
    click() {
      tone(180, 55, "square", 0.035);
      tone(120, 70, "triangle", 0.03, 0.01);
    },
    boss() {
      tone(110, 110, "sawtooth", 0.04);
      tone(85, 130, "square", 0.03, 0.03);
    },
    dig() {
      tone(160, 90, "triangle", 0.04);
      tone(240, 130, "triangle", 0.04, 0.06);
    },
    upgrade() {
      tone(392, 100, "triangle", 0.045);
      tone(523.25, 150, "triangle", 0.05, 0.08);
    },
    claim() {
      tone(783.99, 90, "triangle", 0.045);
      tone(987.77, 90, "triangle", 0.045, 0.07);
      tone(1174.66, 180, "triangle", 0.05, 0.14);
    },
  };
}
