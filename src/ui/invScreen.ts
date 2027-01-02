// 持ち物・物作り・チェスト・かまどの画面（19 章）。スマホで指1本で使えるように「タップで動く」だけにしている
import { item } from '../core/registry';
import { t } from '../core/i18n';
import { CRAFT_RECIPES, canCraft, fitsSmall, levelOk, needs, stationRecipes, type Recipe } from '../gameplay/crafting';
import { ROMAN, applicable, cost, enchantLabel, rankOf } from '../gameplay/enchant';
import { levelOf } from '../gameplay/level';
import { SKILLS, cookSpeed } from '../gameplay/skills';
import { isEmpty, type Slot } from '../gameplay/inventory';
import type { Game, NpcDef } from '../game';
import { ANIMAL_DEFS } from '../entity/mobs';
import NPCS from '../data/npcs.json';
import { countOf } from '../gameplay/inventory';
import { QUIZ_ITEMS, learnLevel, pickQuiz, quizById } from '../gameplay/learn';
import { B } from '../core/balance';
import type { Hud } from './hud';

type Mode = 'station' | 'inv' | 'table' | 'chest' | 'furnace' | 'enchant' | 'trade' | 'anvil' | 'grindstone' | 'brew' | 'smith';

export class InvScreen {
  private el = document.getElementById('inventory')!;
  private left = document.getElementById('inv-left')!;
  private grid = document.getElementById('inv-grid')!;
  private mode: Mode = 'inv';
  private key = '';
  /** 強化画面で選んでいる物（allSlots の何番目か） */
  private target = -1;
  /** 持ち物の画面で、タップした時にすること（38 の 2〜3章） */
  private act: 'normal' | 'undo' | 'drop' = 'normal';

  constructor(private hud: Hud, private game: Game) {
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
    this.el.querySelector('[data-act="inv-close"]')!.addEventListener('click', () => this.close());
  }

  get isOpen() { return !this.el.hidden; }

  toggle() {
    if (this.isOpen) this.close(); else this.open('inv');
  }

  /** 交換の画面で出しているひとこと（開くたびに選び直す） */
  private line = '';
  /** クイズ（32 の 7章）：出している問題と、答えた選択肢 */
  private quiz: { id: string; picked: number | null } | null = null;

  open(mode: Mode, key = '') {
    this.mode = mode;
    this.key = key;
    this.quiz = null;
    this.act = 'normal';
    if (mode === 'trade') { const n = (NPCS as NpcDef[]).find((x) => x.key === key); this.line = n ? n.lines[Math.floor(Math.random() * n.lines.length)] : ''; }
    if (mode === 'enchant' || mode === 'anvil' || mode === 'grindstone' || mode === 'smith') this.target = this.game.selected;
    if (mode === 'anvil') this.target = this.game.anvilStart(); // 110 章：持ち物が 直せない 物なら 傷んだ 防具を 先に 選ぶ
    this.el.hidden = false;
    this.game.input.releaseAll();
    this.game.cancelHold();
    this.refresh();
  }

  close() {
    this.el.hidden = true;
  }

  /** 持ち物が変わったら描き直す（開いていなければ何もしない） */
  refresh() {
    if (!this.isOpen) return;
    const g = this.game;
    const title = { station: t('station.' + this.key), inv: t('inv.title'), table: t('inv.table'), chest: t('inv.chest'), furnace: t('inv.furnace'), enchant: t('inv.enchant'), trade: t('trade.title'), anvil: t('anvil.title'), grindstone: t('grind.title'), brew: t('brew.title'), smith: t('smith.title') }[this.mode];
    document.getElementById('inv-title')!.textContent = title;
    document.getElementById('inv-tip')!.textContent = this.mode === 'chest' ? t('inv.tipChest') : this.mode === 'furnace' ? t('inv.tipFurnace') : this.mode === 'enchant' ? t('inv.tipEnchant') : this.mode === 'anvil' || this.mode === 'grindstone' || this.mode === 'smith' ? t('anvil.tip') : this.mode === 'brew' ? t('brew.tip') : this.mode === 'trade' ? t('trade.tip') : this.act === 'undo' ? t('inv.tipUndo') : this.act === 'drop' ? t('inv.tipDrop') : t('inv.tipInv');
    this.left.innerHTML = '';
    if (this.mode === 'inv' && !g.creative) this.renderSkills();
    if (g.creative && (this.mode === 'inv' || this.mode === 'table')) this.renderCatalog();
    else if (this.mode === 'inv' || this.mode === 'table') this.renderRecipes(this.mode === 'table');
    else if (this.mode === 'station') this.renderRecipes(true, this.key);
    else if (this.mode === 'chest') this.renderChest();
    else if (this.mode === 'enchant') this.renderEnchant();
    else if (this.mode === 'anvil' || this.mode === 'grindstone' || this.mode === 'smith') this.renderAnvil();
    else if (this.mode === 'brew') this.renderBrew();
    else if (this.mode === 'trade') this.renderTrade();
    else this.renderFurnace();
    this.renderGrid();
  }

