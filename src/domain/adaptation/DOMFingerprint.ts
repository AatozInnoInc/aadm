import type { Timestamp } from '../../shared/primitives';

/**
 * A structural snapshot of a page's CSS at a point in time.
 *
 * Derived from: root-level CSS custom property names, top-N selector strings
 * from linked stylesheets, and a count of semantic elements.
 *
 * Used to detect meaningful site redesigns between visits. If the delta
 * between a stored fingerprint and the current one exceeds a calibrated
 * threshold, the ThemeProfile is marked Stale.
 *
 * Value object — immutable after construction.
 */
export interface DOMFingerprint {
  readonly hash: string;
  readonly computedAt: Timestamp;
}
