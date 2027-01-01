/** Sons sintetizados do Gatos (WebAudio, sem assets); o contexto nasce no primeiro gesto. */
export function createGatosSound() {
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
      tone(659.25, 140, "triangle", 0.035, 0.09);
    },
    move() {
      tone(280, 45, "triangle", 0.02, 0, 300);
    },
    rotate() {
      tone(360, 60, "triangle", 0.025, 0, 440);
    },
    mirror() {
      tone(440, 70, "triangle", 0.025, 0, 330);
      tone(330, 70, "sine", 0.02, 0.03, 440);
    },
    lock() {
      tone(330, 90, "triangle", 0.045, 0, 440);
      tone(392, 70, "sine", 0.025, 0.04, 330);
    },
    clear(lines: number) {
      const base = [523.25, 659.25, 783.99, 987.77];
      const notes = Math.max(1, Math.min(4, lines));
      for (let index = 0; index < notes + 1; index += 1) {
        const frequency = base[Math.min(3, index)]! * (lines >= 4 ? 1.12 : 1);
        tone(frequency, 140, "triangle", 0.05, index * 0.06);
      }
    },
    overflow() {
      tone(320, 240, "sawtooth", 0.04, 0, 130);
      tone(180, 180, "triangle", 0.03, 0.1, 90);
    },
    finish() {
      tone(392, 150, "triangle", 0.045);
      tone(523.25, 150, "triangle", 0.04, 0.12);
      tone(659.25, 160, "triangle", 0.04, 0.24);
      tone(783.99, 280, "triangle", 0.045, 0.36);
    },
  };
}
