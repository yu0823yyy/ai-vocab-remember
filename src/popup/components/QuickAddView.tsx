import { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Sparkles } from 'lucide-react';
import type { Messages } from '../../lib/i18n';
import { classifySelection } from '../../lib/sites';
import { consumePendingQuickAdd } from '../../lib/storage';
import type { CreateCardInput } from '../../types/vocab';
import { CardFormFields, type CardFormValues } from './CardFormFields';

interface QuickAddViewProps {
  t: Messages;
  onAddCard: (input: CreateCardInput) => Promise<void>;
}

const EMPTY_FORM: CardFormValues = {
  term: '',
  explanation: '',
  context: '',
  sourceUrl: '',
};

export function QuickAddView({ t, onAddCard }: QuickAddViewProps) {
  const [form, setForm] = useState<CardFormValues>(EMPTY_FORM);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const termRef = useRef<HTMLInputElement | null>(null);
  const explanationRef = useRef<HTMLTextAreaElement | null>(null);

  const loadFromClipboard = useCallback(
    async (silent = false) => {
      try {
        const text = await navigator.clipboard.readText();
        if (!text.trim()) {
          if (!silent) setClipboardNotice(t.errClipboardEmpty);
          termRef.current?.focus();
          return;
        }
        const classified = classifySelection(text);
        setForm((prev) => ({
          ...prev,
          term: classified.term,
          explanation: classified.explanation,
        }));
        setClipboardNotice(t.noticeClipboardLoaded);
        if (!classified.term) {
          termRef.current?.focus();
        } else {
          explanationRef.current?.focus();
        }
      } catch {
        if (!silent) {
          setClipboardNotice(t.noticeClipboardDenied);
        }
        termRef.current?.focus();
      }
    },
    [t],
  );

  useEffect(() => {
    void (async () => {
      const pending = await consumePendingQuickAdd();
      if (pending && (pending.selectedText || pending.sourceUrl)) {
        const classified = classifySelection(pending.selectedText);
        setForm({
          term: classified.term,
          explanation: classified.explanation,
          context: '',
          sourceUrl: pending.sourceUrl ?? '',
        });
        setClipboardNotice(t.noticeSelectionLoaded);
        if (!classified.term) {
          termRef.current?.focus();
        } else {
          explanationRef.current?.focus();
        }
        return;
      }
      await loadFromClipboard(true);
    })();
  }, [loadFromClipboard, t]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      const trimmedTerm = form.term.trim();
      const trimmedExplanation = form.explanation.trim();

      if (!trimmedTerm) {
        setError(t.errTermRequired);
        termRef.current?.focus();
        return;
      }
      if (!trimmedExplanation) {
        setError(t.errExplanationRequired);
        explanationRef.current?.focus();
        return;
      }

      setSaving(true);
      setError('');
      try {
        await onAddCard({
          term: trimmedTerm,
          explanation: trimmedExplanation,
          context: form.context.trim() || undefined,
          sourceUrl: form.sourceUrl.trim() || undefined,
        });
        window.close();
      } catch (err) {
        setError(err instanceof Error ? err.message : t.errSaveFailed);
        setSaving(false);
      }
    },
    [form, onAddCard, t],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // 日本語IME変換中の Esc / Enter でウィンドウを誤って閉じない
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        window.close();
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        void handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit]);

  const handleSwap = () => {
    setForm((prev) => ({
      ...prev,
      term: prev.explanation,
      explanation: prev.term,
    }));
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-tight">{t.quickAddTitle}</h1>
            <p className="text-[10px] text-slate-500">{t.quickAddSubtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadFromClipboard(false)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ClipboardPaste className="w-3.5 h-3.5 text-indigo-600" />
          {t.reloadClipboardBtn}
        </button>
      </header>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex-1 flex flex-col p-4 gap-3">
        {clipboardNotice && (
          <div className="rounded-lg bg-indigo-50 border border-indigo-100 px-3 py-1.5 text-[11px] font-medium text-indigo-700">
            {clipboardNotice}
          </div>
        )}

        <CardFormFields
          values={form}
          onChange={setForm}
          onSwap={handleSwap}
          t={t}
          error={error}
          explanationRows={6}
          termRef={termRef}
          explanationRef={explanationRef}
        />

        <div className="mt-auto pt-2 flex items-center justify-between border-t border-slate-200">
          <span className="text-[11px] text-slate-500">{t.shortcutQuickHint}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.close()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t.close}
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
    </div>
  );
}
