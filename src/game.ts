// ゲーム全体の進行。ゲームの時間（1秒20ティック）と描画（fps）は分けて動かす（04 の 2章）
import * as THREE from 'three';
import { B, CHUNK, SEA, TPS } from './core/balance';
import { AIR, block, blockId, item } from './core/registry';
import { rngFor, randInt } from './core/rng';
import { t } from './core/i18n';
import { World } from './world/world';
import { chunkKey } from './world/chunk';
import { hutOrigins } from './world/structures';
import { Renderer } from './render/renderer';
import { Effects } from './render/effects';
import { Player } from './entity/player';
import { Entities, type PrimedBomb } from './entity/entities';
import { TouchInput } from './input/touch';
import { progressPerTick } from './gameplay/breaking';
import { computeExplosion } from './gameplay/explosion';
import { Sfx } from './audio/sfx';
import { Hud, type Slot } from './ui/hud';
import { loadSettings, saveSettings, type CharacterDef, type Settings } from './entity/character';
import { animateCharacter, buildCharacter, buildHeldItem, type CharacterParts } from './render/characterModel';
import { ViewModel } from './render/viewmodel';

const WATER = blockId('water');
const SAND = blockId('sand');
const GRAVEL = blockId('gravel');
const CHEST = blockId('chest');
const REPAIR = blockId('repair_table');

interface QueuedBlast { blocks: [number, number, number][]; power: number; cx: number; cy: number; cz: number; done: number; broken: { id: number; x: number; y: number; z: number }[] }

export class Game {
  world: World;
  renderer: Renderer;
  effects: Effects;
  player = new Player();
  entities: Entities;
  input: TouchInput;
  sfx = new Sfx();
  hud: Hud;
  slots: Slot[] = [
    { key: 'iron_pickaxe', count: 1, dur: 250 },
    { key: 'iron_hammer', count: 1, dur: 500 },
    { key: 'igniter', count: 1, dur: 64 },
    { key: 'bomb_small', count: Infinity },
    { key: 'bomb', count: Infinity },
    { key: 'bomb_big', count: Infinity },
    { key: 'planks', count: Infinity },
    { key: 'cobblestone', count: Infinity },
    { key: 'repair_table', count: Infinity },
  ];
  selected = 0;
  picked = new Map<string, number>();
  paused = false;
  tickCount = 0;
  private acc = 0;
  private last = performance.now();
  private raycaster = new THREE.Raycaster();
  private hold: { x: number; y: number } | null = null;
  private breaking: { x: number; y: number; z: number; progress: number } | null = null;
  private breakDelay = 0;
  private blasts: QueuedBlast[] = [];
  private fpsFrames = 0;
  private fpsTime = 0;
  fps = 0;
  private lowFpsTime = 0;
  settings: Settings = loadSettings();
  avatar: CharacterParts;
  viewModel: ViewModel;
  private avatarHeld: THREE.Object3D | null = null;
  private avatarHeldKey: string | null | undefined = undefined;
  private walk = 0;
  private walkSpeed = 0;
  /** 腕振りの進み（0 は振っていない） */
  private swing = 0;
  private breakBtn = false;
  /** 中身を取り出した宝箱（試作版：チェストの画面ができるまでの仮） */
  private lootedChests = new Set<string>();

