/**
 * Bateria e instrumentos MIDI-like do Ritmo, sintetizados em tempo real no WebAudio (sem assets):
 * piano, piano elétrico, marimba e sinos nas faixas; base com bumbo, caixa, chimbal, baixo e
 * acordes (Am–F–C–G) num loop de 112 BPM sincronizado com a música.
 */
const LANE_FREQUENCIES = [523.25, 587.33, 659.25, 783.99] as const; // C5 D5 E5 G5
const BPM = 112;
const STEP_SECONDS = 60 / BPM / 4; // semicolcheia
const BASS_ROOTS = [55.0, 43.65, 65.41, 49.0] as const; // A1 F1 C2 G1
const CHORDS = [
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [261.63, 329.63, 392.0],
  [196.0, 246.94, 293.66],
] as const;

export function createRitmoSound() {
  let context: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  let enabled = true;
  let active = false;
  let timerId: number | null = null;
  let nextStepAt = 0;
  let stepIndex = 0;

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

  function wake(audio: AudioContext) {
    if (audio.state === "suspended") void audio.resume();
  }

  function getNoise(audio: AudioContext): AudioBuffer {
    if (noise) return noise;
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.5), audio.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 123456789;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = seed / 0x3fffffff - 1;
    }
    noise = buffer;
    return buffer;
  }

  function envelope(
    audio: AudioContext,
    when: number,
    attack: number,
    decay: number,
    peak: number,
    hold = 0,
  ): GainNode {
    const gain = audio.createGain();
    const start = Math.max(when, audio.currentTime);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + attack);
    if (hold > 0) {
      gain.gain.setValueAtTime(Math.max(0.0002, peak), start + attack + hold);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + hold + decay);
    return gain;
  }

  function tone(
    audio: AudioContext,
    frequency: number,
    when: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
    lowpass?: number,
  ) {
    const start = Math.max(when, audio.currentTime);
    const oscillator = audio.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
    if (slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }
    const gain = envelope(audio, start, 0.006, duration, volume);
    let last: AudioNode = oscillator;
    if (lowpass !== undefined) {
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(lowpass, start);
      oscillator.connect(filter);
      last = filter;
    }
    last.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  }

  function fm(
    audio: AudioContext,
    carrierFrequency: number,
    when: number,
    duration: number,
    ratio: number,
    index: number,
    volume: number,
  ) {
    const start = Math.max(when, audio.currentTime);
    const carrier = audio.createOscillator();
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(carrierFrequency, start);
    const modulator = audio.createOscillator();
    modulator.type = "sine";
    modulator.frequency.setValueAtTime(carrierFrequency * ratio, start);
    const modGain = audio.createGain();
    modGain.gain.setValueAtTime(carrierFrequency * index, start);
    modGain.gain.exponentialRampToValueAtTime(
      Math.max(0.01, carrierFrequency * index * 0.12),
      start + duration,
    );
    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    const gain = envelope(audio, start, 0.004, duration, volume);
    carrier.connect(gain);
    gain.connect(audio.destination);
    carrier.start(start);
    modulator.start(start);
    carrier.stop(start + duration + 0.04);
    modulator.stop(start + duration + 0.04);
  }

  function noiseHit(
    audio: AudioContext,
    when: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    frequency: number,
    q = 0.8,
  ) {
    const start = Math.max(when, audio.currentTime);
    const source = audio.createBufferSource();
    source.buffer = getNoise(audio);
    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, start);
    filter.Q.setValueAtTime(q, start);
    const gain = envelope(audio, start, 0.002, duration, volume);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(start);
    source.stop(start + duration + 0.03);
  }

  function kick(audio: AudioContext, when: number, volume: number) {
    tone(audio, 150, when, 0.16, "sine", volume, 45);
  }

  function snare(audio: AudioContext, when: number, volume: number) {
    noiseHit(audio, when, 0.13, volume, "bandpass", 1900, 0.9);
    tone(audio, 185, when, 0.08, "triangle", volume * 0.5, 120);
  }

  function hat(audio: AudioContext, when: number, volume: number) {
    noiseHit(audio, when, 0.035, volume, "highpass", 7200, 1);
  }

  function bass(
    audio: AudioContext,
    frequency: number,
    when: number,
    duration: number,
    volume: number,
  ) {
    tone(audio, frequency, when, duration, "triangle", volume, undefined, 420);
    tone(audio, frequency, when, duration * 0.7, "sawtooth", volume * 0.22, undefined, 280);
  }

  function epianoNote(
    audio: AudioContext,
    frequency: number,
    when: number,
    duration: number,
    volume: number,
  ) {
    fm(audio, frequency, when, duration, 2, 1.15, volume);
    tone(audio, frequency * 4, when, Math.min(0.12, duration), "sine", volume * 0.16);
  }

  function playLane(
    audio: AudioContext,
    lane: number,
    when: number,
    perfect: boolean,
    combo: number,
  ) {
    const frequency = LANE_FREQUENCIES[lane] ?? LANE_FREQUENCIES[0];
    const boost = perfect ? 1.2 : 1;
    if (lane === 0) {
      // Piano acústico: parciais que decaem em tempos diferentes.
      tone(audio, frequency, when, 0.34, "triangle", 0.065 * boost);
      tone(audio, frequency * 2, when + 0.004, 0.23, "sine", 0.032 * boost);
      tone(audio, frequency * 3, when + 0.006, 0.15, "sine", 0.014 * boost);
      tone(audio, frequency * 4.02, when + 0.008, 0.09, "sine", 0.007 * boost);
    } else if (lane === 1) {
      // Piano elétrico com FM e "tine".
      fm(audio, frequency, when, 0.36, 2, 1.4 * boost, 0.056 * boost);
      tone(audio, frequency * 4, when, 0.13, "sine", 0.014 * boost);
      if (perfect) fm(audio, frequency * 2, when + 0.01, 0.24, 2, 0.9, 0.018);
    } else if (lane === 2) {
      // Marimba: ataque de madeira e harmônico rápido.
      tone(audio, frequency, when, 0.22, "sine", 0.068 * boost);
      tone(audio, frequency * 3.9, when, 0.08, "sine", 0.024 * boost);
      noiseHit(audio, when, 0.03, 0.012, "highpass", 2400, 0.7);
      if (perfect) tone(audio, frequency * 2, when + 0.01, 0.16, "sine", 0.02);
    } else {
      // Sinos/vibrafone: parciais inarmônicos e cauda mais longa.
      tone(audio, frequency, when, 0.46, "sine", 0.05 * boost);
      tone(audio, frequency * 2.76, when, 0.28, "sine", 0.019 * boost);
      tone(audio, frequency * 5.4, when, 0.16, "sine", 0.008 * boost);
      if (perfect) tone(audio, frequency * 1.5, when + 0.02, 0.3, "sine", 0.018);
    }
    if (combo >= 5) tone(audio, frequency * 2, when + 0.03, 0.14, "sine", 0.012);
    if (combo >= 10) tone(audio, frequency * 3, when + 0.05, 0.16, "sine", 0.01);
  }

  function scheduleStep(audio: AudioContext, index: number, when: number) {
    const step = index % 16;
    const bar = Math.floor(index / 16) % 4;
    if (step === 0 || step === 8) kick(audio, when, 0.11);
    if (step === 4 || step === 12) snare(audio, when, 0.045);
    if (step % 2 === 0) hat(audio, when, step % 4 === 0 ? 0.015 : 0.009);
    const root = BASS_ROOTS[bar] ?? BASS_ROOTS[0];
    if (step === 0 || step === 8) bass(audio, root, when, 0.26, 0.055);
    if (step === 6 || step === 14) bass(audio, root * 1.5, when, 0.16, 0.036);
    const chord = CHORDS[bar] ?? CHORDS[0];
    if (step === 0) {
      for (const note of chord) epianoNote(audio, note, when, 0.95, 0.017);
    }
    if (step === 2 || step === 6 || step === 10 || step === 14) {
      const arp = chord[(step / 2 + bar) % chord.length] ?? chord[0];
      epianoNote(audio, arp * 2, when, 0.2, 0.014);
    }
  }

  function schedule() {
    const audio = ensure();
    if (!audio || timerId === null) return;
    while (nextStepAt < audio.currentTime + 0.18) {
      scheduleStep(audio, stepIndex, nextStepAt);
      stepIndex += 1;
      nextStepAt += STEP_SECONDS;
    }
  }

  function startBacking() {
    if (timerId !== null) return;
    const audio = ensure();
    if (!audio) return;
    wake(audio);
    nextStepAt = audio.currentTime + 0.06;
    stepIndex = 0;
    timerId = window.setInterval(schedule, 40);
    schedule();
  }

  function stopBacking() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  return {
    setEnabled(value: boolean) {
      enabled = value;
      if (!value) stopBacking();
      else if (active) startBacking();
    },
    setActive(value: boolean) {
      active = value;
      if (value && enabled) startBacking();
      else stopBacking();
    },
    start() {
      if (!enabled) return;
      const audio = ensure();
      if (!audio) return;
      wake(audio);
      const now = audio.currentTime + 0.02;
      epianoNote(audio, 523.25, now, 0.2, 0.045);
      epianoNote(audio, 659.25, now + 0.09, 0.2, 0.045);
      epianoNote(audio, 783.99, now + 0.18, 0.32, 0.05);
    },
    hit(lane: number, perfect: boolean, combo: number) {
      if (!enabled) return;
      const audio = ensure();
      if (!audio) return;
      wake(audio);
      playLane(audio, lane, audio.currentTime + 0.006, perfect, combo);
    },
    miss() {
      if (!enabled) return;
      const audio = ensure();
      if (!audio) return;
      wake(audio);
      noiseHit(audio, audio.currentTime, 0.1, 0.03, "lowpass", 420, 0.7);
      tone(audio, 180, audio.currentTime, 0.14, "sawtooth", 0.025, 110);
    },
    wrong() {
      if (!enabled) return;
      const audio = ensure();
      if (!audio) return;
      wake(audio);
      tone(audio, 130, audio.currentTime, 0.1, "square", 0.022, 95, 600);
    },
    finish() {
      stopBacking();
      if (!enabled) return;
      const audio = ensure();
      if (!audio) return;
      wake(audio);
      const now = audio.currentTime + 0.02;
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        epianoNote(audio, frequency, now + index * 0.11, 0.5, 0.05);
      });
    },
    dispose() {
      stopBacking();
      if (context) {
        void context.close();
        context = null;
        noise = null;
      }
    },
  };
}
