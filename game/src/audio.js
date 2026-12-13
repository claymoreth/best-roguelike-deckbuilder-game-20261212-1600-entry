// GILDED REQUIEM audio — fully synthesized, no files, no network.
// MUSIC: a real composed loop, not a drone. Four-bar chord progression
// (A minor cathedral: i–VI–III–VII; boss: i–VI–iv–V) with five voices —
// string pad, harp arpeggio, bass, bell/choir melody, percussion —
// scheduled note-by-note with a lookahead clock. Three intensities:
// calm (menu/map/shop/rest), battle, boss. Convolution reverb + dotted
// delay, master compressor, mute persisted.
let ctx = null, master = null, musicBus = null, verb = null, echo = null;
export let muted = (() => { try { return localStorage.getItem('gr-muted') === '1'; } catch { return false; } })();

function impulse(dur = 2.4, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}
function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.24;
    comp.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(comp);
    // Reverb send (cathedral) + dotted-eighth echo send.
    verb = ctx.createConvolver(); verb.buffer = impulse();
    const verbGain = ctx.createGain(); verbGain.gain.value = 0.55;
    verb.connect(verbGain); verbGain.connect(master);
    echo = ctx.createDelay(1); echo.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.34;
    const echoFilter = ctx.createBiquadFilter(); echoFilter.type = 'lowpass'; echoFilter.frequency.value = 2400;
    const echoGain = ctx.createGain(); echoGain.gain.value = 0.32;
    echo.connect(echoFilter); echoFilter.connect(fb); fb.connect(echo);
    echoFilter.connect(echoGain); echoGain.connect(master); echoGain.connect(verb);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.62; musicBus.connect(master);
    return true;
  } catch { return false; }
}
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('gr-muted', m ? '1' : '0'); } catch { /* private mode */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.03);
}

// ---- small synth helpers (all envelope-shaped, nothing sustains forever) ----
const mf = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
function voice({ midi, t, dur, type = 'sine', vol = 0.1, attack = 0.01, detune = 0, dest = musicBus, send = 0, echoSend = 0, vibrato = 0, slide = 0 }) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(mf(midi), t);
  if (slide) o.frequency.exponentialRampToValueAtTime(mf(midi + slide), t + dur);
  o.detune.value = detune;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest);
  if (send > 0) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(verb); }
  if (echoSend > 0) { const s = ctx.createGain(); s.gain.value = echoSend; g.connect(s); s.connect(echo); }
  if (vibrato > 0) {
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2;
    const lg = ctx.createGain(); lg.gain.value = 0;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(vibrato, t + Math.min(0.5, dur * 0.6));
    lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.1);
  }
  o.start(t); o.stop(t + dur + 0.1);
  return g;
}
function noiseHit(t, dur, vol, freq, q = 0.8, type = 'bandpass') {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(musicBus);
  const s = ctx.createGain(); s.gain.value = 0.25; g.connect(s); s.connect(verb);
  src.start(t);
}
function kick(t, vol = 0.5) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(128, t);
  o.frequency.exponentialRampToValueAtTime(44, t + 0.16);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.3);
}

