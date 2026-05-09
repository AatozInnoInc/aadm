/**
 * The complete CSS text generated for a domain's theme, ready for injection.
 *
 * Produced by the injection pipeline when a MappingProposal is approved.
 * This is the stylesheet injected at document_start on every subsequent visit.
 * Value object — immutable branded string.
 */
export type CSSRuleSet = string & { readonly __brand: 'CSSRuleSet' };

export function toCSSRuleSet(value: string | null | undefined): CSSRuleSet {
  if (value == null || value.trim() === '') {
    throw new Error('CSSRuleSet must not be empty');
  }
  return value as CSSRuleSet;
}
