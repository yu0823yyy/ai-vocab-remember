import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, Eye, RotateCcw } from 'lucide-react';
import type { Locale, Messages } from '../../lib/i18n';
import { calculateNextReview, getDueCards, previewNextIntervalLabel } from '../../lib/sm2';
import { sanitizeHttpUrl } from '../../lib/url';
import type { ReviewQuality, VocabCard } from '../../types/vocab';
import { MathText } from './MathText';

interface ReviewTabProps {
  cards: VocabCard[];
  locale: Locale;
  t: Messages;
  isFullMode?: boolean;
  onUpdateCard: (updated: VocabCard) => Promise<void>;
  onGoToLibrary: () => void;
}

function formatRelativeFuture(timestamp: number, t: Messages): string {
  const diffMs = timestamp - Date.now();
  if (diffMs <= 0) return t.relSoon;
  const diffMin = Math.ceil(diffMs / (60 * 1000));
  if (diffMin < 60) return t.relMinutes(diffMin);
  const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (diffHours < 24) return t.relHours(diffHours);
  const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return t.relDays(diffDays);
}

export function ReviewTab({
  cards,
  locale,
  t,
  isFullMode = false,
  onUpdateCard,
  onGoToLibrary,
}: ReviewTabProps) {
  const [queue, setQueue] = useState<VocabCard[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const ratingOptions: Array<{
    quality: ReviewQuality;
    label: string;
    className: string;
  }> = [
    {
      quality: 0,
      label: t.ratingAgain,
      className: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
    },
    {
      quality: 3,
      label: t.ratingHard,
      className: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    },
    {
      quality: 4,
      label: t.ratingGood,
      className: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
    },
    {
      quality: 5,
      label: t.ratingEasy,
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    },
  ];

  useEffect(() => {
    setQueue((prev) => {
      const dueNow = getDueCards(cards, Date.now());
      if (prev.length === 0) {
        return dueNow;
      }
      const dueMap = new Map(dueNow.map((c) => [c.id, c]));
      const kept = prev.map((c) => dueMap.get(c.id)).filter((c): c is VocabCard => Boolean(c));
      const keptIds = new Set(kept.map((c) => c.id));
      const newlyDue = dueNow.filter((c) => !keptIds.has(c.id));
      return [...kept, ...newlyDue];
    });
  }, [cards]);

  const currentCard = queue[0];

  const handleRate = async (quality: ReviewQuality) => {
    if (!currentCard || submitting) return;
    setSubmitting(true);
    try {
      const now = Date.now();
      const updated = calculateNextReview(currentCard, quality, now);
      await onUpdateCard(updated);

      setShowAnswer(false);
      if (quality === 0) {
        setQueue((prev) => [...prev.slice(1), updated]);
      } else {
        setCompletedCount((c) => c + 1);
        setQueue((prev) => prev.slice(1));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
          <RotateCcw className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-800 mb-1">{t.emptyTitle}</h2>
        <p className="text-xs text-slate-500 leading-relaxed mb-4">{t.emptyDesc}</p>
        <button
          type="button"
          onClick={onGoToLibrary}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition cursor-pointer"
        >
          {t.goToLibraryBtn}
        </button>
      </div>
    );
  }

  if (!currentCard) {
    const nextUpcoming = [...cards].sort((a, b) => a.nextReviewAt - b.nextReviewAt)[0];
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-800 mb-1">{t.allDoneTitle}</h2>
        {completedCount > 0 && (
          <p className="text-xs font-medium text-emerald-600 mb-2">
            {t.sessionCompleted(completedCount)}
          </p>
        )}
        {nextUpcoming && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs mt-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{t.nextReviewScheduled(formatRelativeFuture(nextUpcoming.nextReviewAt, t))}</span>
          </div>
        )}
      </div>
    );
  }

  const safeUrl = sanitizeHttpUrl(currentCard.sourceUrl);

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{t.remainingCards(queue.length)}</span>
        <span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded-full">
          {t.cardStats(currentCard.repetition, currentCard.easeFactor.toFixed(2))}
        </span>
      </div>

      {/* Flashcard */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => !showAnswer && setShowAnswer(true)}
        onKeyDown={(e) => {
          if (!showAnswer && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setShowAnswer(true);
          }
        }}
        className={`rounded-xl border bg-white shadow-xs transition ${
          isFullMode ? 'p-8' : 'p-5'
        } ${
          !showAnswer
            ? 'border-indigo-200 hover:border-indigo-300 cursor-pointer'
            : 'border-slate-200'
        }`}
      >
        <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 mb-1">
          {t.termHeading}
        </div>
        <h2
          className={`font-bold text-slate-900 break-words leading-snug ${
            isFullMode ? 'text-2xl' : 'text-lg'
          }`}
        >
          <MathText text={currentCard.term} />
        </h2>

        {!showAnswer ? (
          <div className="mt-8 pt-4 border-t border-dashed border-slate-200 flex items-center justify-center gap-1.5 text-xs font-medium text-indigo-600">
            <Eye className="w-4 h-4" />
            <span>{t.clickToReveal}</span>
          </div>
        ) : (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                {t.explanationHeading}
              </div>
              <MathText
                text={currentCard.explanation}
                className={`text-slate-800 whitespace-pre-wrap break-words leading-relaxed ${
                  isFullMode ? 'text-base' : 'text-sm max-h-52 overflow-y-auto pr-1'
                }`}
              />
            </div>

            {currentCard.context && (
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
                <div className="text-[10px] font-semibold text-slate-400 mb-0.5">
                  {t.contextHeading}
                </div>
                <MathText
                  text={currentCard.context}
                  className="text-xs text-slate-600 whitespace-pre-wrap break-words"
                />
              </div>
            )}

            {safeUrl && (
              <div className="pt-1">
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline max-w-full truncate"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{currentCard.sourceUrl}</span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rating Buttons */}
      {showAnswer ? (
        <div className="grid grid-cols-4 gap-2 pt-1">
          {ratingOptions.map((opt) => (
            <button
              key={opt.quality}
              type="button"
              disabled={submitting}
              onClick={() => void handleRate(opt.quality)}
              className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-lg border text-center transition cursor-pointer disabled:opacity-50 ${opt.className}`}
            >
              <span className="text-xs font-bold">{opt.label}</span>
              <span className="text-[10px] opacity-80 mt-0.5">
                {previewNextIntervalLabel(currentCard, opt.quality, locale)}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowAnswer(true)}
          className="w-full py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition cursor-pointer"
        >
          {t.showAnswer}
        </button>
      )}
    </div>
  );
}
