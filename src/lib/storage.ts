import {
  createVocabCard,
  DEFAULT_EASE_FACTOR,
  DEFAULT_INITIAL_REVIEW_DELAY_HOURS,
  MIN_EASE_FACTOR,
} from './sm2';
import { sanitizeHttpUrl } from './url';
import type {
  CreateCardInput,
  ExportPayload,
  ExtensionSettings,
  FloatingButtonMode,
  ImportMode,
  LanguageSetting,
  VocabCard,
} from '../types/vocab';

export const STORAGE_KEYS = {
  CARDS: 'vocab_cards',
  SETTINGS: 'extension_settings',
  PENDING_QUICK_ADD: 'pending_quick_add',
} as const;

export const CARD_LIMITS = {
  MAX_TERM_LENGTH: 500,
  MAX_EXPLANATION_LENGTH: 20_000,
  MAX_CONTEXT_LENGTH: 2_000,
  MAX_IMPORT_CARDS: 10_000,
} as const;

export type ImportErrorCode =
  | 'INVALID_JSON'
  | 'MISSING_CARDS'
  | 'NO_VALID_CARDS'
  | 'TOO_MANY_CARDS';

export class ImportError extends Error {
  readonly code: ImportErrorCode;
  constructor(code: ImportErrorCode) {
    super(code);
    this.name = 'ImportError';
    this.code = code;
  }
}

export interface PendingQuickAdd {
  selectedText: string;
  sourceUrl?: string;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  floatingButtonMode: 'ai-only',
  initialReviewDelayHours: DEFAULT_INITIAL_REVIEW_DELAY_HOURS,
  language: 'auto',
};

const VALID_FLOATING_MODES = new Set<FloatingButtonMode>(['ai-only', 'all-sites', 'off']);
const VALID_LANGUAGES = new Set<LanguageSetting>(['auto', 'ja', 'en']);

export function sanitizeSettings(raw: unknown): ExtensionSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const floatingButtonMode = VALID_FLOATING_MODES.has(obj.floatingButtonMode as FloatingButtonMode)
    ? (obj.floatingButtonMode as FloatingButtonMode)
    : DEFAULT_SETTINGS.floatingButtonMode;
  const language = VALID_LANGUAGES.has(obj.language as LanguageSetting)
    ? (obj.language as LanguageSetting)
    : DEFAULT_SETTINGS.language;
  const delay = obj.initialReviewDelayHours;
  const initialReviewDelayHours =
    typeof delay === 'number' && Number.isFinite(delay) && delay >= 0 && delay <= 168
      ? delay
      : DEFAULT_SETTINGS.initialReviewDelayHours;

  return {
    floatingButtonMode,
    initialReviewDelayHours,
    language,
  };
}

