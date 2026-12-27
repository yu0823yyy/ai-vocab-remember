export type MathSegment =
  | { type: 'text'; value: string }
  | { type: 'math'; value: string; display: boolean };

/**
 * テキスト中の TeX 数式デリミタを解析し、テキストと数式セグメントに分割する。
 * 対応記法:
 * - ディスプレイ数式: $$ ... $$, \[ ... \]
 * - インライン数式: $ ... $, \( ... \)
 */
export function parseMathSegments(input: string): MathSegment[] {
  if (!input) return [];

  const segments: MathSegment[] = [];
  // 優先順: $$...$$, \[...\], \(...\), $...$ (改行を含まず、エスケープされていない$)
  const pattern =
    /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$([^$\n]+?)(?<!\\)\$/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        value: input.slice(lastIndex, match.index),
      });
    }

    const displayDoubleDollar = match[1];
    const displayBracket = match[2];
    const inlineParen = match[3];
    const inlineDollar = match[4];

    if (displayDoubleDollar !== undefined) {
      segments.push({ type: 'math', value: displayDoubleDollar.trim(), display: true });
    } else if (displayBracket !== undefined) {
      segments.push({ type: 'math', value: displayBracket.trim(), display: true });
    } else if (inlineParen !== undefined) {
      segments.push({ type: 'math', value: inlineParen.trim(), display: false });
    } else if (inlineDollar !== undefined) {
      segments.push({ type: 'math', value: inlineDollar.trim(), display: false });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: 'text',
      value: input.slice(lastIndex),
    });
  }

  return segments;
}

export function hasMathSyntax(input: string): boolean {
  return parseMathSegments(input).some((seg) => seg.type === 'math');
}
