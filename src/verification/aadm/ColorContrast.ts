import { parseColor, type RgbColor } from '../../domain/adaptation/ColorParser';

/**
 * WCAG 2.x contrast ratio between two CSS colours, from 1 (identical
 * luminance) to 21 (black on white). Colours are read with AADM's own
 * ColorParser so the verifier and the product agree on what a value means.
 */
export function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(requireColor(foreground));
  const backgroundLuminance = relativeLuminance(requireColor(background));
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function requireColor(value: string): RgbColor {
  const rgb = parseColor(value);
  if (rgb === null) throw new Error(`Cannot measure contrast of unparseable colour "${value}"`);
  return rgb;
}

function relativeLuminance({ r, g, b }: RgbColor): number {
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

function linearChannel(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}
