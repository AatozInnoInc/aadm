import type { CSSVariableName } from '../../shared/primitives';
import { AadmVariableRole } from './AadmVariableRole';

interface AliasRule {
  /** Predicate against the lowercased variable name with "--" stripped. */
  readonly test: (name: string) => boolean;
  readonly role: AadmVariableRole;
}

/**
 * Term helpers used below:
 *   has(a, b, …)   — name contains every listed substring
 *   words(a, b, …) — name has every listed term as a whole word
 *   exact(a)       — name equals a exactly
 *   onFill(a)      — text drawn on the solid fill named a
 */
const has =
  (...terms: string[]) =>
  (name: string) =>
    terms.every((t) => name.includes(t));

/**
 * Splits a normalized name into its words, so "md-sys-color-on-primary"
 * gives md, sys, color, on, primary.
 */
const wordsOf = (name: string): readonly string[] => name.split(/[-_]/);

/**
 * Matches whole words only. Short terms such as "on" must use this rather
 * than has(), because has('on') also matches "container", "button" and
 * "font".
 */
const words =
  (...terms: string[]) =>
  (name: string) => {
    const nameWords = wordsOf(name);
    return terms.every((t) => nameWords.includes(t));
  };

/**
 * A tonal container is a pale tint of a colour (Material's
 * "primary-container"). It takes no AADM role, and neither does the text
 * drawn on it.
 */
const isTonalContainer = words('container');

/**
 * Text drawn on a solid fill ("on-primary"), which is inverse text. Text on
 * a tonal container ("on-primary-container") sits on a pale tint, so it is
 * excluded.
 */
const onFill =
  (fill: string) =>
  (name: string) =>
    words('on', fill)(name) && !isTonalContainer(name);

/**
 * Material's sys colour for a fill, excluding its tonal container.
 */
const materialFill =
  (fill: string) =>
  (name: string) =>
    has('sys', 'color', fill)(name) && !isTonalContainer(name);

/**
 * name equals a exactly
 */
const exact =
  (...values: string[]) =>
  (name: string) =>
    values.includes(name);

/**
 * Priority-ordered alias rules. More specific rules must appear before
 * broader ones that could shadow them (e.g. "card-foreground" before "card").
 * TODO: This logic is completely untested, and it is difficult to know what is best.
 * I imagine that this will become an iterative process, through trial and error.
 * We should test on real websites, and when we encoounter issues with the current rules, we should adjust them.
 * Every adjustment should be accompanied by a integration test, which has the raw DOM and CSS, and documents what happened,
 * what we updated in the rules, and why.
 */
