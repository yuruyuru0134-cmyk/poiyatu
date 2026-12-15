// 時間（昼と夜）の計算（17 の 1章）。1日＝24000ティック＝20分。0＝朝6:00
import { B } from '../core/balance';

const T = B.time;

/** その日の中の時刻（0〜23999） */
export function timeOfDay(t: number): number {
  return ((t % T.dayTicks) + T.dayTicks) % T.dayTicks;
}

/** 何日目か（1から） */
export function dayNumber(t: number): number {
  return Math.floor(t / T.dayTicks) + 1;
}

/** 時計の表示（0＝6:00、1000ティック＝1時間） */
export function clockText(t: number): string {
  const tod = timeOfDay(t);
  const h = (Math.floor(tod / 1000) + 6) % 24;
  const m = Math.floor(((tod % 1000) / 1000) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 夜か（敵が多く出る時間。13000〜23000） */
export function isNight(t: number): boolean {
  const tod = timeOfDay(t);
  return tod >= T.nightStart && tod < T.nightEnd;
}

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** 明るさ（昼 1、夜 nightBrightness）。夕方と明け方はなめらかに変わる */
export function daylight(t: number): number {
  const tod = timeOfDay(t);
  const n = T.nightBrightness;
  if (tod < T.duskStart) return 1;
  if (tod < T.nightStart + 500) return 1 - (1 - n) * smooth(T.duskStart, T.nightStart + 500, tod);
  if (tod < T.nightEnd) return n;
  return n + (1 - n) * smooth(T.nightEnd, T.dayTicks, tod);
}

/** 太陽の角度（0＝東の地平線、π/2＝真上、π＝西の地平線） */
export function sunAngle(t: number): number {
  return (timeOfDay(t) / T.dayTicks) * Math.PI * 2;
}

/** 夕焼け・朝焼けの強さ（0〜1） */
export function twilight(t: number): number {
  const tod = timeOfDay(t);
  const d1 = Math.abs(tod - (T.duskStart + 600)) / 1100;
  const d2 = Math.abs(tod - (T.nightEnd + 600)) / 1100;
  return Math.max(0, 1 - Math.min(d1, d2));
}
