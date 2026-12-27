import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, GraduationCap, Maximize2, Settings } from 'lucide-react';
import { getMessages, resolveLocale } from '../lib/i18n';
import { getDueCards } from '../lib/sm2';
import {
  addCard,
  DEFAULT_SETTINGS,
  deleteCard,
  getCards,
  getSettings,
  sanitizeSettings,
  saveSettings,
  STORAGE_KEYS,
  updateCard,
} from '../lib/storage';
import type { CreateCardInput, ExtensionSettings, VocabCard } from '../types/vocab';
import { LibraryTab } from './components/LibraryTab';
import { QuickAddView } from './components/QuickAddView';
import { ReviewTab } from './components/ReviewTab';
import { SettingsTab } from './components/SettingsTab';

type TabKey = 'review' | 'library' | 'settings';

function notifyBadgeUpdate(): void {
  if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
    chrome.runtime.sendMessage({ type: 'UPDATE_BADGE' }).catch(() => {});
  }
}

export function App() {
  const mode = useMemo(
    () => new URLSearchParams(window.location.search).get('mode'),
    [],
  );
  const isQuickAddMode = mode === 'quick-add';
  const isFullMode = mode === 'full';
  const [activeTab, setActiveTab] = useState<TabKey>('review');
  const [cards, setCards] = useState<VocabCard[]>([]);
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const locale = useMemo(() => resolveLocale(settings.language), [settings.language]);
  const t = useMemo(() => getMessages(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const isFluid = isFullMode || isQuickAddMode;
    document.documentElement.classList.toggle('avr-fluid', isFluid);
    document.body.classList.toggle('avr-fluid', isFluid);
    return () => {
      document.documentElement.classList.remove('avr-fluid');
      document.body.classList.remove('avr-fluid');
    };
  }, [isFullMode, isQuickAddMode]);

  const loadAll = useCallback(async () => {
    const [loadedCards, loadedSettings] = await Promise.all([getCards(), getSettings()]);
    setCards(loadedCards);
    setSettings(loadedSettings);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // 別タブ（AIチャットやクイック保存ウィンドウ等）での変更をリアルタイム同期
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) return;
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return;
      if (changes[STORAGE_KEYS.CARDS]?.newValue && Array.isArray(changes[STORAGE_KEYS.CARDS].newValue)) {
        setCards(changes[STORAGE_KEYS.CARDS].newValue as VocabCard[]);
      }
      if (changes[STORAGE_KEYS.SETTINGS]?.newValue) {
        setSettings(sanitizeSettings(changes[STORAGE_KEYS.SETTINGS].newValue));
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  const dueCount = useMemo(() => getDueCards(cards, Date.now()).length, [cards]);

  const handleAddCard = async (input: CreateCardInput) => {
    const created = await addCard(input);
    setCards((prev) => [created, ...prev]);
    notifyBadgeUpdate();
  };

  const handleUpdateCard = async (updated: VocabCard) => {
    const next = await updateCard(updated);
    setCards(next);
    notifyBadgeUpdate();
  };

  const handleDeleteCard = async (id: string) => {
    const next = await deleteCard(id);
    setCards(next);
    notifyBadgeUpdate();
  };

  const handleUpdateSettings = async (partial: Partial<ExtensionSettings>) => {
    const next = await saveSettings(partial);
    setSettings(next);
  };

  const handleDataImported = async () => {
    await loadAll();
    notifyBadgeUpdate();
  };

  if (isQuickAddMode) {
    return <QuickAddView t={t} onAddCard={handleAddCard} />;
  }

  const handleOpenFullTab = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
      void chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?mode=full') });
      window.close();
    } else {
      window.open(`${window.location.pathname}?mode=full`, '_blank');
    }
  };

  return (
    <div
      className={`flex flex-col bg-slate-50 text-slate-900 ${
        isFullMode ? 'min-h-screen' : 'min-h-[540px]'
      }`}
    >
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 pt-3 pb-2 sticky top-0 z-10">
        <div className={isFullMode ? 'max-w-3xl mx-auto' : ''}>
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                AI
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900 leading-tight">
                  AI Vocab Remember
                </h1>
                <p className="text-[10px] text-slate-500">{t.appSubtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {t.totalCards(cards.length)}
              </span>
              {!isFullMode && (
                <button
                  type="button"
                  onClick={handleOpenFullTab}
                  title={t.expandTitle}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50 transition cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{t.expand}</span>
                </button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <nav className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{t.tabReview}</span>
              {dueCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-600 text-white">
                  {dueCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                activeTab === 'library'
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t.tabLibrary}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{t.tabSettings}</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${isFullMode ? 'w-full max-w-3xl mx-auto py-4 px-2' : ''}`}>
        {loading ? (
          <div className="flex items-center justify-center py-16 text-xs text-slate-400">
            {t.loading}
          </div>
        ) : activeTab === 'review' ? (
          <ReviewTab
            cards={cards}
            locale={locale}
            t={t}
            isFullMode={isFullMode}
            onUpdateCard={handleUpdateCard}
            onGoToLibrary={() => setActiveTab('library')}
          />
        ) : activeTab === 'library' ? (
          <LibraryTab
            cards={cards}
            t={t}
            isFullMode={isFullMode}
            onAddCard={handleAddCard}
            onUpdateCard={handleUpdateCard}
            onDeleteCard={handleDeleteCard}
          />
        ) : (
          <SettingsTab
            settings={settings}
            cardCount={cards.length}
            t={t}
            isFullMode={isFullMode}
            onUpdateSettings={handleUpdateSettings}
            onDataImported={handleDataImported}
          />
        )}
      </main>
    </div>
  );
}
