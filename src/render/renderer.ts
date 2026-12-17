// 描画：Three.js（WebGL 2）。描画まわりはこのファイルにまとめ、将来 WebGPU に替えやすくする（04 の 1.1）
import * as THREE from 'three';
import { makeRng } from '../core/rng';
import { B, CHUNK } from '../core/balance';
import { chunkKey } from '../world/chunk';
import type { World } from '../world/world';
import { buildAtlasCanvas, tileIndex, tileUV } from './atlas';
import { QUALITY } from './quality';
import { buildChunkMesh, type MeshData } from './mesher';

const BASE_UV = new THREE.BoxGeometry(1, 1, 1).attributes.uv as THREE.BufferAttribute;

interface ChunkMeshes { opaque: THREE.Mesh | null; water: THREE.Mesh | null; glow: THREE.Mesh | null }

export class Renderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly atlasCanvas: HTMLCanvasElement;
  readonly atlas: THREE.CanvasTexture;
  readonly opaqueMat: THREE.MeshBasicMaterial;
  readonly waterMat: THREE.MeshBasicMaterial;
  /** 落とし物など、頂点の色を持たない物用 */
  readonly itemMat: THREE.MeshBasicMaterial;
  /** 光るブロック用（夜でも暗くしない） */
  readonly glowMat: THREE.MeshBasicMaterial;
  private hemi: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private sky = new THREE.Group();
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private stars: THREE.Points;
  private meshes = new Map<string, ChunkMeshes>();
  private crack: THREE.Mesh;
  private crackMats: THREE.MeshBasicMaterial[] = [];
  private outline: THREE.LineSegments;
  pixelRatio: number;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, QUALITY.maxPixelRatio);
    this.renderer.setPixelRatio(this.pixelRatio);
    const sky = new THREE.Color('#8cc4ff');
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, CHUNK * (QUALITY.renderDistance - 1.5), CHUNK * (QUALITY.renderDistance + 0.2));
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
    this.camera.rotation.order = 'YXZ';
    // キャラ用の光（地形は頂点の色で明るさを付けているので、光の影響を受けない）
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x777777, 2.0);
    this.scene.add(this.hemi);
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.1);
    this.sunLight.position.set(0.5, 1, 0.3);
    this.scene.add(this.sunLight);
    // 空：太陽・月・星（17 の 1章）。カメラと一緒に動かすので、近づいても大きさが変わらない
    const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c, fog: false, depthWrite: false });
    this.sunMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), flat(0xfff1a0));
    this.moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), flat(0xe8ecf5));
    const sp: number[] = [];
    const sr = makeRng('stars');
    for (let i = 0; i < 400; i++) {
      const u = sr() * 2 - 1, a = sr() * Math.PI * 2, rr = Math.sqrt(1 - u * u);
      if (u < 0.05) continue; // 地平線より下には出さない
      sp.push(Math.cos(a) * rr * 300, u * 300, Math.sin(a) * rr * 300);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    this.sky.add(this.sunMesh, this.moonMesh, this.stars);
    for (const o of [this.sunMesh, this.moonMesh, this.stars]) o.renderOrder = -1;
    this.scene.add(this.sky);

    this.atlasCanvas = buildAtlasCanvas();
    this.atlas = new THREE.CanvasTexture(this.atlasCanvas);
    this.atlas.magFilter = THREE.NearestFilter; // ドットがぼけない設定
    this.atlas.minFilter = THREE.NearestFilter;
    this.atlas.generateMipmaps = false;
    this.atlas.colorSpace = THREE.SRGBColorSpace;
    this.opaqueMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, alphaTest: 0.5 });
    this.itemMat = new THREE.MeshBasicMaterial({ map: this.atlas, alphaTest: 0.5 });
    this.glowMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, alphaTest: 0.5 });
    this.waterMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    for (const m of [this.opaqueMat, this.waterMat]) this.addLighting(m);

    // 壊している途中のひび（10段階）
    for (let s = 0; s < 10; s++) {
      const [u0, v0, u1, v1] = tileUV(tileIndex('crack' + s));
      const m = new THREE.MeshBasicMaterial({ map: this.atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
      m.userData = { u0, v0, u1, v1 };
      this.crackMats.push(m);
    }
    this.crack = new THREE.Mesh(this.boxWithUV(1.002, tileUV(tileIndex('crack0'))), this.crackMats[0]);
    this.crack.visible = false;
    this.scene.add(this.crack);

    // 狙っているブロックの枠
    this.outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.6 }));
    this.outline.visible = false;
    this.scene.add(this.outline);
  }

  /** 明るさ（22 の 1章）：空の光×昼夜 と たいまつの光 の明るいほうを使う。
   * 明るさの段階 0〜15 → 見た目の明るさは x/(3−2x) の曲線（暗い所はぐっと暗く） */
  private readonly dayUniform = { value: 1 };
  private addLighting(m: THREE.MeshBasicMaterial) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDay = this.dayUniform;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 light;\nvarying vec2 vLightLv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLightLv = light;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uDay;\nvarying vec2 vLightLv;\nfloat lvCurve(float x) { return x / (3.0 - 2.0 * x); }')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // 見た目の明るさで比べてから、色の計算用（リニア）に直す（^2.2）
          float sk = lvCurve(vLightLv.x) * pow(uDay, 1.0 / 2.2);
          float bk = lvCurve(vLightLv.y);
          vec3 tint = bk > sk ? mix(vec3(1.0), vec3(1.0, 0.8, 0.55), clamp((bk - sk) * 1.2, 0.0, 1.0)) : vec3(1.0);
          diffuseColor.rgb *= pow(max(max(sk, bk), ${B.light.minBrightness.toFixed(3)}), 2.2) * tint;`,
        );
    };
  }

  /** 1枚のタイルを6面に貼った箱（ひび・落とし物・着火した爆弾に使う） */
  boxWithUV(size: number, uv: [number, number, number, number] | [number, number, number, number][]): THREE.BufferGeometry {
    const g = new THREE.BoxGeometry(size, size, size);
    const uvs = g.attributes.uv as THREE.BufferAttribute;
    for (let face = 0; face < 6; face++) {
      const [u0, v0, u1, v1] = Array.isArray(uv[0]) ? (uv as [number, number, number, number][])[face] : (uv as [number, number, number, number]);
      for (let k = 0; k < 4; k++) {
        const i = face * 4 + k;
        uvs.setXY(i, uvs.getX(i) ? u1 : u0, uvs.getY(i) ? v1 : v0);
      }
    }
    return g;
  }

  /** ブロックの6面の UV（BoxGeometry の面の順：+x, -x, +y, -y, +z, -z） */
  blockFaceUVs(textures: { all?: string; top?: string; bottom?: string; side?: string }): [number, number, number, number][] {
    const side = tileUV(tileIndex(textures.side ?? textures.all!));
    const top = tileUV(tileIndex(textures.top ?? textures.all ?? textures.side!));
    const bottom = tileUV(tileIndex(textures.bottom ?? textures.all ?? textures.side!));
    return [side, side, top, bottom, side, side];
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** 水の中（34 の 1章）：青い霧で遠くをかすませ、深いほど暗くする。depth＝海面からの深さ（水の外なら null） */
  setUnderwater(depth: number | null) {
    const fog = this.scene.fog as THREE.Fog;
    if (depth === null) { fog.near = CHUNK * (QUALITY.renderDistance - 1.5); fog.far = CHUNK * (QUALITY.renderDistance + 0.2); return; }
    const W = B.underwater;
    const k = Math.min(1, depth / W.darkDepth);
    const c = new THREE.Color(W.color).lerp(new THREE.Color(W.deepColor), k);
    (this.scene.background as THREE.Color).copy(c);
    fog.color.copy(c);
    fog.near = 1;
    fog.far = W.farShallow + (W.farDeep - W.farShallow) * k;
  }

  /** 時刻に合わせて、空・明るさ・太陽と月を変える（17 の 1章） */
  setTime(light: number, sunAngle: number, dusk: number, rain = 0) {
    const day = new THREE.Color('#8cc4ff'), night = new THREE.Color('#0b1430'), glow = new THREE.Color('#f08a4b');
    const k = (light - B.time.nightBrightness) / (1 - B.time.nightBrightness);
    const sky = night.clone().lerp(day, Math.max(0, Math.min(1, k))).lerp(glow, dusk * 0.45);
    // 雨：空を灰色に寄せ、太陽と月を隠す
    sky.lerp(new THREE.Color('#7d8590').multiplyScalar(Math.max(0.15, light)), rain * 0.7);
    this.sunMesh.visible = this.moonMesh.visible = rain < 0.6;
    (this.scene.background as THREE.Color).copy(sky);
    (this.scene.fog as THREE.Fog).color.copy(sky);
    this.itemMat.color.setScalar(light);
    this.dayUniform.value = light;
    this.hemi.intensity = 2.0 * light;
    this.sunLight.intensity = 1.1 * light;
    // 太陽は東（+x）から昇って西に沈む。月はその反対
    const c = this.camera.position;
    this.sky.position.copy(c);
    const sx = Math.cos(sunAngle), sy = Math.sin(sunAngle);
    this.sunMesh.position.set(sx * 200, sy * 200, 30);
    this.moonMesh.position.set(-sx * 200, -sy * 200, -30);
    this.sunMesh.lookAt(c);
    this.moonMesh.lookAt(c);
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - k * 1.5);
  }

  // 雨つぶ（23 の 4章）：カメラのまわりの箱の中を落ちる短い線。地面より下に来たら上に戻す
  private rain: THREE.LineSegments | null = null;
  private rainPos: Float32Array | null = null;
  updateRain(dt: number, level: number, groundY: (x: number, z: number) => number) {
    const W = B.weather;
    if (!this.rain) {
      this.rainPos = new Float32Array(W.drops * 6);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
      this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaabbd0, transparent: true, opacity: 0.5, depthWrite: false }));
      this.rain.frustumCulled = false;
      this.scene.add(this.rain);
      for (let i = 0; i < W.drops; i++) this.rainPos[i * 6 + 1] = -1e9; // 最初は全部「下」にいる＝すぐ置き直す
    }
    this.rain.visible = level > 0.02;
    if (!this.rain.visible) return;
    (this.rain.material as THREE.LineBasicMaterial).opacity = 0.5 * level;
    const c = this.camera.position, A = W.area, p = this.rainPos!;
    const n = Math.floor(W.drops * level);
    for (let i = 0; i < W.drops; i++) {
      const o = i * 6;
      if (i >= n) { p[o + 1] = p[o + 4] = -1e9; continue; }
      let x = p[o], y = p[o + 1] - W.dropSpeed * dt, z = p[o + 2];
      // 箱から出た・地面より下 → カメラの上のほうに置き直す
      if (y < c.y - A || Math.abs(x - c.x) > A || Math.abs(z - c.z) > A || y < groundY(x, z) + 1) {
        x = c.x + (Math.random() * 2 - 1) * A;
        z = c.z + (Math.random() * 2 - 1) * A;
        y = c.y + Math.random() * A;
        if (y < groundY(x, z) + 1) y = -1e9;
      }
      p[o] = p[o + 3] = x; p[o + 2] = p[o + 5] = z;
      p[o + 1] = y; p[o + 4] = y + 0.6;
    }
    (this.rain.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  /** トマラゴンの火の玉（光る球） */
  makeFireball(outer = 0xff8a2a, inner = 0xfff0a0): THREE.Object3D {
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: outer }));
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: inner }));
    g.add(core);
    this.scene.add(g);
    return g;
  }
  removeObject(o: THREE.Object3D) {
    this.scene.remove(o);
    o.traverse((c) => { if (c instanceof THREE.Mesh) { c.geometry.dispose(); (c.material as THREE.Material).dispose(); } });
  }

  setPixelRatio(r: number) {
    this.pixelRatio = r;
    this.renderer.setPixelRatio(r);
  }

  /** 形を作り直すチャンクを、1回の描き直しにつき上限まで処理する（04 の 4章） */
  updateChunks(world: World, budget: number): number {
    let done = 0;
    // 近いチャンクから先に
    const camX = this.camera.position.x / CHUNK;
    const camZ = this.camera.position.z / CHUNK;
    const dirty = [...world.chunks.values()].filter((c) => c.dirty);
    dirty.sort((a, b) => Math.hypot(a.cx + 0.5 - camX, a.cz + 0.5 - camZ) - Math.hypot(b.cx + 0.5 - camX, b.cz + 0.5 - camZ));
    for (const c of dirty) {
      if (done >= budget) break;
      // 四方の隣が読み込まれるまで待つ（境目の面が正しく出るように）
      let ready = true;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!world.getChunk(c.cx + dx, c.cz + dz)) ready = false;
      if (!ready) continue;
      c.dirty = false;
      const { opaque, water, glow } = buildChunkMesh(world, c.cx, c.cz);
      const k = chunkKey(c.cx, c.cz);
      const old = this.meshes.get(k);
      const m: ChunkMeshes = { opaque: this.replace(old?.opaque ?? null, opaque, this.opaqueMat), water: this.replace(old?.water ?? null, water, this.waterMat), glow: this.replace(old?.glow ?? null, glow, this.glowMat) };
      if (m.water) m.water.renderOrder = 1;
      this.meshes.set(k, m);
      done++;
    }
    return done;
  }

  private replace(old: THREE.Mesh | null, data: MeshData, mat: THREE.Material): THREE.Mesh | null {
    if (old) {
      this.scene.remove(old);
      old.geometry.dispose();
    }
    if (data.indices.length === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
    g.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
    g.setAttribute('light', new THREE.BufferAttribute(data.light, 2));
    g.setIndex(new THREE.BufferAttribute(data.indices, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat);
    mesh.matrixAutoUpdate = false;
    this.scene.add(mesh);
    return mesh;
  }

  removeChunkMesh(key: string) {
    const m = this.meshes.get(key);
    if (!m) return;
    for (const mesh of [m.opaque, m.water, m.glow]) if (mesh) { this.scene.remove(mesh); mesh.geometry.dispose(); }
    this.meshes.delete(key);
  }

  meshCount(): number {
    return this.meshes.size;
  }

  showTarget(x: number, y: number, z: number, progress: number) {
    this.outline.visible = true;
    this.outline.position.set(x + 0.5, y + 0.5, z + 0.5);
    if (progress > 0) {
      const stage = Math.min(9, Math.floor(progress * 10));
      const [u0, v0, u1, v1] = tileUV(tileIndex('crack' + stage));
      const g = this.crack.geometry;
      const uvs = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uvs.count; i++) uvs.setXY(i, BASE_UV.getX(i) ? u1 : u0, BASE_UV.getY(i) ? v1 : v0);
      uvs.needsUpdate = true;
      this.crack.position.set(x + 0.5, y + 0.5, z + 0.5);
      this.crack.visible = true;
    } else this.crack.visible = false;
  }

  hideTarget() {
    this.outline.visible = false;
    this.crack.visible = false;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
