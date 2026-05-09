import { describe, expect, it } from 'vitest';
import { parseColor } from './ColorParser';

describe('ColorParser', () => {
  describe('parseColor — null / empty inputs', () => {
    it('returns null for null', () => expect(parseColor(null)).toBeNull());
    it('returns null for undefined', () => expect(parseColor(undefined)).toBeNull());
    it('returns null for empty string', () => expect(parseColor('')).toBeNull());
    it('returns null for whitespace-only string', () => expect(parseColor('   ')).toBeNull());
  });

  describe('parseColor — non-color values', () => {
    // TODO: What about REMs, EMs, Percentages, viewport dims, etc?
    it('returns null for a pixel value', () => expect(parseColor('16px')).toBeNull());
    it('returns null for a var() reference', () => expect(parseColor('var(--other)')).toBeNull());
    it('returns null for a keyword non-color', () => expect(parseColor('bold')).toBeNull());
    it('returns null for a font family', () => expect(parseColor('Inter, sans-serif')).toBeNull());
  });

  describe('parseColor — 6-digit hex', () => {
    it('parses black', () => expect(parseColor('#000000')).toEqual({ r: 0, g: 0, b: 0 }));
    it('parses white', () => expect(parseColor('#ffffff')).toEqual({ r: 255, g: 255, b: 255 }));
    it('parses uppercase hex', () => expect(parseColor('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255 }));
    it('parses Synthwave BgBase', () =>
      expect(parseColor('#2a2139')).toEqual({ r: 42, g: 33, b: 57 }));
    it('parses Synthwave AccentPrimary', () =>
      expect(parseColor('#f92aad')).toEqual({ r: 249, g: 42, b: 173 }));
  });

  describe('parseColor — 3-digit hex shorthand', () => {
    it('expands #fff to #ffffff', () =>
      expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 }));
    it('expands #000 to #000000', () =>
      expect(parseColor('#000')).toEqual({ r: 0, g: 0, b: 0 }));
    it('expands #f0f to #ff00ff', () =>
      expect(parseColor('#f0f')).toEqual({ r: 255, g: 0, b: 255 }));
  });

  describe('parseColor — 8-digit hex (ignores alpha)', () => {
    it('parses #rrggbbaa and ignores alpha', () =>
      expect(parseColor('#2a213980')).toEqual({ r: 42, g: 33, b: 57 }));
  });

  describe('parseColor — rgb()', () => {
    it('parses rgb(0, 0, 0)', () =>
      expect(parseColor('rgb(0, 0, 0)')).toEqual({ r: 0, g: 0, b: 0 }));
    it('parses rgb(255, 255, 255)', () =>
      expect(parseColor('rgb(255, 255, 255)')).toEqual({ r: 255, g: 255, b: 255 }));
    it('parses rgb without spaces', () =>
      expect(parseColor('rgb(42,33,57)')).toEqual({ r: 42, g: 33, b: 57 }));
  });

  describe('parseColor — rgba()', () => {
    it('parses rgba and ignores alpha channel', () =>
      expect(parseColor('rgba(42, 33, 57, 0.5)')).toEqual({ r: 42, g: 33, b: 57 }));
  });

  describe('parseColor — hsl()', () => {
    it('parses hsl(0, 0%, 0%) as black', () => {
      const result = parseColor('hsl(0, 0%, 0%)');
      expect(result).toEqual({ r: 0, g: 0, b: 0 });
    });
    it('parses hsl(0, 0%, 100%) as white', () => {
      const result = parseColor('hsl(0, 0%, 100%)');
      expect(result).toEqual({ r: 255, g: 255, b: 255 });
    });
    it('parses hsl(0, 100%, 50%) as pure red', () => {
      const result = parseColor('hsl(0, 100%, 50%)');
      expect(result).not.toBeNull();
      expect(result!.r).toBeGreaterThan(240);
      expect(result!.g).toBeLessThan(15);
      expect(result!.b).toBeLessThan(15);
    });
  });
});