  refreshFurnace() {
    if (this.isOpen && this.mode === 'furnace') this.refresh();
  }

  private slotButton(s: Slot, onTap: () => void, extraClass = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'islot ' + extraClass + (s.broken ? ' broken' : '');
    if (!isEmpty(s)) {
      b.style.backgroundImage = `url(${this.hud.icon(s.key)})`;
      const el = enchantLabel(s);
      b.title = (item(s.key)?.name ?? s.key) + (el ? `（${el}）` : '');
      if (el) b.classList.add('ench');
      if (s.count > 1 && s.count !== Infinity) b.insertAdjacentHTML('beforeend', `<span class="cnt">${s.count}</span>`);
      const def = item(s.key);
      const maxDur = def?.tool?.durability ?? def?.armor?.durability;
      if (s.dur !== undefined && maxDur) {
        const r = Math.max(0, s.dur / maxDur);
        if (r < 1) b.insertAdjacentHTML('beforeend', `<span class="dur"><i style="width:${r * 100}%;background:${r > 0.5 ? '#5bbf3a' : r > 0.2 ? '#e6c229' : '#c0392b'}"></i></span>`);
      }
    }
    b.addEventListener('click', (e) => { e.stopPropagation(); onTap(); this.refresh(); });
    return b;
  }

  /** 右：自分の持ち物（上3段＝27枠、下1段＝ホットバー） */
  private renderGrid() {
    const g = this.game;
    this.grid.innerHTML = '';
    if (g.creative) {
      const row = document.createElement('div');
      row.className = 'irow hot';
      g.slots.forEach((s, i) => row.appendChild(this.slotButton(s, () => g.select(i), i === g.selected ? 'sel' : '')));
      this.grid.appendChild(row);
      return;
    }
    const all = g.allSlots();
    // ふつう／バラす／捨てる の切り替え（38 の 2〜3章）
    const acting = this.mode === 'inv' || this.mode === 'table' || this.mode === 'station';
    if (acting) {
      const bar = document.createElement('div');
      bar.className = 'iacts';
      for (const a of ['normal', 'undo', 'drop'] as const) {
        const b = document.createElement('button');
        b.className = 'btn small' + (this.act === a ? ' on' : '') + (a === 'drop' ? ' warn' : '');
        b.textContent = t('inv.act.' + a);
        b.addEventListener('click', (e) => { e.stopPropagation(); this.act = a; this.refresh(); });
        bar.appendChild(b);
      }
      this.grid.appendChild(bar);
    }
    // 金床・砥石では 着ている 防具も 選べる（110 章）。100 から 上の 番号で 区別する
    if (this.mode === 'anvil' || this.mode === 'grindstone') {
      const ar = document.createElement('div');
      ar.className = 'irow armor';
      ar.insertAdjacentHTML('beforeend', `<span class="ilabel">${t('inv.armorWorn')}</span>`);
      g.armor.forEach((s, k) => ar.appendChild(this.slotButton(s, () => { this.target = 100 + k; this.refresh(); }, 'arm' + (this.target === 100 + k ? ' sel' : ''))));
      this.grid.appendChild(ar);
    }
    // 防具の4枠（23 の 3章）：持ち物画面だけ
    if (this.mode === 'inv') {
      const ar = document.createElement('div');
      ar.className = 'irow armor';
      ar.insertAdjacentHTML('beforeend', `<span class="ilabel">${t('inv.armor')}</span>`);
      g.armor.forEach((s, k) => ar.appendChild(this.slotButton(s, () => g.unequipArmor(k), 'arm')));
      ar.insertAdjacentHTML('beforeend', `<span class="ilabel">${t('inv.shield')}</span>`);
      ar.appendChild(this.slotButton(g.offhand, () => g.unequipShield(), 'arm'));
      this.grid.appendChild(ar);
    }
    const onTap = (i: number) => {
      const s = all[i];
      if (acting && this.act === 'undo') return g.disassembleSlot(i);
      if (acting && this.act === 'drop') return g.throwSlot(i);
      if (this.mode === 'inv' && item(s.key)?.armor) return i < 9 ? g.equipArmor(g.slots, i) : g.equipArmor(g.storage, i - 9);
      if (this.mode === 'inv' && item(s.key)?.shield) return i < 9 ? g.equipShield(g.slots, i) : g.equipShield(g.storage, i - 9);
      if (this.mode === 'chest') return g.moveToChest(i < 9 ? g.slots : g.storage, i < 9 ? i : i - 9, this.key);
      if (this.mode === 'furnace') return g.furnaceInsert(this.key, i);
      if (this.mode === 'brew') { g.brewInsert(this.key, i); return this.refresh(); }
      if (this.mode === 'enchant' || this.mode === 'anvil' || this.mode === 'grindstone' || this.mode === 'smith') { this.target = i; this.refresh(); return; }
      if (i < 9) return g.select(i);
      if (s.key === 'repair_kit') return g.useRepairKit();
      g.swapStorage(i - 9);
    };
    for (let r = 0; r < 3; r++) {
      const row = document.createElement('div');
      row.className = 'irow';
      for (let c = 0; c < 9; c++) { const i = 9 + r * 9 + c; row.appendChild(this.slotButton(all[i], () => onTap(i), (this.mode === 'enchant' || this.mode === 'anvil' || this.mode === 'grindstone' || this.mode === 'smith') && i === this.target ? 'sel' : '')); }
      this.grid.appendChild(row);
    }
    const hot = document.createElement('div');
    hot.className = 'irow hot';
    const mark = (i: number) => (this.mode === 'enchant' || this.mode === 'anvil' || this.mode === 'grindstone' || this.mode === 'smith' ? (i === this.target ? 'sel' : '') : i === g.selected ? 'sel' : '');
    for (let i = 0; i < 9; i++) hot.appendChild(this.slotButton(all[i], () => onTap(i), mark(i)));
    this.grid.appendChild(hot);
  }

