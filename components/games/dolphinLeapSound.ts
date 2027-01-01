// Every note, splash and squeak in Dolphin Leap and the games built on its kit
// is made in the browser. There are no recordings to load or license.

export type DolphinLeapSoundSettings = { music: boolean; sound: boolean };

const storageKey = "mais-dolphin-leap-sound";
const musicVolume = 0.34;
const penta = [0, 2, 4, 7, 9];
const noteNumbers: Record<string, number> = { C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

export type GameSongName = "sea" | "street" | "stroll";
type Song = { beatsPerMinute: number; root: number; lead: "steelPan" | "marimba" | "whistle"; chords: string; melody: string };

/** The tunes from the Dolphin Leap, Taco Truck Rush and Pip's Oops prototypes. */
const songs: Record<GameSongName, Song> = {
  sea: {
    beatsPerMinute: 104, root: 60, lead: "steelPan",
    chords: "C G Am F C G F C Am F C G Am F G G",
    melody: `G4 . C5 E5 . G5 E5 .|D5 . B4 D5 . G5 D5 .|C5 . E5 A5 . G5 E5 .|F5 E5 C5 . A4 . C5 .|E5 . G5 E5 . C5 G4 .|B4 . D5 G5 . F5 D5 .|A5 . G5 F5 . E5 D5 .|C5 . . G4 C5 . . .|E5 . . . C5 . . .|A4 . . C5 . . F5 .|E5 . . . G5 . . .|D5 . . . . . B4 .|C5 . . E5 . . A5 .|A5 . G5 . F5 . C5 .|B4 . D5 . G5 . . .|G5 . F5 . D5 . B4 .`
  },
  street: {
    beatsPerMinute: 118, root: 67, lead: "marimba",
    chords: "G C D G G C D G Em C G D Em C D D",
    melody: `B4 D5 . G5 . D5 B4 .|C5 E5 . G5 . E5 C5 .|A4 D5 . F#5 . A5 F#5 .|G5 . D5 . B4 . . .|G5 G5 . F#5 . D5 B4 .|E5 E5 . D5 . C5 A4 .|F#5 . E5 D5 . C5 A4 .|G4 . B4 D5 G5 . . .|E5 . . G5 . . E5 .|E5 . . C5 . . G4 .|D5 . . B4 . . D5 .|A4 . . D5 . . . .|B4 . . E5 . . G5 .|E5 . G5 . E5 . C5 .|F#5 . A5 . F#5 . D5 .|A5 . . . . . . .`
  },
  stroll: {
    beatsPerMinute: 100, root: 65, lead: "whistle",
    chords: "F Dm Bb C F Dm C F Bb F Gm C Bb F C C",
    melody: `F4 . A4 . C5 . A4 .|D5 . . C5 A4 . . .|Bb4 . D5 . F5 . D5 .|E5 . C5 . G4 . . .|A4 . C5 . F5 . C5 .|F5 . E5 D5 . A4 . .|G4 Bb4 C5 . E5 . G5 .|F5 . . C5 F4 . . .|D5 . . . F5 . . .|C5 . . . A4 . . .|Bb4 . D5 . G5 . . .|E5 . . . C5 . . .|D5 . F5 . D5 . Bb4 .|C5 . . A4 . . F4 .|G4 . C5 . E5 . . .|G5 . E5 . C5 . . .`
  }
};

function readSong({ beatsPerMinute, chords, melody, ...song }: Song) {
  return {
    ...song,
    halfBeat: 60 / beatsPerMinute / 2,
    chords: chords.split(" ").map((name) => {
      const minor = name.endsWith("m");
      const base = noteNumbers[minor ? name.slice(0, -1) : name];
      return [base, base + (minor ? 3 : 4), base + 7];
    }),
    melody: melody.split("|").map((bar) => bar.split(" ").map((note) =>
      (note === "." ? null : noteNumbers[note.slice(0, -1)] + 12 * (Number(note.slice(-1)) + 1))))
  };
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const pentaNote = (step: number) => 12 * Math.floor(step / 5) + penta[((step % 5) + 5) % 5];

type ToneOptions = {
  volume?: number; attack?: number; decay?: number; type?: OscillatorType;
  out?: AudioNode; wobble?: number; wobbleRate?: number; lowpass?: number;
};
type HissOptions = { to?: number; q?: number; volume?: number; attack?: number; decay?: number; out?: AudioNode };

function createKit(context: AudioContext, { root, lead, chords, melody }: ReturnType<typeof readSong>) {
  const gain = (value: number, to: AudioNode) => {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(to);
    return node;
  };

  // The compressor keeps loud moments from hurting ears in headphones.
  const end = context.createDynamicsCompressor();
  end.threshold.value = -12;
  end.ratio.value = 5;
  end.attack.value = 0.004;
  end.release.value = 0.16;
  // 0.7 leaves headroom: the loudest moment, a winning leap, stays below 1.
  end.connect(gain(0.7, context.destination));
  const effects = gain(1.5, end);
  const music = gain(1, end);
  const band = gain(musicVolume, music);

  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  const echo = context.createBuffer(2, Math.floor(context.sampleRate * 1.1), context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = echo.getChannelData(channel);
    let last = 0;
    for (let index = 0; index < data.length; index += 1) {
      last = last * 0.55 + random() * 0.45;
      data[index] = last * (1 - index / data.length) ** 3.2;
    }
  }
  const room = context.createConvolver();
  room.buffer = echo;
  room.connect(end);
  effects.connect(gain(0.32, room));
  band.connect(gain(0.2, room));

  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const noiseData = noise.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) noiseData[index] = random();

  const envelope = (at: number, volume: number, attack: number, decay: number, out: AudioNode) => {
    const node = context.createGain();
    node.gain.setValueAtTime(0, at);
    node.gain.linearRampToValueAtTime(volume, at + attack);
    node.gain.exponentialRampToValueAtTime(0.0004, at + attack + decay);
    node.connect(out);
    return node;
  };

  const tone = (at: number, pitch: number | number[], options: ToneOptions = {}) => {
    const { volume = 0.2, attack = 0.004, decay = 0.3, type = "sine", out = effects, wobble = 0, wobbleRate = 7, lowpass } = options;
    const length = attack + decay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    (Array.isArray(pitch) ? pitch : [pitch]).forEach((value, index, all) => index
      ? oscillator.frequency.exponentialRampToValueAtTime(value, at + (length * 0.85 * index) / (all.length - 1))
      : oscillator.frequency.setValueAtTime(value, at));
    if (wobble) {
      const wobbler = context.createOscillator();
      wobbler.frequency.value = wobbleRate;
      const depth = context.createGain();
      depth.gain.value = wobble;
      wobbler.connect(depth);
      depth.connect(oscillator.frequency);
      wobbler.start(at);
      wobbler.stop(at + length);
    }
    let target: AudioNode = envelope(at, volume, attack, decay, out);
    if (lowpass) {
      const filter = context.createBiquadFilter();
      filter.frequency.value = lowpass;
      filter.connect(target);
      target = filter;
    }
    oscillator.connect(target);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  };

  const hiss = (at: number, pitch: number, options: HissOptions = {}) => {
    const { to = pitch, q = 1, volume = 0.2, attack = 0.004, decay = 0.2, out = effects } = options;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(pitch, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
    source.connect(filter);
    filter.connect(envelope(at, volume, attack, decay, out));
    source.start(at, (at * 1.7) % 1);
    source.stop(at + attack + decay + 0.02);
  };

  const marimba = (at: number, midi: number, volume = 0.3, out: AudioNode = effects) => {
    tone(at, hz(midi), { volume, decay: 0.5, out });
    tone(at, hz(midi) * 3.95, { volume: volume * 0.28, decay: 0.1, out });
    hiss(at, 1800, { volume: volume * 0.18, decay: 0.025, out });
  };
  const steelPan = (at: number, midi: number, volume = 0.3, out: AudioNode = effects) => {
    const pitch = hz(midi);
    tone(at, [pitch * 1.012, pitch], { volume, decay: 0.6, out });
    tone(at, pitch * 2.003, { volume: volume * 0.5, decay: 0.38, out });
    tone(at, pitch * 3.01, { volume: volume * 0.16, decay: 0.16, out });
  };
  const bell = (at: number, midi: number, volume = 0.2, out: AudioNode = effects) => {
    const pitch = hz(midi);
    tone(at, pitch, { volume, decay: 0.9, out });
    tone(at, pitch * 2.76, { volume: volume * 0.4, decay: 0.45, out });
    tone(at, pitch * 5.4, { volume: volume * 0.16, decay: 0.18, out });
  };

  const whistle = (at: number, midi: number, volume = 0.3, out: AudioNode = effects) => {
    const pitch = hz(midi + 12);
    tone(at, [pitch * 0.94, pitch, pitch], { volume: volume * 0.62, attack: 0.03, decay: 0.26, out, wobble: pitch * 0.012, wobbleRate: 6 });
    hiss(at, pitch, { q: 9, volume: volume * 0.16, attack: 0.02, decay: 0.2, out });
  };

  const strings = new Map<number, AudioBuffer>();
  const pluck = (at: number, midi: number, volume = 0.3, out: AudioNode = effects) => {
    let buffer = strings.get(midi);
    if (!buffer) {
      const period = Math.round(context.sampleRate / hz(midi));
      buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.9), context.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let index = 0; index < period; index += 1) data[index] = last = last * 0.45 + random() * 0.55;
      for (let index = period; index < data.length; index += 1) {
        data[index] = (data[index - period] + (index > period ? data[index - period - 1] : 0)) * 0.4965;
      }
      for (let index = 0; index < data.length; index += 1) data[index] *= 1 - index / data.length;
      strings.set(midi, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain(volume, out));
    source.start(at);
  };

  // The band grows: melody, strings and bass at first, then a new player joins as fish are eaten.
  const playStep = (count: number, at: number, level: number) => {
    const step = count % (melody.length * 8);
    const bar = step >> 3;
    const beat = step & 7;
    const chord = chords[bar];
    const note = melody[bar][beat];
    if (note !== null) ({ steelPan, marimba, whistle })[lead](at, note, 0.3, band);
    if (beat === 0 || beat === 4) tone(at, hz(36 + (chord[beat ? 2 : 0] % 12)), { type: "triangle", volume: 0.42, decay: 0.3, out: band, lowpass: 500 });
    if (beat === 2 || beat >= 6) chord.forEach((midi, index) => pluck(at + index * 0.012, 60 + (midi % 12), beat === 7 ? 0.16 : 0.3, band));
    if (level > 0) hiss(at, 6500, { q: 0.8, volume: beat % 2 ? 0.1 : 0.05, decay: 0.05, out: band });
    if (level > 1 && (beat === 0 || beat === 4)) tone(at, [130, 48], { volume: 0.5, decay: 0.14, out: band });
    if (level > 1 && (beat === 2 || beat === 6)) hiss(at, 1500, { q: 2.5, volume: 0.2, decay: 0.05, out: band });
    if (level > 2 && (beat === 1 || beat === 5)) bell(at, 72 + (chord[beat === 1 ? 1 : 2] % 12), 0.05, band);
    if (level > 4 && note !== null && beat % 2 === 0) marimba(at, note - 12, 0.14, band);
  };

  const duck = (at: number, seconds: number, to = 0.3) => {
    music.gain.cancelScheduledValues(at);
    music.gain.setTargetAtTime(to, at, 0.05);
    music.gain.setTargetAtTime(1, at + seconds, 0.25);
  };

  const play = {
    /** Pitch follows the place on the number line, so equal fractions share a note. */
    hop(at: number, place: number, whole: boolean) {
      const midi = root + pentaNote(Math.round(place * 5));
      marimba(at, midi, 0.5);
      tone(at, [240, 520], { volume: 0.1, decay: 0.07 });
      if (whole) bell(at, midi + 12, 0.17);
    },
    squeak(at: number, times = 1) {
      for (let index = 0; index < times; index += 1) {
        tone(at + index * 0.17, [1500, 2700, 2000], { volume: 0.15, attack: 0.015, decay: 0.13, wobble: 110, wobbleRate: 32 });
        tone(at + index * 0.17, [3000, 5400, 4000], { volume: 0.022, attack: 0.015, decay: 0.11 });
      }
    },
    splash(at: number, big: boolean) {
      const volume = big ? 1 : 0.6;
      hiss(at, 1400, { to: 350, q: 0.6, volume, attack: 0.01, decay: big ? 0.6 : 0.4 });
      hiss(at + 0.02, 5200, { to: 2600, q: 0.7, volume: volume * 0.4, decay: 0.3 });
      [0, 0.09, 0.16, 0.27, 0.35].slice(0, big ? 5 : 3).forEach((delay, index) =>
        tone(at + 0.14 + delay, [380 + index * 90, 900 + index * 120], { volume: 0.11, decay: 0.06 }));
    },
    tick(at: number, value: number, up: boolean) {
      marimba(at, root + pentaNote(Math.min(12, Math.max(0, value))), 0.32);
      tone(at, up ? [300, 620] : [620, 300], { volume: 0.09, decay: 0.06 });
    },
    gulp(at: number) {
      tone(at, [620, 240, 130], { volume: 0.4, decay: 0.16 });
      tone(at + 0.13, [180, 420], { volume: 0.28, decay: 0.07 });
      hiss(at, 900, { volume: 0.25, decay: 0.04 });
    },
    win(at: number, big: boolean) {
      duck(at, big ? 1.7 : 1.1, 0.15);
      (big ? [0, 4, 7, 12, 7, 12, 16, 19] : [0, 4, 7, 12]).forEach((step, index) => {
        marimba(at + index * 0.095, root + step, 0.19);
        pluck(at + index * 0.095, root + step - 12, 0.1);
      });
      const finish = at + (big ? 0.8 : 0.42);
      [0, 4, 7, 12].forEach((step) => {
        steelPan(finish, root + step, 0.06);
        bell(finish, root + 12 + step, 0.04);
      });
      for (let index = 0; index < (big ? 10 : 6); index += 1) bell(finish + 0.1 + index * 0.05, root + 24 + pentaNote(index), 0.035);
    },
    miss(at: number) {
      duck(at, 0.6);
      marimba(at, root + 7, 0.27);
      marimba(at + 0.15, root + 4, 0.27);
      tone(at + 0.3, [300, 190, 250], { volume: 0.2, decay: 0.28, wobble: 9, wobbleRate: 9 });
    },
    pop(at: number) {
      tone(at, [320, 980], { volume: 0.24, decay: 0.07 });
      marimba(at + 0.05, root + 12, 0.2);
    },
    happy(at: number) {
      marimba(at, root + 7, 0.3);
      marimba(at + 0.13, root + 12, 0.3);
    },
    /** One more thing counted or caught: each one sounds a step higher. */
    count(at: number, index: number) {
      marimba(at, root + pentaNote(Math.min(14, index)), 0.34);
      tone(at, [340, 900], { volume: 0.1, decay: 0.05 });
    },
    whoosh(at: number) {
      hiss(at, 500, { to: 2400, q: 1.2, volume: 0.55, attack: 0.12, decay: 0.3 });
      tone(at, [420, 1150], { volume: 0.08, attack: 0.08, decay: 0.3 });
    },
    dig(at: number) {
      [0, 0.13].forEach((delay) => {
        hiss(at + delay, 900, { to: 420, q: 0.8, volume: 0.6, decay: 0.1 });
        tone(at + delay, [150, 80], { volume: 0.3, decay: 0.09 });
      });
    },
    beam(at: number) {
      tone(at, [1300, 520], { type: "triangle", volume: 0.2, decay: 0.26, wobble: 40, wobbleRate: 24 });
      hiss(at, 3200, { to: 1200, volume: 0.14, decay: 0.2 });
    },
    bounce(at: number) {
      tone(at, [170, 420, 260], { type: "triangle", volume: 0.34, decay: 0.34, wobble: 40, wobbleRate: 17 });
    }
  };

  return { band, duck, play, playStep };
}

type Kit = ReturnType<typeof createKit>;
type Sounds = Kit["play"];
type AfterStart<F> = F extends (at: number, ...rest: infer Rest) => void ? Rest : never;

export function readDolphinLeapSoundSettings(): DolphinLeapSoundSettings {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}") as Partial<DolphinLeapSoundSettings> | null;
    return { music: saved?.music !== false, sound: saved?.sound !== false };
  } catch {
    return { music: true, sound: true };
  }
}

