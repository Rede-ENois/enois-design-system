/**
 * Sons sintetizados da Última Fortaleza (WebAudio, sem assets). O AudioContext só nasce no
 * primeiro gesto; em SSR e jsdom nada toca.
 */
export function createFortalezaSound() {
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
      tone(230, 45, "square", 0.03);
    },
    select() {
      tone(320, 55, "triangle", 0.03);
    },
    build() {
      tone(180, 70, "square", 0.04);
      tone(270, 110, "triangle", 0.04, 0.06);
    },
    upgrade() {
      tone(392, 90, "triangle", 0.045);
      tone(523.25, 130, "triangle", 0.045, 0.08);
    },
    sell() {
      tone(330, 80, "triangle", 0.035);
      tone(220, 110, "triangle", 0.035, 0.07);
    },
    wave() {
      tone(196, 120, "sawtooth", 0.035);
      tone(261.63, 150, "triangle", 0.04, 0.1);
    },
    victory() {
      tone(523.25, 110, "triangle", 0.05);
      tone(659.25, 110, "triangle", 0.05, 0.09);
      tone(783.99, 200, "triangle", 0.055, 0.18);
    },
    defeat() {
      tone(220, 160, "sawtooth", 0.04);
      tone(164.81, 220, "triangle", 0.04, 0.12);
      tone(98, 300, "square", 0.035, 0.26);
    },
    claim() {
      tone(880, 80, "triangle", 0.045);
      tone(1174.66, 160, "triangle", 0.05, 0.06);
    },
    error() {
      tone(130, 110, "square", 0.035);
    },
  };
}
