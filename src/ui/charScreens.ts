// キャラ選択（S-17）とキャラ作成（S-18）の画面（14 の 2〜4章）
import * as THREE from 'three';
import { B } from '../core/balance';
import {
  PALETTE, HAIR_STYLES, BODY_TYPES, TOP_STYLES, BOTTOM_STYLES, ACCESSORIES, hasHairStyle, normalizeCharacter, cleanName, defaultCharacter, deleteCharacter, lastCharacterId, loadCharacters,
  randomCharacter, saveCharacter, setLastCharacter, type CharacterDef,
} from '../entity/character';
import { buildCharacter, animateCharacter } from '../render/characterModel';

const $ = (id: string) => document.getElementById(id)!;

/** 一覧用の小さな正面の絵（2D） */
export function portraitURL(c0: CharacterDef): string {
  const c = normalizeCharacter(c0);
  const cv = document.createElement('canvas');
  cv.width = 12;
  cv.height = 16;
  const g = cv.getContext('2d')!;
  const fill = (col: string, x: number, y: number, w: number, h: number) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const skin = PALETTE.skin[c.skin], hair = PALETTE.hair[c.hairColor], top = PALETTE.top[c.top];
  const dress = c.topStyle === 'dress', kimono = c.topStyle === 'kimono';
  const bot = dress ? top : PALETTE.bottom[c.bottom];
  const skirt = dress || kimono || c.bottomStyle === 'skirt';
  fill(skin, 2, 0, 8, 7); // 頭
  if (hasHairStyle(c.hairStyle)) {
    const side = c.hairStyle === 'long' ? 6 : c.hairStyle === 'bob' ? 4 : 2;
    fill(hair, 2, 0, 8, 2); fill(hair, 2, 2, 1, side); fill(hair, 9, 2, 1, side);
    if (c.hairStyle === 'spiky') { fill(hair, 3, -1, 1, 1); fill(hair, 6, -1, 1, 1); fill(hair, 8, -1, 1, 1); }
    if (c.hairStyle === 'twin') { fill(hair, 0, 2, 2, 5); fill(hair, 10, 2, 2, 5); }
    if (c.hairStyle === 'pony') fill(hair, 10, 1, 2, 5);
    if (c.hairStyle === 'bun') fill(hair, 4, 0, 4, 1);
  }
  if (c.hairStyle === 'cap') { fill(top, 1, 0, 10, 2); }
  fill('#fff', 3, 3, 2, 2); fill('#fff', 7, 3, 2, 2);
  fill(PALETTE.eye[c.eyeColor], 4, 3, 1, 2); fill(PALETTE.eye[c.eyeColor], 7, 3, 1, 2);
  if (c.accessory === 'glasses') { fill('#1d1a19', 2, 3, 8, 1); }
  if (c.accessory === 'crown') fill('#e8c04a', 3, 0, 6, 1);
  if (c.accessory === 'ribbon') fill('#e8457a', 8, 0, 3, 1);
  if (c.accessory === 'flower') fill('#f29ac0', 1, 1, 2, 2);
  fill('#8a3b2e', 5, 5, 2, 1);
  fill(top, 3, 7, 6, 4); // 体
  if (c.topStyle === 'stripe') { fill('#f2f2f2', 3, 8, 6, 1); fill('#f2f2f2', 3, 10, 6, 1); }
  if (c.topStyle === 'jacket') fill('#f2f2ea', 5, 7, 2, 4);
  const shortSleeve = c.topStyle === 'tee' || dress;
  fill(top, 1, 7, 2, shortSleeve ? 2 : 3); fill(top, 9, 7, 2, shortSleeve ? 2 : 3); // 袖
  if (shortSleeve) { fill(skin, 1, 9, 2, 1); fill(skin, 9, 9, 2, 1); }
  fill(skin, 1, 10, 2, 1); fill(skin, 9, 10, 2, 1);
  if (skirt) { fill(skin, 3, 11, 6, 4); fill(kimono ? top : bot, 2, 11, 8, kimono ? 4 : 2); }
  else { fill(bot, 3, 11, 6, c.bottomStyle === 'shorts' ? 2 : 4); if (c.bottomStyle === 'shorts') fill(skin, 3, 13, 6, 2); }
  fill(PALETTE.shoes[c.shoes], 3, 15, 2, 1); fill(PALETTE.shoes[c.shoes], 7, 15, 2, 1);
  return cv.toDataURL();
}

export function confirmDialog(text: string): Promise<boolean> {
  const el = $('confirm');
  $('confirm-text').textContent = text;
  el.hidden = false;
  return new Promise((res) => {
    const done = (v: boolean) => { el.hidden = true; yes.onclick = no.onclick = null; res(v); };
    const yes = el.querySelector('[data-act="yes"]') as HTMLButtonElement;
    const no = el.querySelector('[data-act="no"]') as HTMLButtonElement;
    yes.onclick = () => done(true);
    no.onclick = () => done(false);
  });
}

