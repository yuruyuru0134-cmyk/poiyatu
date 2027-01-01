// プレイヤーの体と動き（当たり判定は 幅0.6×高さ1.8 の箱）
import { B } from '../core/balance';
import { block, isClimbable, isLiquid } from '../core/registry';
import { collisionBoxesAt } from '../world/connect';
import { flowAt } from '../gameplay/fluid';
import type { World } from '../world/world';

const P = B.player;
/** ソウルサンドの上（75 章）：本家と同じく おそくなる */
const FULL_BOX = [[0, 0, 0, 1, 1, 1]];
const onSoulSand = (world: World, p: { x: number; y: number; z: number; onGround: boolean }) => p.onGround && !!block(world.get(Math.floor(p.x), Math.floor(p.y + 0.05), Math.floor(p.z)))?.soulSand;

export interface MoveInput {
  forward: number; // -1〜1
  strafe: number; // -1〜1
  jump: boolean;
  sneak: boolean;
  sprint: boolean;
}

export class Player {
  x = 0;
  y = 80;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw = 0; // 左右の向き（ラジアン）
  pitch = 0; // 上下の向き
  onGround = false;
  inWater = false;
  /** 粉雪の中か（87 章）。革のブーツ（powderWalk）なら上を歩ける */
  inPowder = false;
  powderWalk = false;
  /** 溶岩の中（51 の 4章）。動きが遅くなる */
  inLava = false;
  /** 盾を構えている（54 章）。しゃがみと同じ速さになる */
  guarding = false;
  /** 激流で飛び出している間の速さと残り秒（55 の 2章）。画面の速さに左右されないよう秒で数える */
  dash: { vx: number; vy: number; vz: number; t: number } | null = null;
  private carry = 0;
  /** はしごにつかまっているか（39 の 3章） */
  onLadder = false;
  /** 落ちている距離（16 の 2章。水に入ると 0） */
  fallDistance = 0;
  /** 着地したときの落下距離（読んだら 0 に戻す） */
  landedFall = 0;
  /** ジャンプした回数（満腹度の疲れに使う。読んだら 0 に戻す） */
  jumps = 0;
  /** 浮遊のブーツをはいている（34 の 3章） */
  floatBoots = false;
  /** おちび（98 章）：空中で ジャンプを おすと ふわっと 上がる。どこでも 行ける */
  babyFly = false;
  /** 乗っている動物・くつによる速さ・跳ぶ力・目線の高さ（35 章） */
  speedMul = 1;
  /** のろさの効き目（69 章）：1 か 0.85 */
  effectMul = 1;
  /** エリトラで飛んだ秒数（丈夫さを減らすのに使う） */
  takeGlideSeconds(): number { const n = Math.floor(this.glideT); this.glideT -= n; return n; }
  /** エリトラ（73 章）：着ている・飛んでいる・ロケットの残りティック */
  elytra = false;
  gliding = false;
  boost = 0;
  /** 浮遊（カラガイの弾。77 章）の段階 */
  levitate = 0;
  /** 重さの倍率（宇宙は 軽い。82 章） */
  gravityMul = 1;
  private prevJump = false;
  private glideT = 0;
  jumpMul = 1;
  seat = 0;
  /** 今いるマスの水流の向き（無ければ null） */
  current: [number, number, number] | null = null;
  autoJump = true;

  /** 体の「上」の 向き（世界）。ふだんは 真上。宇宙の 衛星では 横や 下にも なる（106 章） */
  up: [number, number, number] = [0, 1, 0];
  private eyeH(): number { return P.eye + this.seat - (this.sneaking ? 0.12 : 0); }
  eyeX(): number { return this.x + this.up[0] * this.eyeH(); }
  eyeY(): number { return this.y + this.up[1] * this.eyeH(); }
  eyeZ(): number { return this.z + this.up[2] * this.eyeH(); }
  sneaking = false;

  /** 自分の体と重なるか（その場所にブロックを置けるかの判定） */
  overlapsBlock(bx: number, by: number, bz: number): boolean {
    const hw = P.width / 2;
    // 体の 箱：上の 向きに 高さ、ほかの 向きに はば（宇宙の 衛星では 横向きや 逆さにも なる。106 章）
    const pos = [this.x, this.y, this.z], b = [bx, by, bz];
    for (let i = 0; i < 3; i++) {
      const u = this.up[i];
      const lo = u > 0.5 ? pos[i] : u < -0.5 ? pos[i] - P.height : pos[i] - hw;
      const hi = u > 0.5 ? pos[i] + P.height : u < -0.5 ? pos[i] : pos[i] + hw;
      if (!(b[i] + 1 > lo && b[i] < hi)) return false;
    }
    return true;
  }

