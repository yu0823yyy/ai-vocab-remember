export const AI_CHAT_HOSTS = [
  'chatgpt.com',
  'chat.openai.com',
  'gemini.google.com',
  'claude.ai',
  'perplexity.ai',
  'www.perplexity.ai',
  'copilot.microsoft.com',
  'grok.com',
  'poe.com',
  'chat.deepseek.com',
] as const;

export function isAiChatHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return AI_CHAT_HOSTS.some(
    (host) => normalized === host || normalized.endsWith(`.${host}`),
  );
}

/**
 * 選択テキストの長さ・改行の有無に応じて term と explanation の初期値を自動振り分けする。
 * 40文字以内かつ単一行であれば「覚えたい言葉 (term)」、それ以外は「解説 (explanation)」に入れる。
 */
export function classifySelection(selectedText: string): {
  term: string;
  explanation: string;
} {
  const trimmed = selectedText.trim();
  if (!trimmed) {
    return { term: '', explanation: '' };
  }
  const hasNewline = /[\r\n]/.test(trimmed);
  if (!hasNewline && trimmed.length <= 40) {
    return { term: trimmed, explanation: '' };
  }
  return { term: '', explanation: trimmed };
}
