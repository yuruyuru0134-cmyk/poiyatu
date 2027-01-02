import { editCharacter } from './charScreens';
import { clearAlive } from '../render/quality';
import { AchScreen } from './achScreen';
import { nextDifficulty } from '../gameplay/difficulty';
// 画面の表示（HUD・ポーズ・拾った物の一覧）。文言は ja.json から（03 UI設計書）
import { SignEditor } from './signEditor';
import { block, blockId, item } from '../core/registry';
import { t } from '../core/i18n';
import { fullscreenSupported, fullscreenWanted, setFullscreenWanted } from './fullscreen';
import { nextQuality, setNextQuality, type QualityName } from '../render/quality';
import { tileDataURL } from '../render/atlas';
import { toolIconURL } from './icons';
import type { Game } from '../game';
import { InvScreen } from './invScreen';
import { ZukanScreen } from './zukanScreen';
import { MapScreen } from './mapScreen';
import { MomentQuiz } from './momentQuiz';
import { LEVELS, learnLevel, setLearnLevel, SUBJECT_PICKS, quizSubject, setQuizSubject } from '../gameplay/learn';
import { levelOf } from '../gameplay/level';

export interface Slot {
  key: string;
  count: number;
  dur?: number;
  /** 耐久値が 0 になった道具（修理するまで使えない） */
  broken?: boolean;
  /** 強化（27 の 2章） */
  ench?: Partial<Record<string, number>>;
  /** シュルカーボックスの中身（77 章） */
  box?: string;
}

const iconCache = new Map<string, string>();

// ハートと泡の絵（9×9 のドット絵を描く。オリジナル）
const HEART = ['.##...##.', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........'];
const BUBBLE = ['...###...', '..#...#..', '.#.##..#.', '.#.#...#.', '.#.....#.', '..#...#..', '...###...', '.........', '.........'];
function pixelIcon(rows: string[], fill: (x: number) => string | null): string {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 9;
  const c = cv.getContext('2d')!;
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== '#') return;
    const col = fill(x);
    if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  }));
  return cv.toDataURL();
}
const ICON = {
  full: pixelIcon(HEART, () => '#e3262a'),
  half: pixelIcon(HEART, (x) => (x < 5 ? '#e3262a' : '#3a1214')),
  empty: pixelIcon(HEART, () => '#3a1214'),
  bubble: pixelIcon(BUBBLE, () => '#9fd8ff'),
};

/** 解説のポップ（38 の 6章）。kind で色と印が変わる */
export interface TipCard { kind: string; label: string; title: string; body?: string }
const TIP_ICON: Record<string, string> = { mineral: '◆', metal: '⬢', legend: '✧', creature: '❖', chem: '⚗', story: '❦', level: '▲' };

export class Hud {
  private hotbar = document.getElementById('hotbar')!;
  private toastEl = document.getElementById('toast')!;
  private fpsEl = document.getElementById('fps')!;
  private pauseEl = document.getElementById('pause')!;
  /** 持ち物・物作り・チェスト・かまどの画面（19 章） */
  inv: InvScreen;
  zukan: ZukanScreen;
  achScr: AchScreen;
  map: MapScreen;
  mquiz: MomentQuiz;
  /** 看板に書く画面（61 章） */
  signEd = new SignEditor();
  private bgmLabel: () => void = () => {};

  /** 持ち物・話す・図鑑・地図・ポーズのどれかが開いているか */
  anyScreenOpen(): boolean {
    return this.inv.isOpen || this.map.isOpen || this.mquiz.isOpen || this.signEd.isOpen || !document.getElementById('zukan')!.hidden || !document.getElementById('achieve')!.hidden || !this.pauseEl.hidden;
  }
  private toastTimer = 0;
  private hurtEl = document.getElementById('hurt')!;
  private deathEl = document.getElementById('death')!;
  private lastStatus = '';

