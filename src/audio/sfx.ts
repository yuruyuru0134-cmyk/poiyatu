// 効果音（試作版：音のファイルを使わず、その場で音を作る）
// スマホは画面に一度触れるまで音を鳴らせないので、「遊ぶ」を押したときに start() を呼ぶ
export class Sfx {
  /** BGM と共用（38 の 7章） */
  ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private active = 0;

  start() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    this.ctx?.resume().catch(() => {});
  }

  private burst(dur: number, freq: number, vol: number, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.15), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  /** 音の高さのある音（88 章：音ブロック・鐘） */
  private tone(freq: number, dur: number, vol: number, type: OscillatorType = 'triangle', delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  /** 音ブロック：0〜24 の高さ（本家と同じく 2オクターブ。0＝ファ#） */
  note(n: number) { this.tone(185 * Math.pow(2, n / 12), 0.6, 0.25, 'triangle'); }
  bell() { for (const [f, d] of [[880, 0], [1320, 0.01], [660, 0.02]] as const) this.tone(f, 1.6, 0.12, 'sine', d); }

  breakBlock() { this.burst(0.12, 2400, 0.25); }
  place() { this.burst(0.07, 900, 0.3); }
  fuse() { this.burst(0.4, 6000, 0.06); }
  /** 自分がダメージを受けた：短く低い音を2つ */
  hurt() { this.burst(0.12, 700, 0.35); this.burst(0.1, 400, 0.3, 0.08); }
  /** 敵を叩いた */
  hit() { this.burst(0.08, 1600, 0.3); }
  /** 経験値のつぶを拾った（67 章） */
  xp() { this.burst(0.05, 3400, 0.12); }
  /** 敵が倒れた */
  mobDeath() { this.burst(0.35, 1200, 0.3); this.burst(0.3, 300, 0.25, 0.05); }

  /** 爆発音：遠いほど小さく、少し遅れて聞こえる。同時に鳴るのは最大4つ（13 の 7章） */
  explosion(power: number, distance: number) {
    if (this.active >= 4) return;
    this.active++;
    window.setTimeout(() => this.active--, 900);
    const vol = Math.min(1, (0.25 + power * 0.1) / (1 + distance / 12));
    const delay = Math.min(0.6, distance / 340);
    const dur = 0.6 + power * 0.12;
    this.burst(dur, distance > 30 ? 500 : 1800, vol, delay);
    this.burst(dur * 1.3, 160, vol * 0.9, delay);
  }
}