const RULES: ReadonlyArray<AliasRule> = [
  // ----- BgBase -----
  { test: exact('background'), role: AadmVariableRole.BgBase },
  { test: has('canvas', 'default'), role: AadmVariableRole.BgBase },
  { test: has('body', 'bg'), role: AadmVariableRole.BgBase },
  { test: has('bg', 'base'), role: AadmVariableRole.BgBase },
  { test: has('bg', 'default'), role: AadmVariableRole.BgBase },
  { test: has('background', 'base'), role: AadmVariableRole.BgBase },
  { test: has('background', 'default'), role: AadmVariableRole.BgBase },
  { test: has('background', 'primary'), role: AadmVariableRole.BgBase },
  { test: has('sys', 'color', 'background'), role: AadmVariableRole.BgBase },

  // ----- BgElevated -----
  { test: has('canvas', 'subtle'), role: AadmVariableRole.BgElevated },
  { test: has('surface', 'variant'), role: AadmVariableRole.BgElevated },
  { test: has('bg', 'elevated'), role: AadmVariableRole.BgElevated },
  { test: has('background', 'elevated'), role: AadmVariableRole.BgElevated },
  { test: has('bg', 'card'), role: AadmVariableRole.BgElevated },
  { test: has('card', 'background'), role: AadmVariableRole.BgElevated },
  { test: exact('card', 'secondary'), role: AadmVariableRole.BgElevated },

  // ----- BgSunken -----
  { test: has('canvas', 'inset'), role: AadmVariableRole.BgSunken },
  { test: has('bg', 'sunken'), role: AadmVariableRole.BgSunken },
  { test: has('background', 'sunken'), role: AadmVariableRole.BgSunken },
  { test: has('bg', 'input'), role: AadmVariableRole.BgSunken },
  { test: has('input', 'bg'), role: AadmVariableRole.BgSunken },
  { test: exact('input', 'muted'), role: AadmVariableRole.BgSunken },

  // ----- BgOverlay -----
  { test: has('bg', 'overlay'), role: AadmVariableRole.BgOverlay },
  { test: has('background', 'overlay'), role: AadmVariableRole.BgOverlay },
  { test: has('tooltip', 'bg'), role: AadmVariableRole.BgOverlay },
  { test: has('dropdown', 'bg'), role: AadmVariableRole.BgOverlay },
  { test: exact('popover'), role: AadmVariableRole.BgOverlay },
  { test: has('bg', 'popover'), role: AadmVariableRole.BgOverlay },
  { test: has('popover', 'bg'), role: AadmVariableRole.BgOverlay },

  // ----- TextPrimary -----
  { test: exact('foreground'), role: AadmVariableRole.TextPrimary },
  { test: has('fg', 'default'), role: AadmVariableRole.TextPrimary },
  { test: has('text', 'primary'), role: AadmVariableRole.TextPrimary },
  { test: has('text', 'default'), role: AadmVariableRole.TextPrimary },
  { test: has('body', 'color'), role: AadmVariableRole.TextPrimary },
  { test: has('foreground', 'default'), role: AadmVariableRole.TextPrimary },

  // ----- TextSecondary -----
  { test: has('fg', 'muted'), role: AadmVariableRole.TextSecondary },
  { test: has('fg', 'subtle'), role: AadmVariableRole.TextSecondary },
  { test: has('text', 'secondary'), role: AadmVariableRole.TextSecondary },
  { test: has('text', 'muted'), role: AadmVariableRole.TextSecondary },
  { test: has('text', 'subtle'), role: AadmVariableRole.TextSecondary },
  { test: has('muted', 'foreground'), role: AadmVariableRole.TextSecondary },

  // ----- TextAccent -----
  { test: has('fg', 'accent'), role: AadmVariableRole.TextAccent },
  { test: has('text', 'accent'), role: AadmVariableRole.TextAccent },
  { test: has('text', 'link'), role: AadmVariableRole.TextAccent },
  { test: has('link', 'color'), role: AadmVariableRole.TextAccent },
  { test: has('color', 'link'), role: AadmVariableRole.TextAccent },
  { test: has('accent', 'foreground'), role: AadmVariableRole.TextAccent },

  // ----- TextInverse -----
  { test: has('text', 'inverse'), role: AadmVariableRole.TextInverse },
  { test: onFill('primary'), role: AadmVariableRole.TextInverse },
  { test: onFill('accent'), role: AadmVariableRole.TextInverse },
  { test: has('primary', 'foreground'), role: AadmVariableRole.TextInverse },

  // ----- BorderSubtle -----
  { test: has('border', 'muted'), role: AadmVariableRole.BorderSubtle },
  { test: has('border', 'subtle'), role: AadmVariableRole.BorderSubtle },
  { test: has('divider', 'color'), role: AadmVariableRole.BorderSubtle },
  { test: has('separator', 'color'), role: AadmVariableRole.BorderSubtle },

  // ----- BorderDefault -----
  { test: exact('border'), role: AadmVariableRole.BorderDefault },
  { test: has('border', 'default'), role: AadmVariableRole.BorderDefault },
  { test: has('border', 'color'), role: AadmVariableRole.BorderDefault },
  { test: has('sys', 'color', 'outline'), role: AadmVariableRole.BorderDefault },

  // ----- AccentPrimary -----
  { test: has('accent', 'emphasis'), role: AadmVariableRole.AccentPrimary },
  { test: has('focus', 'ring'), role: AadmVariableRole.AccentPrimary },
  { test: exact('ring'), role: AadmVariableRole.AccentPrimary },
  { test: materialFill('primary'), role: AadmVariableRole.AccentPrimary },

  // ----- AccentGlow -----
  { test: has('glow'), role: AadmVariableRole.AccentGlow },
  { test: has('neon'), role: AadmVariableRole.AccentGlow },

  // ----- Semantic -----
  { test: has('sys', 'color', 'error'), role: AadmVariableRole.Error },
  { test: has('danger', 'fg'), role: AadmVariableRole.Error },
  { test: has('fg', 'error'), role: AadmVariableRole.Error },
  { test: has('color', 'error'), role: AadmVariableRole.Error },
  { test: exact('destructive'), role: AadmVariableRole.Error },

  { test: has('fg', 'success'), role: AadmVariableRole.Success },
  { test: has('color', 'success'), role: AadmVariableRole.Success },
  { test: has('success', 'fg'), role: AadmVariableRole.Success },

  { test: has('attention', 'fg'), role: AadmVariableRole.Warning },
  { test: has('fg', 'warning'), role: AadmVariableRole.Warning },
  { test: has('color', 'warning'), role: AadmVariableRole.Warning },
];

/**
 * Static dictionary of CSS variable name patterns and their proven
 * AadmVariableRole assignments.
 *
 * Used by AutoMapper Pass 1 for deterministic High-confidence mapping.
 * Rules are evaluated in declaration order; first match wins.
 */
export class AliasDictionary {
  private constructor() {}

  /**
   * Returns the role for the given CSS variable name, or undefined if no
   * rule matches. Match is performed against the lowercased name with the
   * leading "--" stripped.
   */
  static lookup(name: CSSVariableName): AadmVariableRole | undefined {
    const normalized = name.slice(2).toLowerCase();
    for (const rule of RULES) {
      if (rule.test(normalized)) return rule.role;
    }
    return undefined;
  }
}