  collides(world: World, x: number, y: number, z: number): boolean {
    const hw = P.width / 2;
    const x0 = Math.floor(x - hw), x1 = Math.floor(x + hw - 1e-6);
    const y0 = Math.floor(y), y1 = Math.floor(y + P.height - 1e-6);
    const z0 = Math.floor(z - hw), z1 = Math.floor(z + hw - 1e-6);
    // 1マスより低いブロック（ハーフ・階段）は、その箱だけでぶつかる（58 章）。足もとの1段下も調べる
    for (let by = y0 - 1; by <= y1; by++)
      for (let bz = z0; bz <= z1; bz++)
        for (let bx = x0; bx <= x1; bx++) {
          const bid = world.get(bx, by, bz);
          let boxes = collisionBoxesAt((a, b2, c) => world.get(a, b2, c), bx, by, bz, bid);
          if (!boxes && this.powderWalk && by + 1 <= y + 0.01 && block(bid)?.powderSnow) boxes = FULL_BOX; // 革のブーツは粉雪の上を歩ける
          if (!boxes) continue;
          for (const b of boxes) {
            if (x + hw > bx + b[0] + 1e-6 && x - hw < bx + b[3] - 1e-6 && y + P.height > by + b[1] + 1e-6 && y < by + b[4] - 1e-6 && z + hw > bz + b[2] + 1e-6 && z - hw < bz + b[5] - 1e-6) return true;
          }
        }
    return false;
  }

  private groundBelow(world: World, x: number, z: number): boolean {
    return this.collides(world, x, this.y - 0.05, z);
  }

