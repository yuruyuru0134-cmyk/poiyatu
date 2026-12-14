// 保存先（04 の 5章、08 の 5章）。同じ使い方で、置き場所を2つから選ぶ
// ・claude.ai の中で開いたとき：Claude のアカウントに保存（db 機能）。アプリを閉じても消えず、別の端末でも続きから遊べる
// ・Vercel などで開いたとき：ブラウザの中（IndexedDB）に保存
import { fromB64, gunzip, gzip, toB64, type PlayerSave, type WorldInfo } from './saveData';

export interface SaveStore {
  kind: 'cloud' | 'local';
  listWorlds(): Promise<WorldInfo[]>;
  loadWorld(worldId: string): Promise<{ player: PlayerSave | null; chunks: Map<string, Uint8Array> }>;
  /** chunks は前回から変わったチャンクだけ（"cx:cz" → ブロック） */
  saveWorld(world: WorldInfo, player: PlayerSave | null, chunks: Map<string, Uint8Array>): Promise<void>;
  deleteWorld(worldId: string): Promise<void>;
}

const byDate = (a: WorldInfo, b: WorldInfo) => b.lastPlayedAt.localeCompare(a.lastPlayedAt);

// ---------------- ブラウザの中（IndexedDB） ----------------
let dbp: Promise<IDBDatabase> | null = null;
function idb(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open('poiyatu', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('worlds')) d.createObjectStore('worlds', { keyPath: 'worldId' });
        if (!d.objectStoreNames.contains('chunks')) d.createObjectStore('chunks');
        if (!d.objectStoreNames.contains('players')) d.createObjectStore('players');
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => { dbp = null; reject(r.error); };
    });
  }
  return dbp;
}
function done(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
}
function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
const range = (worldId: string) => IDBKeyRange.bound(`${worldId}:`, `${worldId}:￿`);

const local: SaveStore = {
  kind: 'local',
  async listWorlds() {
    const d = await idb();
    return (await req(d.transaction('worlds').objectStore('worlds').getAll() as IDBRequest<WorldInfo[]>)).sort(byDate);
  },
  async loadWorld(worldId) {
    const d = await idb();
    const tx = d.transaction(['players', 'chunks']);
    // 3つの読み出しを「同時に」出してから待つ。1つ待ってから次を出すと、Safari では途中で読み出しが閉じて失敗することがある
    const pr = req(tx.objectStore('players').get(worldId));
    const kr = req(tx.objectStore('chunks').getAllKeys(range(worldId)));
    const vr = req(tx.objectStore('chunks').getAll(range(worldId)));
    const [player, keys, vals] = await Promise.all([pr, kr, vr]);
    const chunks = new Map<string, Uint8Array>();
    keys.forEach((k, i) => chunks.set(String(k).slice(worldId.length + 1), new Uint8Array(vals[i] as ArrayBuffer | Uint8Array)));
    return { player: (player as PlayerSave | undefined) ?? null, chunks };
  },
  async saveWorld(world, player, chunks) {
    const d = await idb();
    const tx = d.transaction(['worlds', 'players', 'chunks'], 'readwrite');
    tx.objectStore('worlds').put(world);
    if (player) tx.objectStore('players').put(player, world.worldId);
    const cs = tx.objectStore('chunks');
    for (const [k, v] of chunks) cs.put(v, `${world.worldId}:${k}`);
    await done(tx);
  },
  async deleteWorld(worldId) {
    const d = await idb();
    const tx = d.transaction(['worlds', 'players', 'chunks'], 'readwrite');
    tx.objectStore('worlds').delete(worldId);
    tx.objectStore('players').delete(worldId);
    tx.objectStore('chunks').delete(range(worldId));
    await done(tx);
  },
};

// ---------------- Claude のアカウント（db 機能） ----------------
// 置き方：data/users/<自分のid>/<worldId>（ワールド情報＋プレイヤー）
//         data/users/<自分のid>/<worldId>/chunks/<cx:cz>（変えたチャンク。gzip で縮めて base64 の文字にする）
// data/users/<id>/ の下は本人だけが読み書きできる（ほかの人には見えない）
type Snap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined };
type Doc = { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void>; collection(p: string): Col };
type Col = { get(): Promise<{ docs: Snap[] }>; doc(id: string): Doc };
type DB = { collection(p: string): Col };

