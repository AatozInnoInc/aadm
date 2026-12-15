import { describe, expect, it } from 'vitest';
import { AadmVariableRole } from '../domain/adaptation/AadmVariableRole';
import type { AutoMapperResult } from '../domain/adaptation/AutoMapper';
import { InferenceSource } from '../domain/adaptation/InferenceSource';
import { MappingConfidence } from '../domain/adaptation/MappingConfidence';
import { BUILTIN_THEME_IDS } from '../domain/theme/ThemeId';
import { ThemeLibrary } from '../domain/theme/ThemeLibrary';
import { toCSSVariableName, type CSSVariableName } from '../shared/primitives';
import { planThemeOverrides, SkipReason } from './ThemeOverridePlan';

const synthwave = (() => {
  const theme = ThemeLibrary.createWithBuiltins().get(BUILTIN_THEME_IDS.Synthwave);
  if (theme === undefined) throw new Error('Synthwave missing');
  return theme;
})();

const v = (name: string): CSSVariableName => toCSSVariableName(name);

function mapped(name: string, role: AadmVariableRole, confidence: MappingConfidence) {
  return {
    siteVariable: v(name),
    aadmRole: role,
    confidence,
    inferredFrom:
      confidence === MappingConfidence.High
        ? InferenceSource.NameMatch
        : InferenceSource.LuminanceAnalysis,
  };
}

describe('planThemeOverrides', () => {
  const site = new Map<CSSVariableName, string>([
    [v('--background'), '0 0% 100%'],
    [v('--foreground'), '#0a0a0a'],
    [v('--muted'), 'rgb(240 240 240)'],
    [v('--radius'), '0.5rem'],
    [v('--chart-1'), '#e76e50'],
    [v('--glow'), '#ff00ff'],
  ]);
  const mapping: AutoMapperResult = {
    confident: [
      mapped('--background', AadmVariableRole.BgBase, MappingConfidence.High),
      mapped('--foreground', AadmVariableRole.TextPrimary, MappingConfidence.High),
      mapped('--muted', AadmVariableRole.BgSunken, MappingConfidence.Medium),
      mapped('--radius', AadmVariableRole.BorderDefault, MappingConfidence.High),
    ],
    ambiguous: [
      { siteVariable: v('--chart-1'), candidateRoles: [] },
      { siteVariable: v('--glow'), candidateRoles: [] },
    ],
  };

  it('repaints mapped colours in the site shape and skips the rest with a reason', () => {
    const plan = planThemeOverrides(site, mapping, synthwave);

    expect(plan.overrides.map((o) => [o.variable, o.value])).toEqual([
      ['--background', '262.5 26.7% 17.6%'],
      ['--foreground', '#ffffff'],
      ['--muted', 'rgb(30 22 38)'],
    ]);
    expect(plan.skipped.map((s) => [s.variable, s.reason])).toEqual([
      ['--radius', SkipReason.NotAColor],
      ['--chart-1', SkipReason.NoRole],
      ['--glow', SkipReason.NoRole],
    ]);
  });

  it('accounts for every input variable exactly once', () => {
    const plan = planThemeOverrides(site, mapping, synthwave);
    const seen = [...plan.overrides.map((o) => o.variable), ...plan.skipped.map((s) => s.variable)];
    expect(seen.sort()).toEqual([...site.keys()].sort());
  });

  it('leaves luminance guesses alone when asked for name matches only', () => {
    const plan = planThemeOverrides(site, mapping, synthwave, { includeMedium: false });
    expect(plan.skipped.find((s) => s.variable === '--muted')?.reason).toBe(
      SkipReason.LowConfidence,
    );
  });

  it('skips a role the theme has no colour for', () => {
    const glow: string = AadmVariableRole.AccentGlow;
    const withoutGlow = Object.fromEntries(
      Object.entries(synthwave.variables).filter(([role]) => role !== glow),
    );
    const noGlow = { ...synthwave, variables: withoutGlow };
    const plan = planThemeOverrides(
      new Map([[v('--ring-glow'), '#ff00ff']]),
      {
        confident: [mapped('--ring-glow', AadmVariableRole.AccentGlow, MappingConfidence.High)],
        ambiguous: [],
      },
      noGlow,
    );
    expect(plan.skipped[0]?.reason).toBe(SkipReason.ThemeHasNoColor);
  });
});
