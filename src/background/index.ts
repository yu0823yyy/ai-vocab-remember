import { getMessages, resolveLocale } from '../lib/i18n';
import { getDueCards } from '../lib/sm2';
import { addCard, getCards, getSettings, setPendingQuickAdd, STORAGE_KEYS } from '../lib/storage';
import type { CreateCardInput, RuntimeMessage } from '../types/vocab';

const CONTEXT_MENU_ID = 'ai-vocab-remember-save';
const BADGE_ALARM_NAME = 'ai-vocab-remember-badge-refresh';
const QUICK_SAVE_COMMAND = 'quick-save-clipboard';

let quickSaveWindowId: number | null = null;

async function openQuickSaveWindow(): Promise<void> {
  if (quickSaveWindowId !== null) {
    try {
      await chrome.windows.update(quickSaveWindowId, { focused: true });
      return;
    } catch {
      quickSaveWindowId = null;
    }
  }

  const created = await chrome.windows.create({
    url: chrome.runtime.getURL('popup.html?mode=quick-add'),
    type: 'popup',
    width: 460,
    height: 590,
    focused: true,
  });
  quickSaveWindowId = created?.id ?? null;
}

chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === quickSaveWindowId) {
    quickSaveWindowId = null;
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === QUICK_SAVE_COMMAND) {
    void openQuickSaveWindow();
  }
});

async function updateBadge(): Promise<void> {
  try {
    const cards = await getCards();
    const dueCount = getDueCards(cards, Date.now()).length;
    const text = dueCount > 0 ? (dueCount > 99 ? '99+' : String(dueCount)) : '';
    await chrome.action.setBadgeText({ text });
    if (dueCount > 0) {
      await chrome.action.setBadgeBackgroundColor({ color: '#4f46e5' });
      await chrome.action.setBadgeTextColor?.({ color: '#ffffff' });
    }
  } catch (err) {
    console.error('[AI Vocab Remember] Failed to update badge:', err);
  }
}

/**
 * コンテキストメニューを安全に作成またはタイトル更新する。
 * update を先に試行することで removeAll の並列競合による duplicate id エラーを防ぐ。
 */
async function syncContextMenu(): Promise<void> {
  const settings = await getSettings();
  const t = getMessages(resolveLocale(settings.language));

  chrome.contextMenus.update(CONTEXT_MENU_ID, { title: t.contextMenuTitle }, () => {
    if (chrome.runtime.lastError) {
      chrome.contextMenus.create(
        {
          id: CONTEXT_MENU_ID,
          title: t.contextMenuTitle,
          contexts: ['selection'],
        },
        () => {
          // 既に同時作成されていた場合もエラーを握りつぶさず静かに吸収
          void chrome.runtime.lastError;
        },
      );
    }
  });
}

async function setupBadgeAlarm(): Promise<void> {
  await chrome.alarms.create(BADGE_ALARM_NAME, {
    periodInMinutes: 1,
  });
}

chrome.runtime.onInstalled.addListener(() => {
  void syncContextMenu();
  void setupBadgeAlarm();
  void updateBadge();
});

chrome.runtime.onStartup.addListener(() => {
  void syncContextMenu();
  void setupBadgeAlarm();
  void updateBadge();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === BADGE_ALARM_NAME) {
    void updateBadge();
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[STORAGE_KEYS.CARDS]) {
    void updateBadge();
  }
  if (areaName === 'local' && changes[STORAGE_KEYS.SETTINGS]) {
    void syncContextMenu();
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !tab?.id) return;
  const selectedText = info.selectionText ?? '';
  const sourceUrl = info.pageUrl ?? tab.url ?? '';
  const message: RuntimeMessage = {
    type: 'OPEN_SAVE_MODAL',
    payload: {
      selectedText,
      sourceUrl,
    },
  };
  chrome.tabs.sendMessage(tab.id, message).catch(async () => {
    // インストール直後の未リロードタブや特殊ページではクイック保存ウィンドウへフォールバック
    await setPendingQuickAdd({ selectedText, sourceUrl });
    await openQuickSaveWindow();
  });
});

function isValidCreateCardPayload(payload: unknown): payload is CreateCardInput {
  if (!payload || typeof payload !== 'object') return false;
  const obj = payload as Record<string, unknown>;
  return (
    typeof obj.term === 'string' &&
    obj.term.trim().length > 0 &&
    typeof obj.explanation === 'string' &&
    obj.explanation.trim().length > 0 &&
    (obj.context === undefined || typeof obj.context === 'string') &&
    (obj.sourceUrl === undefined || typeof obj.sourceUrl === 'string')
  );
}

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  // 同一拡張機能以外からのメッセージを拒否
  if (sender.id !== chrome.runtime.id || !message || typeof message !== 'object') {
    return false;
  }

  const msg = message as RuntimeMessage;

  if (msg.type === 'SAVE_CARD') {
    if (!isValidCreateCardPayload(msg.payload)) {
      sendResponse({ ok: false, error: 'Invalid card payload' });
      return false;
    }
    addCard(msg.payload)
      .then(async (card) => {
        await updateBadge();
        sendResponse({ ok: true, card });
      })
      .catch((err: unknown) => {
        console.error('[AI Vocab Remember] Failed to save card:', err);
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to save card',
        });
      });
    return true;
  }

  if (msg.type === 'UPDATE_BADGE') {
    updateBadge()
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return false;
});
