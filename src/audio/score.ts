// The rising sixth and answer from Mohammad’s oulabi.dev score.
// Each group is [beat, MIDI note, length in beats]. Two eight-bar phrases
// let the air between notes vary on a long visit.
const MEL_A = [
  [0, 69, 0.5, 0.5, 78, 1.5, 2, 76, 0.5, 2.5, 74, 0.5, 3, 76, 1],
  [0, 73, 0.5, 0.5, 81, 1.5, 2, 79, 0.5, 2.5, 78, 0.5, 3, 76, 1],
  [0, 74, 0.5, 0.5, 83, 1.5, 2, 81, 0.5, 2.5, 78, 0.5, 3, 74, 1],
  [0, 79, 1, 1, 78, 0.5, 1.5, 76, 0.5, 2, 74, 2],
  [0, 69, 0.5, 0.5, 78, 1.5, 2, 76, 0.5, 2.5, 74, 0.5, 3, 76, 1],
  [0, 71, 0.5, 0.5, 79, 1.5, 2, 78, 0.5, 2.5, 76, 0.5, 3, 74, 1],
  [0, 76, 1, 1, 79, 1, 2, 78, 1, 3, 76, 1],
  [0, 76, 1, 1, 74, 1, 2, 73, 2],
];
const MEL_B = [
  [0, 78, 2, 2, 76, 1, 3, 74, 1],
  [0, 76, 3, 3, 73, 1],
  [0, 74, 2, 2, 73, 1, 3, 71, 1],
  [0, 71, 2, 2, 69, 2],
  [0, 69, 0.5, 0.5, 78, 1.5, 2, 76, 2],
  [0, 71, 0.5, 0.5, 79, 1.5, 2, 78, 2],
  [0, 79, 1, 1, 78, 1, 2, 76, 1, 3, 74, 1],
  [0, 76, 2, 2, 73, 2],
];
const chords = [
  [38, 50, 57, 62, 66, 69],
  [37, 52, 57, 61, 64, 69],
  [35, 50, 54, 59, 62, 69],
  [31, 50, 55, 59, 62, 66],
  [42, 50, 57, 62, 66, 69],
  [31, 50, 55, 59, 62, 67],
  [40, 52, 55, 59, 62, 67],
  [33, 52, 57, 62, 64, 69],
];
const beat = 60 / 88;
export const eighth = beat / 2;
const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);
const ease = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

