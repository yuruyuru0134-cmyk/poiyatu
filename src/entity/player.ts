// プレイヤーの体と動き（当たり判定は 幅0.6×高さ1.8 の箱）
import { B } from '../core/balance';
import { blockId, isSolid } from '../core/registry';
import type { World } from '../world/world';

const P = B.player;
const WATER = blockId('water');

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
  autoJump = true;

  eyeY(): number {
    return this.y + P.eye - (this.sneaking ? 0.12 : 0);
  }
  sneaking = false;

  /** 自分の体と重なるか（その場所にブロックを置けるかの判定） */
  overlapsBlock(bx: number, by: number, bz: number): boolean {
    const hw = P.width / 2;
    return bx + 1 > this.x - hw && bx < this.x + hw && by + 1 > this.y && by < this.y + P.height && bz + 1 > this.z - hw && bz < this.z + hw;
  }

  private collides(world: World, x: number, y: number, z: number): boolean {
    const hw = P.width / 2;
    const x0 = Math.floor(x - hw), x1 = Math.floor(x + hw - 1e-6);
    const y0 = Math.floor(y), y1 = Math.floor(y + P.height - 1e-6);
    const z0 = Math.floor(z - hw), z1 = Math.floor(z + hw - 1e-6);
    for (let by = y0; by <= y1; by++)
      for (let bz = z0; bz <= z1; bz++)
        for (let bx = x0; bx <= x1; bx++) if (isSolid(world.get(bx, by, bz))) return true;
    return false;
  }

  private groundBelow(world: World, x: number, z: number): boolean {
    return this.collides(world, x, this.y - 0.05, z);
  }

  update(world: World, input: MoveInput, dt: number) {
    this.sneaking = input.sneak;
    this.inWater = world.get(Math.floor(this.x), Math.floor(this.y + 0.4), Math.floor(this.z)) === WATER;
    const speed = input.sneak ? P.sneakSpeed : input.sprint ? P.sprintSpeed : P.walkSpeed;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // 前＝カメラの向き（-z が正面）
    let mx = -sin * input.forward + cos * input.strafe;
    let mz = -cos * input.forward - sin * input.strafe;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const s = this.inWater ? speed * 0.5 : speed;
    // 地上はすぐ止まる、空中は少し流れる
    const k = this.onGround || this.inWater ? 1 : 0.15;
    this.vx += (mx * s - this.vx) * Math.min(1, k * dt * 20);
    this.vz += (mz * s - this.vz) * Math.min(1, k * dt * 20);

    if (this.inWater) {
      this.vy -= P.gravity * 0.25 * dt;
      if (input.jump) this.vy = Math.min(this.vy + 30 * dt, 3);
      this.vy = Math.max(this.vy, -3);
    } else {
      this.vy -= P.gravity * dt;
      if (input.jump && this.onGround) this.vy = P.jumpVelocity;
      this.vy = Math.max(this.vy, -60);
    }

    // 自動ジャンプ：進む先に1段の段差があり、その上に体が入る空きがあれば上る（10 の 5章）
    if (this.autoJump && this.onGround && !input.sneak && len > 0.1) {
      const ax = this.x + mx * 0.45, az = this.z + mz * 0.45;
      if (this.collides(world, ax, this.y + 0.01, az) && !this.collides(world, ax, this.y + 1.01, az) && !this.collides(world, this.x, this.y + 1.01, this.z)) this.vy = P.jumpVelocity * 0.92;
    }

    // 軸ごとに動かしてぶつかったら止める
    const nx = this.x + this.vx * dt;
    if (!this.collides(world, nx, this.y, this.z) && !(input.sneak && this.onGround && !this.groundBelow(world, nx, this.z))) this.x = nx;
    else this.vx = 0;
    const nz = this.z + this.vz * dt;
    if (!this.collides(world, this.x, this.y, nz) && !(input.sneak && this.onGround && !this.groundBelow(world, this.x, nz))) this.z = nz;
    else this.vz = 0;
    const ny = this.y + this.vy * dt;
    if (!this.collides(world, this.x, ny, this.z)) {
      this.y = ny;
      this.onGround = false;
    } else {
      if (this.vy < 0) {
        this.onGround = true;
        this.y = Math.floor(ny) + 1 > this.y ? this.y : Math.floor(ny) + 1;
        // 足を地面の上にぴったり合わせる
        while (this.collides(world, this.x, this.y, this.z)) this.y += 0.01;
      }
      this.vy = 0;
    }
    if (this.onGround && !this.collides(world, this.x, this.y - 0.05, this.z)) this.onGround = false;
    if (this.y < -20) this.y = 100; // 落ちすぎたら戻す（試作版のみ）
  }

  push(fx: number, fy: number, fz: number) {
    this.vx += fx;
    this.vy += fy;
    this.vz += fz;
    this.onGround = false;
  }
}