/** キャラを選ぶ。選ばれたら resolve。戻るなら null */
export function chooseCharacter(): Promise<CharacterDef | null> {
  return new Promise((resolve) => {
    const show = () => {
      const list = loadCharacters();
      if (list.length === 0) {
        // 保存したキャラがなければ、そのまま作成画面へ（14 の 4章）
        $('charselect').hidden = true;
        editCharacter(null, false).then((c) => (c ? resolve(c) : resolve(null)));
        return;
      }
      $('charselect').hidden = false;
      const last = lastCharacterId();
      const box = $('charlist');
      box.innerHTML = '';
      for (const c of list) {
        const card = document.createElement('div');
        card.className = 'card' + (c.id === last ? ' last' : '');
        const img = document.createElement('img');
        img.src = portraitURL(c);
        img.alt = '';
        const nm = document.createElement('div');
        nm.className = 'nm';
        nm.textContent = c.name; // 名前は文字として入れる
        const play = document.createElement('button');
        play.className = 'btn small go play';
        play.textContent = 'このキャラで遊ぶ';
        play.onclick = () => { setLastCharacter(c.id); $('charselect').hidden = true; resolve(c); };
        const ops = document.createElement('div');
        ops.className = 'ops';
        const edit = document.createElement('button');
        edit.className = 'btn';
        edit.textContent = '編集';
        edit.onclick = async () => { $('charselect').hidden = true; await editCharacter(c, true); show(); };
        const del = document.createElement('button');
        del.className = 'btn danger';
        del.textContent = '消す';
        del.onclick = async () => { if (await confirmDialog(`「${c.name}」を消しますか？元に戻せません。`)) { deleteCharacter(c.id); show(); } };
        ops.append(edit, del);
        card.append(img, nm, play, ops);
        box.appendChild(card);
      }
      const newBtn = $('charselect').querySelector('[data-act="new"]') as HTMLButtonElement;
      newBtn.onclick = async () => {
        if (loadCharacters().length >= B.character.maxSaved) {
          await confirmDialogInfo(`保存できるのは ${B.character.maxSaved} 体までです。どれかを消してから作ってください。`);
          return;
        }
        $('charselect').hidden = true;
        const made = await editCharacter(null, true);
        if (made) { $('charselect').hidden = true; resolve(made); } else show();
      };
      ($('charselect').querySelector('[data-act="back"]') as HTMLButtonElement).onclick = () => { $('charselect').hidden = true; resolve(null); };
    };
    show();
  });
}

export function confirmDialogInfo(text: string): Promise<void> {
  const el = $('confirm');
  const yes = el.querySelector('[data-act="yes"]') as HTMLButtonElement;
  const no = el.querySelector('[data-act="no"]') as HTMLButtonElement;
  yes.hidden = true;
  no.textContent = 'OK';
  return confirmDialog(text).then(() => { yes.hidden = false; no.textContent = 'やめる'; });
}

let preview: { gl: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; raf: number } | null = null;

