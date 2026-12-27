import { getMessages, resolveLocale } from '../lib/i18n';
import { classifySelection, isAiChatHost } from '../lib/sites';
import { DEFAULT_SETTINGS, getSettings, STORAGE_KEYS } from '../lib/storage';
import type { ExtensionSettings, RuntimeMessage } from '../types/vocab';

const HOST_ID = 'ai-vocab-remember-root';
const SVG_NS = 'http://www.w3.org/2000/svg';

const SHADOW_STYLES = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Noto Sans JP", sans-serif;
    color: #0f172a;
    line-height: 1.5;
  }

  * {
    box-sizing: border-box;
  }

  .avr-floating-btn {
    position: fixed;
    z-index: 2147483646;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border-radius: 9999px;
    border: 1px solid rgba(79, 70, 229, 0.25);
    background: #4f46e5;
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.22);
    transition: transform 0.12s ease, background-color 0.12s ease;
    user-select: none;
  }

  .avr-floating-btn:hover {
    background: #4338ca;
    transform: translateY(-1px);
  }

  .avr-floating-btn:active {
    transform: translateY(0);
  }

  .avr-floating-btn svg {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .avr-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    background: rgba(15, 23, 42, 0.45);
    backdrop-filter: blur(2px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }

  .avr-modal {
    width: 100%;
    max-width: 480px;
    background: #ffffff;
    border-radius: 14px;
    box-shadow: 0 20px 50px rgba(15, 23, 42, 0.28);
    border: 1px solid #e2e8f0;
    overflow: hidden;
    animation: avr-pop 0.14s ease-out;
  }

  @keyframes avr-pop {
    from {
      opacity: 0;
      transform: scale(0.96) translateY(6px);
    }
    to {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  .avr-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    border-bottom: 1px solid #e2e8f0;
    background: #f8fafc;
  }

  .avr-title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #0f172a;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .avr-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 9999px;
    background: #eef2ff;
    color: #4f46e5;
  }

  .avr-close {
    background: transparent;
    border: none;
    color: #64748b;
    cursor: pointer;
    font-size: 18px;
    line-height: 1;
    padding: 4px 6px;
    border-radius: 6px;
  }

  .avr-close:hover {
    background: #e2e8f0;
    color: #0f172a;
  }

  .avr-body {
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 75vh;
    overflow-y: auto;
  }

  .avr-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .avr-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .avr-label {
    font-size: 12px;
    font-weight: 600;
    color: #334155;
  }

  .avr-required {
    color: #ef4444;
    margin-left: 2px;
  }

  .avr-swap-btn {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #334155;
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 6px;
    cursor: pointer;
  }

  .avr-swap-btn:hover {
    background: #e2e8f0;
  }

  .avr-input,
  .avr-textarea {
    width: 100%;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 13px;
    font-family: inherit;
    color: #0f172a;
    background: #ffffff;
    outline: none;
    transition: border-color 0.12s ease, box-shadow 0.12s ease;
  }

  .avr-input:focus,
  .avr-textarea:focus {
    border-color: #4f46e5;
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
  }

  .avr-textarea {
    resize: vertical;
    min-height: 92px;
    line-height: 1.55;
  }

  .avr-error {
    font-size: 12px;
    color: #dc2626;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 8px;
    padding: 7px 10px;
  }

  .avr-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 18px;
    border-top: 1px solid #e2e8f0;
    background: #f8fafc;
  }

  .avr-hint {
    font-size: 11px;
    color: #64748b;
  }

  .avr-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .avr-btn {
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    padding: 7px 14px;
    cursor: pointer;
    border: 1px solid transparent;
    transition: background-color 0.12s ease;
  }

  .avr-btn-secondary {
    background: #ffffff;
    border-color: #cbd5e1;
    color: #334155;
  }

  .avr-btn-secondary:hover {
    background: #f1f5f9;
  }

  .avr-btn-primary {
    background: #4f46e5;
    color: #ffffff;
  }

  .avr-btn-primary:hover {
    background: #4338ca;
  }

  .avr-btn-primary:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .avr-toast {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 2147483647;
    background: #0f172a;
    color: #ffffff;
    padding: 10px 16px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.3);
    animation: avr-pop 0.15s ease-out;
  }
