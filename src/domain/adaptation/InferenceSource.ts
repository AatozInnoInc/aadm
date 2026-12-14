/**
 * The mechanism that produced a VariableMapping assignment.
 *
 * - NameMatch:         variable name matched the alias dictionary (→ High confidence).
 * - LuminanceAnalysis: resolved by luminance and saturation of the computed color (→ Medium).
 * - NodeInspection:    resolved by inspecting getComputedStyle on a clicked element (→ Inferred).
 * - UserGesture:       user assigned the role explicitly via the swatch control (→ Manual).
 */
export enum InferenceSource {
  NameMatch = 'NameMatch',
  LuminanceAnalysis = 'LuminanceAnalysis',
  NodeInspection = 'NodeInspection',
  UserGesture = 'UserGesture',
}
