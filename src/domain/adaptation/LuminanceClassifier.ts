import { AadmVariableRole } from './AadmVariableRole';
import type { RgbColor } from './ColorParser';

interface HslColor {
  readonly h: number; // 0–360
  readonly s: number; // 0–1
  readonly l: number; // 0–1
}

function rgbToHsl(rgb: RgbColor): HslColor {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) return { h: 0, s: 0, l };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;

  return { h: h * 360, s, l };
}

/**
 * Classifies an RGB color into candidate AadmVariableRoles based on
 * hue, saturation, and lightness analysis.
 *
 * Returns a single-element array when the color clearly belongs to one role
 * (AutoMapper treats this as Medium confidence). Returns a multi-element
 * array when multiple roles are plausible (AutoMapper treats this as
 * Ambiguous). Returns an empty array when no classification is possible
 * (e.g., pure mid-tone neutrals).
 *
 * Luminance analysis reliably identifies semantic colors (error, success,
 * warning) and accents. It is intentionally conservative for neutral
 * surfaces and text because the same luminance value can represent either a
 * background or a text color depending on whether the site uses a light or
 * dark theme.
 */
export function classifyCandidates(rgb: RgbColor): ReadonlyArray<AadmVariableRole> {
  const { h, s, l } = rgbToHsl(rgb);

  // Semantic and accent colors: identified by high saturation + mid-range lightness.
  // These are the clearest single-candidate results.
  if (s > 0.55 && l >= 0.25 && l <= 0.70) {
    if ((h >= 0 && h <= 20) || h >= 345) return [AadmVariableRole.Error];
    if (h > 20 && h <= 60) return [AadmVariableRole.Warning];
    if (h > 60 && h <= 155) return [AadmVariableRole.Success];
    if (h > 155 && h <= 200) return [AadmVariableRole.TextAccent]; // cyan / teal
    // blue, purple, pink, magenta (200–345)
    return [AadmVariableRole.AccentPrimary];
  }

  // Very high saturation outside the mid-range: still likely accent, but
  // cannot distinguish AccentPrimary from TextAccent without context.
  if (s > 0.75) {
    return [AadmVariableRole.AccentPrimary, AadmVariableRole.TextAccent];
  }

  // Low saturation, low-to-mid lightness: typical border range.
  if (s < 0.15 && l >= 0.05 && l <= 0.30) {
    return [AadmVariableRole.BorderDefault, AadmVariableRole.BorderSubtle];
  }

  // Neutral high-lightness: could be a light background or inverse/primary text.
  if (l > 0.80) {
    return [AadmVariableRole.BgBase, AadmVariableRole.TextPrimary, AadmVariableRole.TextInverse];
  }

  // Neutral very-low-lightness: dark bg or dark text — context needed.
  if (l < 0.10) {
    return [AadmVariableRole.BgBase, AadmVariableRole.BgSunken, AadmVariableRole.TextPrimary];
  }

  // Mid-tone neutrals: too ambiguous for luminance alone.
  return [AadmVariableRole.TextSecondary, AadmVariableRole.BorderDefault];
}