  update(world: World, input: MoveInput, dt: number) {
    this.sneaking = input.sneak;
    { const wid = world.get(Math.floor(this.x), Math.floor(this.y + 0.4), Math.floor(this.z)); this.inWater = isLiquid(wid) || !!block(wid)?.waterlogged; } // コンブ・サンゴの中も水（87 章）
    this.inPowder = !!block(world.get(Math.floor(this.x), Math.floor(this.y + 0.2), Math.floor(this.z)))?.powderSnow || !!block(world.get(Math.floor(this.x), Math.floor(this.y + 1.2), Math.floor(this.z)))?.powderSnow;
    {
      const bx = Math.floor(this.x), bz = Math.floor(this.z);
      this.onLadder = !this.inWater && (isClimbable(world.get(bx, Math.floor(this.y + 0.1), bz)) || isClimbable(world.get(bx, Math.floor(this.y + 1.2), bz)));
    }
    // 水流：流れる水の中では流れの向きに押される（15 の 4章）
    const [fx, fy, fz] = flowAt(world, Math.floor(this.x), Math.floor(this.y + 0.2), Math.floor(this.z));
    this.current = fx || fz || fy ? [fx, fy, fz] : null;
    const speed = input.sneak || this.guarding ? P.sneakSpeed : input.sprint ? P.sprintSpeed : P.walkSpeed;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // 前＝カメラの向き（-z が正面）
    let mx = -sin * input.forward + cos * input.strafe;
    let mz = -cos * input.forward - sin * input.strafe;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const s = (this.inPowder ? B.nature.powderSlow : 1) * (this.inLava ? speed * B.lava.moveMul : this.inWater ? speed * 0.5 : speed) * this.speedMul * this.effectMul * (onSoulSand(world, this) ? B.nether.soulSandSpeed : 1);
    // 地上はすぐ止まる、空中は少し流れる
    // 氷の上は すべる（本家と同じ。63 章）：止まるのも曲がるのも ゆっくり
    const onIce = this.onGround && !!block(world.get(Math.floor(this.x), Math.floor(this.y - 0.05), Math.floor(this.z)))?.ice;
    const k = this.gliding ? 0 : onIce ? B.ice.grip : this.onGround || this.inWater ? 1 : 0.15;
    const cs = B.water.currentSpeed;
    const cx = this.current ? this.current[0] * cs : 0, cz = this.current ? this.current[2] * cs : 0;
    this.vx += (mx * s + cx - this.vx) * Math.min(1, k * dt * 20);
    this.vz += (mz * s + cz - this.vz) * Math.min(1, k * dt * 20);

    if (this.inWater || this.inLava) {
      this.vy -= P.gravity * 0.25 * dt;
      if (input.jump) this.vy = Math.min(this.vy + 30 * dt, 3);
      this.vy = Math.max(this.vy, -3);
      if (this.current && this.current[1] < 0) this.vy = Math.max(-B.water.fallingPush, this.vy - B.water.fallingPush * 4 * dt); // 滝は下へ押す
    } else {
      this.vy -= P.gravity * this.gravityMul * dt;
      if (input.jump && this.onGround && !this.onLadder) { this.vy = P.jumpVelocity * this.jumpMul; this.jumps++; }
      this.vy = Math.max(this.vy, -60);
      // 浮遊のブーツ：空中でジャンプを押している間はゆっくり上がり、落ちるのもゆっくり
      if (this.floatBoots) {
        if (input.jump && !this.onGround) this.vy = Math.max(this.vy, B.gear.floatRise);
        this.vy = Math.max(this.vy, -B.gear.floatFall);
      }
      if (this.babyFly) {
        if (input.jump && !this.onGround) this.vy = Math.max(this.vy, B.baby.rise);
        this.vy = Math.max(this.vy, -B.baby.fall);
      }
    }

    // 粉雪（87 章）：ゆっくりしずむ。ジャンプで少しずつ上がれる
    if (this.inPowder && !this.inWater) { this.vy = input.jump ? B.nature.powderClimb : Math.max(this.vy, -B.nature.powderSink); this.fallDistance = 0; }

    // 浮遊（77 章）：本家と同じく 1段で 毎秒0.9マス 上がる
    if (this.levitate > 0) { this.vy += (0.9 * this.levitate - this.vy) * Math.min(1, dt * 10); this.fallDistance = 0; }

    // はしご（39 の 3章）：ジャンプか前で上る、しゃがむと止まる、何もしないとゆっくり下りる
    if (this.onLadder) {
      if (input.jump || input.forward > 0.1) this.vy = B.ladder.climbSpeed;
      else if (input.sneak) this.vy = 0;
      else this.vy = Math.max(this.vy, -B.ladder.slideSpeed);
      this.fallDistance = 0;
    }

    // 自動ジャンプ：進む先に1段の段差があり、その上に体が入る空きがあれば上る（10 の 5章）
    if (this.autoJump && this.onGround && !input.sneak && len > 0.1) {
      const ax = this.x + mx * 0.45, az = this.z + mz * 0.45;
      if (this.collides(world, ax, this.y + 0.01, az) && !this.collides(world, ax, this.y + 1.01, az) && !this.collides(world, this.x, this.y + 1.01, this.z)) this.vy = P.jumpVelocity * 0.92;
    }

    // エリトラ（73 章）：空中でジャンプを押し直すと開いて すべる。本家の式（マス/ティック）を 1こまの時間に合わせて使う
    const jumpEdge = input.jump && !this.prevJump;
    this.prevJump = input.jump;
    if (this.elytra && jumpEdge && !this.onGround && !this.inWater && !this.onLadder && this.vy < 0) this.gliding = !this.gliding;
    if (this.gliding && (!this.elytra || this.onGround || this.inWater || this.onLadder)) this.gliding = false;
    if (this.gliding) {
      this.vy += P.gravity * dt; // ふつうの重さは使わない（下の式に入っている）
      const f = dt * 20; // 1こまが何ティックぶんか
      let vx = this.vx / 20, vy = this.vy / 20, vz = this.vz / 20;
      const mp = -this.pitch; // 本家は下向きが +
      const lx = -Math.sin(this.yaw) * Math.cos(mp), ly = -Math.sin(mp), lz = -Math.cos(this.yaw) * Math.cos(mp);
      const hl = Math.hypot(lx, lz), hv = Math.hypot(vx, vz), c2 = Math.cos(mp) ** 2;
      vy += (-0.08 + c2 * 0.06) * f;
      if (vy < 0 && hl > 0) { const a = vy * -0.1 * c2 * f; vy += a; vx += (lx * a) / hl; vz += (lz * a) / hl; }
      if (mp < 0 && hl > 0) { const a = hv * -Math.sin(mp) * 0.04 * f; vy += a * 3.2; vx -= (lx * a) / hl; vz -= (lz * a) / hl; }
      if (hl > 0) { vx += ((lx / hl) * hv - vx) * 0.1 * f; vz += ((lz / hl) * hv - vz) * 0.1 * f; }
      if (this.boost > 0) { vx += (lx * 0.1 + (lx * 1.5 - vx) * 0.5) * f; vy += (ly * 0.1 + (ly * 1.5 - vy) * 0.5) * f; vz += (lz * 0.1 + (lz * 1.5 - vz) * 0.5) * f; this.boost -= f; }
      vx *= Math.pow(0.99, f); vy *= Math.pow(0.98, f); vz *= Math.pow(0.99, f);
      this.vx = vx * 20; this.vy = vy * 20; this.vz = vz * 20;
      if (this.vy > -10) this.fallDistance = 0; // ゆるく下りていれば 落ちたダメージは無い
      this.glideT += dt;
    }
    // 激流（55 の 2章）：決まった速さで飛ぶ。落下ダメージは数えない
    if (this.dash && this.dash.t > 0) {
      this.vx = this.dash.vx; this.vy = this.dash.vy; this.vz = this.dash.vz;
      this.dash.t -= dt; this.fallDistance = 0; this.onGround = false;
      if (this.dash.t <= 0) { this.dash = null; this.carry = 0.1; } // 飛び終わったら勢いをほぼ止める
    }
    else if (this.carry) { this.vx *= this.carry; this.vz *= this.carry; this.vy = Math.min(this.vy, 2); this.carry = 0; }
    // 軸ごとに動かしてぶつかったら止める。半マスまでの段差（ハーフ・階段）は、歩くだけで上がる（本家と同じ。58 章）
    const step = (tx: number, tz: number): boolean => {
      if (!this.onGround) return false;
      const up = this.y + P.stepHeight;
      if (this.collides(world, tx, up, tz) || this.collides(world, this.x, up, this.z)) return false;
      // 上がった先の高さまで下ろす
      let ny = up;
      for (let k = 0; k < 8 && !this.collides(world, tx, ny - 0.0625, tz); k++) ny -= 0.0625;
      if (ny <= this.y + 1e-6) return false;
      this.y = ny;
      return true;
    };
    const nx = this.x + this.vx * dt;
    if (!this.collides(world, nx, this.y, this.z) && !(input.sneak && this.onGround && !this.groundBelow(world, nx, this.z))) this.x = nx;
    else if (step(nx, this.z)) this.x = nx;
    else this.vx = 0;
    const nz = this.z + this.vz * dt;
    if (!this.collides(world, this.x, this.y, nz) && !(input.sneak && this.onGround && !this.groundBelow(world, this.x, nz))) this.z = nz;
    else if (step(this.x, nz)) this.z = nz;
    else this.vz = 0;
    const ny = this.y + this.vy * dt;
    if (this.inWater || this.vy >= 0) this.fallDistance = 0;
    if (!this.collides(world, this.x, ny, this.z)) {
      if (ny < this.y && !this.onLadder) this.fallDistance += this.y - ny;
      this.y = ny;
      this.onGround = false;
    } else {
      if (this.vy < 0) {
        const before = this.y;
        this.onGround = true;
        this.y = Math.floor(ny) + 1 > this.y ? this.y : Math.floor(ny) + 1;
        // 足を地面の上にぴったり合わせる
        while (this.collides(world, this.x, this.y, this.z)) this.y += 0.01;
        if (this.fallDistance > 0) { this.landedFall = this.fallDistance + Math.max(0, before - this.y); this.fallDistance = 0; }
      }
      this.vy = 0;
    }
    if (this.onGround && !this.collides(world, this.x, this.y - 0.05, this.z)) this.onGround = false;
    if (this.y < -20 && this.up[1] > 0.5) this.y = 100; // 落ちすぎたら戻す（試作版のみ）。宇宙の 横向き・逆さの 計算中は しない（106 章）
  }

  /** ふっ飛ばされない（やさしいルール。56 章） */
  noKnockback = false;
  push(fx: number, fy: number, fz: number) {
    if (this.noKnockback) return;
    this.vx += fx;
    this.vy += fy;
    this.vz += fz;
    this.onGround = false;
  }
}
