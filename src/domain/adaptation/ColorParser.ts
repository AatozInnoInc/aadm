/**
 * RGB color — channels in the range [0, 255].
 */
export interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/**
 * Parses a CSS color string into an RgbColor.
 *
 * Returns null for:
 * - null / undefined / empty input
 * - unresolved var() references
 * - non-color values (e.g. "16px", "bold")
 * - formats not yet supported (named colors, color-mix(), etc.)
 *
 * Supported formats: #RGB, #RGBA, #RRGGBB, #RRGGBBAA, rgb(), rgba(), hsl(), hsla()
 */
export function parseColor(value: string | null | undefined): RgbColor | null {
  if (value == null || value.trim() === '') return null;

  const v = value.trim();

  return parseHex(v) ?? parseRgb(v) ?? parseHsl(v);
}

function parseHex(v: string): RgbColor | null {
  const match = /^#([0-9a-f]{3,8})$/i.exec(v);
  if (match === null) return null;

  const hex = match[1];
  if (hex === undefined) return null;

  if (hex.length === 3 || hex.length === 4) {
    return {
      r: parseInt(hex.substring(0, 1).repeat(2), 16),
      g: parseInt(hex.substring(1, 2).repeat(2), 16),
      b: parseInt(hex.substring(2, 3).repeat(2), 16),
    };
  }

  if (hex.length === 6 || hex.length === 8) {
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
    };
  }

  return null;
}

function parseRgb(v: string): RgbColor | null {
  const match = /^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)/i.exec(v);
  if (match === null) return null;

  const parseChannel = (raw: string | undefined): number | null => {
    if (raw == null) return null;
    const n = parseFloat(raw);
    return raw.endsWith('%') ? Math.round(n * 2.55) : Math.round(n);
  };

  const r = parseChannel(match[1]);
  const g = parseChannel(match[2]);
  const b = parseChannel(match[3]);

  if (r === null || g === null || b === null) return null;
  return { r, g, b };
}

function parseHsl(v: string): RgbColor | null {
  const match = /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/i.exec(v);
  if (match === null) return null;

  const h = parseFloat(match[1] ?? '0');
  const s = parseFloat(match[2] ?? '0') / 100;
  const l = parseFloat(match[3] ?? '0') / 100;

  return hslToRgb(h, s, l);
}

function hslToRgb(h: number, s: number, l: number): RgbColor {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}