function cloud(db: DB, uid: string): SaveStore {
  const worlds = () => db.collection(`data/users/${uid}`);
  const chunksOf = (worldId: string) => worlds().doc(worldId).collection('chunks');
  return {
    kind: 'cloud',
    async listWorlds() {
      const s = await worlds().get();
      return s.docs.filter((d) => d.exists && (d.data() as { world?: WorldInfo }).world).map((d) => (d.data() as { world: WorldInfo }).world).sort(byDate);
    },
    async loadWorld(worldId) {
      const [w, cs] = await Promise.all([worlds().doc(worldId).get(), chunksOf(worldId).get()]);
      const player = (w.exists ? ((w.data() as { player?: PlayerSave }).player ?? null) : null);
      const chunks = new Map<string, Uint8Array>();
      for (const d of cs.docs) {
        const b = (d.data() as { b?: string } | undefined)?.b;
        if (d.exists && b) chunks.set(d.id, await gunzip(fromB64(b)));
      }
      return { player, chunks };
    },
    async saveWorld(world, player, chunks) {
      // 先にチャンク、最後にワールド情報（途中で止まっても、一覧に出るのは書き終えた世界だけ）
      for (const [k, v] of chunks) await chunksOf(world.worldId).doc(k).set({ b: toB64(await gzip(v)) });
      await worlds().doc(world.worldId).set({ world: JSON.parse(JSON.stringify(world)), player: player ? JSON.parse(JSON.stringify(player)) : null });
    },
    async deleteWorld(worldId) {
      await worlds().doc(worldId).delete();
      const cs = await chunksOf(worldId).get();
      for (const d of cs.docs) await chunksOf(worldId).doc(d.id).delete();
    },
  };
}

/** 前の版でブラウザの中に保存した世界を、Claude のアカウントへ1回だけ移す（移したらブラウザ側は消す） */
async function moveLocalToCloud(c: SaveStore) {
  try {
    const olds = await local.listWorlds();
    if (!olds.length) return;
    const have = new Set((await c.listWorlds()).map((w) => w.worldId));
    for (const w of olds) {
      if (!have.has(w.worldId)) {
        const { player, chunks } = await local.loadWorld(w.worldId);
        await c.saveWorld(w, player, chunks);
      }
      await local.deleteWorld(w.worldId);
    }
  } catch (e) {
    console.warn('ブラウザの中の古い保存を移せませんでした', e);
  }
}

type ClaudeRuntime = { use(name: string): Promise<unknown> };
let chosen: Promise<SaveStore> | null = null;

/** 保存先を決める。claude.ai の中なら Claude のアカウント、それ以外（または使えない）ならブラウザの中 */
export function store(): Promise<SaveStore> {
  if (!chosen) {
    chosen = (async () => {
      const rt = (window as unknown as { claude?: ClaudeRuntime }).claude;
      if (!rt?.use) return local;
      const timeout = new Promise<null>((r) => setTimeout(() => r(null), 10000));
      try {
        const [db, user] = (await Promise.race([Promise.all([rt.use('db'), rt.use('user')]), timeout.then(() => [null, null])])) as [DB | null, { id(): Promise<string | null> } | null];
        const uid = db && user ? await user.id() : null;
        if (db && uid) {
          const c = cloud(db, uid);
          await moveLocalToCloud(c);
          return c;
        }
      } catch (e) {
        console.warn('db を使えないので、ブラウザの中に保存します', e);
      }
      return local;
    })();
  }
  return chosen;
}

/** データを勝手に消さないよう、ブラウザに頼む（R-34） */
export function askPersist() {
  try { void navigator.storage?.persist?.(); } catch { /* 無視 */ }
}

export const listWorlds = async () => (await store()).listWorlds();
export const loadWorld = async (id: string) => (await store()).loadWorld(id);
export const saveWorld = async (w: WorldInfo, p: PlayerSave | null, c: Map<string, Uint8Array>) => (await store()).saveWorld(w, p, c);
export const deleteWorld = async (id: string) => (await store()).deleteWorld(id);
export { cloud as _cloudStoreForTest };
