// 描画：Three.js（WebGL 2）。描画まわりはこのファイルにまとめ、将来 WebGPU に替えやすくする（04 の 1.1）
import * as THREE from 'three';
import { B, CHUNK } from '../core/balance';
import { chunkKey } from '../world/chunk';
import type { World } from '../world/world';
import { buildAtlasCanvas, tileIndex, tileUV } from './atlas';
import { buildChunkMesh, type MeshData } from './mesher';

const BASE_UV = new THREE.BoxGeometry(1, 1, 1).attributes.uv as THREE.BufferAttribute;

interface ChunkMeshes { opaque: THREE.Mesh | null; water: THREE.Mesh | null }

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
  private meshes = new Map<string, ChunkMeshes>();
  private crack: THREE.Mesh;
  private crackMats: THREE.MeshBasicMaterial[] = [];
  private outline: THREE.LineSegments;
  pixelRatio: number;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    const sky = new THREE.Color('#8cc4ff');
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, CHUNK * (B.world.renderDistance - 1.5), CHUNK * (B.world.renderDistance + 0.2));
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
    this.camera.rotation.order = 'YXZ';
    // キャラ用の光（地形は頂点の色で明るさを付けているので、光の影響を受けない）
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.0));
    const sun = new THREE.DirectionalLight(0xffffff, 1.1);
    sun.position.set(0.5, 1, 0.3);
    this.scene.add(sun);

    this.atlasCanvas = buildAtlasCanvas();
    this.atlas = new THREE.CanvasTexture(this.atlasCanvas);
    this.atlas.magFilter = THREE.NearestFilter; // ドットがぼけない設定
    this.atlas.minFilter = THREE.NearestFilter;
    this.atlas.generateMipmaps = false;
    this.atlas.colorSpace = THREE.SRGBColorSpace;
    this.opaqueMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, alphaTest: 0.5 });
    this.itemMat = new THREE.MeshBasicMaterial({ map: this.atlas, alphaTest: 0.5 });
    this.waterMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });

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
      const { opaque, water } = buildChunkMesh(world, c.cx, c.cz);
      const k = chunkKey(c.cx, c.cz);
      const old = this.meshes.get(k);
      const m: ChunkMeshes = { opaque: this.replace(old?.opaque ?? null, opaque, this.opaqueMat), water: this.replace(old?.water ?? null, water, this.waterMat) };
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
    for (const mesh of [m.opaque, m.water]) if (mesh) { this.scene.remove(mesh); mesh.geometry.dispose(); }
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
