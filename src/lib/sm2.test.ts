import { describe, expect, it } from 'vitest';
import {
  calculateNextReview,
  createVocabCard,
  DAY_MS,
  DEFAULT_EASE_FACTOR,
  DEFAULT_INITIAL_REVIEW_DELAY_HOURS,
  getDueCards,
  HOUR_MS,
  isDueForReview,
  MIN_EASE_FACTOR,
  previewNextIntervalLabel,
} from './sm2';

describe('SM-2 algorithm', () => {
  const baseTime = 1_700_000_000_000;

  it('新規カード作成時に正しい初期パラメータと数時間後のnextReviewAtを設定する', () => {
    const card = createVocabCard(
      {
        term: 'ベイズの定理',
        explanation: '事前確率と尤度から事後確率を求める定理',
        context: '機械学習の勉強中',
        sourceUrl: 'https://chatgpt.com/c/123',
      },
      baseTime,
    );

    expect(card.id).toBeTruthy();
    expect(card.term).toBe('ベイズの定理');
    expect(card.explanation).toBe('事前確率と尤度から事後確率を求める定理');
    expect(card.context).toBe('機械学習の勉強中');
    expect(card.sourceUrl).toBe('https://chatgpt.com/c/123');
    expect(card.createdAt).toBe(baseTime);
    expect(card.repetition).toBe(0);
    expect(card.interval).toBe(0);
    expect(card.easeFactor).toBe(DEFAULT_EASE_FACTOR);
    expect(card.nextReviewAt).toBe(baseTime + DEFAULT_INITIAL_REVIEW_DELAY_HOURS * HOUR_MS);
  });

  it('連続正解（普通: 4）で 1日 -> 6日 -> round(6 * EF)日 と間隔が伸びる', () => {
    const initial = createVocabCard({ term: 'SRS', explanation: '間隔反復学習' }, baseTime);

    const r1 = calculateNextReview(initial, 4, baseTime);
    expect(r1.repetition).toBe(1);
    expect(r1.interval).toBe(1);
    expect(r1.easeFactor).toBe(2.5);
    expect(r1.nextReviewAt).toBe(baseTime + 1 * DAY_MS);

    const t2 = r1.nextReviewAt;
    const r2 = calculateNextReview(r1, 4, t2);
    expect(r2.repetition).toBe(2);
    expect(r2.interval).toBe(6);
    expect(r2.easeFactor).toBe(2.5);
    expect(r2.nextReviewAt).toBe(t2 + 6 * DAY_MS);

    const t3 = r2.nextReviewAt;
    const r3 = calculateNextReview(r2, 4, t3);
    expect(r3.repetition).toBe(3);
    expect(r3.interval).toBe(15); // round(6 * 2.5) = 15
    expect(r3.easeFactor).toBe(2.5);
    expect(r3.nextReviewAt).toBe(t3 + 15 * DAY_MS);
  });

  it('「簡単 (5)」で easeFactor が増加し、「難しい (3)」で減少する', () => {
    const initial = createVocabCard({ term: 'Eigenvalue', explanation: '固有値' }, baseTime);

    const easy = calculateNextReview(initial, 5, baseTime);
    expect(easy.easeFactor).toBe(2.6);
    expect(easy.interval).toBe(1);

    const hard = calculateNextReview(initial, 3, baseTime);
    expect(hard.easeFactor).toBe(2.36);
    expect(hard.interval).toBe(1);
  });

  it('「もう一度 (0)」で repetition=0, interval=0, nextReviewAt=now（即時再出題）にリセットされる', () => {
    let card = createVocabCard({ term: 'Homomorphism', explanation: '準同型写像' }, baseTime);
    card = calculateNextReview(card, 4, baseTime);
    card = calculateNextReview(card, 4, baseTime + DAY_MS);
    expect(card.repetition).toBe(2);
    expect(card.interval).toBe(6);

    const retryTime = baseTime + 7 * DAY_MS;
    const failed = calculateNextReview(card, 0, retryTime);
    expect(failed.repetition).toBe(0);
    expect(failed.interval).toBe(0);
    expect(failed.nextReviewAt).toBe(retryTime);
    expect(failed.easeFactor).toBeLessThan(card.easeFactor);
    expect(failed.easeFactor).toBeGreaterThanOrEqual(MIN_EASE_FACTOR);
  });

  it('easeFactor は何度失敗しても最小値 1.3 を下回らない', () => {
    let card = createVocabCard({ term: '難解用語', explanation: '解説' }, baseTime);
    for (let i = 0; i < 10; i++) {
      card = calculateNextReview(card, 0, baseTime + i * 1000);
    }
    expect(card.easeFactor).toBe(MIN_EASE_FACTOR);
  });

  it('期限到来カードを nextReviewAt 昇順で取得できる', () => {
    const c1 = createVocabCard({ term: 'A', explanation: 'a' }, baseTime, 2);
    const c2 = createVocabCard({ term: 'B', explanation: 'b' }, baseTime, 1);
    const c3 = createVocabCard({ term: 'C', explanation: 'c' }, baseTime, 5);

    const checkTime = baseTime + 3 * HOUR_MS;
    expect(isDueForReview(c1, checkTime)).toBe(true);
    expect(isDueForReview(c2, checkTime)).toBe(true);
    expect(isDueForReview(c3, checkTime)).toBe(false);

    const due = getDueCards([c1, c2, c3], checkTime);
    expect(due.map((c) => c.term)).toEqual(['B', 'A']);
  });

  it('次回間隔プレビューラベルが正しく生成される', () => {
    const initial = createVocabCard({ term: 'Test', explanation: 'desc' }, baseTime);
    expect(previewNextIntervalLabel(initial, 0)).toBe('再出題');
    expect(previewNextIntervalLabel(initial, 4)).toBe('1日後');

    const after1 = calculateNextReview(initial, 4, baseTime);
    expect(previewNextIntervalLabel(after1, 4)).toBe('6日後');
  });
});
