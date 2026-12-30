import { riftsNear } from '../world/rifts';
import { structsNear } from '../world/villages';
import { CITIES, FUJI } from '../world/japan';
import { fitView, nextZoom } from './mapView';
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
  /** 全体表示の 倍率（99 章）。null なら ふつうの ＋−の 倍率 */
  private fitS: number | null = null;
  private list = document.getElementById('mp-bases')!;
  private delAsk = -1;
  private get scale(): number { return this.fitS ?? B.map.zooms[this.zoom]; }

  constructor(private game: Game) {
    this.el.querySelector('[data-act="mp-close"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
    const zoomBy = (d: number) => {
      // 全体表示から ＋−を 押したら、今より 1だん 大きい／小さい 倍率へ（見ている 場所は そのまま）
      if (this.fitS !== null) { this.zoom = nextZoom(B.map.zooms, this.fitS, d); this.fitS = null; this.draw(); return; }
      this.zoom = Math.max(0, Math.min(B.map.zooms.length - 1, this.zoom + d)); this.draw();
    };
    this.el.querySelector('[data-act="mp-all"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.showAll(); });
    this.el.querySelector('[data-act="mp-bases"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.toggleBases(); });
    this.list.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.list.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = (e.target as HTMLElement).closest('button'); if (!btn) return;
      const i = Number(btn.dataset.i), act = btn.dataset.b;
      if (act === 'here') { if (this.game.registerBase()) this.renderBases(); this.draw(); return; }
      if (act === 'go') { this.game.baseWarp(i); this.close(); return; }
      if (act === 'name') { const v = window.prompt(t('base.ask'), this.game.bases[i]?.name ?? ''); if (v !== null) this.game.renameBase(i, v); this.renderBases(); this.draw(); return; }
      if (act === 'del') {
        // まちがえて 消さないように 2回 押す
        if (this.delAsk !== i) { this.delAsk = i; this.renderBases(); setTimeout(() => { if (this.delAsk === i) { this.delAsk = -1; this.renderBases(); } }, 3000); return; }
        this.delAsk = -1; this.game.removeBase(i); this.renderBases(); this.draw();
      }
    });
    this.el.querySelector('[data-act="mp-in"]')!.addEventListener('click', (e) => { e.stopPropagation(); zoomBy(1); });
    this.el.querySelector('[data-act="mp-out"]')!.addEventListener('click', (e) => { e.stopPropagation(); zoomBy(-1); });
    this.el.querySelector('[data-act="mp-here"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.offX = this.offZ = 0; this.fitS = null; this.draw(); });
    this.cv.addEventListener('pointerdown', (e) => { this.drag = { x: e.clientX, y: e.clientY, ox: this.offX, oz: this.offZ }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const s = this.scale;
      this.offX = this.drag.ox - (e.clientX - this.drag.x) / s;
      this.offZ = this.drag.oz - (e.clientY - this.drag.y) / s;
      this.draw();
    });
    const end = () => { this.drag = null; };
    this.cv.addEventListener('pointerup', end);
    this.cv.addEventListener('pointercancel', end);
  }

  get isOpen() { return !this.el.hidden; }

  /** 歩いた所 ぜんぶを 1つの 画面に（99 章） */
  showAll() {
    const p = this.game.player;
    const W = Math.max(1, this.cv.clientWidth), H = Math.max(1, this.cv.clientHeight);
    const f = fitView(this.game.map.tiles.keys(), W, H, { x: p.x, z: p.z }, B.map.fitPad, B.map.zooms[B.map.zooms.length - 1]);
    this.fitS = f.s; this.offX = f.cx - p.x; this.offZ = f.cz - p.z;
    this.draw();
  }

  toggleBases(show: boolean = !!this.list.hidden) {
    this.list.hidden = !show;
    this.el.querySelector('[data-act="mp-bases"]')!.classList.toggle('on', show);
    if (show) this.renderBases();
  }

  /** 拠点の 一覧（100 章） */
  renderBases() {
    const g = this.game, bs = g.bases;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    let h = `<h3>${t('base.title')}</h3><button class="btn small here" data-b="here">${t('base.here')}</button>`;
    if (!bs.length) h += `<div class="row">${t('base.none')}</div>`;
    bs.forEach((b, i) => {
      h += `<div class="row"><span class="nm">${esc(b.name)} ${g.isSpawnBase(i) ? `<span class="sp">★${t('base.spawn')}</span>` : ''}</span>`
        + `<button class="btn small" data-b="go" data-i="${i}">${t('base.go')}</button>`
        + `<button class="btn small" data-b="name" data-i="${i}">${t('base.rename')}</button>`
        + `<button class="btn small warn" data-b="del" data-i="${i}">${this.delAsk === i ? t('base.sure') : t('base.del')}</button></div>`;
    });
    this.list.innerHTML = h;
  }

  open() {
    this.el.hidden = false;
    this.toggleBases(false);
    this.offX = this.offZ = 0; this.fitS = null;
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
    const s = this.scale;
    const cx = p.x + this.offX, cz = p.z + this.offZ;
    const x0 = Math.floor(cx - W / 2 / s), z0 = Math.floor(cz - H / 2 / s);
    const x1 = Math.ceil(cx + W / 2 / s), z1 = Math.ceil(cz + H / 2 / s);
    const map = this.game.map;
    const sh = B.map.shade;
    // 見えている タイルを 集める。広く 見る ときは 歩いた タイルの 方が 少ないので そちらから
    const gx0 = Math.floor(x0 / T), gx1 = Math.floor(x1 / T), gz0 = Math.floor(z0 / T), gz1 = Math.floor(z1 / T);
    const vis: [number, number, Uint8Array][] = [];
    if ((gx1 - gx0 + 1) * (gz1 - gz0 + 1) > map.tiles.size) {
      for (const [key, tl] of map.tiles) { const c = key.indexOf(':'); const tx = +key.slice(0, c), tz = +key.slice(c + 1); if (tx >= gx0 && tx <= gx1 && tz >= gz0 && tz <= gz1) vis.push([tx, tz, tl]); }
    } else for (let tz = gz0; tz <= gz1; tz++) for (let tx = gx0; tx <= gx1; tx++) { const tl = map.tiles.get(tx + ':' + tz); if (tl) vis.push([tx, tz, tl]); }
    for (const [tx, tz, tile] of vis) {
      // 画面の 点ごとに その場所の 色を とる（小さく しても 大きく しても 同じ 書き方。99 章）
      const sx0 = Math.max(0, Math.floor((tx * T - cx) * s + W / 2)), sx1 = Math.min(W, Math.ceil((tx * T + T - cx) * s + W / 2));
      const sy0 = Math.max(0, Math.floor((tz * T - cz) * s + H / 2)), sy1 = Math.min(H, Math.ceil((tz * T + T - cz) * s + H / 2));
      for (let yy = sy0; yy < sy1; yy++) {
        const z = Math.floor((yy + 0.5 - H / 2) / s + cz), lz = z - tz * T;
        if (lz < 0 || lz >= T) continue;
        for (let xx = sx0; xx < sx1; xx++) {
          const x = Math.floor((xx + 0.5 - W / 2) / s + cx), lx = x - tx * T;
          if (lx < 0 || lx >= T) continue;
          const i = (lz * T + lx) * 4;
          if (!tile[i + 3]) continue;
          const n = lz > 0 ? null : map.get(x, z - 1);
          const nh = lz > 0 ? tile[i - T * 4 + 3] - 1 : n ? n[3] : -1;
          const dh = nh >= 0 && tile[i + 3] ? tile[i + 3] - 1 - nh : 0;
          const k = 1 + Math.max(-1, Math.min(1, dh)) * sh;
          const o = (yy * W + xx) * 4;
          d[o] = Math.min(255, tile[i] * k); d[o + 1] = Math.min(255, tile[i + 1] * k); d[o + 2] = Math.min(255, tile[i + 2] * k);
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
      // 富士山：白い 雪の かさの 三角
      { const fx = (FUJI.x - cx) * s + W / 2, fz = (FUJI.z - cz) * s + H / 2;
        if (fx > -40 && fz > -30 && fx < W + 40 && fz < H + 30) {
          ctx.fillStyle = '#5a6b8a'; ctx.beginPath(); ctx.moveTo(fx, fz - 12); ctx.lineTo(fx + 13, fz + 8); ctx.lineTo(fx - 13, fz + 8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(fx, fz - 12); ctx.lineTo(fx + 5, fz - 4); ctx.lineTo(fx - 5, fz - 4); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx, fz - 12); ctx.lineTo(fx + 13, fz + 8); ctx.lineTo(fx - 13, fz + 8); ctx.closePath(); ctx.stroke();
          ctx.font = 'bold 13px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(FUJI.name, fx, fz - 22); ctx.fillStyle = '#fff'; ctx.fillText(FUJI.name, fx, fz - 22);
        } }
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
    // 拠点（100 章）：青い 家の しるしと 名前。復活地点は 金の ふち
    if (this.game.dim === 'over') {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      this.game.bases.forEach((b, i) => {
        const bx = (b.x - cx) * s + W / 2, bz = (b.z - cz) * s + H / 2;
        if (bx < -40 || bz < -20 || bx > W + 40 || bz > H + 20) return;
        ctx.fillStyle = '#2a6fd8'; ctx.strokeStyle = this.game.isSpawnBase(i) ? '#ffd25a' : '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx, bz - 11); ctx.lineTo(bx + 10, bz - 2); ctx.lineTo(bx + 7, bz - 2); ctx.lineTo(bx + 7, bz + 8); ctx.lineTo(bx - 7, bz + 8); ctx.lineTo(bx - 7, bz - 2); ctx.lineTo(bx - 10, bz - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.font = 'bold 12px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(b.name, bx, bz - 20); ctx.fillStyle = '#fff'; ctx.fillText(b.name, bx, bz - 20);
      });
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
