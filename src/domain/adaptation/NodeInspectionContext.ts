/**
 * The result of inspecting a DOM element that the user clicked during the
 * node picker session.
 *
 * Produced by the content script (getComputedStyle on the clicked element),
 * passed to the ManualMapper to infer which AadmVariableRole an ambiguous
 * CSS variable controls.
 *
 * Value object — immutable after construction.
 */
export interface NodeInspectionContext {
  /**
   * The CSS property on the clicked element whose computed value matched the
   * ambiguous variable's resolved value.
   * Examples: "background-color", "color", "border-top-color".
   */
  readonly cssProperty: string;

  /**
   * Lowercase tag name of the clicked element (e.g. "input", "button", "div").
   * Used as a secondary disambiguation signal when cssProperty alone does not
   * narrow the candidates to a single role.
   */
  readonly elementTag: string;
}
