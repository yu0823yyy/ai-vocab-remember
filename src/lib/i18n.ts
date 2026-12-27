import type { LanguageSetting } from '../types/vocab';

export type Locale = 'ja' | 'en';

export function detectSystemLocale(): Locale {
  let lang = '';
  if (typeof chrome !== 'undefined' && typeof chrome.i18n?.getUILanguage === 'function') {
    lang = chrome.i18n.getUILanguage();
  } else if (typeof navigator !== 'undefined' && navigator.language) {
    lang = navigator.language;
  }
  return lang.toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

export function resolveLocale(setting: LanguageSetting = 'auto'): Locale {
  if (setting === 'ja' || setting === 'en') {
    return setting;
  }
  return detectSystemLocale();
}

const ja = {
  appSubtitle: '忘却曲線（SM-2）で専門用語を定着',
  totalCards: (count: number) => `全 ${count} 枚`,
  expand: '拡大',
  expandTitle: '全画面タブで開く',
  loading: '読み込み中...',
  tabReview: '復習',
  tabLibrary: '一覧',
  tabSettings: '設定',

  // Context menu & Content Script
  contextMenuTitle: 'この言葉を復習リストに保存',
  floatingSaveBtn: '復習に保存',
  modalTitle: '復習リストに保存',
  closeLabel: '閉じる',
  termLabel: '覚えたい言葉・見出し',
  explanationLabel: '解説・証明・メモ',
  contextLabel: '文脈メモ（任意）',
  sourceUrlLabel: '参照元URL',
  sourceUrlOptionalLabel: '参照元URL（任意）',
  swapBtn: '入れ替え',
  swapFullBtn: '⇅ 言葉と解説を入れ替え',
  swapTitle: '言葉と解説を入れ替える',
  termPlaceholder: '例: 機会費用、ベイズの定理、API',
  explanationPlaceholder: 'AIの解説やポイント（$E=mc^2$ のような数式や改行もそのまま保存できます）',
  contextPlaceholder: '例: ニュース記事や勉強中に気になった言葉',
  urlPlaceholder: 'https://...',
  shortcutSaveHint: '⌘/Ctrl + Enter で保存',
  shortcutQuickHint: '⌘/Ctrl + Enter で保存 / Esc で閉じる',
  cancel: 'キャンセル',
  save: '保存する',
  saving: '保存中...',
  close: '閉じる',
  errTermRequired: '「覚えたい言葉・見出し」を入力してください。',
  errExplanationRequired: '「解説・証明・メモ」を入力してください。',
  errSaveFailed: '保存に失敗しました。',
  errContextInvalidated: '拡張機能が更新されました。ページを再読み込みしてからもう一度お試しください。',
  toastSaved: (term: string) => `「${term}」を復習リストに保存しました`,
  mathPreview: '数式プレビュー',

  // Review Tab
  ratingAgain: 'もう一度',
  ratingHard: '難しい',
  ratingGood: '普通',
  ratingEasy: '簡単',
  intervalRetry: '再出題',
  intervalDays: (days: number) => `${days}日後`,
  remainingCards: (count: number) => `残り ${count} 枚`,
  cardStats: (rep: number, ef: string) => `連続正解: ${rep}回 / EF: ${ef}`,
  termHeading: 'Term',
  explanationHeading: '解説・メモ',
  contextHeading: '文脈メモ',
  clickToReveal: 'クリックして解説を表示',
  showAnswer: '答えを見る',
  emptyTitle: 'まだカードがありません',
  emptyDesc:
    'ChatGPTやGeminiなどでテキストを選択して保存するか、一覧タブから新しい言葉を追加してみましょう。',
  goToLibraryBtn: '一覧タブで追加する',
  allDoneTitle: '復習待ちのカードはありません！',
  sessionCompleted: (count: number) => `このセッションで ${count} 枚を復習しました`,
  nextReviewScheduled: (rel: string) => `次回の復習予定: ${rel}`,
  relSoon: 'まもなく',
  relMinutes: (m: number) => `約${m}分後`,
  relHours: (h: number) => `約${h}時間後`,
  relDays: (d: number) => `約${d}日後`,

  // Library Tab
  searchPlaceholder: '言葉・解説・メモを検索...',
  addBtn: '追加',
  addCardTitle: '新しいカードを追加',
  editCardTitle: 'カードを編集',
  pasteClipboardBtn: 'クリップボードから貼付',
  noCardsYet: '保存されたカードはまだありません。',
  noSearchMatch: '検索条件に一致するカードが見つかりませんでした。',
  dueBadge: '復習待ち',
  hoursLater: (h: number) => `あと${h}時間`,
  daysLater: (d: number) => `${d}日後`,
  memoPrefix: 'メモ: ',
  openSourceTitle: '参照元を開く',
  editTitle: '編集',
  deleteTitle: '削除',
  confirmDelete: (term: string) => `「${term}」を削除してもよろしいですか？`,
  errClipboardEmpty: 'クリップボードにテキストがありませんでした。',
  errClipboardFailed: 'クリップボードの読み取りに失敗しました。',

  // Quick Add View
  quickAddTitle: 'クイック保存',
  quickAddSubtitle: 'デスクトップアプリ・クリップボードから登録',
  reloadClipboardBtn: '再読込',
  noticeClipboardLoaded: 'クリップボードから自動入力しました',
  noticeSelectionLoaded: '選択テキストから自動入力しました',
  noticeClipboardDenied: 'クリップボードの読み取りが許可されませんでした。手動で貼り付けてください。',

  // Settings Tab
  languageSectionTitle: '表示言語（Language）',
  langAuto: '自動（ブラウザ設定に従う）',
  langJa: '日本語',
  langEn: 'English',
  floatingSectionTitle: 'フローティングボタンの表示範囲',
  floatingAiOnlyLabel: 'AIチャットのみ（おすすめ）',
  floatingAiOnlyDesc: 'ChatGPT, Gemini, Claude, Perplexity 等でのみ選択時ボタンを表示',
  floatingAllSitesLabel: 'すべてのWebサイト',
  floatingAllSitesDesc: 'どのページでもテキスト選択時に保存ボタンを表示',
  floatingOffLabel: '非表示（右クリックメニューのみ）',
  floatingOffDesc: 'フローティングボタンを出さず、右クリックメニューから保存',
  initialDelayLabel: '新規カードの初回復習タイミング',
  delayImmediate: '登録直後（すぐ復習）',
  delay2h: '2時間後',
  delay4h: '4時間後（デフォルト）',
  delay12h: '12時間後',
  delay24h: '24時間後（翌日）',
  shortcutSectionTitle: 'デスクトップアプリからのクイック保存',
  shortcutCurrentLabel: '現在のショートカット:',
  shortcutNotSet: '未設定（既存ショートカットと衝突しないよう初期値はオフ）',
  shortcutDesc1:
    '好きなキーを割り当てると、テキストをコピーしてショートカットを押すだけで、クリップボードの内容を自動入力した保存ウィンドウが開きます。',
  shortcutDesc2Prefix:
    'ChatGPT / Claude デスクトップ版や VS Code 等から使うには、下のボタンからショートカット設定を開き、お好みのキーを設定してスコープを',
  shortcutDesc2Bold: '「グローバル」',
  shortcutDesc2Suffix: 'に変更してください。',
  openShortcutsBtn: 'Chrome のショートカット設定を開く',
  errImportInvalidJson: 'JSONの解析に失敗しました。ファイル形式を確認してください。',
  errImportMissingCards: 'カードデータ（cards配列）が見つかりませんでした。',
  errImportNoValidCards: '有効なカードデータが含まれていませんでした。',
  errImportTooManyCards: 'インポートできる上限（10,000件）を超えています。',
  backupSectionTitle: 'データのバックアップ・移行（JSON）',
  exportBtn: (count: number) => `JSONファイルをエクスポート（${count}件）`,
  importModeLabel: 'インポート方式',
  importMerge: 'マージ（追記・更新）',
  importReplace: 'すべて置換',
  importBtn: 'JSONファイルを選択してインポート',
  confirmReplace: '現在のカードをすべて置き換えます。よろしいですか？',
  exportSuccess: (count: number) => `${count} 件のカードをJSONでエクスポートしました。`,
  exportError: 'エクスポートに失敗しました。',
  importReplaceSuccess: (total: number) => `データを置換しました（合計 ${total} 件）。`,
  importMergeSuccess: (added: number, updated: number, total: number) =>
    `インポート完了: 追加 ${added} 件 / 更新 ${updated} 件（合計 ${total} 件）。`,
  importError: 'インポートに失敗しました。',
};

const en: typeof ja = {
  appSubtitle: 'Master terms & concepts with SM-2 SRS',
  totalCards: (count: number) => `${count} cards`,
  expand: 'Expand',
  expandTitle: 'Open in full tab',
  loading: 'Loading...',
  tabReview: 'Review',
  tabLibrary: 'Library',
  tabSettings: 'Settings',

  // Context menu & Content Script
  contextMenuTitle: 'Save to AI Vocab Remember',
  floatingSaveBtn: 'Save to Review',
  modalTitle: 'Save to Review List',
  closeLabel: 'Close',
  termLabel: 'Term / Title',
  explanationLabel: 'Explanation / Notes',
  contextLabel: 'Context (Optional)',
  sourceUrlLabel: 'Source URL',
  sourceUrlOptionalLabel: 'Source URL (Optional)',
  swapBtn: 'Swap',
  swapFullBtn: '⇅ Swap Term & Explanation',
  swapTitle: 'Swap term and explanation',
  termPlaceholder: "e.g., Opportunity cost, Bayes' theorem, API",
  explanationPlaceholder: 'AI explanation or key notes (supports TeX math like $E=mc^2$ and line breaks)',
  contextPlaceholder: 'e.g., Found while reading an article or studying',
  urlPlaceholder: 'https://...',
  shortcutSaveHint: '⌘/Ctrl + Enter to save',
  shortcutQuickHint: '⌘/Ctrl + Enter to save / Esc to close',
  cancel: 'Cancel',
  save: 'Save',
  saving: 'Saving...',
  close: 'Close',
  errTermRequired: 'Please enter a Term / Title.',
  errExplanationRequired: 'Please enter an Explanation / Notes.',
  errSaveFailed: 'Failed to save card.',
  errContextInvalidated: 'Extension was updated. Please reload this page and try again.',
  toastSaved: (term: string) => `Saved "${term}" to review list`,
  mathPreview: 'Math Preview',

  // Review Tab
  ratingAgain: 'Again',
  ratingHard: 'Hard',
  ratingGood: 'Good',
  ratingEasy: 'Easy',
  intervalRetry: 'Re-queue',
  intervalDays: (days: number) => (days === 1 ? '1 day' : `${days} days`),
  remainingCards: (count: number) => `${count} left`,
  cardStats: (rep: number, ef: string) => `Streak: ${rep} / EF: ${ef}`,
  termHeading: 'Term',
  explanationHeading: 'Explanation',
  contextHeading: 'Context',
  clickToReveal: 'Click to reveal explanation',
  showAnswer: 'Show Answer',
  emptyTitle: 'No cards yet',
  emptyDesc:
    'Select text on ChatGPT, Gemini, or Claude to save it, or add a new card from the Library tab.',
  goToLibraryBtn: 'Add in Library',
  allDoneTitle: 'All caught up!',
  sessionCompleted: (count: number) => `Reviewed ${count} card${count === 1 ? '' : 's'} this session`,
  nextReviewScheduled: (rel: string) => `Next review: ${rel}`,
  relSoon: 'soon',
  relMinutes: (m: number) => `in ~${m}m`,
  relHours: (h: number) => `in ~${h}h`,
  relDays: (d: number) => `in ~${d}d`,

  // Library Tab
  searchPlaceholder: 'Search terms, explanations, notes...',
  addBtn: 'Add',
  addCardTitle: 'Add New Card',
  editCardTitle: 'Edit Card',
  pasteClipboardBtn: 'Paste Clipboard',
  noCardsYet: 'No saved cards yet.',
  noSearchMatch: 'No cards match your search.',
  dueBadge: 'Due',
  hoursLater: (h: number) => `in ${h}h`,
  daysLater: (d: number) => `in ${d}d`,
  memoPrefix: 'Note: ',
  openSourceTitle: 'Open source URL',
  editTitle: 'Edit',
  deleteTitle: 'Delete',
  confirmDelete: (term: string) => `Delete "${term}"?`,
  errClipboardEmpty: 'Clipboard is empty.',
  errClipboardFailed: 'Could not read clipboard.',

  // Quick Add View
  quickAddTitle: 'Quick Save',
  quickAddSubtitle: 'Save from desktop apps or clipboard',
  reloadClipboardBtn: 'Reload',
  noticeClipboardLoaded: 'Auto-filled from clipboard',
  noticeSelectionLoaded: 'Auto-filled from selected text',
  noticeClipboardDenied: 'Clipboard access denied. Please paste manually.',

  // Settings Tab
  languageSectionTitle: 'Display Language',
  langAuto: 'Auto (Follow browser)',
  langJa: '日本語',
  langEn: 'English',
  floatingSectionTitle: 'Floating Save Button',
  floatingAiOnlyLabel: 'AI Chats Only (Recommended)',
  floatingAiOnlyDesc: 'Show button on selection in ChatGPT, Gemini, Claude, Perplexity, etc.',
  floatingAllSitesLabel: 'All Websites',
  floatingAllSitesDesc: 'Show button on text selection across all websites',
  floatingOffLabel: 'Off (Context menu only)',
  floatingOffDesc: 'Hide floating button and save via right-click menu only',
  initialDelayLabel: 'Initial Review Delay for New Cards',
  delayImmediate: 'Immediately (0h)',
  delay2h: '2 hours later',
  delay4h: '4 hours later (Default)',
  delay12h: '12 hours later',
  delay24h: '24 hours later (Next day)',
  shortcutSectionTitle: 'Quick Save from Desktop Apps',
  shortcutCurrentLabel: 'Current shortcut:',
  shortcutNotSet: 'Not set (unassigned by default to avoid conflicts)',
  shortcutDesc1:
    'Assign any key you like to open a quick-save window pre-filled from your clipboard.',
  shortcutDesc2Prefix:
    'To use this from desktop ChatGPT / Claude or VS Code, open Chrome shortcuts below, set your preferred key, and change the scope to',
  shortcutDesc2Bold: '"Global"',
  shortcutDesc2Suffix: '.',
  openShortcutsBtn: 'Open Chrome Shortcut Settings',
  errImportInvalidJson: 'Failed to parse JSON. Please check the file format.',
  errImportMissingCards: 'Could not find card data (cards array) in the file.',
  errImportNoValidCards: 'No valid card entries were found in the file.',
  errImportTooManyCards: 'Exceeds the maximum import limit (10,000 cards).',
  backupSectionTitle: 'Backup & Transfer (JSON)',
  exportBtn: (count: number) => `Export JSON (${count} cards)`,
  importModeLabel: 'Import Mode',
  importMerge: 'Merge (Add & Update)',
  importReplace: 'Replace All',
  importBtn: 'Choose JSON File to Import',
  confirmReplace: 'Replace all existing cards? This cannot be undone.',
  exportSuccess: (count: number) => `Exported ${count} cards to JSON.`,
  exportError: 'Failed to export data.',
  importReplaceSuccess: (total: number) => `Replaced data (${total} cards total).`,
  importMergeSuccess: (added: number, updated: number, total: number) =>
    `Imported: ${added} added, ${updated} updated (${total} total).`,
  importError: 'Failed to import data.',
};

export type Messages = typeof ja;

export const MESSAGES: Record<Locale, Messages> = { ja, en };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}
