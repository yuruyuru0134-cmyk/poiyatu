// 道具のアイコン（16×16 ドットをプログラムで描く。すべてオリジナル）
const HANDLE = '#7a5633';
const IRON = '#d6d6dc';
const IRON_D = '#8f8f99';

type Draw = (px: (x: number, y: number, c: string) => void) => void;

const ICONS: Record<string, Draw> = {
  iron_pickaxe: (px) => {
    for (let i = 0; i < 9; i++) px(4 + i, 11 - i, HANDLE);
    for (let i = 0; i < 11; i++) px(3 + i, 2 + Math.round(Math.abs(i - 5) * 0.5), i % 3 ? IRON : IRON_D);
    for (let i = 0; i < 11; i++) px(3 + i, 3 + Math.round(Math.abs(i - 5) * 0.5), IRON_D);
  },
  iron_hammer: (px) => {
    for (let i = 0; i < 10; i++) px(7, 5 + i, HANDLE), px(8, 5 + i, HANDLE);
    for (let x = 3; x <= 12; x++) for (let y = 1; y <= 5; y++) px(x, y, (x + y) % 4 ? IRON : IRON_D);
  },
  igniter: (px) => {
    for (let x = 3; x <= 9; x++) for (let y = 7; y <= 13; y++) px(x, y, (x + y) % 3 ? '#6d6e73' : '#55565b');
    for (let x = 10; x <= 13; x++) px(x, 10, IRON_D), px(x, 11, IRON);
    px(11, 5, '#ffd34d'); px(12, 4, '#ff9a2e'); px(13, 6, '#ffd34d'); px(10, 3, '#fff1a8');
  },
  iron_shovel: (px) => {
    for (let i = 0; i < 9; i++) px(4 + i, 12 - i, HANDLE);
    for (let x = 10; x <= 13; x++) for (let y = 1; y <= 4; y++) px(x, y, IRON);
  },
  iron_axe: (px) => {
    for (let i = 0; i < 10; i++) px(4 + i, 13 - i, HANDLE);
    for (let x = 8; x <= 12; x++) for (let y = 1; y <= 6; y++) if (x - 8 + y > 2) px(x, y, (x + y) % 3 ? IRON : IRON_D);
  },
};

export function toolIconURL(key: string, size = 48): string | null {
  return toolIconCanvas(key, size)?.toDataURL() ?? null;
}

/** 道具のアイコンを canvas で返す（手に持つ物の表示にも使う） */
export function toolIconCanvas(key: string, size = 48): HTMLCanvasElement | null {
  const d = ICONS[key];
  if (!d) return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const s = size / 16;
  d((x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x * s, y * s, s, s); });
  return cv;
}
