import { Checkpoint } from './Checkpoint';
import type { Divergence } from './Divergence';

/**
 * Triage context: reduces a divergence to a stable, content-free string so
 * that one bug becomes one cluster. Called a divergence fingerprint inside
 * AADM, to keep it apart from the DOMFingerprint of a site's structure.
 */
export type DivergenceFingerprint = string & { readonly __brand: 'DivergenceFingerprint' };

export function fingerprintOf(divergence: Divergence): DivergenceFingerprint {
  switch (divergence.kind) {
    case 'outcome':
      return asFingerprint(
        `${divergence.checkpoint}|expected=${divergence.expected}|actual=${divergence.actual}`,
      );
    case 'guesses':
      return asFingerprint(
        `${Checkpoint.Luminance}-guesses|expected=${divergence.expected}|guesses=${sortedSet(divergence.guesses)}`,
      );
    case 'sufficiency':
      return asFingerprint(
        `${Checkpoint.Sufficiency}|expected=${stopLabel(divergence.expected)}|actual=${stopLabel(divergence.actual)}`,
      );
    case 'contrast':
      return asFingerprint(
        `${Checkpoint.ThemedOutput}-contrast|fg=${divergence.foreground}|bg=${divergence.background}|target=${String(divergence.target)}`,
      );
    case 'unreadable':
      return asFingerprint(
        `${Checkpoint.ThemedOutput}-unreadable|expected=${divergence.expected}|actual=${divergence.actual}`,
      );
  }
}

function asFingerprint(value: string): DivergenceFingerprint {
  return value as DivergenceFingerprint;
}

function sortedSet(values: ReadonlyArray<string>): string {
  return [...new Set(values)].sort().join('+');
}

function stopLabel(sufficient: boolean): string {
  return sufficient ? 'sufficient' : 'insufficient';
}