/** Silent until `wake` runs inside a tap or key press, as browsers require. */
export function createDolphinLeapSound(initial: DolphinLeapSoundSettings, songName: GameSongName = "sea") {
  const song = readSong(songs[songName]);
  let settings = initial;
  let context: AudioContext | null = null;
  let kit: Kit | null = null;
  let timer = 0;
  let step = 0;
  let nextStepAt = 0;
  let level = 0;
  let closed = false;

  const scheduleMusic = () => {
    if (!context || !kit || !settings.music || context.state !== "running") return;
    if (nextStepAt < context.currentTime) nextStepAt = context.currentTime + 0.06;
    while (nextStepAt < context.currentTime + 0.25) {
      kit.playStep(step, nextStepAt, level);
      step += 1;
      nextStepAt += song.halfBeat;
    }
  };

  const onVisibility = () => {
    if (!context || closed) return;
    void (document.hidden ? context.suspend() : context.resume()).catch(() => undefined);
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    wake() {
      if (closed) return;
      try {
        if (!context) {
          const AudioContextClass = window.AudioContext
            ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!AudioContextClass) return;
          context = new AudioContextClass();
          kit = createKit(context, song);
          kit.band.gain.value = settings.music ? musicVolume : 0;
          timer = window.setInterval(scheduleMusic, 60);
        }
        if (context.state !== "running" && !document.hidden) void context.resume().catch(() => undefined);
      } catch {
        // The game plays the same without sound.
      }
    },
    play<Name extends keyof Sounds>(name: Name, delay: number, ...rest: AfterStart<Sounds[Name]>) {
      if (!context || !kit || !settings.sound || closed) return;
      (kit.play[name] as (at: number, ...values: unknown[]) => void)(context.currentTime + 0.01 + delay, ...rest);
    },
    quietMusic(seconds: number) {
      if (context && kit && !closed) kit.duck(context.currentTime, seconds, 0.35);
    },
    setLevel(next: number) {
      level = next;
    },
    setSettings(next: DolphinLeapSoundSettings) {
      settings = next;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // The choice still holds until the page closes.
      }
      if (context && kit && !closed) kit.band.gain.setTargetAtTime(next.music ? musicVolume : 0, context.currentTime, 0.04);
    },
    close() {
      closed = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      void context?.close().catch(() => undefined);
    }
  };
}

export type DolphinLeapSound = ReturnType<typeof createDolphinLeapSound>;