// ---- composition data ----
// Chords as midi triads (root position, warm register) + bass root.
const PROG = {
  calm:   [{ bass: 33, chord: [57, 60, 64] }, { bass: 29, chord: [53, 57, 60] }, { bass: 36, chord: [55, 60, 64] }, { bass: 31, chord: [55, 59, 62] }], // Am F C G
  battle: [{ bass: 33, chord: [57, 60, 64] }, { bass: 29, chord: [53, 57, 60] }, { bass: 36, chord: [55, 60, 64] }, { bass: 31, chord: [55, 59, 62] }],
  boss:   [{ bass: 33, chord: [57, 60, 64] }, { bass: 29, chord: [53, 57, 60] }, { bass: 38, chord: [57, 62, 65] }, { bass: 40, chord: [59, 64, 68] }], // Am F Dm E
};
// Melody: [bar, step16, midi, lengthSteps] — a singable requiem line over the loop.
const MELODY = {
  calm: [
    [0, 0, 76, 6], [0, 8, 72, 4], [0, 12, 71, 4],
    [1, 0, 69, 8], [1, 10, 72, 6],
    [2, 0, 76, 6], [2, 8, 79, 4], [2, 12, 76, 4],
    [3, 0, 74, 10], [3, 12, 71, 4],
  ],
  battle: [
    [0, 0, 76, 3], [0, 4, 76, 2], [0, 6, 79, 2], [0, 8, 81, 4], [0, 12, 79, 2], [0, 14, 76, 2],
    [1, 0, 77, 4], [1, 6, 76, 2], [1, 8, 72, 4], [1, 12, 74, 4],
    [2, 0, 76, 3], [2, 4, 79, 2], [2, 6, 84, 2], [2, 8, 81, 4], [2, 12, 79, 4],
    [3, 0, 78, 4], [3, 6, 74, 2], [3, 8, 71, 4], [3, 12, 74, 2], [3, 14, 76, 2],
  ],
  boss: [
    [0, 0, 76, 4], [0, 6, 75, 2], [0, 8, 72, 4], [0, 12, 69, 4],
    [1, 0, 77, 6], [1, 8, 76, 4], [1, 12, 72, 4],
    [2, 0, 74, 4], [2, 6, 77, 2], [2, 8, 81, 4], [2, 12, 79, 4],
    [3, 0, 80, 6], [3, 8, 76, 4], [3, 12, 75, 2], [3, 14, 76, 2],
  ],
};
const TEMPO = { calm: 72, battle: 100, boss: 108 };
const ARP = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 1, 0, 1]; // chord-tone indices per 16th

let mode = 'calm', playing = false, step = 0, nextTime = 0, timer = null;
function scheduleStep(s, t) {
  const bar = Math.floor(s / 16) % 4, st = s % 16;
  const { bass, chord } = PROG[mode][bar];
  const beat = 60 / TEMPO[mode], sixteenth = beat / 4;
  const intense = mode !== 'calm';
  // String pad: whole-bar chord, slow bow attack, detuned pair, lowpassed.
  if (st === 0) {
    const barDur = beat * 4;
    for (const n of chord) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mf(n); o.detune.value = det;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = intense ? 1150 : 850; f.Q.value = 0.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(intense ? 0.020 : 0.026, t + barDur * 0.35);
        g.gain.setValueAtTime(intense ? 0.020 : 0.026, t + barDur * 0.75);
        g.gain.exponentialRampToValueAtTime(0.0001, t + barDur + 0.15);
        o.connect(f); f.connect(g); g.connect(musicBus);
        const send = ctx.createGain(); send.gain.value = 0.8; g.connect(send); send.connect(verb);
        o.start(t); o.stop(t + barDur + 0.25);
      }
    }
    // Cathedral bell on the bar line in calm/boss (root, two partials).
    if (mode !== 'battle' && bar % 2 === 0) {
      voice({ midi: bass + 36, t, dur: 2.6, vol: 0.045, send: 1.4 });
      voice({ midi: bass + 43, t, dur: 1.7, vol: 0.018, send: 1.4 });
    }
  }
  // Harp arpeggio: plucked chord tones (+octave sparkle), every 16th in
  // battle, every 8th in calm. Triangle + fast decay = pluck, not drone.
  if (intense || st % 2 === 0) {
    const n = chord[ARP[st]] + 12 + (st === 14 ? 12 : 0);
    voice({ midi: n, t, dur: 0.55, type: 'triangle', vol: intense ? 0.045 : 0.055, attack: 0.004, send: 0.7, echoSend: 0.5 });
    voice({ midi: n + 12, t, dur: 0.3, vol: 0.012, attack: 0.003, send: 0.7 });
  }
  // Bass: root pulse — half notes calm, driving 8ths in battle/boss.
  if (intense ? st % 2 === 0 : (st === 0 || st === 8)) {
    const accent = st % 8 === 0;
    voice({ midi: bass + 12, t, dur: intense ? 0.32 : 1.1, type: 'triangle', vol: accent ? 0.16 : 0.11, attack: 0.008 });
    voice({ midi: bass, t, dur: intense ? 0.3 : 1.0, vol: accent ? 0.13 : 0.09, attack: 0.01 });
  }
  // Percussion: heartbeat kick + shaker in battle; taiko weight in boss.
  if (intense) {
    if (st === 0 || st === 8 || (mode === 'boss' && (st === 6 || st === 14))) kick(t, mode === 'boss' ? 0.55 : 0.42);
    if (st % 4 === 2) noiseHit(t, 0.09, 0.05, 5200, 0.7, 'highpass');       // shaker offbeat
    if (st === 4 || st === 12) noiseHit(t, 0.14, 0.10, 1800, 0.9);           // hand-drum snap
    if (mode === 'boss' && st === 0) noiseHit(t, 0.5, 0.12, 320, 0.6, 'lowpass'); // taiko bloom
  } else if (st === 0 || st === 8) {
    kick(t, 0.10); // soft heartbeat under the menu
  }
  // Melody: bell-choir lead (sine + octave partial, vibrato, echo + reverb).
  for (const [b, s16, midi, len] of MELODY[mode]) {
    if (b === bar && s16 === st) {
      const dur = len * sixteenth + 0.35;
      voice({ midi, t, dur, vol: 0.085, attack: 0.03, vibrato: 14, send: 1.1, echoSend: 0.8 });
      voice({ midi: midi + 12, t, dur: dur * 0.7, vol: 0.02, attack: 0.02, send: 1.1 });
      voice({ midi: midi - 12, t, dur, type: 'triangle', vol: 0.03, attack: 0.05, vibrato: 10, send: 0.9 });
    }
  }
}
function tick() {
  if (!playing) return;
  const sixteenth = 60 / TEMPO[mode] / 4;
  while (nextTime < ctx.currentTime + 0.14) {
    scheduleStep(step, nextTime);
    step = (step + 1) % 64;
    nextTime += sixteenth;
  }
}
export function setMusicMode(next) {
  if (next === mode && playing) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
  mode = next;
  if (!ensure()) return;
  if (!playing) {
    playing = true; step = 0; nextTime = ctx.currentTime + 0.06;
    timer = setInterval(tick, 27);
    tick();
  }
}
export function startMusic() { setMusicMode(mode); }
export const startPad = startMusic; // legacy name; the drone pad is gone

