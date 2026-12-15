'use strict';
// WebAudio chiptune synth: music sequencer + sound effects. All sounds are generated in code.

const AudioSys = {
  ctx: null,
  master: null, musicGain: null, sfxGain: null,
  musicVol: 0.6, sfxVol: 0.8,
  song: null, songName: null,
  nextTime: 0, step: 0, timer: null,
  waves: {},
  noiseBuf: null,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
    this.applyVolumes();
    // pulse waves
    for (const duty of [0.125, 0.25, 0.5]) this.waves[duty] = this.pulseWave(duty);
    // noise
    const len = this.ctx.sampleRate * 0.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.timer = setInterval(() => this.schedule(), 25);
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
  },
  resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  setVolumes(music, sfx) {
    this.musicVol = music; this.sfxVol = sfx; this.applyVolumes();
  },
  applyVolumes() {
    if (!this.ctx) return;
    this.musicGain.gain.value = this.musicVol * 0.55;
    this.sfxGain.gain.value = this.sfxVol * 0.9;
  },

  pulseWave(duty) {
    const n = 64, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty) * 1;
    for (let k = 1; k < n; k++) { re[k] = (2 / (k * Math.PI)) * Math.sin(2 * k * Math.PI * duty) * 0.5; }
    return this.ctx.createPeriodicWave(re, im);
  },

  freq(note) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
    if (!m) return 0;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    const midi = 12 * (parseInt(m[3], 10) + 1) + base + acc;
    return 440 * Math.pow(2, (midi - 69) / 12);
  },

  chordNotes(name) {
    const m = /^([A-G][#b]?)(m?)(7?)$/.exec(name);
    if (!m) return [];
    const root = this.freq(m[1] + '4');
    const third = m[2] ? 3 : 4;
    const ints = [0, third, 7, 12];
    return ints.map(i => root * Math.pow(2, i / 12));
  },

  parse(song) {
    const tok = (s) => s.trim().split(/\s+/);
    const lead = tok(song.lead), bass = tok(song.bass), drums = tok(song.drums);
    const div = song.div || 4; // steps per half-bar... (8 steps per bar default)
    const stepsPerBar = div === 3 ? 6 : 8;
    const bars = song.chords.split(/\s+/);
    const chordSteps = [];
    for (const b of bars) {
      const parts = b.split('/');
      const each = stepsPerBar / parts.length;
      for (const p of parts) for (let i = 0; i < each; i++) chordSteps.push(p);
    }
    const len = Math.max(lead.length, bass.length, drums.length, chordSteps.length);
    const stepDur = 60 / song.bpm / 2;
    return { lead, bass, drums, chordSteps, len, stepDur, loop: song.loop, stepsPerBar };
  },

  play(name, force) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.songName === name && !force) return;
    this.stopMusic();
    const def = SONGS[name];
    if (!def) return;
    this.song = this.parse(def);
    this.songName = name;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    // per-song gain so we can fade
    this.songOut = this.ctx.createGain();
    this.songOut.gain.value = 1;
    this.songOut.connect(this.musicGain);
  },
  stopMusic() {
    if (this.songOut && this.ctx) {
      const g = this.songOut;
      g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 400);
    }
    this.song = null; this.songName = null; this.songOut = null;
  },

  schedule() {
    if (!this.ctx || !this.song) return;
    const s = this.song;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      if (this.step >= s.len) {
        if (!s.loop) { this.song = null; this.songName = null; return; }
        this.step = 0;
      }
      this.playStep(s, this.step, this.nextTime);
      this.nextTime += s.stepDur;
      this.step++;
    }
  },

  holdLen(arr, i) {
    let n = 1;
    while (arr[i + n] === '_') n++;
    return n;
  },

  playStep(s, i, t) {
    const out = this.songOut;
    if (!out) return;
    const L = s.lead[i];
    if (L && L !== '-' && L !== '_') this.tone(out, this.freq(L), t, s.stepDur * this.holdLen(s.lead, i) * 0.92, this.waves[0.25], 0.16, 0.01);
    const B = s.bass[i];
    if (B && B !== '-' && B !== '_') this.tone(out, this.freq(B), t, s.stepDur * this.holdLen(s.bass, i) * 0.9, 'triangle', 0.32, 0.005);
    const D = s.drums[i];
    if (D === 'k') this.kick(out, t);
    else if (D === 's') this.noise(out, t, 0.12, 0.22, 1800);
    else if (D === 'h') this.noise(out, t, 0.035, 0.08, 7000);
    // soft chord arpeggio (two notes per step)
    const ch = s.chordSteps[i % s.chordSteps.length];
    if (ch) {
      const notes = this.chordNotes(ch);
      if (notes.length) {
        for (let k = 0; k < 2; k++) {
          const n = notes[(i * 2 + k) % notes.length];
          this.tone(out, n, t + k * s.stepDur / 2, s.stepDur / 2 * 0.8, this.waves[0.125], 0.045, 0.003);
        }
      }
    }
  },

  tone(out, f, t, dur, wave, vol, attack) {
    if (!f) return;
    const o = this.ctx.createOscillator();
    if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(wave);
    o.frequency.setValueAtTime(f, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur - 0.03));
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  },
  kick(out, t) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + 0.16);
  },
  noise(out, t, dur, vol, hp) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t); src.stop(t + dur + 0.01);
  },

  // ---------- voice clips (optional files in assets/voice/<id>.mp3)
  voiceMissing: new Set(),
  voice(id) {
    const handle = { playing: () => false, stop() {} };
    if (!id || this.voiceMissing.has(id) || this.sfxVol <= 0) return handle;
    const el = new Audio('assets/voice/' + id + '.mp3');
    el.volume = Math.min(1, this.sfxVol * 1.1);
    let on = true;
    const duck = (v) => { if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(this.musicVol * 0.55 * v, this.ctx.currentTime, 0.15); };
    const end = () => { if (on) { on = false; duck(1); } };
    el.addEventListener('error', () => { this.voiceMissing.add(id); end(); });
    el.addEventListener('ended', end);
    el.play().then(() => duck(0.35), () => end());
    handle.playing = () => on && !el.paused;
    handle.stop = () => { if (on) { el.pause(); end(); } };
    return handle;
  },

  // ---------- sound effects
  sweep(f0, f1, dur, wave, vol, delay) {
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(wave || this.waves[0.5]);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  },
  notes(list, stepDur, wave, vol) {
    const t0 = this.ctx.currentTime;
    list.forEach((n, i) => {
      if (n === '-') return;
      this.tone(this.sfxGain, this.freq(n), t0 + i * stepDur, stepDur * 0.95, wave || this.waves[0.25], vol || 0.18, 0.005);
    });
  },

  sfx(name) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const w = this.waves;
    switch (name) {
      case 'jump': this.sweep(280, 720, 0.16, w[0.25], 0.18); break;
      case 'jumpBig': this.sweep(200, 560, 0.2, w[0.25], 0.2); break;
      case 'candy': this.notes(['B5', 'E6'], 0.06, w[0.5], 0.14); break;
      case 'stomp': this.sweep(500, 120, 0.12, w[0.5], 0.25); break;
      case 'kick': this.sweep(900, 200, 0.08, w[0.5], 0.2); this.noise(this.sfxGain, this.ctx.currentTime, 0.05, 0.15, 3000); break;
      case 'bump': this.sweep(160, 90, 0.08, 'triangle', 0.4); break;
      case 'break': this.noise(this.sfxGain, this.ctx.currentTime, 0.25, 0.35, 600); this.sweep(300, 60, 0.15, 'triangle', 0.3); break;
      case 'sprout': this.notes(['C5', 'G5', 'C6', 'E5', 'B5', 'E6'], 0.04, w[0.5], 0.12); break;
      case 'powerup': this.notes(['C5', 'E5', 'G5', 'C6', 'E5', 'G5', 'C6', 'E6', 'G5', 'C6', 'E6', 'G6'], 0.045, w[0.25], 0.16); break;
      case 'powerdown': this.notes(['G5', 'D5', 'G4', 'D4', 'G3'], 0.07, w[0.5], 0.18); break;
      case 'oneup': this.notes(['E5', 'G5', 'E6', 'C6', 'D6', 'G6'], 0.09, w[0.25], 0.18); break;
      case 'throw': this.sweep(900, 300, 0.09, w[0.125], 0.18); break;
      case 'die': this.notes(['C6', 'B5', 'A#5', 'A5', '-', 'E5', 'D5', 'C5', '-', '-', 'C4'], 0.09, w[0.5], 0.2); break;
      case 'checkpoint': this.notes(['G5', 'C6', 'E6', 'G6'], 0.07, w[0.25], 0.18); break;
      case 'ingredient': this.notes(['C6', 'E6', 'G6', 'C7', 'G6', 'C7'], 0.06, w[0.125], 0.18); break;
      case 'spring': this.sweep(200, 900, 0.25, w[0.5], 0.2); break;
      case 'pause': this.notes(['E6', 'C6', 'E6', 'C6'], 0.05, w[0.5], 0.15); break;
      case 'select': this.notes(['A5'], 0.05, w[0.5], 0.12); break;
      case 'confirm': this.notes(['C6', 'G6'], 0.06, w[0.25], 0.15); break;
      case 'back': this.notes(['G5', 'C5'], 0.06, w[0.25], 0.13); break;
      case 'bossHit': this.sweep(600, 80, 0.35, w[0.5], 0.3); this.noise(this.sfxGain, this.ctx.currentTime, 0.2, 0.25, 900); break;
      case 'swoop': this.sweep(200, 600, 0.5, 'sawtooth', 0.08); break;
      case 'tally': this.notes(['C7'], 0.02, w[0.5], 0.08); break;
      case 'swim': this.sweep(300, 500, 0.1, w[0.5], 0.12); break;
      case 'shoot': this.noise(this.sfxGain, this.ctx.currentTime, 0.18, 0.25, 400); break;
      case 'crack': this.noise(this.sfxGain, this.ctx.currentTime, 0.1, 0.18, 2500); break;
      case 'page': this.notes(['C6', 'E6', 'G6', 'C7', 'E7'], 0.08, w[0.25], 0.18); break;
      case 'map': this.notes(['E5', 'A5'], 0.05, w[0.25], 0.12); break;
    }
  },
};
