import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseColor } from '../domain/adaptation/ColorParser';
import { ColorFormatKind, detectColorFormat, formatColor, toParseableColor } from './ColorFormat';

const PINK = { r: 249, g: 42, b: 173 };

describe('detectColorFormat', () => {
  it.each([
    ['#2a2139', ColorFormatKind.Hex, null],
    ['#2a213980', ColorFormatKind.Hex, '0.502'],
    ['rgb(42, 33, 57)', ColorFormatKind.RgbFunction, null],
    ['rgba(0, 0, 0, 0.1)', ColorFormatKind.RgbFunction, '0.1'],
    ['rgb(0 0 0 / 10%)', ColorFormatKind.RgbFunction, '10%'],
    ['hsl(48 33.3% 97.1%)', ColorFormatKind.HslFunction, null],
    ['48 33.3% 97.1%', ColorFormatKind.BareHsl, null],
    ['210deg 40% 50% / 0.4', ColorFormatKind.BareHsl, '0.4'],
    ['255 255 255', ColorFormatKind.BareRgb, null],
    ['13, 110, 253', ColorFormatKind.BareRgb, null],
    ['oklch(0.97 0.01 90)', ColorFormatKind.OpaqueColor, null],
  ])('reads %s as %s', (value, kind, alpha) => {
    expect(detectColorFormat(value)).toMatchObject({ kind, alpha });
  });

  it.each(['16px', '0.5rem', 'Inter, sans-serif', 'var(--x)', '', '1 2', 'bold'])(
    'treats %j as not a colour',
    (value) => {
      expect(detectColorFormat(value)).toBeNull();
    },
  );
});

describe('formatColor keeps the site shape', () => {
  it.each([
    ['#ffffff', '#f92aad'],
    ['#ffffff80', '#f92aad80'],
    ['rgb(1, 2, 3)', 'rgb(249, 42, 173)'],
    ['rgba(1, 2, 3, 0.5)', 'rgba(249, 42, 173, 0.5)'],
    ['rgb(1 2 3 / 50%)', 'rgb(249 42 173 / 50%)'],
    ['13, 110, 253', '249, 42, 173'],
    ['255 255 255', '249 42 173'],
    ['oklch(0.97 0.01 90)', '#f92aad'],
  ])('%s becomes %s', (original, expected) => {
    const format = detectColorFormat(original);
    expect(format).not.toBeNull();
    if (format !== null) expect(formatColor(PINK, format)).toBe(expected);
  });

  it('writes bare HSL channels for bare HSL input', () => {
    const format = detectColorFormat('48 33.3% 97.1%');
    if (format === null) throw new Error('format expected');
    expect(formatColor(PINK, format)).toBe('322 94.5% 57.1%');
  });
});

describe('round trip', () => {
  const rgb = fc.record({
    r: fc.integer({ min: 0, max: 255 }),
    g: fc.integer({ min: 0, max: 255 }),
    b: fc.integer({ min: 0, max: 255 }),
  });
  const samples = [
    '#000000',
    'rgb(0, 0, 0)',
    'rgb(0 0 0 / 0.5)',
    'hsl(0, 0%, 0%)',
    '0 0% 0%',
    '0 0 0',
    '0, 0, 0',
  ];

  it('a colour written in any supported shape reads back as the same colour', () => {
    fc.assert(
      fc.property(rgb, fc.constantFrom(...samples), (color, sample) => {
        const format = detectColorFormat(sample);
        if (format === null) return false;
        const back = parseColor(toParseableColor(formatColor(color, format)));
        if (back === null) return false;
        // HSL is written to one decimal place, so allow one step per channel.
        return (
          Math.abs(back.r - color.r) <= 1 &&
          Math.abs(back.g - color.g) <= 1 &&
          Math.abs(back.b - color.b) <= 1
        );
      }),
    );
  });
});

describe('toParseableColor', () => {
  it.each([
    ['48 33.3% 97.1%', 'hsl(48, 33.3%, 97.1%)'],
    ['255 255 255', 'rgb(255, 255, 255)'],
    ['rgb(1 2 3 / 50%)', 'rgb(1, 2, 3)'],
    ['#abc', '#abc'],
    ['16px', '16px'],
  ])('%s -> %s', (value, expected) => {
    expect(toParseableColor(value)).toBe(expected);
  });
});
