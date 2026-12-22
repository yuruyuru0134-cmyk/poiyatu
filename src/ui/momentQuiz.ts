// 始めた時・続きから・復活した時に出すクイズ（48 章）
import { B } from '../core/balance';
import { t } from '../core/i18n';
import { learnLevel, pickMomentQuiz, type QuizItem } from '../gameplay/learn';
import type { Game } from '../game';
import type { Hud } from './hud';

export type QuizMoment = 'start' | 'resume' | 'respawn';

export class MomentQuiz {
  private el = document.getElementById('mquiz')!;
  private body = document.getElementById('mq-body')!;
  private wasPaused = false;

  constructor(private hud: Hud, private game: Game) {}

  get isOpen() { return !this.el.hidden; }

  /** 出す。問題が無ければ何もしない */
  show(moment: QuizMoment) {
    const g = this.game;
    const r = pickMomentQuiz(learnLevel(), g.quizSolved, Math.random, B.learn.momentUpChance);
    if (!r.quiz) return;
    document.getElementById('mq-title')!.textContent = t('mq.title.' + moment);
    const lvEl = document.getElementById('mq-lv')!;
    const lvName = t('learn.' + r.level);
    lvEl.textContent = r.up ? t('mq.up', { lv: lvName }) : t('mq.lv', { lv: lvName });
    lvEl.classList.toggle('up', r.up);
    this.wasPaused = g.paused;
    g.paused = true; // 答えている間はゲームを止める
    g.input.releaseAll();
    g.cancelHold();
    this.el.hidden = false;
    this.render(r.quiz, null);
  }

  private close() {
    this.el.hidden = true;
    this.game.paused = this.wasPaused;
  }

  private render(q: QuizItem, picked: number | null) {
    const b = this.body;
    b.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'qtext';
    p.textContent = q.q;
    b.appendChild(p);
    q.choices.forEach((c, i) => {
      const btn = document.createElement('button');
      btn.className = 'btn small qchoice' + (picked !== null && i === q.answer ? ' right' : picked === i ? ' wrong' : '');
      btn.textContent = c;
      btn.disabled = picked !== null;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const first = !this.game.quizSolved.has(q.id);
        const ok = this.game.answerQuiz(q.id, i);
        this.render(q, i);
        if (ok) this.hud.toast(first ? t('quiz.reward', { c: B.learn.quizCoin, x: B.learn.quizXp }) : t('quiz.repeat', { x: B.learn.quizRepeatXp }), 2200);
      });
      b.appendChild(btn);
    });
    const row = document.createElement('div');
    row.className = 'mq-row';
    if (picked !== null) {
      const r = document.createElement('p');
      r.className = 'qresult';
      r.textContent = `${picked === q.answer ? t('quiz.ok') : t('quiz.ng')}　${q.explain}`;
      b.appendChild(r);
    }
    const go = document.createElement('button');
    go.className = 'btn small';
    go.textContent = picked !== null ? t('mq.close') : t('mq.skip');
    go.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    row.appendChild(go);
    b.appendChild(row);
  }
}
