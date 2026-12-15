import { AadmVariableRole } from '../../domain/adaptation/AadmVariableRole';
import type { ThemeDefinition } from '../../domain/theme/ThemeDefinition';
import { AMBIGUOUS_OUTCOME } from '../core/Checkpoint';
import type { ContrastDivergence, UnreadableOutputDivergence } from '../core/Divergence';
import type { Observation } from '../core/Observation';
import type { Site } from '../core/Specimen';
import type { SiteCheck, StandaloneCheck } from '../core/Verifier';
import { contrastRatio } from './ColorContrast';

/**
 * Checkpoint C6: the theme's colours painted onto resolved roles.
 *
 * Two checks share it. The theme check holds every theme to contrast
 * targets on its own pairs. The output check paints each specimen that
 * should be readable text with the colour of the role AADM actually chose,
 * and flags it when that colour cannot be read on the page background. That
 * gives triage a severity: a swap that makes text invisible outranks one
 * that swaps two borders.
 */

/** WCAG AA for body text. */
const TEXT_CONTRAST = 4.5;
/** WCAG AA for large text and the 3:1 guideline for borders and other UI parts. */
const NON_TEXT_CONTRAST = 3;

export interface ContrastRequirement {
  readonly foreground: AadmVariableRole;
  readonly background: AadmVariableRole;
  readonly target: number;
}

/** The colour pairs a theme is held to. Each pair is a foreground role drawn on a background role. */
export const CONTRAST_REQUIREMENTS: ReadonlyArray<ContrastRequirement> = [
  ...[
    AadmVariableRole.BgBase,
    AadmVariableRole.BgElevated,
    AadmVariableRole.BgSunken,
    AadmVariableRole.BgOverlay,
  ].flatMap((background) => [
    { foreground: AadmVariableRole.TextPrimary, background, target: TEXT_CONTRAST },
    { foreground: AadmVariableRole.TextSecondary, background, target: TEXT_CONTRAST },
  ]),
  {
    foreground: AadmVariableRole.TextAccent,
    background: AadmVariableRole.BgBase,
    target: TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.TextAccent,
    background: AadmVariableRole.BgElevated,
    target: TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.Success,
    background: AadmVariableRole.BgBase,
    target: TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.Warning,
    background: AadmVariableRole.BgBase,
    target: TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.Error,
    background: AadmVariableRole.BgBase,
    target: TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.TextInverse,
    background: AadmVariableRole.AccentPrimary,
    target: TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.AccentPrimary,
    background: AadmVariableRole.BgBase,
    target: NON_TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.BorderDefault,
    background: AadmVariableRole.BgBase,
    target: NON_TEXT_CONTRAST,
  },
  {
    foreground: AadmVariableRole.BorderDefault,
    background: AadmVariableRole.BgElevated,
    target: NON_TEXT_CONTRAST,
  },
];

/** Roles whose whole purpose is text that a person reads on the page background. */
const READABLE_TEXT_ROLES: ReadonlySet<string> = new Set<string>([
  AadmVariableRole.TextPrimary,
  AadmVariableRole.TextSecondary,
  AadmVariableRole.TextAccent,
]);

export class ThemeContrastCheck implements StandaloneCheck {
  constructor(private readonly theme: ThemeDefinition) {}

  inspect(): ReadonlyArray<ContrastDivergence> {
    return CONTRAST_REQUIREMENTS.filter(
      (requirement) =>
        contrastRatio(
          themeColour(this.theme, requirement.foreground),
          themeColour(this.theme, requirement.background),
        ) < requirement.target,
    ).map((requirement) => ({
      kind: 'contrast',
      subjectId: `${this.theme.id}:${requirement.foreground}/${requirement.background}`,
      foreground: requirement.foreground,
      background: requirement.background,
      target: requirement.target,
    }));
  }
}

export class UnreadableOutputCheck implements SiteCheck {
  constructor(private readonly theme: ThemeDefinition) {}

  inspect(
    site: Site,
    observations: ReadonlyMap<string, Observation>,
  ): ReadonlyArray<UnreadableOutputDivergence> {
    const pageBackground = themeColour(this.theme, AadmVariableRole.BgBase);
    const divergences: UnreadableOutputDivergence[] = [];

    for (const specimen of site.specimens) {
      const observation = observations.get(specimen.id);
      if (observation === undefined) continue;
      if (!READABLE_TEXT_ROLES.has(specimen.expected)) continue;
      if (observation.outcome === AMBIGUOUS_OUTCOME) continue;

      const painted = themeColour(this.theme, asRole(observation.outcome));
      if (contrastRatio(painted, pageBackground) >= NON_TEXT_CONTRAST) continue;

      divergences.push({
        kind: 'unreadable',
        subjectId: specimen.id,
        expected: specimen.expected,
        actual: observation.outcome,
      });
    }
    return divergences;
  }
}

function themeColour(theme: ThemeDefinition, role: AadmVariableRole): string {
  const colour = theme.variables[role];
  if (colour === undefined)
    throw new Error(`Theme "${theme.displayName}" defines no colour for ${role}`);
  return colour;
}

const ROLES_BY_VALUE: ReadonlyMap<string, AadmVariableRole> = new Map(
  Object.values(AadmVariableRole).map((role) => [role as string, role]),
);

function asRole(value: string): AadmVariableRole {
  const role = ROLES_BY_VALUE.get(value);
  if (role === undefined) throw new Error(`"${value}" is not an AadmVariableRole`);
  return role;
}