  constructor(private game: Game) {
    this.inv = new InvScreen(this, game);
    this.zukan = new ZukanScreen(this, game);
    this.achScr = new AchScreen(game);
    this.map = new MapScreen(game);
    this.mquiz = new MomentQuiz(this, game);
    document.getElementById('btn-pause')!.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-inv')!.addEventListener('click', () => this.toggleInventory());
    document.getElementById('btn-view')!.addEventListener('click', () => this.game.toggleView());
    document.getElementById('btn-map')!.addEventListener('click', () => this.map.toggle());
    // タッチの操作部品の上では click が来ないので、押した瞬間（pointerdown）で回す
    document.getElementById('btn-turn-l')!.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.game.turn(1); });
    document.getElementById('btn-turn-r')!.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.game.turn(-1); });
    // 目線の上・前・下（81 章）
    document.getElementById('btn-face-enemy')!.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.game.faceEnemy(); });
    for (const [id, dir] of [['btn-look-up', 'up'], ['btn-look-front', 'front'], ['btn-look-down', 'down']] as const) document.getElementById(id)!.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.game.lookStep(dir); });
    const ctl = this.pauseEl.querySelector('[data-act="control"]') as HTMLElement;
    const ctlLabel = () => { ctl.textContent = `操作方式：${this.game.settings.control === 'tap' ? 'タップで操作' : '十字線＋ボタン'}`; };
    ctl.addEventListener('click', () => {
      this.game.setControl(this.game.settings.control === 'tap' ? 'crosshair' : 'tap');
      ctlLabel();
    });
    ctlLabel();
    // 難しさ（67 章）：ピース→やさしい→ふつう→むずかしい
    const rl = this.pauseEl.querySelector('[data-act="rules"]') as HTMLButtonElement;
    const rlLabel = () => { rl.textContent = this.game.hardcore ? t('rules.hardcore') : t('rules.' + this.game.settings.rules); rl.disabled = this.game.hardcore; };
    rl.addEventListener('click', (e) => { e.stopPropagation(); this.game.setRules(nextDifficulty(this.game.settings.rules)); rlLabel(); });
    rlLabel();
    // 全画面の切りかえ（26 章）
    const fs = this.pauseEl.querySelector('[data-act="fullscreen"]') as HTMLButtonElement;
    const fsLabel = () => { fs.textContent = !fullscreenSupported() ? t('fs.unsupported') : fullscreenWanted() ? t('fs.on') : t('fs.off'); fs.disabled = !fullscreenSupported(); };
    fs.addEventListener('click', (e) => { e.stopPropagation(); setFullscreenWanted(!fullscreenWanted()); fsLabel(); });
    fsLabel();
    // 画質（28 章）：低→中→高 の順に切りかえ。次に世界を開いたときから
    const q = this.pauseEl.querySelector('[data-act="quality"]') as HTMLButtonElement;
    const qLabel = () => { q.textContent = t('gfx.label', { q: t(`gfx.${nextQuality()}`) }); };
    q.addEventListener('click', (e) => {
      e.stopPropagation();
      const order: QualityName[] = ['low', 'mid', 'high', 'ultra'];
      setNextQuality(order[(order.indexOf(nextQuality()) + 1) % order.length]);
      qLabel();
      this.toast(t('gfx.next'), 2200);
    });
    qLabel();
    // 図鑑と学びの難しさ（32 の 5・8章）
    this.pauseEl.querySelector('[data-act="zukan"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.zukan.open(); });
    this.pauseEl.querySelector('[data-act="ach"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.achScr.open(); });
    const bgmBtn = this.pauseEl.querySelector<HTMLButtonElement>('[data-act="bgm"]')!;
    const bgmLabel = () => { bgmBtn.textContent = t('bgm.label', { v: t('bgm.level.' + (this.game.bgm?.level ?? 2)) }); };
    bgmLabel();
    this.bgmLabel = bgmLabel;
    bgmBtn.addEventListener('click', (e) => { e.stopPropagation(); this.game.bgm?.cycleLevel(); bgmLabel(); });
    this.pauseEl.querySelector('[data-act="map"]')!.addEventListener('click', (e) => { e.stopPropagation(); this.map.open(); });
    const ln = this.pauseEl.querySelector('[data-act="learn"]') as HTMLButtonElement;
    const lnLabel = () => { ln.textContent = t('learn.label', { v: t('learn.' + learnLevel()) }); };
    ln.addEventListener('click', (e) => { e.stopPropagation(); setLearnLevel(LEVELS[(LEVELS.indexOf(learnLevel()) + 1) % LEVELS.length]); lnLabel(); });
    lnLabel();
    // クイズの 教科（85 章）：ぜんぶ → 算数 → 国語 → 英語 → 理科 → 社会 → ぼうけん
    const sb = this.pauseEl.querySelector('[data-act="subject"]') as HTMLButtonElement;
    const sbLabel = () => { sb.textContent = t('subject.label', { v: t('subject.' + quizSubject()) }); };
    sb.addEventListener('click', (e) => { e.stopPropagation(); setQuizSubject(SUBJECT_PICKS[(SUBJECT_PICKS.indexOf(quizSubject()) + 1) % SUBJECT_PICKS.length]); sbLabel(); });
    sbLabel();
    this.pauseEl.querySelector('[data-act="resume"]')!.addEventListener('click', () => this.togglePause());
    // 保存して終了：保存できたらタイトルに戻る（04 の 5章）
    this.pauseEl.querySelector('[data-act="quit"]')!.addEventListener('click', async () => {
      if (await this.game.saveNow()) { clearAlive(); location.reload(); }
    });
    // ワールドを書き出す（機種変更用の .poiworld ファイル）
    this.pauseEl.querySelector('[data-act="export"]')!.addEventListener('click', async () => {
      try {
        const name = this.game.info.name.replace(/[^\p{L}\p{N} _-]/gu, '');
        // claude.ai の中では、ファイルは downloads 機能で渡す（.poiworld は使えない形式なので .json にする）
        const rt = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
        const dl = rt?.use ? ((await Promise.race([rt.use('downloads'), new Promise((r) => setTimeout(() => r(null), 3000))])) as { save(r: { filename: string; data: Blob }): Promise<unknown> } | null) : null;
        if (dl) {
          await dl.save({ filename: `${name}.poiworld.json`, data: await this.game.exportFile(false) });
        } else {
          const blob = await this.game.exportFile();
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${name}.poiworld`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        }
        this.toast(t('save.exported'), 1500);
      } catch (e) {
        console.error(e);
        this.toast(t('save.failed'), 3500);
      }
    });
    // 見た目を かえる（102 章）
    this.pauseEl.querySelector('[data-act="look"]')!.addEventListener('click', async () => {
      this.pauseEl.hidden = true;
      const c = await editCharacter(this.game.character, true, false, true);
      this.pauseEl.hidden = false;
      if (c) { this.game.changeLook(c); this.toast(t('look.done', { name: c.name }), 2000); }
    });
    this.pauseEl.querySelector('[data-act="help"]')!.addEventListener('click', () => {
      const h = this.pauseEl.querySelector('.help') as HTMLElement;
      h.hidden = !h.hidden;
    });
    this.deathEl.querySelector('[data-act="respawn"]')!.addEventListener('click', () => this.game.respawn());
    this.renderHotbar();
    this.renderStatus();
  }

  icon(key: string): string {
    let u = iconCache.get(key);
    if (u) return u;
    const def = item(key);
    if (def?.placeBlock) {
      const b = block(blockId(def.placeBlock))!;
      u = tileDataURL(this.game.renderer.atlasCanvas, b.textures.side ?? b.textures.all!);
    } else u = toolIconURL(key) ?? '';
    if (!u) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 48;
      const c = cv.getContext('2d')!;
      if (key === 'repair_kit') {
        // 修理キット：緑の箱に白い十字
        c.fillStyle = '#3f8f4e'; c.fillRect(8, 12, 32, 26);
        c.fillStyle = '#ffffff'; c.fillRect(21, 16, 6, 18); c.fillRect(15, 22, 18, 6);
      } else {
        c.fillStyle = key === 'coal' ? '#2a2a2e' : '#c8986a';
        c.fillRect(12, 12, 24, 24);
      }
      u = cv.toDataURL();
    }
    iconCache.set(key, u);
    return u;
  }

  renderHotbar() {
    const g = this.game;
    this.hotbar.innerHTML = '';
    g.slots.forEach((s, i) => {
      const el = document.createElement('button');
      el.className = 'slot' + (i === g.selected ? ' sel' : '') + (s.broken ? ' broken' : '') + (s.ench && Object.keys(s.ench).length ? ' ench' : '');
      el.dataset.ui = 'slot';
      if (s.count > 0) {
        el.style.backgroundImage = `url(${this.icon(s.key)})`;
        const def = item(s.key);
        if (s.count !== Infinity && s.count > 1) el.insertAdjacentHTML('beforeend', `<span class="cnt">${s.count}</span>`);
        if (s.dur !== undefined && def?.tool) {
          const r = Math.max(0, s.dur / def.tool.durability);
          if (r < 1) el.insertAdjacentHTML('beforeend', `<span class="dur"><i style="width:${r * 100}%;background:${r > 0.5 ? '#5bbf3a' : r > 0.2 ? '#e6c229' : '#c0392b'}"></i></span>`);
        }
        el.title = def?.name ?? s.key;
      }
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); g.select(i); this.showName(i); });
      this.hotbar.appendChild(el);
    });
  }

  private showName(i: number) {
    const s = this.game.slots[i];
    if (s.count > 0) this.toast(item(s.key)?.name ?? s.key, 900);
  }

  /** 豆知識（32 の 6章）：画面の下のほうに、少し長めに出す */
  private tipTimer = 0;
  get tipBusy() { return !document.getElementById('tip')!.hidden; }
  showTip(card: TipCard, ms = 6000) {
    const el = document.getElementById('tip')!;
    el.className = 'k-' + card.kind;
    el.innerHTML = '';
    const mk = (cls: string, text: string) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; el.appendChild(d); return d; };
    const head = mk('tp-head', '');
    const ic = document.createElement('span'); ic.className = 'tp-icon'; ic.textContent = TIP_ICON[card.kind] ?? '✦';
    const lb = document.createElement('span'); lb.className = 'tp-label'; lb.textContent = card.label;
    head.append(ic, lb);
    mk('tp-title', card.title);
    if (card.body) mk('tp-body', card.body);
    const bar = mk('tp-time', '');
    bar.style.animationDuration = ms + 'ms';
    el.hidden = false;
    // 出るたびに動きを最初から
    el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    clearTimeout(this.tipTimer);
    this.tipTimer = window.setTimeout(() => {
      el.classList.add('out');
      this.tipTimer = window.setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 260);
    }, ms);
  }

  toast(msg: string, ms = 1400) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  /** 時計（17 の 1章） */
  renderClock(day: number, clock: string, night: boolean, rain = false) {
    const el = document.getElementById('clock')!;
    // 本当の時刻（38 の 5章）：スマホの時計の時刻
    const now = new Date();
    const real = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    el.innerHTML = '';
    el.append(`${rain ? '☂' : night ? '☾' : '☀'} ${t('time.day').replace('{n}', String(day))} ${clock}`);
    const r = document.createElement('span');
    r.className = 'real';
    r.textContent = t('time.real', { t: real });
    el.append(r);
  }

  /** 大きい敵の体力ゲージ（17 の 4章）。name が null なら隠す */
  renderBoss(name: string | null, ratio = 1) {
    const el = document.getElementById('bossbar')!;
    if (!name) { el.hidden = true; return; }
    el.hidden = false;
    el.querySelector('span')!.textContent = name;
    (el.querySelector('i') as HTMLElement).style.width = `${Math.max(0, ratio) * 100}%`;
  }

  /** 遺跡コンパスの案内（31 の 4章）。null なら消す */
  private guideKey = '';
  renderGuide(lines: string[] | null) {
    const key = lines ? lines.join('|') : '';
    if (key === this.guideKey) return;
    this.guideKey = key;
    const el = document.getElementById('guide')!;
    el.hidden = !lines;
    if (lines) { el.innerHTML = ''; for (const l of lines) { const d = document.createElement('div'); d.textContent = '🧭 ' + l; el.appendChild(d); } }
  }

  /** 背後の敵の注意（30 の 1章）。name が null なら消す */
  private warnKey = '';
  renderWarn(name: string | null, side = 0) {
    const key = name ? `${name}:${side}` : '';
    if (key === this.warnKey) return;
    this.warnKey = key;
    const el = document.getElementById('warn')!;
    el.hidden = !name;
    const edge = document.getElementById('warn-edge')!;
    edge.hidden = !name;
    edge.classList.toggle('l', !!name && side <= 0);
    edge.classList.toggle('r', !!name && side >= 0);
    if (name) el.textContent = t('warn.behind').replace('{name}', name);
  }

  /** ハート10個と、水中の泡10個（16 の 2章） */
  private sprinting = false;
  /** ダッシュ中は画面の端に風の線（23 の 1章） */
  setSprint(on: boolean) {
    if (on === this.sprinting) return;
    this.sprinting = on;
    document.body.classList.toggle('sprinting', on);
  }

  /** くすりの効き目（76 章）：画面の左上に 名前と のこり時間 */
  renderEffects(list: { name: string; left: number; color: string }[]) {
    let el = document.getElementById('effects');
    if (!el) { el = document.createElement('div'); el.id = 'effects'; document.getElementById('hud')!.appendChild(el); }
    const key = list.map((e) => e.name + Math.floor(e.left / 10)).join('|');
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.innerHTML = '';
    for (const e of list) {
      const d = document.createElement('div');
      d.className = 'eff';
      d.style.borderColor = e.color;
      d.textContent = `${e.name} ${Math.floor(e.left / 60)}:${String(e.left % 60).padStart(2, '0')}`;
      el.appendChild(d);
    }
  }

  renderStatus() {
    const g = this.game;
    const h = g.health;
    const lv = levelOf(g.xp);
    const key = `${h.hp}/${h.maxHp}+${h.absorb}:${h.air}:${g.xp}:${g.creative}:${h.food}:${g.armorPoints()}`;
    if (key === this.lastStatus) return;
    this.lastStatus = key;
    const r = Math.max(0, h.hp / h.maxHp);
    const hp = document.getElementById('v-hp')!;
    hp.style.width = `${r * 100}%`;
    // 体力が減ると 緑 → 黄 → 赤（20 の 1章）
    hp.className = r > 0.5 ? '' : r > 0.25 ? 'mid' : 'low';
    document.getElementById('v-hpn')!.textContent = g.creative ? 'CREATIVE' : `${Math.ceil(h.hp)} / ${h.maxHp}` + (h.absorb > 0 ? ` +${h.absorb}` : '');
    document.getElementById('v-lv')!.textContent = `Lv.${lv.level}`;
    document.getElementById('v-name')!.textContent = g.character.name;
    (document.getElementById('v-xp') as HTMLElement).style.width = `${lv.ratio * 100}%`;
    // 守り（23 の 3章）
    const ap = g.armorPoints(), ae = document.getElementById('v-armor')!;
    ae.hidden = ap === 0;
    ae.textContent = t('hud.armor', { n: ap });
    // 満腹度（21 の 1章）：オレンジのゲージ。6 以下は赤っぽく
    const food = document.getElementById('v-food')!;
    food.style.width = `${(g.creative ? 20 : h.food) / 20 * 100}%`;
    food.className = h.food <= 6 ? 'low' : '';
    const air = document.getElementById('v-airbar')!;
    air.hidden = h.air >= 300;
    (document.getElementById('v-air') as HTMLElement).style.width = `${(h.air / 300) * 100}%`;
  }

  /** ダメージを受けた：画面のふちが赤くなり、ゲージが揺れる（03 の 4章） */
  /** 盾ボタンを出す・隠す（54 章） */
  setGuardButton(on: boolean) {
    const el = document.querySelector('.pad.guard') as HTMLElement | null;
    if (el && el.hidden === on) el.hidden = !on;
  }

  /** 盾が使えない間は、盾ボタンをうすく（55 章） */
  setGuardOff(off: boolean) {
    const el = document.querySelector('.pad.guard') as HTMLElement | null;
    if (el && el.classList.contains('off') !== off) el.classList.toggle('off', off);
  }

  private burnEl: HTMLDivElement | null = null;
  /** 燃えている間、画面のふちを赤く（51 の 4章） */
  setBurning(on: boolean) {
    if (!this.burnEl) {
      if (!on) return;
      this.burnEl = document.createElement('div');
      this.burnEl.id = 'burn';
      document.body.appendChild(this.burnEl);
    }
    this.burnEl.classList.toggle('on', on);
  }

  hurt() {
    this.renderStatus();
    this.hurtEl.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => this.hurtEl.classList.remove('on')));
    const v = document.getElementById('vital')!;
    v.classList.remove('shake');
    void v.offsetWidth;
    v.classList.add('shake');
  }

  showDeath(cause: string, hardcore = false) {
    (document.getElementById('death-cause') as HTMLElement).textContent = (cause ? `原因：${cause}` : '') + (hardcore ? `\n${t('hc.over')}` : '');
    (this.deathEl.querySelector('[data-act="respawn"]') as HTMLElement).textContent = t(hardcore ? 'hc.watch' : 'death.respawn');
    this.deathEl.hidden = false;
    this.game.bgm?.duck(true);
  }

  hideDeath() {
    this.deathEl.hidden = true;
    this.game.bgm?.duck(false);
  }

  setFps(fps: number) {
    this.fpsEl.textContent = `${fps} fps`;
  }

  togglePause() {
    const g = this.game;
    g.paused = !g.paused;
    this.pauseEl.hidden = !g.paused;
    g.bgm?.duck(g.paused);
    this.bgmLabel();
    if (g.paused) { g.input.releaseAll(); void g.saveNow(); } // ポーズしたら保存（04 の 5章）
  }

  toggleInventory() {
    this.inv.toggle();
  }

  renderInventory() {
    this.inv.refresh();
  }
}