/** キャラを作る・直す（S-18）。保存したら resolve、戻ったら null */
/** keepInList＝false なら、共通のキャラ一覧には入れない（世界ごとのキャラ。14 の 4章 v0.8.3） */
export function editCharacter(base: CharacterDef | null, canCancel: boolean, keepInList = true, inGame = false): Promise<CharacterDef | null> {
  const el = $('charedit');
  el.hidden = false;
  el.classList.toggle('ingame', inGame);
  const saveBtn = el.querySelector('[data-act="save"]') as HTMLButtonElement;
  saveBtn.textContent = inGame ? 'これにする' : 'この世界で遊ぶ';
  let c: CharacterDef = base ? { ...base } : defaultCharacter();
  const name = $('cname') as HTMLInputElement;
  name.value = c.name;
  $('charmsg').textContent = '';

  // 回るプレビュー（3D）
  const canvas = $('preview') as HTMLCanvasElement;
  if (!preview) {
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(1, 2, -2);
    scene.add(sun);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    cam.position.set(0, 1.05, -4.2);
    cam.lookAt(0, 0.88, 0);
    preview = { gl, scene, cam, raf: 0 };
  }
  const pv = preview;
  let model = buildCharacter(c);
  pv.scene.add(model.root);
  const rebuild = () => { pv.scene.remove(model.root); model = buildCharacter(c); pv.scene.add(model.root); };
  let t = 0;
  const loop = () => {
    pv.raf = requestAnimationFrame(loop);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * pv.gl.getPixelRatio())) { pv.gl.setSize(w, h, false); pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix(); }
    t += 1 / 60;
    model.root.rotation.y = t * 0.8;
    animateCharacter(model, t * 2, 0.6, 0);
    pv.gl.render(pv.scene, pv.cam);
  };
  loop();

  // 選べる項目（14 の 2.1）
  const opts = $('opts');
  const render = () => {
    opts.innerHTML = '';
    const swRow = (label: string, colors: string[], key: 'skin' | 'hairColor' | 'eyeColor' | 'top' | 'bottom' | 'shoes') => {
      const row = document.createElement('div');
      row.className = 'opt';
      row.innerHTML = `<span>${label}</span>`;
      colors.forEach((col, i) => {
        const b = document.createElement('button');
        b.className = 'sw' + (c[key] === i ? ' sel' : '');
        b.style.background = col;
        b.setAttribute('aria-label', `${label} ${i + 1}`);
        b.onclick = () => { c = { ...c, [key]: i }; rebuild(); render(); };
        row.appendChild(b);
      });
      opts.appendChild(row);
    };
    // 服の形・下の形・かざり（102 章）
    const chips = <K extends 'topStyle' | 'bottomStyle' | 'accessory' | 'bodyType'>(label: string, list: { key: string; label: string }[], key: K) => {
      const row = document.createElement('div');
      row.className = 'opt';
      row.innerHTML = `<span>${label}</span>`;
      const cur = normalizeCharacter(c)[key];
      for (const h of list) {
        const b = document.createElement('button');
        b.className = 'chip' + (cur === h.key ? ' sel' : '');
        b.textContent = h.label;
        b.onclick = () => { c = { ...c, [key]: h.key }; rebuild(); render(); };
        row.appendChild(b);
      }
      opts.appendChild(row);
    };
    swRow('肌の色', PALETTE.skin, 'skin');
    chips('体型', BODY_TYPES, 'bodyType');
    const hs = document.createElement('div');
    hs.className = 'opt';
    hs.innerHTML = '<span>髪型</span>';
    for (const h of HAIR_STYLES) {
      const b = document.createElement('button');
      b.className = 'chip' + (c.hairStyle === h.key ? ' sel' : '');
      b.textContent = h.label;
      b.onclick = () => { c = { ...c, hairStyle: h.key }; rebuild(); render(); };
      hs.appendChild(b);
    }
    opts.appendChild(hs);
    swRow('髪の色', PALETTE.hair, 'hairColor');
    swRow('目の色', PALETTE.eye, 'eyeColor');
    chips('服の形', TOP_STYLES, 'topStyle');
    swRow('服の色', PALETTE.top, 'top');
    const nc = normalizeCharacter(c);
    if (nc.topStyle !== 'dress' && nc.topStyle !== 'kimono') chips('下の形', BOTTOM_STYLES, 'bottomStyle');
    swRow(nc.topStyle === 'kimono' ? '帯の色' : '下の色', PALETTE.bottom, 'bottom');
    swRow('靴', PALETTE.shoes, 'shoes');
    chips('かざり', ACCESSORIES, 'accessory');
  };
  render();

  return new Promise((resolve) => {
    const close = (v: CharacterDef | null) => {
      cancelAnimationFrame(pv.raf);
      pv.scene.remove(model.root);
      el.hidden = true;
      // ゲーム中は 画面の 力（GPU）を 2つ 使わないよう、プレビューを かたづける（101 章の メモリ対策）
      if (inGame) { pv.gl.dispose(); pv.gl.forceContextLoss(); preview = null; }
      resolve(v);
    };
    (el.querySelector('[data-act="random"]') as HTMLButtonElement).onclick = () => { c = randomCharacter(c); rebuild(); render(); };
    const cancel = el.querySelector('[data-act="cancel"]') as HTMLButtonElement;
    cancel.hidden = !canCancel;
    cancel.onclick = () => close(null);
    (el.querySelector('[data-act="save"]') as HTMLButtonElement).onclick = () => {
      c = { ...c, name: cleanName(name.value) };
      if (keepInList) {
        if (!saveCharacter(c)) { $('charmsg').textContent = `保存できるのは ${B.character.maxSaved} 体までです`; return; }
        setLastCharacter(c.id);
      }
      close(c);
    };
  });
}

/** 世界ごとのキャラ（14 の 4章 v0.8.3）：その世界に保存したキャラがあれば、それで遊ぶ。
 * なければ作る（前の版で作ったキャラがあれば、それを下書きにする）。キャラは世界の保存データに入り、ほかの世界では使わない */
export async function characterForWorld(saved: CharacterDef | undefined): Promise<CharacterDef | null> {
  if (saved) return saved;
  const legacy = loadCharacters();
  const last = lastCharacterId();
  const base = legacy.find((c) => c.id === last) ?? legacy[0] ?? null;
  // 新しい id にして、ほかの世界のキャラとは別物にする
  const draft = base ? { ...base, id: `c_${Date.now().toString(36)}` } : null;
  return editCharacter(draft, true, false);
}
