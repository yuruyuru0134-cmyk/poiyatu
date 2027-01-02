// タッチ操作（10 タッチ操作詳細設計書）
// ・指が最初に触れた場所で役割を決め、離すまで変えない
// ・ボタンに触れた指は、ずらしても視点を動かさない
// ・見回しの指：すぐ離す＝タップ／動かす＝見回し／動かさず押し続ける＝長押し（壊す）
// ・指で押さえた場所を壊す・攻撃する（10 の 4.3 v0.9.2）：敵の上を押したらその場で攻撃。
//   見回したあと指を止めて押さえ続けたら、そこを壊し始める
import { B } from '../core/balance';

const T = B.touch;

export interface TouchCallbacks {
  tap(x: number, y: number): void;
  /** attackOnly＝敵を押さえた長押し（敵がいなくなってもブロックは壊さない） */
  holdStart(x: number, y: number, attackOnly?: boolean): void;
  /** 押した瞬間：指の下に敵がいれば攻撃して true */
  pressAttack(x: number, y: number): boolean;
  holdMove(x: number, y: number): void;
  holdEnd(): void;
  look(dxPx: number, dyPx: number): void;
  selectSlot(i: number): void;
  openInventory(): void;
  faceEnemy?(): void;
  pause(): void;
  /** 十字線＋ボタン方式：[壊す] を押している間 true */
  breakButton(down: boolean): void;
  /** 十字線＋ボタン方式：[置く] */
  placeButton(): void;
}

export type ControlMode = 'tap' | 'crosshair';

type Role = 'move' | 'jump' | 'sneak' | 'look' | 'ui' | 'break' | 'place' | 'guard';

interface Finger {
  role: Role;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startT: number;
  state: 'pending' | 'look' | 'hold';
  timer: number | null;
  dir?: string;
  /** 見回しのあと指が止まったかを見るタイマー */
  rest?: number | null;
}

export class TouchInput {
  forward = 0;
  strafe = 0;
  jump = false;
  sneak = false;
  /** 盾ボタンを押している（54 章） */
  guard = false;
  sprint = false;
  private fingers = new Map<number, Finger>();
  private lastUpTap = 0;
  private keys = new Set<string>();
  readonly root: HTMLElement;
  private dpad: HTMLElement;
  private sneakBtn: HTMLElement;
  mode: ControlMode = 'tap';

  constructor(private surface: HTMLElement, private cb: TouchCallbacks) {
    this.root = document.getElementById('controls')!;
    this.dpad = this.root.querySelector('#dpad') as HTMLElement;
    this.sneakBtn = this.root.querySelector('[data-dir="sneak"]') as HTMLElement;

    // iPhone の長押しメニュー・文字選択・拡大を止める（10 の 1章）
    const stop = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', stop);
    document.addEventListener('gesturestart', stop as EventListener);
    document.addEventListener('dblclick', stop);
    // iPhone：CSS だけでは長押しの虫めがね・メニューが止まらないので、ゲーム画面と操作ボタンの上では
    // touchstart / touchmove の標準の動きを止める（14 の 7章、R-65, R-66）。メニュー画面のボタンは止めない
    const stopTouch = (e: TouchEvent) => {
      const tgt = e.target as Element;
      if (tgt === this.surface || tgt.closest?.('#controls')) e.preventDefault();
    };
    document.addEventListener('touchstart', stopTouch, { passive: false });
    document.addEventListener('touchmove', stopTouch, { passive: false });

    document.addEventListener('pointerdown', (e) => this.down(e), { passive: false });
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.cancel(e));

