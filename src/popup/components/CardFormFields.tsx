import type { RefObject } from 'react';
import { ArrowUpDown } from 'lucide-react';
import type { Messages } from '../../lib/i18n';
import { hasMathSyntax } from '../../lib/math';
import { MathText } from './MathText';

export interface CardFormValues {
  term: string;
  explanation: string;
  context: string;
  sourceUrl: string;
}

interface CardFormFieldsProps {
  values: CardFormValues;
  onChange: (next: CardFormValues) => void;
  onSwap: () => void;
  t: Messages;
  error?: string;
  explanationRows?: number;
  isFullMode?: boolean;
  termRef?: RefObject<HTMLInputElement | null>;
  explanationRef?: RefObject<HTMLTextAreaElement | null>;
}

export function CardFormFields({
  values,
  onChange,
  onSwap,
  t,
  error,
  explanationRows = 5,
  isFullMode = false,
  termRef,
  explanationRef,
}: CardFormFieldsProps) {
  return (
    <>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">
            {t.termLabel} <span className="text-rose-500">*</span>
          </label>
          <button
            type="button"
            onClick={onSwap}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded cursor-pointer"
          >
            <ArrowUpDown className="w-3 h-3" />
            {t.swapBtn}
          </button>
        </div>
        <input
          ref={termRef}
          type="text"
          value={values.term}
          onChange={(e) => onChange({ ...values, term: e.target.value })}
          placeholder={t.termPlaceholder}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700">
          {t.explanationLabel} <span className="text-rose-500">*</span>
        </label>
        <textarea
          ref={explanationRef}
          rows={explanationRows}
          value={values.explanation}
          onChange={(e) => onChange({ ...values, explanation: e.target.value })}
          placeholder={t.explanationPlaceholder}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        {hasMathSyntax(values.explanation) && (
          <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 px-3 py-2">
            <div className="text-[10px] font-semibold text-indigo-600 mb-1">{t.mathPreview}</div>
            <MathText
              text={values.explanation}
              className={`text-slate-800 whitespace-pre-wrap break-words leading-relaxed ${
                isFullMode ? 'text-sm' : 'text-xs max-h-32 overflow-y-auto'
              }`}
            />
          </div>
        )}
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700">{t.contextLabel}</label>
        <input
          type="text"
          value={values.context}
          onChange={(e) => onChange({ ...values, context: e.target.value })}
          placeholder={t.contextPlaceholder}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700">{t.sourceUrlOptionalLabel}</label>
        <input
          type="url"
          value={values.sourceUrl}
          onChange={(e) => onChange({ ...values, sourceUrl: e.target.value })}
          placeholder={t.urlPlaceholder}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}
    </>
  );
}