  /** 左（クリエイティブ）：全部の物 */
  private renderCatalog() {
    const h = document.createElement('p');
    h.className = 'ihead';
    h.textContent = t('inv.creative');
    const box = document.createElement('div');
    box.className = 'catalog';
    this.game.storage.forEach((s, i) => box.appendChild(this.slotButton(s, () => this.game.swapStorage(i))));
    this.left.append(h, box);
  }

  /** 左（サバイバル）：作れる物の一覧。作れる物を上に（19 の 2章） */
  private renderRecipes(table: boolean, station = '') {
    const g = this.game;
    const all = g.allSlots();
    const h = document.createElement('p');
    h.className = 'ihead';
    h.textContent = t('inv.recipes');
    const list = document.createElement('div');
    list.className = 'recipes';
    const rows = (station ? stationRecipes(station) : CRAFT_RECIPES).map((r) => ({ r, small: fitsSmall(r), ok: canCraft(all, r) && levelOk(r, g.recipeLevel(r)) }));
    rows.sort((a, b) => Number(b.ok && (table || b.small)) - Number(a.ok && (table || a.small)));
    for (const { r, small, ok } of rows) {
      const usable = ok && (table || small);
      const b = document.createElement('button');
      b.className = 'recipe' + (usable ? '' : ' off');
      const name = item(r.result.item)?.name ?? r.result.item;
      const mats = [...needs(r)].map(([k, n]) => `${item(k)?.name ?? k}×${n}`).join('・') + (r.tool ? t('inv.withTool', { name: item(r.tool)?.name ?? r.tool }) : '');
      b.innerHTML = `<img alt=""><span class="rn"></span><span class="rm"></span>`;
      (b.querySelector('img') as HTMLImageElement).src = this.hud.icon(r.result.item);
      b.querySelector('.rn')!.textContent = `${name}${r.result.count > 1 ? ' ×' + r.result.count : ''}`;
      b.querySelector('.rm')!.textContent = !levelOk(r, g.recipeLevel(r)) ? `${mats}（${t('inv.needSkill', { s: t('skill.' + (r.skill ?? 'craft')), n: r.level ?? 0 })}）` : !table && !small ? `${mats}（${t('inv.needTable')}）` : mats;
      if (!levelOk(r, g.recipeLevel(r))) b.classList.add('locked');
      b.addEventListener('click', (e) => { e.stopPropagation(); if (usable) { this.craft(r); this.refresh(); } });
      list.appendChild(b);
    }
    this.left.append(h, list);
  }

