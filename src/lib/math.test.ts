import { describe, expect, it } from 'vitest';
import { hasMathSyntax, parseMathSegments } from './math';

describe('parseMathSegments', () => {
  it('インライン数式 $...$ を正しく分割する', () => {
    const segs = parseMathSegments('エネルギーは $E = mc^2$ で表される。');
    expect(segs).toEqual([
      { type: 'text', value: 'エネルギーは ' },
      { type: 'math', value: 'E = mc^2', display: false },
      { type: 'text', value: ' で表される。' },
    ]);
  });

  it('ディスプレイ数式 $$...$$ と \\[...\\] を正しく分割する', () => {
    const segs = parseMathSegments(
      'ガウス積分:\n$$\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}$$\n別表記:\\[a^2 + b^2 = c^2\\]',
    );
    expect(segs).toEqual([
      { type: 'text', value: 'ガウス積分:\n' },
      { type: 'math', value: '\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}', display: true },
      { type: 'text', value: '\n別表記:' },
      { type: 'math', value: 'a^2 + b^2 = c^2', display: true },
    ]);
  });

  it('ChatGPT 形式の \\(...\\) インライン数式を正しく分割する', () => {
    const segs = parseMathSegments('条件 \\(P(A|B) = \\frac{P(B|A)P(A)}{P(B)}\\) が成り立つ');
    expect(segs).toEqual([
      { type: 'text', value: '条件 ' },
      { type: 'math', value: 'P(A|B) = \\frac{P(B|A)P(A)}{P(B)}', display: false },
      { type: 'text', value: ' が成り立つ' },
    ]);
  });

  it('通常のテキストや単独の $ 記号はテキストのまま保持する', () => {
    const segs = parseMathSegments('価格は $100 です');
    expect(segs).toEqual([{ type: 'text', value: '価格は $100 です' }]);
    expect(hasMathSyntax('価格は $100 です')).toBe(false);
    expect(hasMathSyntax('公式 $a+b$ を使う')).toBe(true);
  });
});