// ---- SFX (short, layered, through the same reverb) ----
function tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null, delay = 0) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  const s = ctx.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(verb);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.12, freq = 1200, delay = 0) {
  if (!ensure() || muted) return;
  noiseHit(ctx.currentTime + delay, dur, vol, freq);
}
export const sfx = {
  click: () => tone(740, 0.07, 'triangle', 0.07),
  card: () => { noise(0.14, 0.09, 2800); tone(520, 0.12, 'triangle', 0.05, 780); },
  hit: () => { noise(0.16, 0.2, 650); tone(150, 0.18, 'sawtooth', 0.09, 70); },
  hurt: () => { tone(233, 0.22, 'sawtooth', 0.09, 116); noise(0.14, 0.11, 480); },
  block: () => { tone(392, 0.16, 'square', 0.04, 587); noise(0.08, 0.05, 3400); },
  coin: () => { tone(1318, 0.1, 'sine', 0.09); tone(1975, 0.16, 'sine', 0.09, null, 0.07); },
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.4, 'sine', 0.07, null, i * 0.1)),
  poison: () => tone(311, 0.32, 'sine', 0.07, 155),
  victory: () => [523, 659, 784, 1047, 1318].forEach((f, i) => tone(f, 0.6, 'triangle', 0.11, null, i * 0.13)),
  defeat: () => [392, 370, 311, 262, 220].forEach((f, i) => tone(f, 0.7, 'triangle', 0.11, null, i * 0.22)),
  bell: () => { tone(880, 1.4, 'sine', 0.09); tone(1318, 1.0, 'sine', 0.04); tone(1760, 0.7, 'sine', 0.02); },
};
