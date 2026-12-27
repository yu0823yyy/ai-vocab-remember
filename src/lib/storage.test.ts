import { beforeEach, describe, expect, it } from 'vitest';
import {
  addCard,
  CARD_LIMITS,
  DEFAULT_SETTINGS,
  getCards,
  importData,
  ImportError,
  sanitizeCardInput,
  sanitizeSettings,
  saveCards,
} from './storage';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
}

describe('storage utilities', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
  });

  it('sanitizeSettings が不正な設定値をデフォルトへ安全にフォールバックする', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(
      sanitizeSettings({
        floatingButtonMode: 'malicious',
        language: 'fr',
        initialReviewDelayHours: -5,
      }),
    ).toEqual(DEFAULT_SETTINGS);

    expect(
      sanitizeSettings({
        floatingButtonMode: 'all-sites',
        language: 'en',
        initialReviewDelayHours: 12,
      }),
    ).toEqual({
      floatingButtonMode: 'all-sites',
      language: 'en',
      initialReviewDelayHours: 12,
    });
  });

  it('sanitizeCardInput が文字数上限と危険なURLスキームをサニタイズする', () => {
    const result = sanitizeCardInput({
      term: 'a'.repeat(CARD_LIMITS.MAX_TERM_LENGTH + 50),
      explanation: '解説',
      sourceUrl: 'javascript:alert(1)',
    });
    expect(result.term.length).toBe(CARD_LIMITS.MAX_TERM_LENGTH);
    expect(result.sourceUrl).toBeUndefined();
  });

  it('importData がマージ・置換・危険URL除去・エラーコードを正しく処理する', async () => {
    const first = await addCard({ term: '既存', explanation: '初期説明' });

    // マージ: 同じIDは更新、新規IDは追加、javascript: URLは除去
    const mergePayload = JSON.stringify({
      version: 1,
      cards: [
        { id: first.id, term: '既存(更新)', explanation: '更新後', sourceUrl: 'javascript:evil()' },
        { id: 'new-1', term: '新規', explanation: '新しい説明', sourceUrl: 'https://example.com' },
      ],
    });
    const mergeResult = await importData(mergePayload, 'merge');
    expect(mergeResult).toEqual({ added: 1, updated: 1, total: 2 });

    const afterMerge = await getCards();
    const updatedFirst = afterMerge.find((c) => c.id === first.id)!;
    expect(updatedFirst.term).toBe('既存(更新)');
    expect(updatedFirst.sourceUrl).toBeUndefined();

    // 置換
    const replaceResult = await importData(
      JSON.stringify([{ id: 'only-1', term: '単独', explanation: '置換後' }]),
      'replace',
    );
    expect(replaceResult).toEqual({ added: 1, updated: 0, total: 1 });
    expect((await getCards()).map((c) => c.id)).toEqual(['only-1']);

    // 不正JSON・cards欠如エラーコード
    await expect(importData('{broken', 'merge')).rejects.toMatchObject({
      name: 'ImportError',
      code: 'INVALID_JSON',
    } satisfies Partial<ImportError>);
    await expect(importData('{"foo": 1}', 'merge')).rejects.toMatchObject({
      name: 'ImportError',
      code: 'MISSING_CARDS',
    } satisfies Partial<ImportError>);

    await saveCards([]);
  });
});
