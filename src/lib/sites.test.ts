import { describe, expect, it } from 'vitest';
import { classifySelection, isAiChatHost } from './sites';

describe('sites utilities', () => {
  it('AIチャットドメインを正しく判定する', () => {
    expect(isAiChatHost('chatgpt.com')).toBe(true);
    expect(isAiChatHost('gemini.google.com')).toBe(true);
    expect(isAiChatHost('claude.ai')).toBe(true);
    expect(isAiChatHost('example.com')).toBe(false);
    expect(isAiChatHost('evilchatgpt.com')).toBe(false);
  });

  it('選択テキストを長さと改行で term / explanation に適切に振り分ける', () => {
    expect(classifySelection('機会費用')).toEqual({ term: '機会費用', explanation: '' });
    expect(classifySelection('1行目\n2行目')).toEqual({ term: '', explanation: '1行目\n2行目' });
    const longText = 'あ'.repeat(45);
    expect(classifySelection(longText)).toEqual({ term: '', explanation: longText });
  });
});
