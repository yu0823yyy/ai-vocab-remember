import { describe, expect, it } from 'vitest';
import { sanitizeHttpUrl } from './url';

describe('sanitizeHttpUrl', () => {
  it('http/https のURLを許可する', () => {
    expect(sanitizeHttpUrl('https://chatgpt.com/c/123')).toBe('https://chatgpt.com/c/123');
    expect(sanitizeHttpUrl('http://example.com/page')).toBe('http://example.com/page');
  });

  it('javascript: や data: などの危険なスキームを拒否する', () => {
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(sanitizeHttpUrl('not-a-url')).toBeUndefined();
    expect(sanitizeHttpUrl('')).toBeUndefined();
    expect(sanitizeHttpUrl(undefined)).toBeUndefined();
  });
});
