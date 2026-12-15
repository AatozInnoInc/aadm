import type { AadmVariableRole } from '../domain/adaptation/AadmVariableRole';
import type { AutoMapperResult } from '../domain/adaptation/AutoMapper';
import { parseColor } from '../domain/adaptation/ColorParser';
import { MappingConfidence } from '../domain/adaptation/MappingConfidence';
import type { ThemeDefinition } from '../domain/theme/ThemeDefinition';
import type { CSSVariableName } from '../shared/primitives';
import { detectColorFormat, formatColor } from './ColorFormat';

/** One site variable the preview repaints with a theme colour. */
export interface VariableOverride {
  readonly variable: CSSVariableName;
  readonly original: string;
  readonly role: AadmVariableRole;
  readonly confidence: MappingConfidence;
  readonly value: string;
}

export enum SkipReason {
  /** AutoMapper could not pick one role (ambiguous set). */
  NoRole = 'no-role',
  /** Mapped below the confidence the preview was asked to use. */
  LowConfidence = 'low-confidence',
  /** The value is not a colour this preview can rewrite safely (sizes, fonts, unknown formats). */
  NotAColor = 'not-a-color',
  /** The theme defines no colour for the role (e.g. accent-glow on a theme without glow). */
  ThemeHasNoColor = 'theme-has-no-color',
}

export interface SkippedVariable {
  readonly variable: CSSVariableName;
  readonly original: string;
  readonly reason: SkipReason;
  readonly role: AadmVariableRole | null;
}

export interface ThemeOverridePlan {
  readonly themeName: string;
  readonly overrides: ReadonlyArray<VariableOverride>;
  readonly skipped: ReadonlyArray<SkippedVariable>;
}

export interface ThemeOverrideOptions {
  /** When false, only alias and library (High) matches are repainted. Default true. */
  readonly includeMedium?: boolean;
}

/**
 * Builds the list of site variables to repaint for a theme preview.
 *
 * Pure: takes what Tier A read and what AutoMapper decided, and returns the
 * new value for each mapped colour variable in the shape the site wrote it.
 * Every input variable lands in exactly one of `overrides` or `skipped`.
 */
export function planThemeOverrides(
  siteVariables: ReadonlyMap<CSSVariableName, string>,
  mapping: AutoMapperResult,
  theme: ThemeDefinition,
  options: ThemeOverrideOptions = {},
): ThemeOverridePlan {
  const includeMedium = options.includeMedium ?? true;
  const decided = new Map(mapping.confident.map((m) => [m.siteVariable, m]));
  const overrides: VariableOverride[] = [];
  const skipped: SkippedVariable[] = [];

  for (const [variable, original] of siteVariables) {
    const mapped = decided.get(variable);
    if (mapped === undefined) {
      skipped.push({ variable, original, reason: SkipReason.NoRole, role: null });
      continue;
    }

    const role = mapped.aadmRole;
    const acceptedConfidence =
      mapped.confidence === MappingConfidence.High ||
      (includeMedium && mapped.confidence === MappingConfidence.Medium);
    if (!acceptedConfidence) {
      skipped.push({ variable, original, reason: SkipReason.LowConfidence, role });
      continue;
    }

    const format = detectColorFormat(original);
    if (format === null) {
      skipped.push({ variable, original, reason: SkipReason.NotAColor, role });
      continue;
    }

    const themeColor = parseColor(theme.variables[role]);
    if (themeColor === null) {
      skipped.push({ variable, original, reason: SkipReason.ThemeHasNoColor, role });
      continue;
    }

    overrides.push({
      variable,
      original,
      role,
      confidence: mapped.confidence,
      value: formatColor(themeColor, format),
    });
  }

  return { themeName: theme.displayName, overrides, skipped };
}