`;

let shadowRoot: ShadowRoot | null = null;
let floatingBtn: HTMLButtonElement | null = null;
let modalBackdrop: HTMLDivElement | null = null;
let activeModalCleanup: (() => void) | null = null;
let currentSettings: ExtensionSettings = DEFAULT_SETTINGS;
let lastSelectedText = '';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createBookmarkIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z');
  svg.appendChild(path);
  return svg;
}

function ensureShadowRoot(): ShadowRoot {
  if (shadowRoot) return shadowRoot;
  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    document.documentElement.appendChild(host);
  }
  shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  if (!shadowRoot.querySelector('style')) {
    const style = document.createElement('style');
    style.textContent = SHADOW_STYLES;
    shadowRoot.appendChild(style);
  }
  return shadowRoot;
}

function shouldShowFloatingButton(): boolean {
  if (currentSettings.floatingButtonMode === 'off') return false;
  if (currentSettings.floatingButtonMode === 'all-sites') return true;
  return isAiChatHost(window.location.hostname);
}

function removeFloatingButton(): void {
  if (floatingBtn) {
    floatingBtn.remove();
    floatingBtn = null;
  }
}

function showToast(message: string): void {
  const root = ensureShadowRoot();
  const toast = el('div', 'avr-toast', message);
  root.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 2600);
}

function closeModal(): void {
  if (activeModalCleanup) {
    const cleanup = activeModalCleanup;
    activeModalCleanup = null;
    cleanup();
  }
  if (modalBackdrop) {
    modalBackdrop.remove();
    modalBackdrop = null;
  }
}

function openSaveModal(selectedText: string, sourceUrl: string): void {
  removeFloatingButton();
  closeModal();

  const root = ensureShadowRoot();
  const initial = classifySelection(selectedText);
  const t = getMessages(resolveLocale(currentSettings.language));

  const backdrop = el('div', 'avr-backdrop');
  const modal = el('div', 'avr-modal');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');

  // Header
  const header = el('div', 'avr-header');
  const title = el('h2', 'avr-title');
  title.append(el('span', undefined, t.modalTitle), el('span', 'avr-badge', 'AI Vocab Remember'));
  const closeBtn = el('button', 'avr-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', t.closeLabel);
  header.append(title, closeBtn);

  // Form
  const form = el('form', 'avr-form');
  const body = el('div', 'avr-body');

  // Term field
  const termField = el('div', 'avr-field');
  const termLabelRow = el('div', 'avr-label-row');
  const termLabel = el('label', 'avr-label');
  termLabel.htmlFor = 'avr-term';
  termLabel.append(document.createTextNode(t.termLabel), el('span', 'avr-required', '*'));
  const swapBtn = el('button', 'avr-swap-btn', t.swapFullBtn);
  swapBtn.type = 'button';
  swapBtn.title = t.swapTitle;
  termLabelRow.append(termLabel, swapBtn);

  const termInput = el('input', 'avr-input');
  termInput.id = 'avr-term';
  termInput.type = 'text';
  termInput.placeholder = t.termPlaceholder;
  termInput.value = initial.term;
  termField.append(termLabelRow, termInput);

  // Explanation field
  const expField = el('div', 'avr-field');
  const expLabel = el('label', 'avr-label');
  expLabel.htmlFor = 'avr-explanation';
  expLabel.append(document.createTextNode(t.explanationLabel), el('span', 'avr-required', '*'));
  const explanationInput = el('textarea', 'avr-textarea');
  explanationInput.id = 'avr-explanation';
  explanationInput.rows = 5;
  explanationInput.placeholder = t.explanationPlaceholder;
  explanationInput.value = initial.explanation;
  expField.append(expLabel, explanationInput);

  // Context field
  const ctxField = el('div', 'avr-field');
  const ctxLabel = el('label', 'avr-label', t.contextLabel);
  ctxLabel.htmlFor = 'avr-context';
  const contextInput = el('input', 'avr-input');
  contextInput.id = 'avr-context';
  contextInput.type = 'text';
  contextInput.placeholder = t.contextPlaceholder;
  ctxField.append(ctxLabel, contextInput);

  // URL field
  const urlField = el('div', 'avr-field');
  const urlLabel = el('label', 'avr-label', t.sourceUrlLabel);
  urlLabel.htmlFor = 'avr-url';
  const urlInput = el('input', 'avr-input');
  urlInput.id = 'avr-url';
  urlInput.type = 'url';
  urlInput.placeholder = t.urlPlaceholder;
  urlInput.value = sourceUrl;
  urlField.append(urlLabel, urlInput);

  // Error box
  const errorBox = el('div', 'avr-error');
  errorBox.style.display = 'none';

  body.append(termField, expField, ctxField, urlField, errorBox);

  // Footer
  const footer = el('div', 'avr-footer');
  const hint = el('span', 'avr-hint', t.shortcutSaveHint);
  const actions = el('div', 'avr-actions');
  const cancelBtn = el('button', 'avr-btn avr-btn-secondary', t.cancel);
  cancelBtn.type = 'button';
  const submitBtn = el('button', 'avr-btn avr-btn-primary', t.save);
  submitBtn.type = 'submit';
  actions.append(cancelBtn, submitBtn);
  footer.append(hint, actions);

  form.append(body, footer);
  modal.append(header, form);
  backdrop.appendChild(modal);
  root.appendChild(backdrop);
  modalBackdrop = backdrop;

  if (!initial.term) {
    termInput.focus();
  } else {
    explanationInput.focus();
  }

  const showError = (msg: string) => {
    errorBox.textContent = msg;
    errorBox.style.display = 'block';
  };

  swapBtn.addEventListener('click', () => {
    const prevTerm = termInput.value;
    termInput.value = explanationInput.value;
    explanationInput.value = prevTerm;
  });

  // モーダル内のキー入力が背後ページ（YouTube/GitHub/ChatGPT等）のショートカットを誤爆させないよう遮断
  const stopBubble = (e: Event) => {
    e.stopPropagation();
  };
  modal.addEventListener('keydown', stopBubble);
  modal.addEventListener('keyup', stopBubble);
  modal.addEventListener('keypress', stopBubble);

  const onKeyDown = (e: KeyboardEvent) => {
    // 日本語IMEの変換中（変換確定Enter / 変換キャンセルEsc）はショートカットを発火させない
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      form.requestSubmit();
    }
  };
  document.addEventListener('keydown', onKeyDown, true);
  activeModalCleanup = () => {
    document.removeEventListener('keydown', onKeyDown, true);
  };

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) {
      closeModal();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorBox.style.display = 'none';

    const term = termInput.value.trim();
    const explanation = explanationInput.value.trim();
    if (!term) {
      showError(t.errTermRequired);
      termInput.focus();
      return;
    }
    if (!explanation) {
      showError(t.errExplanationRequired);
      explanationInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = t.saving;

    const msg: RuntimeMessage = {
      type: 'SAVE_CARD',
      payload: {
        term,
        explanation,
        context: contextInput.value.trim() || undefined,
        sourceUrl: urlInput.value.trim() || undefined,
      },
    };

    try {
      chrome.runtime.sendMessage(msg, (response: { ok?: boolean; error?: string } | undefined) => {
        if (chrome.runtime.lastError || !response?.ok) {
          submitBtn.disabled = false;
          submitBtn.textContent = t.save;
          showError(response?.error ?? chrome.runtime.lastError?.message ?? t.errSaveFailed);
          return;
        }
        closeModal();
        const shortTerm = `${term.slice(0, 24)}${term.length > 24 ? '…' : ''}`;
        showToast(t.toastSaved(shortTerm));
      });
    } catch {
      submitBtn.disabled = false;
      submitBtn.textContent = t.save;
      showError(t.errContextInvalidated);
    }
  });
}

function isEditableElement(node: Node | null): boolean {
  const elNode = node instanceof HTMLElement ? node : node?.parentElement;
  if (!elNode) return false;
  const tag = elNode.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || elNode.isContentEditable;
}

/**
 * 選択範囲に KaTeX / MathML の数式が含まれている場合、
 * 表示用DOMの二重テキストを避けて元の TeX ソース（$...$ / $$...$$）に復元して抽出する。
 */
function extractSelectionWithTex(selection: Selection): string {
  if (selection.rangeCount === 0) return selection.toString().trim();

  const range = selection.getRangeAt(0);
  const fragment = range.cloneContents();
  const container = document.createElement('div');
  container.appendChild(fragment);

  let replaced = false;

  container.querySelectorAll('.katex-display').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const tex = annotation?.textContent?.trim();
    if (tex) {
      node.replaceWith(document.createTextNode(`\n$$${tex}$$\n`));
      replaced = true;
    }
  });

  container.querySelectorAll('.katex').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const tex = annotation?.textContent?.trim();
    if (tex) {
      node.replaceWith(document.createTextNode(`$${tex}$`));
      replaced = true;
    }
  });

  container.querySelectorAll('[data-math]').forEach((node) => {
    const tex = node.getAttribute('data-math')?.trim();
    if (tex) {
      const isDisplay =
        node.classList.contains('math-block') ||
        node.tagName.toLowerCase() === 'div' ||
        node.getAttribute('data-display') === 'true';
      node.replaceWith(document.createTextNode(isDisplay ? `\n$$${tex}$$\n` : `$${tex}$`));
      replaced = true;
    }
  });

  container.querySelectorAll('math').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const tex = annotation?.textContent?.trim();
    if (tex) {
      const isDisplay = node.getAttribute('display') === 'block';
      node.replaceWith(document.createTextNode(isDisplay ? `\n$$${tex}$$\n` : `$${tex}$`));
      replaced = true;
    }
  });

  if (!replaced) {
    return selection.toString().trim();
  }

  const text = (container.innerText || container.textContent || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || selection.toString().trim();
}

function handleSelectionChange(): void {
  if (modalBackdrop || !shouldShowFloatingButton()) {
    removeFloatingButton();
    return;
  }

  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    removeFloatingButton();
    return;
  }

  if (isEditableElement(selection.anchorNode)) {
    removeFloatingButton();
    return;
  }

  const text = extractSelectionWithTex(selection);
  if (text.length < 2) {
    removeFloatingButton();
    return;
  }

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    removeFloatingButton();
    return;
  }

  lastSelectedText = text;
  const root = ensureShadowRoot();
  removeFloatingButton();

  const t = getMessages(resolveLocale(currentSettings.language));
  const btn = el('button', 'avr-floating-btn');
  btn.type = 'button';
  btn.append(createBookmarkIcon(), el('span', undefined, t.floatingSaveBtn));

  const top = Math.max(8, Math.min(window.innerHeight - 44, rect.bottom + 8));
  const left = Math.max(8, Math.min(window.innerWidth - 140, rect.right - 60));
  btn.style.top = `${top}px`;
  btn.style.left = `${left}px`;

  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openSaveModal(lastSelectedText, window.location.href);
  });

  root.appendChild(btn);
  floatingBtn = btn;
}

async function init(): Promise<void> {
  try {
    currentSettings = await getSettings();
  } catch {
    currentSettings = DEFAULT_SETTINGS;
  }

  try {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes[STORAGE_KEYS.SETTINGS]?.newValue) {
        currentSettings = {
          ...DEFAULT_SETTINGS,
          ...(changes[STORAGE_KEYS.SETTINGS].newValue as Partial<ExtensionSettings>),
        };
        if (!shouldShowFloatingButton()) {
          removeFloatingButton();
        }
      }
    });

    chrome.runtime.onMessage.addListener((message: RuntimeMessage) => {
      if (message.type === 'OPEN_SAVE_MODAL') {
        const selection = window.getSelection();
        const extracted =
          selection && !selection.isCollapsed ? extractSelectionWithTex(selection) : '';
        openSaveModal(
          extracted || message.payload.selectedText,
          message.payload.sourceUrl || window.location.href,
        );
      }
    });
  } catch {
    // 拡張コンテキストが無効化されている場合は静かに無視
  }

  document.addEventListener('mouseup', (e) => {
    if (!shouldShowFloatingButton() || modalBackdrop) return;
    if (e.target instanceof HTMLElement && e.target.id === HOST_ID) return;
    window.setTimeout(handleSelectionChange, 10);
  });

  document.addEventListener('mousedown', (e) => {
    if (!floatingBtn) return;
    if (e.target instanceof HTMLElement && e.target.id === HOST_ID) return;
    removeFloatingButton();
  });

  document.addEventListener(
    'scroll',
    () => {
      if (floatingBtn) removeFloatingButton();
    },
    { passive: true },
  );
}

void init();
