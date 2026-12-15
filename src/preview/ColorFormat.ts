import type { RgbColor } from '../domain/adaptation/ColorParser';

/**
 * How a site writes a colour into a CSS custom property.
 *
 * The live preview replaces a variable's value with a theme colour. The new
 * value must keep the old one's shape, because the site's stylesheets consume
 * the variable in that shape: `hsl(var(--bg))` breaks if `--bg` becomes a hex
 * code, and `rgba(var(--fg-rgb), 0.5)` breaks if `--fg-rgb` gains `rgb()`.
 */
export enum ColorFormatKind {
  Hex = 'hex',
  RgbFunction = 'rgb-function',
  HslFunction = 'hsl-function',
  /** HSL channels with no function around them, e.g. `48 33% 97%` (Tailwind style). */
  BareHsl = 'bare-hsl',
  /** RGB channels with no function around them, e.g. `255 255 255` or `255, 255, 255`. */
  BareRgb = 'bare-rgb',
  /** A whole colour AADM cannot read yet (oklch(), lab(), color()); replaced with hex. */
  OpaqueColor = 'opaque-color',
}

export interface ColorFormat {
  readonly kind: ColorFormatKind;
  /** Alpha as written, e.g. `0.5` or `50%`. Kept on the new value so translucent layers stay translucent. */
  readonly alpha: string | null;
  /** True when the original used commas between channels (legacy syntax). */
  readonly commaSeparated: boolean;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const COLOR_FUNCTION = /^(rgba?|hsla?)\(\s*(.+?)\s*\)$/i;
const BARE_HSL = /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*([\d.]+%?))?$/i;
const BARE_RGB_SPACED = /^\d{1,3}\s+\d{1,3}\s+\d{1,3}(?:\s*\/\s*([\d.]+%?))?$/;
const BARE_RGB_COMMAS = /^\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}$/;
const OPAQUE_COLOR_FUNCTION = /^(oklch|oklab|lab|lch|hwb|color)\(/i;

/** Returns the format of a colour value, or null when the value is not a colour this module can rewrite. */
export function detectColorFormat(value: string | null | undefined): ColorFormat | null {
  if (value == null || value.trim() === '') return null;
  const v = value.trim();

  const hex = HEX.exec(v);
  if (hex !== null)
    return { kind: ColorFormatKind.Hex, alpha: hexAlpha(hex[1] ?? ''), commaSeparated: false };

  const fn = COLOR_FUNCTION.exec(v);
  if (fn !== null) return functionFormat(fn[1] ?? '', fn[2] ?? '');

  const bareHsl = BARE_HSL.exec(v);
  if (bareHsl !== null)
    return { kind: ColorFormatKind.BareHsl, alpha: bareHsl[1] ?? null, commaSeparated: false };

  const bareRgb = BARE_RGB_SPACED.exec(v);
  if (bareRgb !== null)
    return { kind: ColorFormatKind.BareRgb, alpha: bareRgb[1] ?? null, commaSeparated: false };

  if (BARE_RGB_COMMAS.test(v))
    return { kind: ColorFormatKind.BareRgb, alpha: null, commaSeparated: true };

  if (OPAQUE_COLOR_FUNCTION.test(v))
    return { kind: ColorFormatKind.OpaqueColor, alpha: null, commaSeparated: false };

  return null;
}

/**
 * Rewrites a value in a form AADM's ColorParser reads (hex or legacy comma
 * syntax), so the luminance pass can classify colours written in modern or
 * bare syntax. Returns the value unchanged when no rewrite applies.
 */
export function toParseableColor(value: string): string {
  const v = value.trim();
  const format = detectColorFormat(v);
  if (format === null) return value;

  const channels = splitChannels(v);
  if (format.kind === ColorFormatKind.BareHsl)
    return `hsl(${channels[0] ?? '0'}, ${channels[1] ?? '0%'}, ${channels[2] ?? '0%'})`;
  if (format.kind === ColorFormatKind.BareRgb) return `rgb(${channels.slice(0, 3).join(', ')})`;
  if (format.kind === ColorFormatKind.RgbFunction || format.kind === ColorFormatKind.HslFunction) {
    const name = format.kind === ColorFormatKind.RgbFunction ? 'rgb' : 'hsl';
    const inner = COLOR_FUNCTION.exec(v)?.[2] ?? '';
    return `${name}(${splitChannels(inner).slice(0, 3).join(', ')})`;
  }
  return value;
}

/** Writes an RGB colour in the given format, keeping the original's alpha. */
export function formatColor(color: RgbColor, format: ColorFormat): string {
  switch (format.kind) {
    case ColorFormatKind.Hex:
    case ColorFormatKind.OpaqueColor:
      return toHex(color) + hexAlphaSuffix(format.alpha);
    case ColorFormatKind.RgbFunction:
      return functionText('rgb', rgbChannels(color), format);
    case ColorFormatKind.HslFunction:
      return functionText('hsl', hslChannels(color), format);
    case ColorFormatKind.BareHsl:
      return withSlashAlpha(hslChannels(color).join(' '), format.alpha);
    case ColorFormatKind.BareRgb:
      return format.commaSeparated
        ? rgbChannels(color).join(', ')
        : withSlashAlpha(rgbChannels(color).join(' '), format.alpha);
  }
}

function functionFormat(name: string, inner: string): ColorFormat {
  const kind = name.toLowerCase().startsWith('rgb')
    ? ColorFormatKind.RgbFunction
    : ColorFormatKind.HslFunction;
  const commaSeparated = inner.includes(',');
  const channels = splitChannels(inner);
  return { kind, alpha: channels[3] ?? null, commaSeparated };
}

/** Splits `a b c / d` or `a, b, c, d` into its channels; the alpha is the fourth entry. */
function splitChannels(text: string): string[] {
  return text
    .replace('/', ' ')
    .split(/[\s,]+/)
    .filter((part) => part.length > 0);
}

function functionText(name: 'rgb' | 'hsl', channels: string[], format: ColorFormat): string {
  if (format.commaSeparated) {
    return format.alpha === null
      ? `${name}(${channels.join(', ')})`
      : `${name}a(${channels.join(', ')}, ${format.alpha})`;
  }
  return `${name}(${withSlashAlpha(channels.join(' '), format.alpha)})`;
}

function withSlashAlpha(text: string, alpha: string | null): string {
  return alpha === null ? text : `${text} / ${alpha}`;
}

function hexAlpha(digits: string): string | null {
  if (digits.length === 4) return (parseInt(digits.substring(3).repeat(2), 16) / 255).toFixed(3);
  if (digits.length === 8) return (parseInt(digits.substring(6), 16) / 255).toFixed(3);
  return null;
}

function hexAlphaSuffix(alpha: string | null): string {
  if (alpha === null) return '';
  const fraction = alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha);
  return Math.round(Math.min(Math.max(fraction, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0');
}

function toHex(color: RgbColor): string {
  return '#' + [color.r, color.g, color.b].map((c) => c.toString(16).padStart(2, '0')).join('');
}

function rgbChannels(color: RgbColor): string[] {
  return [String(color.r), String(color.g), String(color.b)];
}

function hslChannels(color: RgbColor): string[] {
  const r = color.r / 255;
  const g = color.g / 255;
  const b = color.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;

  let hue = 0;
  let saturation = 0;
  if (delta > 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }

  return [
    String(round1(hue)),
    `${String(round1(saturation * 100))}%`,
    `${String(round1(lightness * 100))}%`,
  ];
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
