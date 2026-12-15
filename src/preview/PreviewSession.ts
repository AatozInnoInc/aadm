import { AadmVariableRole, REQUIRED_ROLES } from '../domain/adaptation/AadmVariableRole';
import { AutoMapper } from '../domain/adaptation/AutoMapper';
import type { ThemeDefinition } from '../domain/theme/ThemeDefinition';
import type { CSSVariableName } from '../shared/primitives';
import { toParseableColor } from './ColorFormat';
import { applyPreview, type AppliedPreview } from './PreviewStylesheet';
import { readRootVariables } from './RootVariableReader';
import {
  planThemeOverrides,
  type ThemeOverrideOptions,
  type ThemeOverridePlan,
} from './ThemeOverridePlan';

export interface PreviewReport {
  readonly plan: ThemeOverridePlan;
  /** What Tier A read from the page before the preview changed anything. */
  readonly siteVariables: ReadonlyMap<CSSVariableName, string>;
  readonly unreadableSheets: number;
  /** Required roles that no repainted variable carries. Each one is a part of the page left in the site's colours. */
  readonly uncoveredRoles: ReadonlyArray<AadmVariableRole>;
}

export interface RunningPreview {
  readonly report: PreviewReport;
  stop(): void;
}

/**
 * One live preview on one page: Tier A read, AutoMapper, plan, inject.
 *
 * This is the first-visit path of the injection pipeline without storage,
 * approval or Tiers B and C, so a theme can be tried on a real site before
 * the extension exists. Values are rewritten into a form ColorParser reads
 * before mapping, so colours in modern or bare syntax still reach the
 * luminance pass; the plan still writes each value back in the site's shape.
 */
export function startPreview(
  theme: ThemeDefinition,
  options: ThemeOverrideOptions = {},
  doc: Document = document,
): RunningPreview {
  const reading = readRootVariables(doc);
  const parseable = new Map(
    [...reading.variables].map(([name, value]) => [name, toParseableColor(value)] as const),
  );
  const mapping = new AutoMapper().map(parseable);
  const plan = planThemeOverrides(reading.variables, mapping, theme, options);

  const applied: AppliedPreview = applyPreview(plan, doc);
  const covered = new Set(plan.overrides.map((o) => o.role));
  const uncoveredRoles = [...REQUIRED_ROLES].filter((role) => !covered.has(role));

  return {
    report: {
      plan,
      siteVariables: reading.variables,
      unreadableSheets: reading.unreadableSheets,
      uncoveredRoles,
    },
    stop: () => {
      applied.remove();
    },
  };
}
