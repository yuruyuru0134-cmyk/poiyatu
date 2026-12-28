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
  private skyDome: THREE.Mesh;
  private readonly skyUniforms = { uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color('#f08a4b') }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uDusk: { value: 0 } };
  private clouds = new THREE.Group();
  private cloudMat: THREE.MeshBasicMaterial | null = null;
  private cloudDrift = 0;
  /** 水の動き（42 の 2〜3章） */
  private readonly timeUniform = { value: 0 };
  pixelRatio: number;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !!QUALITY.antialias, powerPreference: 'high-performance' }); // 最高画質は ふちを なめらかに（95 章）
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
    // 太陽と月の まわりの 光の わ（86 章）：ふちが ぼけた 円を 重ねる
    const halo = (c: string, a: number) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const g = cv.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.35, `rgba(${c},${a * 0.35})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    };
    const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), halo('255,236,170', 0.55)); sunHalo.position.z = -0.5; this.sunMesh.add(sunHalo);
    const moonHalo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), halo('200,215,255', 0.3)); moonHalo.position.z = -0.5; this.moonMesh.add(moonHalo);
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
    // 空のグラデーション（42 の 2章）：上は深い青、地平線は明るく、朝夕は太陽の側が赤く光る
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(330, 24, 14), new THREE.ShaderMaterial({
      uniforms: this.skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uSunDir; uniform float uDusk;
        varying vec3 vDir;
        void main(){
          float h = max(vDir.y, 0.0);
          vec3 c = mix(uHorizon, uTop, pow(h, 0.55));
          float s = max(dot(normalize(vDir), uSunDir), 0.0);
          c = mix(c, uGlow, uDusk * pow(s, 6.0) * (1.0 - h) * 0.85);
          c += vec3(1.0, 0.95, 0.8) * pow(s, 48.0) * 0.25 * (1.0 - uDusk * 0.5);
          if (vDir.y < 0.0) c = uHorizon;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.skyDome.renderOrder = -2;
    this.sky.add(this.skyDome);
    this.scene.add(this.sky);
    this.buildClouds();

    this.atlasCanvas = buildAtlasCanvas();
    this.atlas = new THREE.CanvasTexture(this.atlasCanvas);
    this.atlas.magFilter = THREE.NearestFilter; // ドットがぼけない設定
    // 遠くのブロックがちらつかないように、小さく見える所は縮小した絵を使う（42 の 1章）。画質「低」は今までどおり
    if (QUALITY.texScale > 1) {
      this.atlas.minFilter = THREE.NearestMipmapLinearFilter;
      this.atlas.generateMipmaps = true;
      // 94 章：ななめに見た 遠くの地面も くっきり（異方性フィルタ＝ななめから見た時に 絵を つぶしすぎない しくみ）
      this.atlas.anisotropy = Math.min(B.graphics.fine.anisotropy, this.renderer.capabilities.getMaxAnisotropy());
    } else {
      this.atlas.minFilter = THREE.NearestFilter;
      this.atlas.generateMipmaps = false;
    }
    this.atlas.colorSpace = THREE.SRGBColorSpace;
    this.opaqueMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, alphaTest: 0.5 });
    this.itemMat = new THREE.MeshBasicMaterial({ map: this.atlas, alphaTest: 0.5 });
    this.glowMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, alphaTest: 0.5 });
    this.waterMat = new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    for (const m of [this.opaqueMat, this.waterMat]) this.addLighting(m);
    this.addWaterLook(this.waterMat);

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
  /** いちばん暗い時の明るさ（ネザーは少し明るくする。75 章） */
  private readonly minUniform = { value: B.light.minBrightness };
  /** 空の光の色（78 章） */
  private readonly envUniform = { value: new THREE.Color(1, 1, 1) };
  // ---- 太陽の影（86 章）：太陽から見た 深さの絵を作り、地形の色を 影の所だけ 暗くする ----
  private readonly flickU = { value: 1 };
  /** 93 章：雨のぬれ（0〜1）・水の中にいるか（0〜1） */
  private readonly rainU = { value: 0 };
  private readonly underU = { value: 0 };
  private shadowRT: THREE.WebGLRenderTarget | null = null;
  private readonly shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
  private readonly shadowDepth = new THREE.MeshDepthMaterial();
  private shadowFrame = 0;
  private readonly sunDir = new THREE.Vector3(0.5, 1, 0.3).normalize();
  private readonly shadowU = { uShadowMap: { value: null as THREE.Texture | null }, uShadowMatrix: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uShadowTexel: { value: 1 / 1024 }, uSunDir: { value: this.sunDir } };
  private sunVis = 0;
  /** 影を 使うか（画質「高」、または 重い時に 切る） */
  shadowsOn = !!QUALITY.shadows;
  private updateShadow() {
    const S = B.graphics.shadow;
    const want = this.shadowsOn && !this.noSky && this.sunVis > 0.02;
    this.shadowU.uShadowOn.value = want ? this.sunVis : 0;
    if (!want) return;
    if (!this.shadowRT) {
      const SZ = QUALITY.shadowSize ?? S.size;
      this.shadowRT = new THREE.WebGLRenderTarget(SZ, SZ, { depthTexture: new THREE.DepthTexture(SZ, SZ), depthBuffer: true });
      this.shadowRT.texture.generateMipmaps = false;
      this.shadowU.uShadowMap.value = this.shadowRT.depthTexture;
      this.shadowU.uShadowTexel.value = 1 / SZ;
      this.shadowCam.layers.set(1);
    }
    if (this.shadowFrame++ % S.every !== 0) return;
    const r = QUALITY.shadowRange ?? S.range, cam = this.shadowCam, c = this.camera.position;
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.near = 1; cam.far = 300; cam.updateProjectionMatrix();
    // ぶれないように、影の絵の 1ドットに そろえて 動かす
    const step = (2 * r) / S.size;
    const tx = Math.round(c.x / step) * step, ty = Math.round(c.y / step) * step, tz = Math.round(c.z / step) * step;
    cam.position.set(tx + this.sunDir.x * 150, ty + this.sunDir.y * 150, tz + this.sunDir.z * 150);
    cam.up.set(0, 0, 1);
    cam.lookAt(tx, ty, tz);
    cam.updateMatrixWorld();
    this.shadowU.uShadowMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const bg = this.scene.background, fog = this.scene.fog, ov = this.scene.overrideMaterial;
    this.scene.background = null; this.scene.fog = null; this.scene.overrideMaterial = this.shadowDepth;
    this.renderer.setRenderTarget(this.shadowRT);
    this.renderer.clear();
    this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(null);
    this.scene.background = bg; this.scene.fog = fog; this.scene.overrideMaterial = ov;
  }

  private addLighting(m: THREE.MeshBasicMaterial) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.shadowU);
      sh.uniforms.uFlick = this.flickU;
      sh.uniforms.uDay = this.dayUniform;
      sh.uniforms.uMinB = this.minUniform;
      sh.uniforms.uTime = this.timeUniform;
      sh.uniforms.uEnv = this.envUniform;
      sh.uniforms.uRain = this.rainU;
      sh.uniforms.uUnder = this.underU;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 light;\nattribute float sway;\nuniform float uTime;\nvarying vec2 vLightLv;\nvarying vec3 vWorld;\nuniform mat4 uShadowMatrix;\nuniform vec3 uSunDir;\nvarying vec4 vShadowCoord;')
        .replace('#include <project_vertex>', `#include <project_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvShadowCoord = uShadowMatrix * vec4((modelMatrix * vec4(transformed, 1.0)).xyz + uSunDir * ${B.graphics.shadow.lift.toFixed(3)}, 1.0);`)
        // 風（78 章）：場所ごとに少しずれた ゆれ。同じ頂点は同じだけ動くので すき間はできない
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLightLv = light;\nif (sway > 0.0) { float ph = uTime * 1.7 + position.x * 0.6 + position.z * 0.45; transformed.x += sin(ph) * 0.07 * sway; transformed.z += cos(ph * 0.8) * 0.05 * sway; }');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uFlick;\nuniform sampler2D uShadowMap;\nuniform float uShadowOn;\nuniform float uShadowTexel;\nvarying vec4 vShadowCoord;\nuniform float uDay;\nuniform float uMinB;\nuniform vec3 uEnv;\nuniform float uRain;\nuniform float uUnder;\nuniform float uTime;\nuniform vec3 uSunDir;\nvarying vec3 vWorld;\nvarying vec2 vLightLv;\nfloat lvCurve(float x) { return x / (3.0 - 2.0 * x); }')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // 見た目の明るさで比べてから、色の計算用（リニア）に直す（^2.2）
          float sk = lvCurve(vLightLv.x) * pow(uDay, 1.0 / 2.2);
          float bk = lvCurve(vLightLv.y) * uFlick; // たいまつの光が 少し ゆらぐ（86 章）
          vec3 tint = bk > sk ? mix(vec3(1.0), vec3(1.0, 0.8, 0.55), clamp((bk - sk) * 1.2, 0.0, 1.0)) : vec3(1.0);
          diffuseColor.rgb *= pow(max(max(sk, bk), uMinB), 2.2) * tint;
          // 色の味つけ（44 の 2章）：日なたは少しあたたかく、日かげは少し青く
          float sunny = clamp(sk * 1.4 - 0.2, 0.0, 1.0) * step(bk, sk + 0.05);
          diffuseColor.rgb *= mix(vec3(${B.look.shadeTint}), vec3(${B.look.sunTint}), sunny);
          // 空の光の色（78 章）：朝夕は だいだい、夜は青、雨は 灰色。空が見える所だけ
          float openSky = clamp(vLightLv.x * 1.4 - 0.2, 0.0, 1.0) * step(bk, sk + 0.05);
          diffuseColor.rgb *= mix(vec3(1.0), uEnv, openSky);
          // 太陽の影（86 章）：4か所を 見て ふちを やわらげる。はんいの はしでは うすく
          if (uShadowOn > 0.01) {
            vec3 sc = vShadowCoord.xyz / vShadowCoord.w;
            if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z < 1.0) {
              float lit = 0.0;
              lit += step(sc.z - ${B.graphics.shadow.bias}, texture2D(uShadowMap, sc.xy + vec2(-0.5, -0.5) * uShadowTexel).r);
              lit += step(sc.z - ${B.graphics.shadow.bias}, texture2D(uShadowMap, sc.xy + vec2(0.5, -0.5) * uShadowTexel).r);
              lit += step(sc.z - ${B.graphics.shadow.bias}, texture2D(uShadowMap, sc.xy + vec2(-0.5, 0.5) * uShadowTexel).r);
              lit += step(sc.z - ${B.graphics.shadow.bias}, texture2D(uShadowMap, sc.xy + vec2(0.5, 0.5) * uShadowTexel).r);
              vec2 e = min(sc.xy, 1.0 - sc.xy);
              float fade = clamp(min(e.x, e.y) * 12.0, 0.0, 1.0);
              diffuseColor.rgb *= 1.0 - (1.0 - lit * 0.25) * fade * uShadowOn * sunny * ${B.graphics.shadow.dark};
            }
          }
          // 93 章：面の向き。太陽の方を向いた面は明るく、うしろの面は 少し暗く（日なただけ）
          vec3 fn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
          float facing = dot(fn, normalize(uSunDir));
          diffuseColor.rgb *= 1.0 + facing * ${B.graphics.look2.sunFace} * sunny * clamp(uDay * 1.5 - 0.3, 0.0, 1.0);
          // 雨のぬれ：空の下は 少し暗く、上の面は うっすら光る
          diffuseColor.rgb *= 1.0 - uRain * openSky * ${B.graphics.look2.wetDark};
          diffuseColor.rgb += uRain * openSky * max(fn.y, 0.0) * ${B.graphics.look2.wetShine} * uDay;
          // 水の中：光のゆらぎ（コースティクス）が ゆれる
          if (uUnder > 0.01) {
            vec2 cp = vWorld.xz * 0.9 + vec2(vWorld.y * 0.3);
            float cs = sin(cp.x * 2.1 + uTime * 1.3) * sin(cp.y * 1.7 - uTime * 1.1) + sin((cp.x - cp.y) * 1.3 + uTime * 0.9) * 0.6;
            diffuseColor.rgb *= 1.0 + smoothstep(0.6, 1.4, cs) * ${B.graphics.look2.caustic} * uUnder * clamp(sk * 2.0, 0.0, 1.0);
          }
          // 色の味つけ：あざやかさ と メリハリ を 少し上げる
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, ${B.graphics.look2.saturation});
          diffuseColor.rgb = (diffuseColor.rgb - 0.18) * ${B.graphics.look2.contrast} + 0.18;
          diffuseColor.rgb = max(diffuseColor.rgb, 0.0);`,
        );
    };
  }

  /** 水面（42 の 2〜3章）：さざ波で明るさがゆれる。流れる水と川は、流れの向きに光のすじが動く。
   *  滝は下へすじが落ちる。ななめから見るほど空の色がうつる */
  private readonly waterSky = new THREE.Color('#8cc4ff');
  private addWaterLook(m: THREE.MeshBasicMaterial) {
    const base = m.onBeforeCompile;
    const W = B.waterLook;
    m.onBeforeCompile = (sh, r) => {
      base.call(m, sh, r);
      sh.uniforms.uTime = this.timeUniform;
      sh.uniforms.uSky = { value: this.waterSky };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 flow;\nvarying vec3 vFlow;\nvarying vec3 vWPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow;\nvWPos = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSky;\nvarying vec3 vFlow;\nvarying vec3 vWPos;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 p = vWPos.xz;
          float t = uTime;
          float shine = 0.0;
          if (vFlow.y > 0.5) {
            // 滝：下へ落ちるすじ
            float a = sin((vWPos.y + t * ${W.fallSpeed.toFixed(2)}) * 2.6 + (vWPos.x + vWPos.z) * 3.1);
            shine = smoothstep(0.55, 1.0, a) * ${W.streak.toFixed(3)} * 1.3;
          } else if (dot(vFlow.xz, vFlow.xz) > 0.01) {
            vec2 f = normalize(vFlow.xz);
            float sp = length(vFlow.xz);
            float along = dot(p, f), across = dot(p, vec2(-f.y, f.x));
            float band = sin(across * 2.3 + sin(along * 0.6) * 1.7) * 0.5 + 0.5;
            float move = sin((along - t * ${W.flowSpeed.toFixed(2)} * sp) * 2.1 + across * 0.9);
            shine = smoothstep(0.6, 1.0, move * band) * ${W.streak.toFixed(3)} * sp;
          }
          float rip = sin(p.x * 1.7 + t * 0.9) * sin(p.y * 1.3 - t * 0.7) + sin((p.x + p.y) * 0.9 + t * 1.3) * 0.5;
          diffuseColor.rgb *= 1.0 + rip * ${W.ripple.toFixed(3)};
          vec3 v = normalize(cameraPosition - vWPos);
          float fres = pow(1.0 - clamp(abs(v.y), 0.0, 1.0), 3.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSky * 0.9, fres * ${W.fresnel.toFixed(3)});
          diffuseColor.a = mix(diffuseColor.a, 1.0, fres * 0.5);
          diffuseColor.rgb += vec3(shine);
          // 93 章：水面に うつる太陽の光（さざ波で 少し ゆれる）
          vec3 wn = normalize(vec3(sin(p.x * 1.3 + t * 1.1) * 0.06, 1.0, cos(p.y * 1.1 - t * 0.9) * 0.06));
          vec3 rv = reflect(-v, wn);
          float gl = pow(max(dot(rv, normalize(uSunDir)), 0.0), ${B.graphics.look2.glintPow.toFixed(1)}) * ${B.graphics.look2.glint} * clamp(uDay * 2.0 - 0.6, 0.0, 1.0) * (1.0 - uRain);
          diffuseColor.rgb += vec3(1.0, 0.95, 0.8) * gl;
          diffuseColor.a = max(diffuseColor.a, gl);`);
    };
  }

  /** 雲（42 の 2章）：空の高い所に、平たい箱の雲をならべる。ゆっくり東へ流れる */
  private buildClouds() {
    const S = B.sky;
    const r = makeRng('clouds');
    const N = S.cloudTile / S.cloudCell;
    // なめらかな「雲がある所」：まばらな点を少しぼかして決める
    const seed: number[] = [];
    for (let i = 0; i < N * N; i++) seed.push(r());
    const at = (i: number, j: number) => seed[((j + N) % N) * N + ((i + N) % N)];
    const on = (i: number, j: number) => (at(i, j) * 2 + at(i + 1, j) + at(i - 1, j) + at(i, j + 1) + at(i, j - 1)) / 6 < S.cloudCover;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const quad = (a: number[], b: number[], c: number[], d: number[], shade: number) => {
      const o = pos.length / 3;
      pos.push(...a, ...b, ...c, ...d);
      for (let k = 0; k < 4; k++) col.push(shade, shade, shade);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    const c = S.cloudCell, H = S.cloudThick;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!on(i, j)) continue;
      const x0 = i * c, x1 = x0 + c, z0 = j * c, z1 = z0 + c;
      quad([x0, H, z0], [x0, H, z1], [x1, H, z1], [x1, H, z0], 1.0);
      quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], 0.72);
      if (!on(i - 1, j)) quad([x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0], 0.86);
      if (!on(i + 1, j)) quad([x1, 0, z1], [x1, 0, z0], [x1, H, z0], [x1, H, z1], 0.86);
      if (!on(i, j - 1)) quad([x1, 0, z0], [x0, 0, z0], [x0, H, z0], [x1, H, z0], 0.8);
      if (!on(i, j + 1)) quad([x0, 0, z1], [x1, 0, z1], [x1, H, z1], [x0, H, z1], 0.8);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    this.cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: S.cloudOpacity, fog: false, depthWrite: false, side: THREE.DoubleSide });
    // 遠くの雲は空にとけるように消す
    this.cloudMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDist;').replace('#include <project_vertex>', '#include <project_vertex>\nvDist = length(mvPosition.xyz);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDist;').replace('#include <opaque_fragment>', `diffuseColor.a *= 1.0 - smoothstep(${S.cloudFadeNear.toFixed(1)}, ${S.cloudFadeFar.toFixed(1)}, vDist);\n#include <opaque_fragment>`);
    };
    for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(g, this.cloudMat); m.renderOrder = 2; m.frustumCulled = false; this.clouds.add(m); }
    this.scene.add(this.clouds);
  }

  private moveClouds(dt: number) {
    if (!this.clouds.children.length) return;
    const S = B.sky;
    this.cloudDrift = (this.cloudDrift + dt * S.cloudSpeed) % S.cloudTile;
    const T = S.cloudTile, c = this.camera.position;
    const bx = Math.floor((c.x - this.cloudDrift) / T) * T + this.cloudDrift, bz = Math.floor(c.z / T) * T;
    let k = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.clouds.children[k++].position.set(bx + i * T, S.cloudY, bz + j * T);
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

  /** 見える距離が変わったら 霧を合わせる（78 章） */
  refreshFog() { const fog = this.scene.fog as THREE.Fog; fog.near = CHUNK * (QUALITY.renderDistance - 1.5); fog.far = CHUNK * (QUALITY.renderDistance + 0.2); }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** 水の中（34 の 1章）：青い霧で遠くをかすませ、深いほど暗くする。depth＝海面からの深さ（水の外なら null） */
  setUnderwater(depth: number | null) {
    const fog = this.scene.fog as THREE.Fog;
    this.skyDome.visible = this.clouds.visible = depth === null && !this.noSky;
    this.underU.value = depth === null ? 0 : 1;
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
  /** 暗視のくすり（76 章） */
  setNightVision(on: boolean, nether: boolean) { this.minUniform.value = on ? 0.75 : nether ? this.dimMin : B.light.minBrightness; }
  private dimMin = 0.36;
  /** 宇宙（82 章）：まっ暗な空に 星と 太陽、大きな 地球のような星。島は 日の光で明るい */
  private spaceOn = false;
  private earth: THREE.Mesh | null = null;
  setSpace(on: boolean) {
    this.setNether(on);
    this.spaceOn = on;
    if (this.earth) this.earth.visible = on;
    if (!on) return;
    if (!this.earth) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#2a6ad0'; g.fillRect(0, 0, 64, 32);
      const r = makeRng('earth');
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#4aa84a' : '#c8b070'; g.fillRect(Math.floor(r() * 60), Math.floor(4 + r() * 22), 3 + Math.floor(r() * 7), 2 + Math.floor(r() * 4)); }
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 18; i++) g.fillRect(Math.floor(r() * 62), Math.floor(r() * 30), 4 + Math.floor(r() * 6), 1);
      g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 30, 64, 2);
      const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
      this.earth = new THREE.Mesh(new THREE.SphereGeometry(46, 24, 16), new THREE.MeshBasicMaterial({ map: tex, fog: false, depthWrite: false }));
      this.earth.position.set(-150, -40, -210);
      this.earth.renderOrder = -1;
      this.sky.add(this.earth);
    }
    this.sky.visible = true; this.skyDome.visible = false; this.clouds.visible = false;
    this.stars.visible = true; (this.stars.material as THREE.PointsMaterial).opacity = 1;
    this.sunMesh.visible = true; this.moonMesh.visible = false;
    this.sunMesh.position.set(160, 120, 60); this.sunMesh.lookAt(0, 0, 0);
    const c = new THREE.Color('#02030a');
    (this.scene.background as THREE.Color).copy(c);
    const fog = this.scene.fog as THREE.Fog; fog.color.copy(c); fog.near = CHUNK * (QUALITY.renderDistance + 1); fog.far = CHUNK * (QUALITY.renderDistance + 3);
    this.dayUniform.value = 1; this.dimMin = 0.3; this.minUniform.value = 0.3;
    this.hemi.intensity = 1.6; this.sunLight.intensity = 1.2; this.itemMat.color.setScalar(1);
  }

  /** ジ・エンド（77 章）：むらさきの空、星なし */
  setEnd(on: boolean) {
    this.setNether(on);
    if (!on) return;
    this.dimMin = 0.5; this.minUniform.value = 0.5;
    const c = new THREE.Color('#140a1e');
    (this.scene.background as THREE.Color).copy(c);
    (this.scene.fog as THREE.Fog).color.copy(c);
  }

  /** ネザー（75 章）：空が無い。赤いきり、少し明るめの暗さ */
  private noSky = false;
  setNether(on: boolean) {
    this.noSky = on;
    this.envUniform.value.setRGB(1, 1, 1);
    this.dimMin = 0.36;
    this.minUniform.value = on ? 0.36 : B.light.minBrightness;
    this.sky.visible = !on; this.sunMesh.visible = this.moonMesh.visible = !on; this.stars.visible = !on;
    this.clouds.visible = !on; this.skyDome.visible = !on;
    if (on) {
      const c = new THREE.Color('#3a0c08');
      (this.scene.background as THREE.Color).copy(c);
      (this.scene.fog as THREE.Fog).color.copy(c);
      this.dayUniform.value = 0;
      this.hemi.intensity = 0.4; this.sunLight.intensity = 0;
      this.itemMat.color.setScalar(0.6);
    }
  }

  setTime(light: number, sunAngle: number, dusk: number, rain = 0) {
    this.rainU.value = rain;
    const day = new THREE.Color('#8cc4ff'), night = new THREE.Color('#0b1430'), glow = new THREE.Color('#f08a4b');
    const k = (light - B.time.nightBrightness) / (1 - B.time.nightBrightness);
    const sky = night.clone().lerp(day, Math.max(0, Math.min(1, k))).lerp(glow, dusk * 0.45);
    // 雨：空を灰色に寄せ、太陽と月を隠す
    sky.lerp(new THREE.Color('#7d8590').multiplyScalar(Math.max(0.15, light)), rain * 0.7);
    this.sunMesh.visible = this.moonMesh.visible = rain < 0.6;
    (this.scene.background as THREE.Color).copy(sky);
    (this.scene.fog as THREE.Fog).color.copy(sky);
    this.skyUniforms.uHorizon.value.copy(sky);
    this.skyUniforms.uTop.value.copy(sky).multiplyScalar(B.sky.zenithMul).lerp(new THREE.Color('#1d4fa8').multiplyScalar(Math.max(0.1, light)), 0.35 * (1 - rain));
    this.skyUniforms.uDusk.value = dusk * (1 - rain);
    this.skyUniforms.uSunDir.value.set(Math.cos(sunAngle), Math.sin(sunAngle), 0.15).normalize();
    this.waterSky.copy(sky);
    if (this.cloudMat) {
      this.cloudMat.color.setScalar(Math.max(0.18, light)).lerp(new THREE.Color('#ffb48a'), dusk * 0.35);
      this.cloudMat.color.lerp(new THREE.Color('#8a9099'), rain * 0.6);
    }
    this.itemMat.color.setScalar(light);
    this.dayUniform.value = light;
    const L = B.look.env;
    const env = this.envUniform.value.setRGB(1, 1, 1);
    env.lerp(new THREE.Color(...(L.night as [number, number, number])), Math.max(0, 1 - Math.max(0, Math.min(1, k))) * L.nightMix * (1 - dusk));
    env.lerp(new THREE.Color(...(L.dusk as [number, number, number])), dusk * L.duskMix);
    env.lerp(new THREE.Color(...(L.rain as [number, number, number])), rain * L.rainMix);
    this.hemi.intensity = 2.0 * light;
    this.sunLight.intensity = 1.1 * light;
    // 太陽は東（+x）から昇って西に沈む。月はその反対
    const c = this.camera.position;
    this.sky.position.copy(c);
    const sx = Math.cos(sunAngle), sy = Math.sin(sunAngle);
    this.sunMesh.position.set(sx * 200, sy * 200, 30);
    // 影の向き（86 章）：太陽が 高いほど 影は 短い。地平線に 近いと 影は うすく
    this.sunDir.set(sx, Math.max(0.15, sy), 0.15).normalize();
    this.sunVis = Math.max(0, Math.min(1, (sy - 0.05) * 4)) * light * (1 - rain);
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
    o.traverse((c) => { if (c instanceof THREE.Mesh) { if (!c.geometry.userData.shared) c.geometry.dispose(); (c.material as THREE.Material).dispose(); } });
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
    if (data.flow) g.setAttribute('flow', new THREE.BufferAttribute(data.flow, 3));
    if (data.sway?.length) g.setAttribute('sway', new THREE.BufferAttribute(data.sway, 1));
    g.setIndex(new THREE.BufferAttribute(data.indices, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat);
    mesh.matrixAutoUpdate = false;
    if (mat === this.opaqueMat) mesh.layers.enable(1); // 影を 落とす（86 章）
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

  private lastT = performance.now();
  render() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastT) / 1000);
    this.lastT = now;
    this.timeUniform.value = (this.timeUniform.value + dt) % 3600;
    this.moveClouds(dt);
    this.updateShadow();
    const tt = this.timeUniform.value;
    this.flickU.value = 1 + Math.sin(tt * 11.3) * 0.025 + Math.sin(tt * 6.7 + 1.3) * 0.02;
    if (this.spaceOn) { this.sky.position.copy(this.camera.position); this.earth!.rotation.y += dt * 0.02; }
    this.renderer.render(this.scene, this.camera);
  }
}
