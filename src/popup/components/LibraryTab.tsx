import { useMemo, useState } from 'react';
import { ClipboardPaste, ExternalLink, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Messages } from '../../lib/i18n';
import { classifySelection } from '../../lib/sites';
import { isDueForReview } from '../../lib/sm2';
import { sanitizeHttpUrl } from '../../lib/url';
import type { CreateCardInput, VocabCard } from '../../types/vocab';
import { CardFormFields, type CardFormValues } from './CardFormFields';
import { MathText } from './MathText';

interface LibraryTabProps {
  cards: VocabCard[];
  t: Messages;
  isFullMode?: boolean;
  onAddCard: (input: CreateCardInput) => Promise<void>;
  onUpdateCard: (updated: VocabCard) => Promise<void>;
  onDeleteCard: (id: string) => Promise<void>;
}

const EMPTY_FORM: CardFormValues = {
  term: '',
  explanation: '',
  context: '',
  sourceUrl: '',
};

function formatScheduleBadge(card: VocabCard, t: Messages): { text: string; isDue: boolean } {
  const now = Date.now();
  if (isDueForReview(card, now)) {
    return { text: t.dueBadge, isDue: true };
  }
  const diffMs = card.nextReviewAt - now;
  const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (diffHours < 24) {
    return { text: t.hoursLater(diffHours), isDue: false };
  }
  const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return { text: t.daysLater(diffDays), isDue: false };
}

export function LibraryTab({
  cards,
  t,
  isFullMode = false,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
}: LibraryTabProps) {
  const [query, setQuery] = useState('');
  const [editingCard, setEditingCard] = useState<VocabCard | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState<CardFormValues>(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.term.toLowerCase().includes(q) ||
        c.explanation.toLowerCase().includes(q) ||
        (c.context?.toLowerCase().includes(q) ?? false),
    );
  }, [cards, query]);

  const openAddForm = () => {
    setEditingCard(null);
    setForm(EMPTY_FORM);
    setError('');
    setIsAdding(true);
  };

  const openEditForm = (card: VocabCard) => {
    setIsAdding(false);
    setEditingCard(card);
    setForm({
      term: card.term,
      explanation: card.explanation,
      context: card.context ?? '',
      sourceUrl: card.sourceUrl ?? '',
    });
    setError('');
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditingCard(null);
    setForm(EMPTY_FORM);
    setError('');
  };

  const handleSwap = () => {
    setForm((prev) => ({
      ...prev,
      term: prev.explanation,
      explanation: prev.term,
    }));
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setError(t.errClipboardEmpty);
        return;
      }
      const classified = classifySelection(text);
      setForm((prev) => ({
        ...prev,
        term: classified.term || prev.term,
        explanation: classified.explanation || prev.explanation,
      }));
      setError('');
    } catch {
      setError(t.errClipboardFailed);
    }
  };

  const submitForm = async () => {
    const term = form.term.trim();
    const explanation = form.explanation.trim();
    if (!term) {
      setError(t.errTermRequired);
      return;
    }
    if (!explanation) {
      setError(t.errExplanationRequired);
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (editingCard) {
        await onUpdateCard({
          ...editingCard,
          term,
          explanation,
          context: form.context.trim() || undefined,
          sourceUrl: sanitizeHttpUrl(form.sourceUrl),
        });
      } else {
        await onAddCard({
          term,
          explanation,
          context: form.context.trim() || undefined,
          sourceUrl: sanitizeHttpUrl(form.sourceUrl),
        });
      }
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errSaveFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.nativeEvent.isComposing) return;
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void submitForm();
    }
  };

  const handleDelete = async (card: VocabCard) => {
    if (!window.confirm(t.confirmDelete(card.term))) return;
    await onDeleteCard(card.id);
  };

  if (isAdding || editingCard) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitForm();
        }}
        onKeyDown={handleFormKeyDown}
        className="p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">
            {editingCard ? t.editCardTitle : t.addCardTitle}
          </h2>
          <div className="flex items-center gap-1.5">
            {!editingCard && (
              <button
                type="button"
                onClick={() => void handlePasteClipboard()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ClipboardPaste className="w-3 h-3 text-indigo-600" />
                {t.pasteClipboardBtn}
              </button>
            )}
            <button
              type="button"
              onClick={closeForm}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label={t.closeLabel}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <CardFormFields
          values={form}
          onChange={setForm}
          onSwap={handleSwap}
          t={t}
          error={error}
          explanationRows={isFullMode ? 10 : 5}
          isFullMode={isFullMode}
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-slate-400">{t.shortcutSaveHint}</span>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? t.saving : t.save}
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-200 bg-white flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.addBtn}
        </button>
      </div>

      <div
        className={`flex-1 p-3 space-y-2.5 ${
          isFullMode ? '' : 'overflow-y-auto max-h-[430px]'
        }`}
      >
        {filteredCards.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-500">
            {cards.length === 0 ? t.noCardsYet : t.noSearchMatch}
          </div>
        ) : (
          filteredCards.map((card) => {
            const schedule = formatScheduleBadge(card, t);
            const safeUrl = sanitizeHttpUrl(card.sourceUrl);
            return (
              <div
                key={card.id}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900 break-words">
                        <MathText text={card.term} />
                      </h3>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                          schedule.isDue
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {schedule.text}
                      </span>
                    </div>
                    <MathText
                      text={card.explanation}
                      className="mt-1 text-xs text-slate-600 line-clamp-2 whitespace-pre-wrap break-words"
                    />
                    {card.context && (
                      <p className="mt-1 text-[11px] text-slate-400 truncate">
                        {t.memoPrefix}
                        {card.context}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t.openSourceTitle}
                        className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditForm(card)}
                      title={t.editTitle}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(card)}
                      title={t.deleteTitle}
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
