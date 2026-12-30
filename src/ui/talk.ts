// 住む人との 会話の まど（105 章：富士山の 神主さん・山小屋の人・郵便局）
let open = false;
/** 会話の まどが 開いているか（開いている 間は ゲームを 止める） */
export const talkOpen = () => open;

export interface TalkButton { label: string; act: () => void; keep?: boolean }

/** 会話を 出す。ボタンを 押すと act を 実行して とじる（keep なら 開いた まま） */
export function showTalk(title: string, lines: string[], buttons: TalkButton[], closeLabel: string) {
  let el = document.getElementById('talk');
  if (!el) { el = document.createElement('div'); el.id = 'talk'; document.body.appendChild(el); }
  el.innerHTML = '';
  const box = document.createElement('div'); box.className = 'talkbox';
  const h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
  for (const l of lines) { const p = document.createElement('p'); p.textContent = l; box.appendChild(p); }
  const row = document.createElement('div'); row.className = 'talkbtns';
  const close = () => { el!.hidden = true; open = false; };
  for (const b of [...buttons, { label: closeLabel, act: () => {} }]) {
    const btn = document.createElement('button'); btn.className = 'btn small'; btn.textContent = b.label;
    btn.onclick = (e) => { e.stopPropagation(); if (!(b as TalkButton).keep) close(); b.act(); };
    row.appendChild(btn);
  }
  box.appendChild(row); el.appendChild(box);
  el.onpointerdown = (e) => e.stopPropagation();
  el.hidden = false; open = true;
}