  private craft(r: Recipe) {
    if (this.game.craftOnce(r)) this.hud.toast(`${item(r.result.item)?.name ?? r.result.item}を作った`, 900);
  }

  /** 左（強化台）：選んだ物に付けられる強化と値段（27 の 2章） */
  /** レベルの一覧（36 の 2章）：総合と5つのレベル、次までのゲージ */
  private renderSkills() {
    const g = this.game;
    const box = document.createElement('div');
    box.className = 'skills';
    const row = (name: string, xp: number) => {
      const { level, ratio } = levelOf(xp);
      const d = document.createElement('div');
      d.className = 'sk';
      d.innerHTML = '<span></span><b></b><i><u></u></i>';
      d.querySelector('span')!.textContent = name;
      d.querySelector('b')!.textContent = `Lv.${level}`;
      (d.querySelector('u') as HTMLElement).style.width = `${Math.round(ratio * 100)}%`;
      box.appendChild(d);
    };
    row(t('skill.total'), g.xp);
    for (const k of SKILLS) row(t('skill.' + k) + (k === 'cook' ? ' ' + t('skill.cookSpeed', { v: cookSpeed(levelOf(g.skillXp.cook).level).toFixed(2) }) : ''), g.skillXp[k]);
    this.left.append(box);
  }

  /** 話す・交換（31 の 5章）：名前・ひとこと・交換の一覧 */
  private renderTrade() {
    const g = this.game;
    const n = (NPCS as NpcDef[]).find((x) => x.key === this.key);
    const box = document.createElement('div');
    box.className = 'trade';
    const name = document.createElement('p');
    name.className = 'npcname';
    name.textContent = ANIMAL_DEFS[this.key]?.name ?? this.key;
    const line = document.createElement('p');
    line.className = 'npcline';
    line.textContent = this.line;
    if (this.quiz) { box.append(name); this.renderQuiz(box); this.left.append(box); box.querySelector('.qresult')?.scrollIntoView({ block: 'nearest' }); return; }
    box.append(name, line);
    if (n?.quiz) {
      const qb = document.createElement('button');
      qb.className = 'btn small quizbtn';
      qb.textContent = t('quiz.btn');
      qb.addEventListener('click', (e) => { e.stopPropagation(); this.nextQuiz(); });
      box.appendChild(qb);
    }
    const all = g.allSlots();
    const icon = (key: string, count: number, short: boolean) => {
      const d = document.createElement('i');
      d.className = 'ti' + (short ? ' short' : '');
      d.style.backgroundImage = `url(${this.hud.icon(key)})`;
      d.title = item(key)?.name ?? key;
      if (count > 1) d.insertAdjacentHTML('beforeend', `<span>${count}</span>`);
      return d;
    };
    (n?.trades ?? []).forEach((tr, i) => {
      const row = document.createElement('div');
      row.className = 'trow';
      let ok = true;
      for (const gv of tr.give) { const short = !g.creative && countOf(all, gv.item) < gv.count; if (short) ok = false; row.appendChild(icon(gv.item, gv.count, short)); }
      const arr = document.createElement('b');
      arr.className = 'arr';
      arr.textContent = '→';
      row.append(arr, icon(tr.get.item, tr.get.count, false));
      const btn = document.createElement('button');
      btn.className = 'go';
      btn.textContent = t('trade.btn');
      btn.disabled = !ok;
      btn.addEventListener('click', (e) => { e.stopPropagation(); if (g.trade(this.key, i)) this.refresh(); });
      row.appendChild(btn);
      box.appendChild(row);
    });
    this.left.append(box);
  }

  private nextQuiz() {
    const q = pickQuiz(learnLevel(), this.game.quizSolved, Math.random, this.quiz?.id);
    this.quiz = q ? { id: q.id, picked: null } : null;
    this.refresh();
  }

