import { riftsNear } from '../world/rifts';
import { structsNear } from '../world/villages';
import { CITIES } from '../world/japan';
// 地図の画面（38 の 1章）。歩いた所だけ色が付く。指でなぞって動かす
import { B } from '../core/balance';
import { t } from '../core/i18n';
import type { Game } from '../game';

const T = 16;

export class MapScreen {
  private el = document.getElementById('map')!;
  private cv = document.getElementById('mp-canvas') as HTMLCanvasElement;
  private zoom: number = B.map.startZoom;
  /** 自分の位置からのずれ（マス） */
  private offX = 0;
  private offZ = 0;
  private timer = 0;
  private drag: { x: number; y: number; ox: number; oz: number } | null = null;

  constructor(private game: Game) {
    this.el.querySelector('[data-act="mp-close"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
    const zoomBy = (d: number) => { this.zoom = Math.max(0, Math.min(B.map.zooms.length - 1, this.zoom + d)); this.draw(); };
    this.el.querySelector('[data-act="mp-in"]')!.addEventListener('click', (e) => { e.stopPropagation(); zoomBy(1); });
    this.el.querySelector('[data-act="mp-out"]')!.addEventListener('click', (e) => { e.stopPropagation(); zoomBy(-1); });
    this.el.querySelector('[data-act="mp-here"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.offX = this.offZ = 0; this.draw(); });
    this.cv.addEventListener('pointerdown', (e) => { this.drag = { x: e.clientX, y: e.clientY, ox: this.offX, oz: this.offZ }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const s = B.map.zooms[this.zoom];
      this.offX = this.drag.ox - (e.clientX - this.drag.x) / s;
      this.offZ = this.drag.oz - (e.clientY - this.drag.y) / s;
      this.draw();
    });
    const end = () => { this.drag = null; };
    this.cv.addEventListener('pointerup', end);
    this.cv.addEventListener('pointercancel', end);
  }

  get isOpen() { return !this.el.hidden; }

  open() {
    this.el.hidden = false;
    this.offX = this.offZ = 0;
    this.game.input.releaseAll();
    this.game.cancelHold();
    this.draw();
    clearInterval(this.timer);
    this.timer = window.setInterval(() => this.draw(), B.map.redrawMs);
  }

  close() {
    this.el.hidden = true;
    clearInterval(this.timer);
  }

  toggle() { if (this.isOpen) this.close(); else this.open(); }

  draw() {
    if (!this.isOpen) return;
    const p = this.game.player;
    document.getElementById('mp-pos')!.textContent = t('map.pos', { x: Math.floor(p.x), z: Math.floor(p.z), y: Math.floor(p.y) });
    const W = Math.max(1, this.cv.clientWidth), H = Math.max(1, this.cv.clientHeight);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const ctx = this.cv.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    const d = img.data;
    for (let i = 3; i < d.length; i += 4) { d[i - 3] = 5; d[i - 2] = 8; d[i - 1] = 13; d[i] = 255; }
    const s = B.map.zooms[this.zoom];
    const cx = p.x + this.offX, cz = p.z + this.offZ;
    const x0 = Math.floor(cx - W / 2 / s), z0 = Math.floor(cz - H / 2 / s);
    const x1 = Math.ceil(cx + W / 2 / s), z1 = Math.ceil(cz + H / 2 / s);
    const map = this.game.map;
    const sh = B.map.shade;
    for (let tz = Math.floor(z0 / T); tz <= Math.floor(z1 / T); tz++) for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) {
      const tile = map.tiles.get(tx + ':' + tz);
      if (!tile) continue;
      for (let lz = 0; lz < T; lz++) for (let lx = 0; lx < T; lx++) {
        const i = (lz * T + lx) * 4;
        if (!tile[i + 3]) continue;
        const x = tx * T + lx, z = tz * T + lz;
        const n = map.get(x, z - 1);
        const dh = n ? tile[i + 3] - 1 - n[3] : 0;
        const k = 1 + Math.max(-1, Math.min(1, dh)) * sh;
        const r = Math.min(255, tile[i] * k), g = Math.min(255, tile[i + 1] * k), b = Math.min(255, tile[i + 2] * k);
        const sx = Math.floor((x - cx) * s + W / 2), sy = Math.floor((z - cz) * s + H / 2);
        for (let yy = Math.max(0, sy); yy < Math.min(H, sy + s); yy++) for (let xx = Math.max(0, sx); xx < Math.min(W, sx + s); xx++) {
          const o = (yy * W + xx) * 4;
          d[o] = r; d[o + 1] = g; d[o + 2] = b;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    // 自分（向いている方へとがった三角）
    const px = (p.x - cx) * s + W / 2, pz = (p.z - cz) * s + H / 2;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    const L = 9;
    ctx.beginPath();
    ctx.moveTo(px + fx * L, pz + fz * L);
    ctx.lineTo(px - fx * L * 0.6 + fz * L * 0.6, pz - fz * L * 0.6 - fx * L * 0.6);
    ctx.lineTo(px - fx * L * 0.6 - fz * L * 0.6, pz - fz * L * 0.6 + fx * L * 0.6);
    ctx.closePath();
    ctx.fillStyle = '#ff4d4d';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    // 地面の 時空の裂け目（84 章）：紫の まる
    if (this.game.dim === 'over') {
      for (const r of riftsNear(this.game.world.gen, cx, cz, Math.max(W, H) / s)) {
        const rx = (r.x - cx) * s + W / 2, rz = (r.z - cz) * s + H / 2;
        ctx.fillStyle = '#b070ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rx, rz, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    // 建物のしるし（90 章）：村・見張りの塔・森の洋館・海底神殿・試練の間
    if (this.game.dim === 'over') {
      const MARK = { village: ['村', '#3a9a3a'], outpost: ['塔', '#8a5a3a'], mansion: ['館', '#5a3a2a'], monument: ['海', '#2a8a9a'], trial: ['試', '#c8702a'] } as const;
      ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const kind of Object.keys(MARK) as (keyof typeof MARK)[]) for (const st of structsNear(this.game.world.gen, kind, cx, cz, 2)) {
        const sx2 = (st.x - cx) * s + W / 2, sz2 = (st.z - cz) * s + H / 2;
        if (sx2 < -10 || sz2 < -10 || sx2 > W + 10 || sz2 > H + 10) continue;
        ctx.fillStyle = MARK[kind][1]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.fillRect(sx2 - 9, sz2 - 9, 18, 18); ctx.strokeRect(sx2 - 9, sz2 - 9, 18, 18);
        ctx.fillStyle = '#fff'; ctx.fillText(MARK[kind][0], sx2, sz2 + 1);
      }
      // 日本列島の都市（96 章）：名前つき
      for (const c of CITIES) {
        const sx2 = (c.x - cx) * s + W / 2, sz2 = (c.z - cz) * s + H / 2;
        if (sx2 < -40 || sz2 < -20 || sx2 > W + 40 || sz2 > H + 20) continue;
        ctx.fillStyle = '#d83a3a'; ctx.beginPath(); ctx.arc(sx2, sz2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = 'bold 13px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(c.name, sx2, sz2 - 14); ctx.fillStyle = '#fff'; ctx.fillText(c.name, sx2, sz2 - 14);
      }
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
    // 宝の地図の ×じるし（82 章）
    const tr = this.game.info.treasure;
    if (tr && !tr.found && this.game.dim === 'over') {
      const tx = (tr.x - cx) * s + W / 2, tz = (tr.z - cz) * s + H / 2;
      ctx.strokeStyle = '#ff3030'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(tx - 8, tz - 8); ctx.lineTo(tx + 8, tz + 8); ctx.moveTo(tx + 8, tz - 8); ctx.lineTo(tx - 8, tz + 8); ctx.stroke();
    }
    // 北
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('N ↑', 8, 18);
  }
}
