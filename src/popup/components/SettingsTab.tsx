import { useEffect, useRef, useState } from 'react';
import { Download, Globe, Keyboard, Upload } from 'lucide-react';
import type { Messages } from '../../lib/i18n';
import { exportData, importData, ImportError } from '../../lib/storage';
import type {
  ExtensionSettings,
  FloatingButtonMode,
  ImportMode,
  LanguageSetting,
} from '../../types/vocab';

interface SettingsTabProps {
  settings: ExtensionSettings;
  cardCount: number;
  t: Messages;
  isFullMode?: boolean;
  onUpdateSettings: (partial: Partial<ExtensionSettings>) => Promise<void>;
  onDataImported: () => Promise<void>;
}

export function SettingsTab({
  settings,
  cardCount,
  t,
  isFullMode = false,
  onUpdateSettings,
  onDataImported,
}: SettingsTabProps) {
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [currentShortcut, setCurrentShortcut] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.commands?.getAll) {
      chrome.commands
        .getAll()
        .then((commands) => {
          const target = commands.find((cmd) => cmd.name === 'quick-save-clipboard');
          setCurrentShortcut(target?.shortcut ?? '');
        })
        .catch(() => {});
    }
  }, []);

  const floatingOptions: Array<{
    value: FloatingButtonMode;
    label: string;
    description: string;
  }> = [
    {
      value: 'ai-only',
      label: t.floatingAiOnlyLabel,
      description: t.floatingAiOnlyDesc,
    },
    {
      value: 'all-sites',
      label: t.floatingAllSitesLabel,
      description: t.floatingAllSitesDesc,
    },
    {
      value: 'off',
      label: t.floatingOffLabel,
      description: t.floatingOffDesc,
    },
  ];

  const delayOptions = [
    { value: 0, label: t.delayImmediate },
    { value: 2, label: t.delay2h },
    { value: 4, label: t.delay4h },
    { value: 12, label: t.delay12h },
    { value: 24, label: t.delay24h },
  ];

  const handleExport = async () => {
    try {
      const payload = await exportData();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-vocab-remember-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage({
        type: 'success',
        text: t.exportSuccess(payload.cards.length),
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: t.exportError,
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);

    if (importMode === 'replace' && cardCount > 0 && !window.confirm(t.confirmReplace)) {
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      const result = await importData(text, importMode);
      await onDataImported();
      setStatusMessage({
        type: 'success',
        text:
          importMode === 'replace'
            ? t.importReplaceSuccess(result.total)
            : t.importMergeSuccess(result.added, result.updated, result.total),
      });
    } catch (err) {
      let errorText = t.importError;
      if (err instanceof ImportError) {
        switch (err.code) {
          case 'INVALID_JSON':
            errorText = t.errImportInvalidJson;
            break;
          case 'MISSING_CARDS':
            errorText = t.errImportMissingCards;
            break;
          case 'NO_VALID_CARDS':
            errorText = t.errImportNoValidCards;
            break;
          case 'TOO_MANY_CARDS':
            errorText = t.errImportTooManyCards;
            break;
        }
      }
      setStatusMessage({
        type: 'error',
        text: errorText,
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className={`p-4 space-y-5 ${
        isFullMode ? '' : 'overflow-y-auto max-h-[470px]'
      }`}
    >
      {/* Display Language */}
      <section className="space-y-1.5">
        <label
          htmlFor="language-select"
          className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
        >
          <Globe className="w-3.5 h-3.5 text-indigo-600" />
          {t.languageSectionTitle}
        </label>
        <select
          id="language-select"
          value={settings.language}
          onChange={(e) =>
            void onUpdateSettings({ language: e.target.value as LanguageSetting })
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="auto">{t.langAuto}</option>
          <option value="ja">{t.langJa}</option>
          <option value="en">{t.langEn}</option>
        </select>
      </section>

      {/* Floating button mode */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold text-slate-800">{t.floatingSectionTitle}</h2>
        <div className="space-y-1.5">
          {floatingOptions.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer transition ${
                settings.floatingButtonMode === opt.value
                  ? 'border-indigo-500 bg-indigo-50/50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="floatingButtonMode"
                value={opt.value}
                checked={settings.floatingButtonMode === opt.value}
                onChange={() => void onUpdateSettings({ floatingButtonMode: opt.value })}
                className="mt-0.5 accent-indigo-600"
              />
              <div>
                <div className="text-xs font-semibold text-slate-800">{opt.label}</div>
                <div className="text-[11px] text-slate-500">{opt.description}</div>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Initial review delay */}
      <section className="space-y-1.5">
        <label
          htmlFor="initial-delay-select"
          className="block text-xs font-bold text-slate-800"
        >
          {t.initialDelayLabel}
        </label>
        <select
          id="initial-delay-select"
          value={settings.initialReviewDelayHours}
          onChange={(e) =>
            void onUpdateSettings({ initialReviewDelayHours: Number(e.target.value) })
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          {delayOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </section>

      {/* Desktop app shortcut */}
      <section className="space-y-2 pt-2 border-t border-slate-200">
        <h2 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Keyboard className="w-3.5 h-3.5 text-indigo-600" />
          {t.shortcutSectionTitle}
        </h2>
        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-slate-700">{t.shortcutCurrentLabel}</span>
            {currentShortcut ? (
              <kbd className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[11px] font-mono font-semibold text-indigo-700">
                {currentShortcut}
              </kbd>
            ) : (
              <span className="text-[10px] text-slate-500">{t.shortcutNotSet}</span>
            )}
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">{t.shortcutDesc1}</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {t.shortcutDesc2Prefix}{' '}
            <strong className="text-slate-700">{t.shortcutDesc2Bold}</strong>
            {t.shortcutDesc2Suffix}
          </p>
          <button
            type="button"
            onClick={() => {
              if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
                void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
              }
            }}
            className="w-full rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
          >
            {t.openShortcutsBtn}
          </button>
        </div>
      </section>

      {/* JSON Export / Import */}
      <section className="space-y-2.5 pt-2 border-t border-slate-200">
        <h2 className="text-xs font-bold text-slate-800">{t.backupSectionTitle}</h2>

        <button
          type="button"
          onClick={() => void handleExport()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <Download className="w-4 h-4 text-indigo-600" />
          {t.exportBtn(cardCount)}
        </button>

        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
          <div className="text-[11px] font-semibold text-slate-700">{t.importModeLabel}</div>
          <div className="flex items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="importMode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="accent-indigo-600"
              />
              <span>{t.importMerge}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="importMode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-indigo-600"
              />
              <span>{t.importReplace}</span>
            </label>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            {t.importBtn}
          </button>
        </div>

        {statusMessage && (
          <div
            className={`rounded-lg px-3 py-2 text-xs border ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </section>
    </div>
  );
}
