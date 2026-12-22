// 始めた時・続きから・復活した時に出すクイズ（48 章）
import { B } from '../core/balance';
import { t } from '../core/i18n';
import { learnLevel, pickMomentQuiz, pickPrize, quizVariant, type QuizItem } from '../gameplay/learn';
import { item } from '../core/registry';
import type { Game } from '../game';
import type { Hud } from './hud';

export type QuizMoment = 'start' | 'resume' | 'respawn';

export class MomentQuiz {
  private el = document.getElementById('mquiz')!;
  private body = document.getElementById('mq-body')!;
  private wasPaused = false;
  private up = false;
  private prizeText = '';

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
    this.up = r.up;
    this.prizeText = '';
    this.tries = 0;
    this.cur = null;
    this.render(r.quiz, null);
  }

  private close() {
    this.el.hidden = true;
    this.game.paused = this.wasPaused;
  }

  /** 正解するまで続ける（49 章）。まちがえたら、同じ問題を言いかえて、答えの並びも変えて出し直す */
  private tries = 0;
  private cur: { q: string; choices: string[]; answer: number; order: number[] } | null = null;

  private render(q: QuizItem, picked: number | null) {
    if (picked === null || !this.cur) this.cur = quizVariant(q, this.tries, Math.random);
    const v = this.cur;
    const b = this.body;
    b.innerHTML = '';
    if (this.tries > 0 && picked === null) {
      const again = document.createElement('p');
      again.className = 'mq-again';
      again.textContent = t('mq.again', { n: this.tries + 1 });
      b.appendChild(again);
    }
    const p = document.createElement('p');
    p.className = 'qtext';
    p.textContent = v.q;
    b.appendChild(p);
    const solved = picked !== null && picked === v.answer;
    v.choices.forEach((c, i) => {
      const btn = document.createElement('button');
      btn.className = 'btn small qchoice' + (solved && i === v.answer ? ' right' : picked === i && !solved ? ' wrong' : '');
      btn.textContent = c;
      btn.disabled = picked !== null;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (i !== v.answer) {
          // まちがい：答えは見せずに、少し待って言いかえた問題を出す
          this.render(q, i);
          window.setTimeout(() => { if (this.isOpen) { this.tries++; this.render(q, null); } }, B.learn.momentRetryMs);
          return;
        }
        const first = !this.game.quizSolved.has(q.id);
        this.game.answerQuiz(q.id, q.answer);
        // お得なごほうび（48 の 5章）：むずかしい問題ほど良い物
        const P = B.learn.momentPrize;
        const prize = pickPrize(this.up ? P.up : P.normal, Math.random);
        let extra = '';
        if (prize) {
          const left = this.game.give(prize.item, prize.count);
          if (left > 0) this.game.dropNearPlayer(prize.item, left);
          extra = t('mq.prize', { name: item(prize.item)?.name ?? prize.item, n: prize.count });
        }
        this.prizeText = extra;
        this.render(q, i);
        this.hud.toast((first ? t('quiz.reward', { c: B.learn.quizCoin, x: B.learn.quizXp }) : t('quiz.repeat', { x: B.learn.quizRepeatXp })) + (extra ? '　' + extra : ''), 2800);
      });
      b.appendChild(btn);
    });
    if (picked !== null && !solved) {
      const r = document.createElement('p');
      r.className = 'qresult';
      r.textContent = t('mq.wrong');
      b.appendChild(r);
      return;
    }
    if (solved) {
      const r = document.createElement('p');
      r.className = 'qresult';
      r.textContent = `${t('quiz.ok')}　${q.explain}`;
      b.appendChild(r);
      if (this.prizeText) {
        const pz = document.createElement('p');
        pz.className = 'mq-prize';
        pz.textContent = '🎁 ' + this.prizeText;
        b.appendChild(pz);
      }
      const row = document.createElement('div');
      row.className = 'mq-row';
      const go = document.createElement('button');
      go.className = 'btn small';
      go.textContent = t('mq.close');
      go.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
      row.appendChild(go);
      b.appendChild(row);
    }
  }
}

