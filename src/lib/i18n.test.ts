import { describe, expect, it } from 'vitest';
import { getMessages, MESSAGES, resolveLocale } from './i18n';

describe('i18n', () => {
  it('明示的な言語設定を正しく解決する', () => {
    expect(resolveLocale('ja')).toBe('ja');
    expect(resolveLocale('en')).toBe('en');
  });

  it('ja と en の辞書キーが完全に一致している', () => {
    const jaKeys = Object.keys(MESSAGES.ja).sort();
    const enKeys = Object.keys(MESSAGES.en).sort();
    expect(enKeys).toEqual(jaKeys);
  });

  it('getMessages が各言語のメッセージを返す', () => {
    expect(getMessages('ja').tabReview).toBe('復習');
    expect(getMessages('en').tabReview).toBe('Review');
  });
});