    // キーボード（PC での確認用。正式対応はしない）
    window.addEventListener('keydown', (e) => {
      // 文字を打っている間（看板。61 章）は、ゲームの操作にしない
      const tg = e.target as HTMLElement | null;
      if (tg && (tg.tagName === 'TEXTAREA' || tg.tagName === 'INPUT')) return;
      this.keys.add(e.code);
      if (/^Digit[1-9]$/.test(e.code)) cb.selectSlot(Number(e.code.slice(5)) - 1);
      if (e.code === 'KeyE') cb.openInventory();
      if (e.code === 'KeyT') cb.faceEnemy?.(); // 敵の ほうを むく（111 章）
      if (e.code === 'Escape') cb.pause();
      this.fromKeys();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.fromKeys();
    });
  }

  private fromKeys() {
    const k = this.keys;
    if (!k.size && !this.fingers.size) {
      this.forward = 0; this.strafe = 0; this.jump = false;
      return;
    }
    if (k.size) {
      this.forward = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
      this.strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
      this.jump = k.has('Space');
      this.sprint = k.has('ShiftLeft') ? false : k.has('ControlLeft') ? true : this.sprint && this.forward > 0;
      if (k.has('ShiftLeft')) this.sneak = true;
      else if (!this.sneakToggled) this.sneak = false;
    }
  }
  private sneakToggled = false;

  private roleAt(target: Element | null): { role: Role; dir?: string } {
    const el = target?.closest('[data-dir],[data-ui]') as HTMLElement | null;
    if (!el) return { role: 'look' };
    if (el.dataset.ui) return { role: 'ui' };
    const dir = el.dataset.dir!;
    if (dir === 'jump') return { role: 'jump', dir };
    if (dir === 'guard') return { role: 'guard', dir };
    if (dir === 'sneak') return { role: 'sneak', dir };
    if (dir === 'break') return { role: 'break', dir };
    if (dir === 'place') return { role: 'place', dir };
    return { role: 'move', dir };
  }

  private down(e: PointerEvent) {
    const tgt = e.target as Element;
    if (tgt.closest?.('.screen')) return; // メニュー画面の上の操作は無視
    if (tgt !== this.surface && !tgt.closest?.('#controls')) return;
    const { role, dir } = this.roleAt(tgt);
    if (role === 'ui') return; // ホットバーなどは各ボタン自身が処理する
    e.preventDefault();
    // 同じ役割に2本目の指が来たら無視する
    for (const f of this.fingers.values()) if (f.role === role && role !== 'look') return;
    if (role === 'look') for (const f of this.fingers.values()) if (f.role === 'look') return;
    const f: Finger = { role, dir, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, startT: performance.now(), state: 'pending', timer: null };
    this.fingers.set(e.pointerId, f);
    try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch { /* 無視 */ }
    if (role === 'break') {
      this.cb.breakButton(true);
    } else if (role === 'place') {
      this.cb.placeButton();
    } else if (role === 'look' && this.mode === 'crosshair') {
      f.state = 'look'; // 十字線方式では右側の指は見回すだけ
    } else if (role === 'look') {
      // 指の下に敵がいれば、待たずにその場で攻撃（押さえている間は攻撃し続ける）
      if (this.cb.pressAttack(e.clientX, e.clientY)) {
        f.state = 'hold';
        this.cb.holdStart(e.clientX, e.clientY, true);
        return;
      }
      f.timer = window.setTimeout(() => {
        if (f.state === 'pending') {
          f.state = 'hold';
          this.cb.holdStart(f.lastX, f.lastY);
        }
      }, T.holdMs);
    } else if (role === 'move') {
      this.setDir(dir!, true);
    } else if (role === 'jump') {
      this.jump = true;
    } else if (role === 'guard') {
      this.guard = true;
    } else if (role === 'sneak') {
      this.sneakToggled = !this.sneakToggled;
      this.sneak = this.sneakToggled;
      this.sneakBtn.classList.toggle('on', this.sneak);
    }
  }

  private setDir(dir: string, on: boolean) {
    const v = on ? 1 : 0;
    if (dir === 'up' || dir === 'upleft' || dir === 'upright') {
      if (on) {
        const now = performance.now();
        // ▲ を2回すばやく押すと走る（10 の 5章）
        this.sprint = now - this.lastUpTap < T.doubleTapMs;
        this.lastUpTap = now;
      } else this.sprint = false;
      this.forward = v;
      this.strafe = dir === 'upleft' ? -v : dir === 'upright' ? v : 0;
    } else if (dir === 'down') this.forward = -v;
    else if (dir === 'left') this.strafe = -v;
    else if (dir === 'right') this.strafe = v;
    this.dpad.querySelectorAll('[data-dir]').forEach((el) => el.classList.toggle('on', on && (el as HTMLElement).dataset.dir === dir));
  }

  private move(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    e.preventDefault();
    const dx = e.clientX - f.lastX;
    const dy = e.clientY - f.lastY;
    f.lastX = e.clientX;
    f.lastY = e.clientY;
    if (f.role === 'move') {
      // 十字キーの上で指をすべらせたら、方向を切り替える
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('#dpad [data-dir]') as HTMLElement | null;
      const nd = el?.dataset.dir;
      if (nd && nd !== f.dir && nd !== 'sneak') {
        this.setDir(f.dir!, false);
        f.dir = nd;
        this.setDir(nd, true);
      }
      return;
    }
    if (f.role !== 'look') return; // ボタンの指は視点を動かさない
    if (f.state === 'pending') {
      if (Math.hypot(e.clientX - f.startX, e.clientY - f.startY) > T.tapMovePx) {
        f.state = 'look';
        if (f.timer) clearTimeout(f.timer);
      }
    }
    if (f.state === 'look') {
      this.cb.look(dx, dy);
      // 見回したあと、指を止めて押さえ続けたら、そこを壊し始める
      if (Math.hypot(dx, dy) > T.restMovePx || !f.rest) {
        if (f.rest) clearTimeout(f.rest);
        f.rest = window.setTimeout(() => {
          if (f.state === 'look' && this.fingers.get(e.pointerId) === f) { f.state = 'hold'; this.cb.holdStart(f.lastX, f.lastY); }
        }, T.restMs);
      }
    } else if (f.state === 'hold') this.cb.holdMove(e.clientX, e.clientY); // 長押し中は狙いだけ動かす
  }

  private up(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    if (f.timer) clearTimeout(f.timer);
    if (f.rest) clearTimeout(f.rest);
    if (f.role === 'look') {
      // 長押しになる前に離したらタップ（判定の時間は実機で調整）
      if (f.state === 'pending') this.cb.tap(f.lastX, f.lastY);
      if (f.state === 'hold') this.cb.holdEnd();
    } else if (f.role === 'move') this.setDir(f.dir!, false);
    else if (f.role === 'jump') this.jump = false;
    else if (f.role === 'guard') this.guard = false;
    else if (f.role === 'break') this.cb.breakButton(false);
  }

  /** 電話の着信などで指の情報が途切れたら、その指の操作をすべて止める */
  private cancel(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    if (f.timer) clearTimeout(f.timer);
    if (f.rest) clearTimeout(f.rest);
    if (f.role === 'look' && f.state === 'hold') this.cb.holdEnd();
    if (f.role === 'move') this.setDir(f.dir!, false);
    if (f.role === 'jump') this.jump = false;
    if (f.role === 'guard') this.guard = false;
    if (f.role === 'break') this.cb.breakButton(false);
  }

  releaseAll() {
    for (const [id] of this.fingers) this.cancel({ pointerId: id } as PointerEvent);
    this.forward = this.strafe = 0;
    this.jump = false;
    this.guard = false;
  }
}
