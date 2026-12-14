/**
 * Confidence level of a VariableMapping assignment.
 *
 * - High:     name matched the alias dictionary. Deterministic.
 * - Medium:   luminance and usage analysis produced a single clear candidate.
 * - Inferred: role deduced from NodeInspection — a clicked element revealed
 *             which CSS property the variable controls.
 * - Manual:   user explicitly assigned the role via the swatch control. Highest trust.
 */
export enum MappingConfidence {
  High = 'High',
  Medium = 'Medium',
  Inferred = 'Inferred',
  Manual = 'Manual',
}