function clampString(value: string, maxLength: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

export function sanitizeCardInput(input: CreateCardInput): CreateCardInput {
  const term = clampString(input.term, CARD_LIMITS.MAX_TERM_LENGTH);
  const explanation = clampString(input.explanation, CARD_LIMITS.MAX_EXPLANATION_LENGTH);
  const context = input.context ? clampString(input.context, CARD_LIMITS.MAX_CONTEXT_LENGTH) : undefined;
  const sourceUrl = sanitizeHttpUrl(input.sourceUrl);
  return {
    term,
    explanation,
    ...(context ? { context } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
  };
}

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

async function readLocal<T>(key: string, fallback: T): Promise<T> {
  if (hasChromeStorage()) {
    const result = await chrome.storage.local.get(key);
    return (result[key] as T | undefined) ?? fallback;
  }
  if (typeof localStorage !== 'undefined') {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

async function writeLocal<T>(key: string, value: T): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

export async function setPendingQuickAdd(payload: PendingQuickAdd): Promise<void> {
  const safePayload: PendingQuickAdd = {
    selectedText: clampString(payload.selectedText, CARD_LIMITS.MAX_EXPLANATION_LENGTH),
    sourceUrl: sanitizeHttpUrl(payload.sourceUrl),
  };
  await writeLocal(STORAGE_KEYS.PENDING_QUICK_ADD, safePayload);
}

export async function consumePendingQuickAdd(): Promise<PendingQuickAdd | null> {
  const pending = await readLocal<PendingQuickAdd | null>(STORAGE_KEYS.PENDING_QUICK_ADD, null);
  if (pending) {
    if (hasChromeStorage()) {
      await chrome.storage.local.remove(STORAGE_KEYS.PENDING_QUICK_ADD);
    } else if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.PENDING_QUICK_ADD);
    }
  }
  return pending;
}

export async function getCards(): Promise<VocabCard[]> {
  const cards = await readLocal<VocabCard[]>(STORAGE_KEYS.CARDS, []);
  return Array.isArray(cards) ? cards : [];
}

export async function saveCards(cards: VocabCard[]): Promise<void> {
  await writeLocal(STORAGE_KEYS.CARDS, cards);
}

export async function getSettings(): Promise<ExtensionSettings> {
  const stored = await readLocal<unknown>(STORAGE_KEYS.SETTINGS, {});
  return sanitizeSettings(stored);
}

export async function saveSettings(
  partial: Partial<ExtensionSettings>,
): Promise<ExtensionSettings> {
  const current = await getSettings();
  const next = sanitizeSettings({
    ...current,
    ...partial,
  });
  await writeLocal(STORAGE_KEYS.SETTINGS, next);
  return next;
}

export async function addCard(input: CreateCardInput): Promise<VocabCard> {
  const sanitized = sanitizeCardInput(input);
  const [cards, settings] = await Promise.all([getCards(), getSettings()]);
  const newCard = createVocabCard(sanitized, Date.now(), settings.initialReviewDelayHours);
  await saveCards([newCard, ...cards]);
  return newCard;
}

export async function updateCard(updated: VocabCard): Promise<VocabCard[]> {
  const sanitizedFields = sanitizeCardInput({
    term: updated.term,
    explanation: updated.explanation,
    context: updated.context,
    sourceUrl: updated.sourceUrl,
  });
  const safeCard: VocabCard = {
    ...updated,
    term: sanitizedFields.term,
    explanation: sanitizedFields.explanation,
    context: sanitizedFields.context,
    sourceUrl: sanitizedFields.sourceUrl,
  };
  if (!safeCard.context) delete safeCard.context;
  if (!safeCard.sourceUrl) delete safeCard.sourceUrl;

  const cards = await getCards();
  const next = cards.map((c) => (c.id === safeCard.id ? safeCard : c));
  await saveCards(next);
  return next;
}

export async function deleteCard(id: string): Promise<VocabCard[]> {
  const cards = await getCards();
  const next = cards.filter((c) => c.id !== id);
  await saveCards(next);
  return next;
}

export async function exportData(): Promise<ExportPayload> {
  const [cards, settings] = await Promise.all([getCards(), getSettings()]);
  return {
    version: 1,
    exportedAt: Date.now(),
    cards,
    settings,
  };
}

function normalizeImportedCard(raw: unknown): VocabCard | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const term =
    typeof obj.term === 'string' ? clampString(obj.term, CARD_LIMITS.MAX_TERM_LENGTH) : '';
  const explanation =
    typeof obj.explanation === 'string'
      ? clampString(obj.explanation, CARD_LIMITS.MAX_EXPLANATION_LENGTH)
      : '';
  if (!term && !explanation) return null;

  const now = Date.now();
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? clampString(obj.id, 128)
      : `card_${now}_${Math.random().toString(36).slice(2, 10)}`;

  const context =
    typeof obj.context === 'string'
      ? clampString(obj.context, CARD_LIMITS.MAX_CONTEXT_LENGTH) || undefined
      : undefined;
  const sourceUrl = sanitizeHttpUrl(typeof obj.sourceUrl === 'string' ? obj.sourceUrl : undefined);
  const createdAt =
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) && obj.createdAt > 0
      ? obj.createdAt
      : now;
  const repetition =
    typeof obj.repetition === 'number' && Number.isFinite(obj.repetition) && obj.repetition >= 0
      ? Math.min(1000, Math.floor(obj.repetition))
      : 0;
  const interval =
    typeof obj.interval === 'number' && Number.isFinite(obj.interval) && obj.interval >= 0
      ? Math.min(36_500, Math.floor(obj.interval))
      : 0;
  const easeFactor =
    typeof obj.easeFactor === 'number' && Number.isFinite(obj.easeFactor)
      ? Math.min(10, Math.max(MIN_EASE_FACTOR, obj.easeFactor))
      : DEFAULT_EASE_FACTOR;
  const nextReviewAt =
    typeof obj.nextReviewAt === 'number' && Number.isFinite(obj.nextReviewAt) && obj.nextReviewAt > 0
      ? obj.nextReviewAt
      : now;

  return {
    id,
    term: term || '(Untitled)',
    explanation,
    ...(context ? { context } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    createdAt,
    repetition,
    interval,
    easeFactor,
    nextReviewAt,
  };
}

export async function importData(
  rawJson: string,
  mode: ImportMode,
): Promise<{ added: number; updated: number; total: number }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new ImportError('INVALID_JSON');
  }

  let rawCards: unknown[];
  if (Array.isArray(parsed)) {
    rawCards = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as ExportPayload).cards)) {
    rawCards = (parsed as ExportPayload).cards;
  } else {
    throw new ImportError('MISSING_CARDS');
  }

  if (rawCards.length > CARD_LIMITS.MAX_IMPORT_CARDS) {
    throw new ImportError('TOO_MANY_CARDS');
  }

  const normalized = rawCards
    .map(normalizeImportedCard)
    .filter((card): card is VocabCard => card !== null);

  if (normalized.length === 0 && rawCards.length > 0) {
    throw new ImportError('NO_VALID_CARDS');
  }

  if (mode === 'replace') {
    await saveCards(normalized);
    return { added: normalized.length, updated: 0, total: normalized.length };
  }

  const existing = await getCards();
  const map = new Map<string, VocabCard>();
  for (const card of existing) {
    map.set(card.id, card);
  }

  let added = 0;
  let updated = 0;
  for (const card of normalized) {
    if (map.has(card.id)) {
      updated += 1;
    } else {
      added += 1;
    }
    map.set(card.id, card);
  }

  const merged = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
  await saveCards(merged);
  return { added, updated, total: merged.length };
}