// Gains depend on where the camera actually is. Time controls the orchestra
// and the river, never the chapter. The same rule applies on the way back.
export function mixAt(at: number, door = 0) {
  const near = ease(at / 1.02),
    page = ease((at - 1.06) / 0.73),
    road = ease((at - 2.21) / 0.68),
    walk = ease((at - 3.05) / 0.43),
    path = ease((at - 3.73) / 0.52);
  const mill = near * (1 - page);
  const desk = ease((at - 4.43) / 0.72);
  const window = ease((at - 6.05) / 0.83);
  const open = (1 - door * 0.66) * (1 - 0.84 * desk);
  return {
    river:
      open * ((0.26 + 0.74 * near) * (1 - page) + road * (0.27 - 0.21 * walk + 0.06 * path)) +
      0.23 * window,
    breeze: open * (0.65 * (1 - page) + road * 0.61) + 0.18 * window,
    birds:
      open * ((1 - near * 0.91) * (1 - page) + road * (0.28 + 0.62 * walk - 0.68 * path)) +
      0.57 * window,
    timber: mill * 0.89 * (1 - door) + door * 0.94 + 0.19 * window,
    graphite: page * (1 - road) + road * (1 - walk) * 0.28 + 0.57 * desk * (1 - window),
    flute:
      open * ((1 - 0.75 * near) * (1 - page) + road * (0.39 + 0.55 * walk - 0.66 * path)) +
      0.38 * window,
    keys: 0.1 + 0.91 * page - 0.84 * road + 0.58 * path + 0.15 * desk - 0.55 * window,
    lute: 0.4 + mill * 0.55 - 0.32 * page + road * 0.81 - 0.46 * path - 0.18 * desk + 0.49 * window,
    viola: 0.46 - 0.24 * page + 0.55 * road - 0.38 * path - 0.09 * desk + 0.33 * window,
    pace: (1 - desk) * road * (0.34 + 0.66 * walk - 0.87 * path),
  };
}
// Let the river, the writing and the turn of the leaf each have a
// little space in the music. Reversing the camera retraces these gains.
export function musicLevel(at: number, door = 0) {
  const range = (a: number, b: number, c: number, d: number) =>
    ease((at - a) / (b - a)) * (1 - ease((at - c) / (d - c)));
  const wheel = range(0.28, 0.87, 1.1, 1.53);
  const hand = range(1.42, 1.92, 2.06, 2.49);
  const drawing = range(2.39, 2.61, 2.84, 3.21) + range(3.68, 3.91, 4.13, 4.31);
  const studio = range(4.4, 4.98, 6.34, 6.91);
  return 0.87 - 0.13 * wheel - 0.18 * hand - 0.17 * drawing - 0.21 * studio - 0.12 * door;
}
export function createScore(ctx: AudioContext) {
  const gain = (amount: number, output: AudioNode | AudioParam | null) => {
    const g = ctx.createGain();
    g.gain.value = amount;
    if (output instanceof AudioParam) g.connect(output);
    else if (output) g.connect(output);
    return g;
  };
  const out = gain(0, ctx.destination);
  const lowCut = ctx.createBiquadFilter();
  lowCut.type = "highpass";
  lowCut.frequency.value = 48;
  lowCut.Q.value = 0.4;
  lowCut.connect(out);
  const room = gain(0.89, lowCut);
  const relief = gain(1, lowCut);
  const music = gain(0.87, relief);
  let seed = 14953;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function noise(length: number, decay = 0) {
    const b = ctx.createBuffer(2, Math.round(ctx.sampleRate * length), ctx.sampleRate);
    for (let i = 0; i < 2; i++) {
      const data = b.getChannelData(i);
      let prev = 0;
      for (let j = 0; j < data.length; j++) {
        const x = 2 * random() - 1;
        prev = 0.61 * prev + 0.39 * x;
        data[j] = decay ? prev * Math.exp((-decay * j) / data.length) * Math.min(1, j / 730) : x;
      }
    }
    return b;
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = noise(2.8, 6.2);
  music.connect(reverb);
  reverb.connect(gain(0.28, relief));
  const air = noise(4.8);
  const channels: Record<string, GainNode> = {};
  for (const k in mixAt(0))
    channels[k] = gain(
      0,
      ["river", "breeze", "graphite", "birds", "pace", "timber"].includes(k) ? room : music,
    );
  const lastMix: Record<string, number> = {};
  let previous: number | null = null,
    level = 0.87,
    walkingUntil = -1;
  function scene(t: number, at: number, door = 0) {
    const mix = mixAt(at, door);
    const volume = musicLevel(at, door);
    if (Math.abs(volume - level) > 0.0001) {
      music.gain.setTargetAtTime(volume, t, 0.094);
      level = volume;
    }
    // A stopped walker shouldn't keep making footfalls. Nor should
    // skipping a whole chapter fire all the effects at once.
    if (previous !== null && Math.abs(at - previous) < 0.34) {
      if (Math.abs(at - previous) > 0.00012) walkingUntil = t + 0.13;
      for (const [mark, kind] of [
        [1.33, "wood"],
        [1.79, "pencil"],
        [2.57, "pencil"],
        [2.78, "pencil"],
        [3.93, "pencil"],
        [4.76, "binding"],
      ] as const) {
        if (at >= mark !== previous >= mark) cue(kind, t);
      }
    }
    previous = at;
    if (t >= walkingUntil) mix.pace = 0;
    // Occasional quiet pencil strokes only in the maker's study.
    mix.graphite *= at < 2.32 ? 0.64 : 0;
    for (const k of Object.keys(mix) as (keyof typeof mix)[]) {
      if (Math.abs(mix[k] - lastMix[k]) < 0.00005) continue;
      lastMix[k] = mix[k];
      channels[k].gain.setTargetAtTime(mix[k], t, 0.095);
    }
  }
  function volume(t: number, value: number) {
    out.gain.setTargetAtTime(value * 0.84, t, value ? 0.115 : 0.034);
  }
  function band(
    output: AudioNode | null,
    t: number,
    frequency: number,
    q: number,
    loudness: number,
    duration = 0,
    end = frequency,
  ) {
    const src = ctx.createBufferSource();
    src.buffer = air;
    src.loop = true;
    src.start(t, random() * 4);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(frequency, t);
    filter.Q.value = q;
    const env = gain(duration ? 0 : loudness, output);
    src.connect(filter);
    filter.connect(env);
    if (duration) {
      filter.frequency.exponentialRampToValueAtTime(end, t + duration);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(loudness, t + duration * 0.14);
      env.gain.exponentialRampToValueAtTime(0.00003, t + duration);
      src.stop(t + duration + 0.02);
    } else {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.06 + random() * 0.24;
      lfo.connect(gain(loudness * 0.21, env.gain));
      lfo.start();
    }
  }
  band(channels.river, 0, 470, 0.8, 0.163);
  band(channels.river, 0, 2490, 0.73, 0.046);
  band(channels.breeze, 0, 282, 1.1, 0.087);
  const wave = (partials: number[]) =>
    ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));
  const wind = wave([0, 1, 0.135, 0.075, 0.016, 0.011, 0.006]);
  const string = wave([0, 1, 0.52, 0.25, 0.18, 0.1, 0.083, 0.06, 0.023, 0.016, 0.013]);
  const pluck = wave([0, 1, 0.47, 0.23, 0.09, 0.068, 0.02, 0.005, 0.026]);
  const felt = wave([0, 1, 0.3, 0.15, 0.077, 0.021, 0.009]);
  const ring = wave([0, 1, 0.03, 0.06, 0.01, 0.13]);
  function tone(
    bus: AudioNode,
    start: number,
    hz0: number,
    shape: PeriodicWave | null,
    level: number,
    attack: number,
    hold: number,
    tail: number,
    pan = 0,
    bend = 0,
    vibrato = 0,
  ) {
    const osc = ctx.createOscillator();
    if (shape) osc.setPeriodicWave(shape);
    osc.frequency.setValueAtTime(hz0 + bend, start);
    if (bend)
      osc.frequency.exponentialRampToValueAtTime(hz0, start + Math.min(0.124, attack + hold));
    const finish = start + attack + hold + tail;
    if (vibrato) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 4.54 + random() * 0.78;
      const depth = gain(0, osc.detune);
      depth.gain.setTargetAtTime(vibrato, start + attack, 0.16);
      lfo.connect(depth);
      lfo.start(start);
      lfo.stop(finish);
    }
    const position = ctx.createStereoPanner();
    position.pan.value = pan;
    const env = gain(0, position);
    position.connect(bus);
    osc.connect(env);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(level, start + attack);
    env.gain.linearRampToValueAtTime(0.91 * level, start + attack + hold);
    env.gain.exponentialRampToValueAtTime(0.000025, finish);
    osc.start(start);
    osc.stop(finish + 0.001);
  }
  function harp(bus: AudioNode, at: number, key: number, amp: number, pan: number) {
    const f = hz(key);
    tone(bus, at, f, pluck, amp, 0.009, 0.029, 1.88, pan, f * 0.003);
    tone(bus, at, 2.007 * f, null, amp * 0.27, 0.005, 0.01, 0.57, pan);
    tone(bus, at + 0.01, f * 0.998, null, amp * 0.31, 0.026, 0.013, 2.33, pan * 0.56);
  }
  function ink(bus: AudioNode, t: number) {
    band(bus, t, 3500, 1.63, 0.046, 0.24, 2150);
    band(bus, t + 0.095, 1860, 2, 0.06, 0.16, 3620);
    band(bus, t + 0.234, 2970, 1.1, 0.032, 0.21, 2300);
  }
  let chord = chords[0];
  const recent = new Map();
  function cue(kind: string, t: number) {
    if (t - (recent.get(kind) ?? -2) < (kind === "pencil" ? 0.27 : 0.39)) return;
    recent.set(kind, t);
    if (kind === "unfold") {
      band(room, t, 612, 0.87, 0.12, 0.45, 1805);
      band(room, t + 0.28, 1720, 1.35, 0.062, 0.31, 358);
      for (const [n, delay] of [
        [1, 0.07],
        [3, 0.19],
        [4, 0.35],
        [5, 0.58],
      ]) {
        const f = hz(chord[n] + 12);
        tone(room, t + delay, f, ring, 0.043, 0.019, 0.048, 1.76, (n - 3) * 0.23);
        tone(room, t + delay, f * 2.02, null, 0.006, 0.007, 0.029, 0.58, (n - 3) * 0.23);
      }
    }
    // Only dip the melody. The air and water carry through the gesture.
    const held = kind === "page" ? 0.46 : kind === "pencil" ? 0.29 : 0.18;
    const gain = relief.gain;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(kind === "page" ? 0.56 : kind === "pencil" ? 0.67 : 0.78, t, 0.035);
    gain.setTargetAtTime(1, t + held, 0.196);
    if (kind === "wood" || kind === "latch") {
      const f = kind === "wood" ? 167 : 232;
      tone(room, t, f, pluck, 0.072, 0.004, 0.008, 0.21, -0.2, 41);
      tone(room, t + 0.079, 1.66 * f, wind, 0.034, 0.006, 0.014, 0.14, 0.16, 28);
      band(room, t + 0.025, 846, 1.6, 0.066, 0.25, 425);
    }
    if (kind === "binding") {
      band(room, t, 434, 0.75, 0.107, 0.39, 1040);
      band(room, t + 0.08, 1250, 1.3, 0.066, 0.33, 640);
    }
    if (kind === "ripple") {
      band(room, t, 1170, 0.97, 0.082, 0.31, 420);
      for (let i = 0; i < 3; i++) {
        const f = hz(chord[2 + i] + 12);
        tone(
          room,
          t + i * 0.074,
          f,
          wind,
          0.052 / (1 + i),
          0.012,
          0.052,
          0.48,
          0.12 - i * 0.1,
          -0.29 * f,
        );
      }
    }
    if (kind === "pencil") {
      ink(room, t);
      band(room, t, 4110, 1.68, 0.089, 0.29, 1950);
      band(room, t + 0.073, 2120, 1.28, 0.049, 0.27, 3680);
      band(room, t + 0.25, 3108, 1.04, 0.074, 0.24, 1270);
    }
    if (kind === "paperDown") {
      band(room, t, 412, 0.83, 0.156, 0.256, 149);
      band(room, t + 0.034, 3820, 1.45, 0.055, 0.163, 1250);
    }
    if (kind === "page") {
      // Dry edge at the fingertip, moving air, the soft landing of the leaf.
      band(room, t, 3640, 1.3, 0.085, 0.17, 1390);
      band(room, t + 0.025, 890, 0.85, 0.18, 0.56, 3400);
      band(room, t + 0.105, 2030, 1.3, 0.087, 0.44, 630);
      band(room, t + 0.183, 970, 0.65, 0.101, 0.35, 359);
    }
    if (kind === "apple" || kind === "delivery") {
      const notes = kind === "apple" ? [3, 4] : [2, 3, 5];
      notes.forEach((n, i) => {
        const f = hz(chord[n] + 12);
        tone(room, t + 0.116 * i, f, ring, 0.048, 0.012, 0.04, 1.77, 0.24);
        tone(room, t + 0.116 * i, 2.39 * f, null, 0.006, 0.008, 0.04, 0.44, 0.22);
      });
    }
  }
  function play(n: number, t: number) {
    const i = Math.floor(n / 8) % 8,
      j = n % 8,
      a = channels;
    const round = Math.floor(n / 64) % 3;
    const bar = chords[i].slice();
    if (i === 7 && j >= 4) bar[3] = 61;
    chord = bar;
    if (j === 0) {
      tone(music, t, hz(bar[0]), felt, 0.088, 0.096, beat * 1.23, 2.86, -0.055);
      [2, 3, 4].forEach((k, v) => {
        const f = hz(bar[k]);
        const pan = [-0.39, 0.12, 0.41][v];
        tone(a.viola, t + 0.058 * v, f, string, 0.045, 0.39, beat * 2.35, 1.9, pan, -0.6, 5);
        tone(a.viola, t + 0.04 * v, f * 1.0035, felt, 0.031, 0.52, beat * 2.2, 1.8, -pan, 0.5, 3);
      });
      harp(music, t, bar[1], 0.071, -0.26);
    }
    const strings = round === 1 ? [1, 3, 2, 4, 3, 5, 4, 2] : [1, 2, 4, 3, 2, 5, 4, 3];
    const q = strings[j];
    harp(
      a.lute,
      t + (j % 2 ? 0.023 : 0),
      bar[q],
      j === 0 ? 0.064 : j % 2 ? 0.071 : 0.098,
      q * 0.18 - 0.67,
    );
    if (j === 2 || j === 5 || j === 7) harp(a.keys, t, bar[q], 0.061, 0.26);
    const notes = (round === 0 ? MEL_A : MEL_B)[i];
    for (let k = 0; k < notes.length; k += 3) {
      if (notes[k] * 2 !== j) continue;
      const f = hz(notes[k + 1]),
        len = beat * notes[k + 2];
      if (round !== 2 || i === 3 || i >= 6) {
        tone(a.flute, t, f, wind, 0.082, 0.087, len * 0.72, 0.37, 0.13, -f * 0.016, 10);
        band(a.flute, t, 1450, 1.4, 0.015, len, 1770);
      }
      tone(a.keys, t, f * 0.5, felt, 0.117, 0.016, 0.03, 2.34, -0.16, 1.23);
      tone(a.keys, t, f * 1.002, null, 0.031, 0.01, 0.018, 1.08, -0.19);
      tone(a.keys, t, f * 0.501, null, 0.049, 0.024, 0.08, 2.92, 0.25);
    }
    if (j % 2 === 0) {
      const f = j % 4 === 0 ? 128 : 181;
      tone(a.timber, t, f, pluck, 0.061, 0.005, 0.007, 0.22, -0.29, 54);
      tone(a.timber, t + 0.013, f * 2.76, wind, 0.029, 0.003, 0.004, 0.12, -0.24, -21);
      band(a.timber, t + 0.041, 720, 0.85, 0.086, 0.53, 495);
      band(a.pace, t, 390, 0.75, 0.141, 0.21, 161);
      band(a.pace, t + 0.035, 2600, 0.69, 0.029, 0.13, 1400);
      if (j === 0 || j === 4) tone(a.pace, t, 92, wind, 0.061, 0.012, 0.014, 0.33, 0.15, 59);
    }
    if (n % 19 === 2 || n % 19 === 5 || n % 19 === 7) ink(a.graphite, t);
    if (n % 31 === 2 || n % 37 === 10) {
      const pan = random() - 0.5;
      for (let v = 0; v < 3; v++) {
        const f = 1730 + random() * 608;
        tone(a.birds, t + 0.175 * v, f, null, 0.015, 0.031, 0.053, 0.11, pan, v === 1 ? 419 : -461);
      }
    }
  }
  return { scene, play, volume, cue };
}
