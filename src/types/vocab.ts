export interface VocabCard {
  id: string;
  term: string;
  explanation: string;
  context?: string;
  sourceUrl?: string;
  createdAt: number;
  // SM-2 パラメータ
  repetition: number; // 連続正解回数 (初期値: 0)
  interval: number; // 次回までの日数 (初期値: 0)
  easeFactor: number; // 難易度係数 (初期値: 2.5, 最小: 1.3)
  nextReviewAt: number; // 次回復習のUNIXタイムスタンプ(ms)
}

export type ReviewQuality = 0 | 3 | 4 | 5;

export type FloatingButtonMode = 'ai-only' | 'all-sites' | 'off';

export type LanguageSetting = 'auto' | 'ja' | 'en';

export interface ExtensionSettings {
  floatingButtonMode: FloatingButtonMode;
  initialReviewDelayHours: number;
  language: LanguageSetting;
}

export type ImportMode = 'merge' | 'replace';

export interface ExportPayload {
  version: 1;
  exportedAt: number;
  cards: VocabCard[];
  settings?: ExtensionSettings;
}

export interface CreateCardInput {
  term: string;
  explanation: string;
  context?: string;
  sourceUrl?: string;
}

export type RuntimeMessage =
  | {
      type: 'OPEN_SAVE_MODAL';
      payload: {
        selectedText: string;
        sourceUrl: string;
      };
    }
  | {
      type: 'SAVE_CARD';
      payload: CreateCardInput;
    }
  | {
      type: 'UPDATE_BADGE';
    };