  constructor(private canvas: HTMLCanvasElement, readonly seed: string, readonly character: CharacterDef) {
    this.world = new World(seed);
    this.renderer = new Renderer(canvas);
    this.effects = new Effects(this.renderer.scene, document.getElementById('flash')!);
    this.entities = new Entities(this.renderer);
    this.avatar = buildCharacter(character);
    this.renderer.scene.add(this.avatar.root);
    this.viewModel = new ViewModel(this.renderer, character);
    this.hud = new Hud(this);
    this.input = new TouchInput(canvas, {
      tap: (x, y) => { if (this.settings.control === 'tap') this.use(x, y); },
      breakButton: (down) => { this.breakBtn = down; if (!down) { this.breaking = null; this.renderer.hideTarget(); } },
      placeButton: () => this.use(window.innerWidth / 2, window.innerHeight / 2),
      holdStart: (x, y) => { this.hold = { x, y }; },
      holdMove: (x, y) => { this.hold = { x, y }; },
      holdEnd: () => { this.hold = null; this.breaking = null; this.renderer.hideTarget(); },
      look: (dx, dy) => this.look(dx, dy),
      selectSlot: (i) => this.select(i),
      openInventory: () => this.hud.toggleInventory(),
      pause: () => this.hud.togglePause(),
    });
    this.setControl(this.settings.control);
    window.addEventListener('resize', () => this.resize());
    this.resize();
    // 別アプリに切り替えたら一時停止（04 の 4章）
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.input.releaseAll(); if (!this.paused) this.hud.togglePause(); }
    });
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.resize(w, h);
    this.viewModel.resize(w / h);
  }

  /** 視点の切り替え（14 の 5章）。選んだ視点は保存する */
  toggleView() {
    this.settings.view = this.settings.view === 'first' ? 'third' : 'first';
    saveSettings(this.settings);
    this.hud.toast(this.settings.view === 'first' ? 'キャラ目線' : 'キャラが見える視点', 900);
  }

  /** 操作方式の切り替え（14 の 7章） */
  setControl(mode: 'tap' | 'crosshair') {
    this.settings.control = mode;
    this.input.mode = mode;
    saveSettings(this.settings);
    this.hold = null;
    this.breakBtn = false;
    this.breaking = null;
    document.body.classList.toggle('crosshair', mode === 'crosshair');
  }

  /** 最初の読み込み：スポーン周りのチャンクを作る */
  async load(progress: (p: number) => void) {
    const R = B.world.renderDistance;
    const list: [number, number][] = [];
    for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) list.push([dx, dz]);
    list.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    for (let i = 0; i < list.length; i++) {
      this.world.ensureChunk(list[i][0], list[i][1]);
      if (i % 6 === 0) { progress(i / list.length * 0.6); await new Promise((r) => setTimeout(r)); }
    }
    // スポーン地点：小屋があれば入口の前、無ければ原点付近の地面の上（09 の 5章）
    const hut = hutOrigins.get('0,0');
    if (hut) { this.player.x = hut[0] + 3.5; this.player.z = hut[2] - 2.5; this.player.yaw = Math.PI; }
    else { this.player.x = 8.5; this.player.z = 8.5; }
    this.player.y = this.world.surfaceY(Math.floor(this.player.x), Math.floor(this.player.z)) + 1;
    this.player.pitch = -0.15;
    this.updateCamera(0);
    let n = 0;
    while (this.renderer.updateChunks(this.world, 8) > 0) {
      n += 8;
      progress(0.6 + Math.min(0.4, (n / list.length) * 0.4));
      await new Promise((r) => setTimeout(r));
    }
    progress(1);
  }

  start() {
    this.last = performance.now();
    const loop = () => {
      requestAnimationFrame(loop);
      this.frame();
    };
    requestAnimationFrame(loop);
  }

  select(i: number) {
    if (i < 0 || i >= this.slots.length) return;
    this.selected = i;
    this.breaking = null;
    this.hud.renderHotbar();
  }

  /** 手に持っている物。壊れた道具は持っていない扱い（素手） */
  heldKey(): string | null {
    const s = this.slots[this.selected];
    return s && s.count > 0 && !s.broken ? s.key : null;
  }

  private look(dx: number, dy: number) {
    const k = (B.touch.lookDegPerPx * Math.PI) / 180;
    this.player.yaw -= dx * k;
    this.player.pitch = Math.max(-1.553, Math.min(1.553, this.player.pitch - dy * k)); // ±89°
  }

  /** 画面の点から伸ばした線で狙う（タップで操作モード） */
  private pick(sx: number, sy: number) {
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const d = this.raycaster.ray.direction;
    const o = this.renderer.camera.position;
    const p = this.player;
    const camDist = Math.hypot(o.x - p.x, o.y - p.eyeY(), o.z - p.z);
    const hit = this.world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, B.player.reach + camDist);
    if (!hit) return null;
    // 届く距離はキャラの目から測る（三人称でも 4.5マス）
    const eyeDist = Math.hypot(hit.x + 0.5 - p.x, hit.y + 0.5 - p.eyeY(), hit.z + 0.5 - p.z);
    return eyeDist <= B.player.reach + 0.87 ? hit : null;
  }

  /** タップ：置く・使う（爆弾に着火） */
  private use(sx: number, sy: number) {
    if (this.paused) return;
    this.sfx.resume();
    const hit = this.pick(sx, sy);
    if (!hit) return;
    this.swing = 0.01;
    const key = this.heldKey();
    const def = key ? item(key) : undefined;
    const target = block(hit.id);
    // 宝箱：中身が飛び出す（チェストの画面は M3）
    if (hit.id === CHEST && !this.lootedChests.has(`${hit.x},${hit.y},${hit.z}`)) {
      this.lootedChests.add(`${hit.x},${hit.y},${hit.z}`);
      for (const l of B.loot.hut_chest) this.entities.dropItem(l.item, l.count, hit.x + 0.5, hit.y + 1.2, hit.z + 0.5, 0.6);
      this.hud.toast('宝箱を開けた');
      return;
    }
    // 修理台：持っている道具を直す（02 の 8.1）
    if (hit.id === REPAIR) {
      this.repairAtTable();
      return;
    }
    // 着火具を持って爆弾をタップ → 着火（13 の 4.2）
    if (def?.igniter && target?.explosive) {
      this.world.set(hit.x, hit.y, hit.z, AIR);
      this.entities.ignite(hit.id, hit.x, hit.y, hit.z, target.explosive.fuseTicks);
      this.sfx.fuse();
      this.wearTool(1);
      return;
    }
    // 着火具を持たずに爆弾をタップしたら、着火のしかたを教える
    if (target?.explosive && !def?.placeBlock) {
      this.hud.toast('爆弾は「着火具」（ホットバー3番）を持ってタップすると火が付く', 2600);
      return;
    }
    if (def?.placeBlock) {
      const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
      const cur = this.world.get(px, py, pz);
      if (cur !== AIR && cur !== WATER) return;
      if (this.player.overlapsBlock(px, py, pz)) return; // 自分の体と重なる場所には置けない
      this.world.set(px, py, pz, blockId(def.placeBlock));
      this.sfx.place();
    }
  }

  private wearTool(n: number) {
    const s = this.slots[this.selected];
    if (s.dur === undefined || s.broken) return;
    s.dur = Math.max(0, s.dur - n);
    if (s.dur <= 0) {
      // 壊れても消えず、修理台か修理キットで直せる（02 の 8.1）
      s.broken = true;
      this.hud.toast(`${item(s.key)?.name ?? s.key} が壊れた。修理台で直せる`, 2600);
    }
    this.hud.renderHotbar();
  }

  /** 修理台をタップ：持っている道具を材料と引きかえに直す（02 の 8.1） */
  private repairAtTable() {
    const s = this.slots[this.selected];
    const def = item(s.key);
    if (!def?.tool || s.dur === undefined) { this.hud.toast('直したい道具を持って修理台をタップしてね', 2200); return; }
    const max = def.tool.durability;
    if (s.dur >= max) { this.hud.toast(`${def.name}は傷んでいない`); return; }
    const cost = (B.repair as unknown as Record<string, { item: string; count: number; restore: number }>)[def.tool.tier];
    const have = this.picked.get(cost.item) ?? 0;
    const need = item(cost.item)?.name ?? cost.item;
    if (have < cost.count) { this.hud.toast(`${need}が ${cost.count}個 いる（今 ${have}個）`, 2600); return; }
    this.picked.set(cost.item, have - cost.count);
    if (this.picked.get(cost.item) === 0) this.picked.delete(cost.item);
    this.restoreTool(s, cost.restore);
    this.hud.toast(`${def.name}を直した（${need}を ${cost.count}個 使った）`, 2200);
  }

  /** 修理キットを使う：選んでいる道具を直す（敵が落とす・宝箱に入っている） */
  useRepairKit() {
    const s = this.slots[this.selected];
    const def = item(s.key);
    if (!def?.tool || s.dur === undefined) { this.hud.toast('直したい道具をホットバーで選んでから使ってね', 2200); return; }
    if (s.dur >= def.tool.durability) { this.hud.toast(`${def.name}は傷んでいない`); return; }
    const n = this.picked.get('repair_kit') ?? 0;
    if (n <= 0) return;
    if (n === 1) this.picked.delete('repair_kit'); else this.picked.set('repair_kit', n - 1);
    this.restoreTool(s, B.repair.kitRestore);
    this.hud.toast(`修理キットで${def.name}を直した`);
  }

  private restoreTool(s: Slot, ratio: number) {
    const max = item(s.key)!.tool!.durability;
    s.dur = Math.min(max, (s.dur ?? 0) + Math.ceil(max * ratio));
    s.broken = false;
    this.sfx.place();
    this.hud.renderHotbar();
    this.hud.renderInventory();
  }

  /** 海面より下で穴が空いたら、隣の水が流れ込む（水中は水中のまま。13 の 2.3） */
  private flood(x: number, y: number, z: number) {
    if (y > SEA || this.world.get(x, y, z) !== AIR) return;
    const side = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
    if (!side.some(([dx, dy, dz]) => this.world.get(x + dx, y + dy, z + dz) === WATER)) return;
    const flow = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]];
    const q: [number, number, number][] = [[x, y, z]];
    const seen = new Set<string>([`${x},${y},${z}`]);
    let n = 0;
    while (q.length && n < B.water.floodLimit) {
      const [cx, cy, cz] = q.shift()!;
      if (this.world.get(cx, cy, cz) !== AIR) continue;
      this.world.set(cx, cy, cz, WATER);
      n++;
      for (const [dx, dy, dz] of flow) {
        const nx = cx + dx, ny = cy + dy, nz = cz + dz;
        const k = `${nx},${ny},${nz}`;
        if (ny < 1 || ny > SEA || seen.has(k)) continue;
        seen.add(k);
        if (this.world.get(nx, ny, nz) === AIR) q.push([nx, ny, nz]);
      }
    }
  }

  /** 1個（ハンマーなら 3×3）壊す。落とし物を出し、まわりへの影響を処理する（13 の 2.3） */
  private breakAt(x: number, y: number, z: number, nx: number, ny: number, nz: number) {
    const key = this.heldKey();
    const def = key ? item(key) : undefined;
    const center = this.world.get(x, y, z);
    const cdef = block(center);
    if (!cdef) return;
    const cells: [number, number, number][] = [[x, y, z]];
    if (def?.tool?.area && !this.player.sneaking) {
      // 狙った面に平行な 3×3。狙った1マスより硬いものは壊さない
      cells.length = 0;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const p: [number, number, number] = nx !== 0 ? [x, y + a, z + b] : ny !== 0 ? [x + a, y, z + b] : [x + a, y + b, z];
          const id = this.world.get(p[0], p[1], p[2]);
          const d = block(id);
          if (id === AIR || !d || d.hardness < 0 || d.hardness > cdef.hardness || id === WATER) continue;
          cells.push(p);
        }
    }
    let broken = 0;
    for (const [bx, by, bz] of cells) {
      const id = this.world.get(bx, by, bz);
      const d = block(id);
      if (!d || id === AIR) continue;
      this.world.set(bx, by, bz, AIR);
      this.effects.blockBreak(id, bx, by, bz);
      for (const drop of d.drops) this.entities.dropItem(drop.item, drop.count, bx + 0.5, by + 0.5, bz + 0.5);
      broken++;
      this.afterRemoved(bx, by, bz);
    }
    if (broken) this.sfx.breakBlock();
    if (def?.tool && def.tool.type !== 'none') this.wearTool(broken);
  }

  /** ブロックが消えたあと：上の砂・砂利を落とす（試作版：一気に下まで落とす） */
  private afterRemoved(x: number, y: number, z: number) {
    this.flood(x, y, z);
    let yy = y + 1;
    while (true) {
      const id = this.world.get(x, yy, z);
      if (id !== SAND && id !== GRAVEL) break;
      let ty = yy - 1;
      while (ty > 0 && (this.world.get(x, ty - 1, z) === AIR || this.world.get(x, ty - 1, z) === WATER)) ty--;
      if (this.world.get(x, ty, z) !== AIR && this.world.get(x, ty, z) !== WATER) break;
      this.world.set(x, yy, z, AIR);
      this.world.set(x, ty, z, id);
      yy++;
    }
  }

  private explode(b: PrimedBomb) {
    const r = rngFor(this.seed, 'boom', this.tickCount, Math.floor(b.x), Math.floor(b.y), Math.floor(b.z));
    const cy = b.y + 0.5;
    const blocks = computeExplosion(this.world, b.x, cy, b.z, b.power, r, WATER);
    this.blasts.push({ blocks, power: b.power, cx: b.x, cy, cz: b.z, done: 0, broken: [] });
    const p = this.player;
    const dist = Math.hypot(p.x - b.x, p.y + 0.9 - cy, p.z - b.z);
    this.sfx.explosion(b.power, dist);
    this.effects.explosion(b.x, cy, b.z, b.power, dist);
    // 吹き飛ばし（ダメージは M4 で体力と一緒に入れる）
    const radius = b.power * 2;
    if (dist < radius) {
      const f = (1 - dist / radius) * b.power * 3 * B.explosion.knockback;
      const l = dist || 1;
      p.push(((p.x - b.x) / l) * f, Math.max(2, ((p.y + 0.9 - cy) / l) * f + 3), ((p.z - b.z) / l) * f);
    }
    // 近くの落とし物と着火済みの爆弾も飛ばす
    for (const it of this.entities.items) {
      const d = Math.hypot(it.x - b.x, it.y - cy, it.z - b.z);
      if (d < radius) { const f = (1 - d / radius) * 8; it.vx += ((it.x - b.x) / (d || 1)) * f; it.vy += f * 0.6; it.vz += ((it.z - b.z) / (d || 1)) * f; }
    }
  }

  /** 爆発で壊れるブロックを、1ティックに上限まで処理する（13 の 4.5） */
  private processBlasts() {
    let budget = B.explosion.blocksPerTick;
    while (budget > 0 && this.blasts.length) {
      const q = this.blasts[0];
      const r = rngFor(this.seed, 'chain', this.tickCount, q.done);
      while (budget > 0 && q.done < q.blocks.length) {
        const [x, y, z] = q.blocks[q.done++];
        budget--;
        const id = this.world.get(x, y, z);
        if (id === AIR || id === WATER) continue;
        const d = block(id);
        if (!d) continue;
        this.world.set(x, y, z, AIR);
        q.broken.push({ id, x, y, z });
        if (d.explosive) {
          // 誘爆：導火線は 0.5〜1.5秒のランダム（13 の 4.2）
          this.entities.ignite(id, x, y, z, randInt(r, B.explosion.chainFuseMin, B.explosion.chainFuseMax));
          continue;
        }
        // 爆発で壊れたブロックは全部落とす（13 の 1章）
        for (const drop of d.drops) this.entities.dropItem(drop.item, drop.count, x + 0.5, y + 0.5, z + 0.5, 1.5);
      }
      if (q.done >= q.blocks.length) {
        this.effects.explosionDebris(q.broken, q.cx, q.cy, q.cz, q.power);
        for (const b of q.broken) this.afterRemoved(b.x, b.y, b.z);
        this.blasts.shift();
      }
    }
  }

  private tick() {
    this.tickCount++;
    const p = this.player;
    const boom = this.entities.tick(this.world, p.x, p.y, p.z, (key, count) => {
      this.picked.set(key, (this.picked.get(key) ?? 0) + count);
      this.hud.toast(t('pickup', { name: item(key)?.name ?? key, count }));
      this.hud.renderInventory();
    });
    for (const b of boom) this.explode(b);
    this.processBlasts();

    // 長押し中：狙ったブロックを壊し続ける（13 の 2.1、2.2）
    if (this.breakDelay > 0) this.breakDelay--;
    const aim = this.settings.control === 'crosshair' ? (this.breakBtn ? { x: window.innerWidth / 2, y: window.innerHeight / 2 } : null) : this.hold;
    if (aim && this.swing === 0) this.swing = 0.01; // 壊している間は腕を振り続ける
    if (aim && this.breakDelay === 0) {
      const hit = this.pick(aim.x, aim.y);
      if (!hit) { this.breaking = null; this.renderer.hideTarget(); return; }
      const heldDef = this.heldKey() ? item(this.heldKey()!) : undefined;
      const tb = block(hit.id);
      if (heldDef?.igniter && tb?.explosive) {
        // 着火具で爆弾を長押ししても、壊さずに火を付ける
        this.world.set(hit.x, hit.y, hit.z, AIR);
        this.entities.ignite(hit.id, hit.x, hit.y, hit.z, tb.explosive.fuseTicks);
        this.sfx.fuse();
        this.wearTool(1);
        this.hold = null;
        this.breakBtn = false;
        return;
      }
      if (!this.breaking || this.breaking.x !== hit.x || this.breaking.y !== hit.y || this.breaking.z !== hit.z) {
        this.breaking = { x: hit.x, y: hit.y, z: hit.z, progress: 0 }; // 狙いが移ったら 0 に戻す
      }
      this.breaking.progress += progressPerTick(hit.id, this.heldKey(), { onGround: p.onGround, inWater: p.inWater });
      if (this.breaking.progress >= 1) {
        this.breakAt(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz);
        this.breaking = null;
        this.breakDelay = B.breaking.delayTicks;
        this.renderer.hideTarget();
      } else this.renderer.showTarget(hit.x, hit.y, hit.z, this.breaking.progress);
    }
  }

  /** プレイヤーの周りのチャンクを読み込み、遠いものを外す */
  private streamChunks() {
    const R = B.world.renderDistance;
    const pcx = Math.floor(this.player.x / CHUNK);
    const pcz = Math.floor(this.player.z / CHUNK);
    let made = 0;
    outer: for (let r = 0; r <= R + 1; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (!this.world.getChunk(pcx + dx, pcz + dz)) {
            this.world.ensureChunk(pcx + dx, pcz + dz);
            if (++made >= B.world.chunksPerFrame) break outer;
          }
        }
    for (const c of [...this.world.chunks.values()]) {
      if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz)) > R + 2 && !c.modified) {
        this.world.chunks.delete(chunkKey(c.cx, c.cz));
        this.renderer.removeChunkMesh(chunkKey(c.cx, c.cz));
      }
    }
  }

  private updateCamera(dt: number) {
    const cam = this.renderer.camera;
    const p = this.player;
    const [sx, sy] = this.effects.shakeOffset(dt);
    cam.rotation.set(p.pitch, p.yaw, 0);
    const ex = p.x, ey = p.eyeY(), ez = p.z;
    if (this.settings.view === 'first') {
      cam.position.set(ex + sx, ey + sy, ez);
    } else {
      // 後ろへ 4マス。壁があれば手前まで近づける（14 の 5章）
      const back = new THREE.Vector3(0, 0, 1).applyEuler(cam.rotation);
      const want = B.camera.thirdPersonDistance;
      const hit = this.world.raycast(ex, ey + B.camera.thirdPersonHeight, ez, back.x, back.y, back.z, want);
      const dist = hit ? Math.max(0.3, hit.dist - 0.3) : want;
      cam.position.set(ex + back.x * dist + sx, ey + B.camera.thirdPersonHeight + back.y * dist + sy, ez + back.z * dist);
    }
    // キャラの位置と向き・動き
    const a = this.avatar;
    a.root.visible = this.settings.view === 'third';
    a.root.position.set(p.x, p.y, p.z);
    a.root.rotation.y = p.yaw;
    a.head.rotation.x = -p.pitch * 0.6;
    a.root.scale.y = p.sneaking ? 0.93 : 1;
    animateCharacter(a, this.walk, this.walkSpeed, this.swing);
  }

  /** 歩きの動き・腕振り・持ち物の表示を進める */
  private updateAnimation(dt: number) {
    const p = this.player;
    const v = Math.hypot(p.vx, p.vz);
    this.walkSpeed += ((p.onGround ? Math.min(1, v / B.player.walkSpeed) : 0) - this.walkSpeed) * Math.min(1, dt * 10);
    this.walk += v * dt;
    if (this.swing > 0) {
      this.swing += dt / 0.25;
      if (this.swing >= 1) this.swing = 0;
    }
    const key = this.heldKey();
    this.viewModel.setItem(key);
    this.viewModel.update(dt, this.swing, this.walk, this.walkSpeed);
    if (key !== this.avatarHeldKey) {
      if (this.avatarHeld) this.avatar.hand.remove(this.avatarHeld);
      this.avatarHeld = buildHeldItem(this.renderer, key);
      this.avatarHeldKey = key;
      if (this.avatarHeld) {
        if (this.avatarHeld instanceof THREE.Group) { this.avatarHeld.scale.setScalar(0.9); this.avatarHeld.rotation.set(0, Math.PI / 2, -0.8); this.avatarHeld.position.set(0, -0.05, -0.15); }
        else { this.avatarHeld.position.set(0, -0.08, -0.08); }
        this.avatar.hand.add(this.avatarHeld);
      }
    }
  }

  private frame() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // fps の計測と、重いときの解像度の自動調整（04 の 4章）
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 1) {
      this.fps = Math.round(this.fpsFrames / this.fpsTime);
      this.fpsFrames = 0;
      this.fpsTime = 0;
      this.hud.setFps(this.fps);
      if (this.fps < 26) this.lowFpsTime++; else this.lowFpsTime = 0;
      if (this.lowFpsTime >= 2 && this.renderer.pixelRatio > 0.6) {
        this.renderer.setPixelRatio(Math.max(0.6, this.renderer.pixelRatio - 0.2));
        this.effects.quality = Math.max(0.3, this.effects.quality - 0.2);
        this.lowFpsTime = 0;
      }
    }
    if (!this.paused) {
      this.acc += dt;
      while (this.acc >= 1 / TPS) {
        this.acc -= 1 / TPS;
        this.tick();
      }
      const inp = this.input;
      this.player.update(this.world, { forward: inp.forward, strafe: inp.strafe, jump: inp.jump, sneak: inp.sneak, sprint: inp.sprint }, dt);
      this.effects.update(dt);
      this.streamChunks();
    }
    this.renderer.updateChunks(this.world, B.world.chunksPerFrame);
    this.updateAnimation(dt);
    this.updateCamera(dt);
    this.entities.frame(now / 1000);
    this.renderer.render();
    if (this.settings.view === 'first') this.viewModel.render();
  }

  /** テスト・確認用 */
  debugState() {
    return { x: this.player.x, y: this.player.y, z: this.player.z, fps: this.fps, chunks: this.world.chunks.size, meshes: this.renderer.meshCount(), items: this.entities.items.length, bombs: this.entities.bombs.length, tick: this.tickCount };
  }
}
