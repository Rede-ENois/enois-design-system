/**
 * Sons sintetizados da Taverna Idle (WebAudio, sem assets). O AudioContext só nasce no primeiro
 * gesto; em SSR e jsdom nada toca.
 */
export function createTavernaSound() {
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
    const duration = Math.max(0.05, durationMs / 1_000);
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  return {
    upgrade() {
      tone(392, 110, "triangle", 0.045);
      tone(523.25, 150, "triangle", 0.05, 0.09);
    },
    hire() {
      tone(440, 100, "sine", 0.04);
      tone(587.33, 130, "sine", 0.045, 0.09);
      tone(659.25, 170, "triangle", 0.04, 0.19);
    },
    claim() {
      tone(783.99, 90, "triangle", 0.045);
      tone(987.77, 90, "triangle", 0.045, 0.07);
      tone(1174.66, 180, "triangle", 0.05, 0.14);
    },
    error() {
      tone(170, 170, "sawtooth", 0.03, 0.02);
    },
  };
}