  /** クイズ：問題・3つの答え・正解なら説明とごほうび */
  private renderQuiz(box: HTMLElement) {
    const q = quizById(this.quiz!.id)!;
    const picked = this.quiz!.picked;
    const p = document.createElement('p');
    p.className = 'qtext';
    p.textContent = q.q;
    box.appendChild(p);
    q.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'btn small qchoice' + (picked !== null && i === q.answer ? ' right' : picked === i ? ' wrong' : '');
      b.textContent = c;
      b.disabled = picked !== null;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const first = !this.game.quizSolved.has(q.id);
        const ok = this.game.answerQuiz(q.id, i);
        this.quiz = { id: q.id, picked: i };
        this.refresh();
        if (ok) this.hud.toast(first ? t('quiz.reward', { c: B.learn.quizCoin, x: B.learn.quizXp }) : t('quiz.repeat', { x: B.learn.quizRepeatXp }), 2200);
      });
      box.appendChild(b);
    });
    if (picked !== null) {
      const r = document.createElement('p');
      r.className = 'qresult';
      r.textContent = `${picked === q.answer ? t('quiz.ok') : t('quiz.ng')}　${q.explain}`;
      box.appendChild(r);
      const nx = document.createElement('button');
      nx.className = 'btn small';
      nx.textContent = t('quiz.next');
      nx.addEventListener('click', (e) => { e.stopPropagation(); this.nextQuiz(); });
      box.appendChild(nx);
    }
    const back = document.createElement('button');
    back.className = 'btn small';
    back.textContent = t('quiz.back');
    back.addEventListener('click', (e) => { e.stopPropagation(); this.quiz = null; this.refresh(); });
    box.appendChild(back);
  }

  private renderEnchant() {
    const g = this.game;
    const all = g.allSlots();
    const s = all[this.target];
    const box = document.createElement('div');
    box.className = 'enchant';
    const lv = levelOf(g.xp).level;
    const crystals = all.reduce((n, x) => n + (x.key === 'blue_crystal' ? x.count : 0), 0);
    const head = document.createElement('p');
    head.className = 'ihead';
    head.textContent = `Lv.${lv}　${item('blue_crystal')?.name ?? '青晶石'}×${crystals}`;
    box.appendChild(head);
    if (!s || isEmpty(s)) {
      box.insertAdjacentHTML('beforeend', `<p class="emsg"></p>`);
      box.querySelector('.emsg')!.textContent = t('ench.pick');
      this.left.append(box);
      return;
    }
    const top = document.createElement('div');
    top.className = 'etarget';
    top.innerHTML = '<img alt=""><span></span>';
    (top.querySelector('img') as HTMLImageElement).src = this.hud.icon(s.key);
    const lab = enchantLabel(s);
    top.querySelector('span')!.textContent = (item(s.key)?.name ?? s.key) + (lab ? `：${lab}` : '');
    box.appendChild(top);
    const opts = applicable(s.key);
    if (!opts.length) {
      box.insertAdjacentHTML('beforeend', `<p class="emsg"></p>`);
      box.querySelector('.emsg')!.textContent = t('ench.none');
    }
    for (const e of opts) {
      const now = rankOf(s, e.key);
      const max = now >= e.max;
      const c = cost(now + 1);
      const afford = g.creative || (lv >= c.levels && crystals >= c.crystals);
      const b = document.createElement('button');
      b.className = 'recipe' + (!max && afford ? '' : ' off');
      b.innerHTML = '<span class="rn"></span><span class="rm"></span>';
      b.querySelector('.rn')!.textContent = `${e.name} ${max ? ROMAN[now] : ROMAN[now + 1]}`;
      b.querySelector('.rm')!.textContent = max ? t('ench.max') : t('ench.cost', { lv: c.levels, c: c.crystals });
      b.addEventListener('click', (ev) => { ev.stopPropagation(); if (!max && g.enchantSlot(this.target, e.key)) this.refresh(); else if (!max) this.hud.toast(t('ench.need'), 1400); });
      box.appendChild(b);
    }
    this.left.append(box);
  }

  /** 金床・砥石（70 章）：持ち物から1つ選んで、できることを並べる */
  private renderAnvil() {
    const g = this.game;
    const s = this.mode === 'smith' ? g.allSlots()[this.target] : g.pickSlot(this.target);
    const box = document.createElement('div');
    box.className = 'enchant';
    const head = document.createElement('p');
    head.className = 'ihead';
    head.textContent = `Lv.${levelOf(g.xp).level}`;
    box.appendChild(head);
    const msg = (txt: string) => { const p = document.createElement('p'); p.className = 'emsg'; p.textContent = txt; box.appendChild(p); };
    if (!s || isEmpty(s)) { msg(t('anvil.pick')); this.left.append(box); return; }
    const top = document.createElement('div');
    top.className = 'etarget';
    top.innerHTML = '<img alt=""><span></span>';
    (top.querySelector('img') as HTMLImageElement).src = this.hud.icon(s.key);
    const lab = enchantLabel(s);
    top.querySelector('span')!.textContent = (item(s.key)?.name ?? s.key) + (lab ? `：${lab}` : '') + (s.dur !== undefined ? `（${s.dur}）` : '');
    box.appendChild(top);
    const opts = this.mode === 'smith' ? g.smithOptions(this.target) : g.anvilOptions(this.target, this.mode === 'anvil');
    if (!opts.length) msg(t('anvil.none'));
    for (const o of opts) {
      const b = document.createElement('button');
      b.className = 'recipe' + (o.ok ? '' : ' off');
      b.innerHTML = '<span class="rn"></span><span class="rm"></span>';
      b.querySelector('.rn')!.textContent = o.label;
      b.querySelector('.rm')!.textContent = o.cost;
      b.addEventListener('click', (ev) => { ev.stopPropagation(); if (o.ok) { o.run(); this.refresh(); } else this.hud.toast(o.why ?? t('ench.need'), 1600); });
      box.appendChild(b);
    }
    this.left.append(box);
  }

  /** 醸造台（76 章）：下に くすり3本、上に材料、燃料（ブレイズパウダー）の のこり、進み具合 */
  private renderBrew() {
    const g = this.game, b = g.brew(this.key);
    const wrap = document.createElement('div');
    wrap.className = 'furnace';
    const lab = (txt: string) => { const p = document.createElement('span'); p.className = 'flab'; p.textContent = txt; return p; };
    const col = document.createElement('div'); col.className = 'fcol';
    col.append(lab(t('brew.ing')), this.slotButton(b.ing, () => { g.brewTake(this.key, 3); this.refresh(); }), lab(t('brew.fuel', { n: b.fuel })));
    const bar = document.createElement('div'); bar.className = 'fbar prog'; bar.innerHTML = `<i style="width:${Math.round(b.t / 400 * 100)}%"></i>`;
    const out = document.createElement('div'); out.className = 'fcol';
    out.append(bar, lab(t('brew.bottles')));
    const row = document.createElement('div'); row.className = 'brewrow';
    b.bottles.forEach((s, i) => row.appendChild(this.slotButton(s, () => { g.brewTake(this.key, i); this.refresh(); })));
    out.append(row);
    wrap.append(col, out);
    this.left.append(wrap);
  }

  private renderChest() {
    const g = this.game;
    // ラージチェスト（70 章）：となり合った2つを いっしょに見せる（27＋27）
    for (const k of this.key.split('|')) {
      const c = g.chest(k);
      const box = document.createElement('div');
      box.className = 'chestgrid';
      c.forEach((s, i) => box.appendChild(this.slotButton(s, () => g.moveStack(c, i, g.allSlots()))));
      this.left.append(box);
    }
  }

  private renderFurnace() {
    const g = this.game;
    const f = g.furnace(this.key);
    const wrap = document.createElement('div');
    wrap.className = 'furnace';
    const lab = (txt: string) => { const p = document.createElement('span'); p.className = 'flab'; p.textContent = txt; return p; };
    const bar = (ratio: number, cls: string) => { const d = document.createElement('div'); d.className = 'fbar ' + cls; d.innerHTML = `<i style="width:${Math.round(ratio * 100)}%"></i>`; return d; };
    const col = document.createElement('div');
    col.className = 'fcol';
    col.append(lab(t('inv.input')), this.slotButton(f.input, () => g.furnaceTake(this.key, 'input')), bar(f.burnMax ? f.burn / f.burnMax : 0, 'fire'), lab(t('inv.fuel')), this.slotButton(f.fuel, () => g.furnaceTake(this.key, 'fuel')));
    const out = document.createElement('div');
    out.className = 'fcol';
    out.append(bar(f.progress / 200, 'prog'), lab(t('inv.output')), this.slotButton(f.output, () => g.furnaceTake(this.key, 'output')));
    wrap.append(col, out);
    this.left.append(wrap);
  }
}
