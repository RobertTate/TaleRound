import { describe, expect, it } from 'vitest';
import { AUTO, THEMES, parseChoice, resolveTheme } from './themes';

describe('themes', () => {
  it('has unique ids, and at least one light and one dark theme for "auto" to pick from', () => {
    expect(new Set(THEMES.map(t => t.id)).size).toBe(THEMES.length);
    expect(THEMES.some(t => !t.dark)).toBe(true);
    expect(THEMES.some(t => t.dark)).toBe(true);
    expect(THEMES.some(t => t.id === AUTO)).toBe(false);
  });

  it('keeps a saved theme it knows, and treats anything else as "auto"', () => {
    expect(parseChoice('dark')).toBe('dark');
    expect(parseChoice('starry')).toBe('starry');
    expect(parseChoice(null)).toBe(AUTO);
    expect(parseChoice('')).toBe(AUTO);
    expect(parseChoice('a-theme-that-was-removed')).toBe(AUTO);
  });

  it('follows the system on "auto", and ignores it once a theme is picked', () => {
    expect(resolveTheme(AUTO, false).id).toBe('light');
    expect(resolveTheme(AUTO, true).id).toBe('dark');
    expect(resolveTheme('starry', false).id).toBe('starry');
    expect(resolveTheme('light', true).id).toBe('light');
  });
});
