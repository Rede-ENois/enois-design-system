/** Sons sintetizados do Ritmo: cada faixa tem uma nota; acerto/perda/fim têm timbres próprios. */
const LANE_FREQUENCIES = [329.63, 392.0, 493.88, 587.33] as const;

export function createRitmoSound() {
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
    start() {
      tone(392, 100, "triangle", 0.04, 0);
      tone(523.25, 120, "triangle", 0.04, 0.09);
    },
    hit(lane: number, perfect: boolean, combo: number) {
      const frequency = LANE_FREQUENCIES[lane] ?? LANE_FREQUENCIES[0];
      tone(frequency, 120, "triangle", 0.05);
      if (perfect) tone(frequency * 2, 140, "sine", 0.03, 0.02);
      if (combo >= 5) tone(frequency * 1.5, 80, "sine", 0.02, 0.04);
    },
    miss() {
      tone(150, 140, "sawtooth", 0.03);
    },
    wrong() {
      tone(120, 110, "square", 0.025);
    },
    finish() {
      tone(523.25, 140, "triangle", 0.045);
      tone(659.25, 140, "triangle", 0.04, 0.12);
      tone(783.99, 260, "triangle", 0.045, 0.24);
    },
  };
}
