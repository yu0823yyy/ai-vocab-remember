import type { CreateCardInput, ReviewQuality, VocabCard } from '../types/vocab';
import { getMessages, type Locale } from './i18n';
import { sanitizeHttpUrl } from './url';

export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;
export const DEFAULT_INITIAL_REVIEW_DELAY_HOURS = 4;
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `card_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function roundEaseFactor(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createVocabCard(
  input: CreateCardInput,
  now: number = Date.now(),
  initialReviewDelayHours: number = DEFAULT_INITIAL_REVIEW_DELAY_HOURS,
): VocabCard {
  const delayHours = Math.max(0, initialReviewDelayHours);
  const context = input.context?.trim();
  const sourceUrl = sanitizeHttpUrl(input.sourceUrl);

  return {
    id: generateId(),
    term: input.term.trim(),
    explanation: input.explanation.trim(),
    ...(context ? { context } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    createdAt: now,
    repetition: 0,
    interval: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    nextReviewAt: now + delayHours * HOUR_MS,
  };
}

/**
 * SM-2 アルゴリズムに従ってカードの次回復習日時とパラメータを更新する。
 * - quality = 0（「もう一度」）: 連続正解回数をリセットし、現在セッション内で即再出題（interval = 0, nextReviewAt = now）
 * - quality = 3, 4, 5: 1回目=1日後、2回目=6日後、3回目以降=round(interval * easeFactor)日後
 */
export function calculateNextReview(
  card: VocabCard,
  quality: ReviewQuality,
  now: number = Date.now(),
): VocabCard {
  const diff = 5 - quality;
  const rawEaseFactor = card.easeFactor + (0.1 - diff * (0.08 + diff * 0.02));
  const nextEaseFactor = roundEaseFactor(Math.max(MIN_EASE_FACTOR, rawEaseFactor));

  if (quality < 3) {
    return {
      ...card,
      repetition: 0,
      interval: 0,
      easeFactor: nextEaseFactor,
      nextReviewAt: now,
    };
  }

  let nextInterval: number;
  if (card.repetition === 0) {
    nextInterval = 1;
  } else if (card.repetition === 1) {
    nextInterval = 6;
  } else {
    nextInterval = Math.max(1, Math.round(card.interval * nextEaseFactor));
  }

  return {
    ...card,
    repetition: card.repetition + 1,
    interval: nextInterval,
    easeFactor: nextEaseFactor,
    nextReviewAt: now + nextInterval * DAY_MS,
  };
}

export function isDueForReview(card: VocabCard, now: number = Date.now()): boolean {
  return card.nextReviewAt <= now;
}

export function getDueCards(cards: VocabCard[], now: number = Date.now()): VocabCard[] {
  return cards
    .filter((card) => isDueForReview(card, now))
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export function previewNextIntervalLabel(
  card: VocabCard,
  quality: ReviewQuality,
  locale: Locale = 'ja',
): string {
  const t = getMessages(locale);
  if (quality < 3) {
    return t.intervalRetry;
  }
  const next = calculateNextReview(card, quality, 0);
  return t.intervalDays(next.interval);
}
