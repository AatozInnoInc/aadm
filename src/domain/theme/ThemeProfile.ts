import { DomainName, Timestamp } from '../../shared/primitives';
import { DOMFingerprint } from '../adaptation/DOMFingerprint';
import { CSSRuleSet } from './CSSRuleSet';
import { ThemeId } from './ThemeId';
import { ThemeStatus } from './ThemeStatus';

/**
 * ThemeProfile — Aggregate Root.
 *
 * Scoped to exactly one domain. Modelled as a discriminated union so the
 * TypeScript compiler enforces which fields are valid in each lifecycle state.
 * For example, cssRuleSet and fingerprint are only accessible on profiles that
 * have an approved stylesheet (Active, Stale, PendingApproval, Disabled).
 *
 * All state transitions are performed through the factory functions below.
 * No external code mutates a ThemeProfile directly.
 */

interface ThemeProfileBase {
  readonly domain: DomainName;
  readonly themeId: ThemeId;
  readonly glowEnabled: boolean;
}

/** States that carry an approved stylesheet. */
interface ThemeProfileWithStylesheet extends ThemeProfileBase {
  readonly cssRuleSet: CSSRuleSet;
  readonly fingerprint: DOMFingerprint;
  readonly lastValidated: Timestamp;
}

export interface DraftThemeProfile extends ThemeProfileBase {
  readonly status: ThemeStatus.Draft;
}

export interface ActiveThemeProfile extends ThemeProfileWithStylesheet {
  readonly status: ThemeStatus.Active;
}

export interface StaleThemeProfile extends ThemeProfileWithStylesheet {
  readonly status: ThemeStatus.Stale;
}

export interface PendingApprovalThemeProfile extends ThemeProfileWithStylesheet {
  readonly status: ThemeStatus.PendingApproval;
}

/**
 * Disabled always carries the prior approved stylesheet so re-enabling is instant
 * and does not require re-running the pipeline.
 */
export interface DisabledThemeProfile extends ThemeProfileWithStylesheet {
  readonly status: ThemeStatus.Disabled;
}

export interface UnresolvableThemeProfile extends ThemeProfileBase {
  readonly status: ThemeStatus.Unresolvable;
}

export type ThemeProfile =
  | DraftThemeProfile
  | ActiveThemeProfile
  | StaleThemeProfile
  | PendingApprovalThemeProfile
  | DisabledThemeProfile
  | UnresolvableThemeProfile;

// ---------------------------------------------------------------------------
// State transition factory functions
// ---------------------------------------------------------------------------

export function createDraftThemeProfile(
  domain: DomainName,
  themeId: ThemeId,
  glowEnabled: boolean,
): DraftThemeProfile {
  return { domain, themeId, glowEnabled, status: ThemeStatus.Draft };
}

export function activateThemeProfile(
  profile: DraftThemeProfile | StaleThemeProfile | PendingApprovalThemeProfile,
  cssRuleSet: CSSRuleSet,
  fingerprint: DOMFingerprint,
  lastValidated: Timestamp,
): ActiveThemeProfile {
  return {
    domain: profile.domain,
    themeId: profile.themeId,
    glowEnabled: profile.glowEnabled,
    cssRuleSet,
    fingerprint,
    lastValidated,
    status: ThemeStatus.Active,
  };
}

export function markThemeProfileStale(profile: ActiveThemeProfile): StaleThemeProfile {
  return { ...profile, status: ThemeStatus.Stale };
}

/** Called when background re-analysis produces a new stylesheet for user review. */
export function stagePendingApproval(
  profile: StaleThemeProfile,
  cssRuleSet: CSSRuleSet,
  fingerprint: DOMFingerprint,
  lastValidated: Timestamp,
): PendingApprovalThemeProfile {
  return {
    domain: profile.domain,
    themeId: profile.themeId,
    glowEnabled: profile.glowEnabled,
    cssRuleSet,
    fingerprint,
    lastValidated,
    status: ThemeStatus.PendingApproval,
  };
}

export function approveProfileUpdate(profile: PendingApprovalThemeProfile): ActiveThemeProfile {
  return { ...profile, status: ThemeStatus.Active };
}

export function disableThemeProfile(
  profile: ActiveThemeProfile | StaleThemeProfile | PendingApprovalThemeProfile,
): DisabledThemeProfile {
  return {
    domain: profile.domain,
    themeId: profile.themeId,
    glowEnabled: profile.glowEnabled,
    cssRuleSet: profile.cssRuleSet,
    fingerprint: profile.fingerprint,
    lastValidated: profile.lastValidated,
    status: ThemeStatus.Disabled,
  };
}

export function enableThemeProfile(profile: DisabledThemeProfile): ActiveThemeProfile {
  return { ...profile, status: ThemeStatus.Active };
}

export function markThemeUnresolvable(profile: DraftThemeProfile): UnresolvableThemeProfile {
  return {
    domain: profile.domain,
    themeId: profile.themeId,
    glowEnabled: profile.glowEnabled,
    status: ThemeStatus.Unresolvable,
  };
}
