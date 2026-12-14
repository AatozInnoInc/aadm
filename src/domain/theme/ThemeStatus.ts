/**
 * Lifecycle state of a ThemeProfile.
 *
 * - Draft:            generated but not yet approved by the user.
 * - Active:           approved and injected on every visit.
 * - Stale:            fingerprint mismatch detected — re-analysis is pending.
 * - PendingApproval:  re-analysis complete; a PendingSuggestion is staged for user review.
 * - Disabled:         user has toggled the extension off for this domain.
 * - Unresolvable:     all tiers failed; no dark mode can be generated for this domain.
 */
export enum ThemeStatus {
  Draft = 'Draft',
  Active = 'Active',
  Stale = 'Stale',
  PendingApproval = 'PendingApproval',
  Disabled = 'Disabled',
  Unresolvable = 'Unresolvable',
}
