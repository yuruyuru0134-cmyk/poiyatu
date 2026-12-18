// BGM を鳴らす（38 の 7章）。音のファイルは使わず、Web Audio でその場で音を作る
import { B } from '../core/balance';
import { composeSection, SCENES, type Note, type SceneKey } from './compose';

const BG = B.bgm;
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Track { key: SceneKey; out: GainNode; index: number; startAt: number; next: number; sectionEnd: number; songEnd: number; notes: Note[]; spb: number; silentUntil: number }

export class Bgm {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private dry!: GainNode;
  private wet!: GainNode;
  private noise!: AudioBuffer;
  private track: Track | null = null;
  private timer = 0;
  private want: SceneKey | null = null;
  private seed = 'poiyatu';
  level: number = BG.defaultLevel;
  private ducked = false;

  constructor() {
    try { const v = Number(localStorage.getItem('poi.bgm')); if (localStorage.getItem('poi.bgm') !== null && v >= 0 && v < BG.levels.length) this.level = v; } catch { /* 無視 */ }
  }

  /** 効果音と同じ AudioContext を使う（画面に触れた後でないと作れない） */
  attach(ctx: AudioContext | null) {
    if (!ctx || this.ctx) return;
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume();
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    this.dry = ctx.createGain();
    this.dry.connect(this.master);
    // 残響：だんだん小さくなる雑音を「響き」の型にする
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * BG.reverbSec);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    conv.buffer = ir;
    this.wet = ctx.createGain();
    this.wet.gain.value = BG.reverbMix;
    this.wet.connect(conv).connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.timer = window.setInterval(() => this.pump(), 120);
  }

  setSeed(s: string) { this.seed = s; }

  private volume() { return BG.levels[this.level] * BG.master * (this.ducked ? BG.duck : 1); }

  /** 音量：切 → 小 → 中 → 大 → 切 …。保存する */
  cycleLevel(): number {
    this.level = (this.level + 1) % BG.levels.length;
    try { localStorage.setItem('poi.bgm', String(this.level)); } catch { /* 無視 */ }
    this.applyVolume();
    return this.level;
  }

  /** ポーズ中・倒れた時は小さく */
  duck(on: boolean) { this.ducked = on; this.applyVolume(); }

  private applyVolume() {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.volume(), this.ctx.currentTime, 0.3);
  }

  /** 流したい場面（同じなら何もしない） */
  play(key: SceneKey) { this.want = key; }

  get scene(): SceneKey | null { return this.track?.key ?? null; }

  private startTrack(key: SceneKey) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    if (this.track) {
      const old = this.track.out;
      old.gain.setTargetAtTime(0, now, BG.fadeSec / 3);
      window.setTimeout(() => old.disconnect(), BG.fadeSec * 1500);
    }
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(1, now + BG.fadeSec);
    out.connect(this.dry);
    out.connect(this.wet);
    const sc = SCENES[key];
    const bars = BG.songBars[0] + Math.floor(Math.random() * (BG.songBars[1] - BG.songBars[0]));
    const spb = 60 / sc.tempo;
    this.track = { key, out, index: 0, startAt: now + 0.2, next: 0, sectionEnd: now + 0.2, songEnd: sc.gap ? now + 0.2 + bars * sc.meter * spb : Infinity, notes: [], spb, silentUntil: 0 };
  }

  /** 少し先までの音を予約する */
  private pump() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (this.want && this.want !== this.track?.key) this.startTrack(this.want);
    const tr = this.track;
    if (!tr || this.level === 0) return;
    const now = ctx.currentTime;
    const horizon = now + BG.lookahead;
    while (true) {
      // 曲の区切り：次の区切りを作る。地上の曲は終わったら少し休む（02 の 14.4）
      if (tr.next >= tr.notes.length) {
        if (tr.sectionEnd > horizon) return;
        let at = Math.max(tr.sectionEnd, now + 0.05);
        if (at >= tr.songEnd) {
          if (!tr.silentUntil) tr.silentUntil = at + BG.gapSec[0] + Math.random() * (BG.gapSec[1] - BG.gapSec[0]);
          if (now < tr.silentUntil) return;
          const sc = SCENES[tr.key];
          const bars = BG.songBars[0] + Math.floor(Math.random() * (BG.songBars[1] - BG.songBars[0]));
          at = now + 0.1;
          tr.songEnd = at + bars * sc.meter * tr.spb;
          tr.silentUntil = 0;
          tr.index += 7; // 次の曲は別のメロディ
        }
        const sec = composeSection(tr.key, this.seed, tr.index++);
        tr.startAt = at;
        tr.sectionEnd = at + sec.beats * tr.spb;
        tr.notes = sec.notes.sort((a, b) => a.t - b.t);
        tr.next = 0;
      }
      const n = tr.notes[tr.next];
      const when = tr.startAt + n.t * tr.spb;
      if (when > horizon) return;
      tr.next++;
      if (when >= tr.songEnd) continue;
      if (when > now - 0.05) this.voice(tr.out, n, Math.max(when, now), n.d * tr.spb);
    }
  }

  /** 楽器ごとの音色 */
  private voice(out: GainNode, n: Note, t: number, dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.connect(out);
    const f = hz(n.m);
    const v = n.v * 0.22;
    const osc = (type: OscillatorType, freq: number, gain = 1, detune = 0) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = freq; o.detune.value = detune;
      const og = ctx.createGain(); og.gain.value = gain;
      o.connect(og).connect(g);
      return o;
    };
    const run = (os: OscillatorNode[], end: number) => { for (const o of os) { o.start(t); o.stop(end + 0.05); } };
    const env = (a: number, peak: number, decay: number, sustain = 0.0001) => {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.setTargetAtTime(sustain, t + a, decay / 4);
    };
    const filt = (type: BiquadFilterType, freq: number) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; return b; };
    switch (n.inst) {
      case 'piano': {
        env(0.008, v, 1.8 + 220 / f);
        run([osc('triangle', f, 1), osc('sine', f * 2, 0.25, 4), osc('sine', f, 0.6, -5)], t + Math.max(dur, 0.6) + 2);
        g.gain.setTargetAtTime(0.0001, t + Math.max(dur, 0.3), 0.25);
        break;
      }
      case 'koto': case 'pluck': {
        const lp = filt('lowpass', f * 6);
        lp.frequency.setTargetAtTime(f * 1.5, t, 0.15);
        g.disconnect(); g.connect(lp).connect(out);
        env(0.004, v * 1.1, n.inst === 'koto' ? 1.6 : 0.5);
        const o = osc('sawtooth', f, 0.7);
        if (n.inst === 'koto') { o.frequency.setValueAtTime(f * 1.012, t); o.frequency.setTargetAtTime(f, t, 0.05); }
        run([o, osc('triangle', f, 0.5)], t + 2.2);
        break;
      }
      case 'musicbox': case 'celesta': {
        env(0.003, v * 0.9, n.inst === 'musicbox' ? 1.2 : 2);
        run([osc('sine', f * 2, 1), osc('sine', f * 2 * 4.2, 0.12), osc('sine', f, n.inst === 'celesta' ? 0.5 : 0.15)], t + 2.5);
        break;
      }
      case 'bell': {
        env(0.004, v * 0.9, 4);
        run([osc('sine', f, 1), osc('sine', f * 2.76, 0.4), osc('sine', f * 5.4, 0.15), osc('sine', f * 2, 0.3, 3)], t + 5);
        break;
      }
      case 'harp': {
        env(0.005, v * 0.9, 2.2);
        run([osc('triangle', f, 1), osc('sine', f * 2, 0.2)], t + 2.6);
        break;
      }
      case 'flute': {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v * 0.75, t + 0.08);
        g.gain.setTargetAtTime(0.0001, t + Math.max(0.12, dur - 0.05), 0.12);
        const o = osc('sine', f, 1);
        const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const lg = ctx.createGain(); lg.gain.value = f * 0.006;
        lfo.connect(lg).connect(o.frequency);
        run([o, osc('triangle', f * 2, 0.08), lfo], t + dur + 0.6);
        break;
      }
      case 'pad': case 'organ': case 'drone': {
        const a = n.inst === 'organ' ? 0.08 : 0.9;
        const lv = v * (n.inst === 'drone' ? 0.9 : 0.6);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(lv, t + Math.min(a, dur / 2));
        g.gain.setValueAtTime(lv, t + Math.max(a, dur - 0.4));
        g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.5);
        const lp = filt('lowpass', n.inst === 'organ' ? 2400 : 900);
        g.disconnect(); g.connect(lp).connect(out);
        const os = n.inst === 'organ' ? [osc('sine', f, 1), osc('sine', f * 2, 0.5), osc('sine', f * 3, 0.25)]
          : n.inst === 'drone' ? [osc('sine', f, 1), osc('sawtooth', f, 0.15, 6)]
          : [osc('sawtooth', f, 0.35, -8), osc('sawtooth', f, 0.35, 8), osc('sine', f, 0.5)];
        run(os, t + dur + 0.6);
        break;
      }
      case 'taiko': {
        g.gain.setValueAtTime(v * 1.8, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        const o = osc('sine', 110, 1);
        o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.3);
        run([o], t + 0.7);
        this.noiseHit(out, t, 0.08, 600, v * 0.6);
        break;
      }
      case 'drip': case 'bubble': {
        g.gain.setValueAtTime(v * 0.8, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (n.inst === 'drip' ? 0.25 : 0.12));
        const o = osc('sine', f, 1);
        o.frequency.setValueAtTime(f * (n.inst === 'drip' ? 0.7 : 0.6), t);
        o.frequency.exponentialRampToValueAtTime(f * (n.inst === 'drip' ? 1.3 : 1.8), t + 0.1);
        run([o], t + 0.3);
        break;
      }
      case 'anvil': {
        g.gain.setValueAtTime(v * 0.8, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        run([osc('sine', 1870, 1), osc('sine', 2730, 0.6), osc('sine', 4110, 0.3)], t + 0.8);
        this.noiseHit(out, t, 0.03, 5000, v * 0.4);
        break;
      }
    }
  }

  private noiseHit(out: GainNode, t: number, dur: number, freq: number, vol: number) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b).connect(g).connect(out);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  stop() { clearInterval(this.timer); }

  /** 試聴用：その場面の曲を、時間のかからない書き出し用の音の部屋で最初から最後まで作る（確認・試聴ファイル用） */
  static async renderPreview(key: SceneKey, seconds: number, seed = 'preview'): Promise<AudioBuffer> {
    const ctx = new OfflineAudioContext(2, Math.floor(44100 * seconds), 44100);
    const b = new Bgm();
    b.level = BG.levels.length - 1;
    // attach と同じ部品を作る（タイマーは動かさない）
    const realSet = window.setInterval;
    (window as unknown as { setInterval: unknown }).setInterval = () => 0;
    b.attach(ctx as unknown as AudioContext);
    (window as unknown as { setInterval: unknown }).setInterval = realSet;
    const out = ctx.createGain();
    out.connect(b.dry); out.connect(b.wet);
    const sc = SCENES[key];
    const spb = 60 / sc.tempo;
    let at = 0.1;
    for (let i = 0; at < seconds; i++) {
      const sec = composeSection(key, seed, i);
      for (const n of sec.notes) { const w = at + n.t * spb; if (w < seconds - 0.5) b.voice(out, n, w, n.d * spb); }
      at += sec.beats * spb;
    }
    return ctx.startRendering();
  }
}
