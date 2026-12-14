// IndexedDB（ブラウザの中のデータベース）への保存（04 の 5章、08 の 5章）
// 入れ物：worlds（ワールド情報）／chunks（変えたチャンクだけ）／players（プレイヤー）
import type { PlayerSave, WorldInfo } from './saveData';

const DB_NAME = 'poiyatu';
let dbp: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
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

/** データを勝手に消さないよう、ブラウザに頼む（R-34） */
export function askPersist() {
  try { void navigator.storage?.persist?.(); } catch { /* 無視 */ }
}

export async function listWorlds(): Promise<WorldInfo[]> {
  const d = await db();
  const all = await req(d.transaction('worlds').objectStore('worlds').getAll() as IDBRequest<WorldInfo[]>);
  return all.sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt));
}

export async function loadWorld(worldId: string): Promise<{ player: PlayerSave | null; chunks: Map<string, Uint8Array> }> {
  const d = await db();
  const tx = d.transaction(['players', 'chunks']);
  const player = ((await req(tx.objectStore('players').get(worldId))) as PlayerSave | undefined) ?? null;
  const cs = tx.objectStore('chunks');
  const [keys, vals] = await Promise.all([req(cs.getAllKeys(range(worldId))), req(cs.getAll(range(worldId)))]);
  const chunks = new Map<string, Uint8Array>();
  keys.forEach((k, i) => chunks.set(String(k).slice(worldId.length + 1), new Uint8Array(vals[i] as ArrayBuffer | Uint8Array)));
  return { player, chunks };
}

/** 保存する。chunks は前回から変わったチャンクだけ（"cx:cz" → ブロック） */
export async function saveWorld(world: WorldInfo, player: PlayerSave | null, chunks: Map<string, Uint8Array>): Promise<void> {
  const d = await db();
  const tx = d.transaction(['worlds', 'players', 'chunks'], 'readwrite');
  tx.objectStore('worlds').put(world);
  if (player) tx.objectStore('players').put(player, world.worldId);
  const cs = tx.objectStore('chunks');
  for (const [k, v] of chunks) cs.put(v, `${world.worldId}:${k}`);
  await done(tx);
}

export async function deleteWorld(worldId: string): Promise<void> {
  const d = await db();
  const tx = d.transaction(['worlds', 'players', 'chunks'], 'readwrite');
  tx.objectStore('worlds').delete(worldId);
  tx.objectStore('players').delete(worldId);
  tx.objectStore('chunks').delete(range(worldId));
  await done(tx);
}
