import type { Divergence } from './Divergence';
import { type DivergenceFingerprint, fingerprintOf } from './Fingerprint';

/**
 * Triage context: groups divergences by fingerprint. Ideally one cluster is
 * one bug, and one cluster is handed to one agent at a time.
 */
export interface Cluster {
  readonly fingerprint: DivergenceFingerprint;
  readonly count: number;
  /** The first subject seen with this fingerprint, kept so a cluster can be reproduced. */
  readonly sampleSubjectId: string;
}

/** Clusters ranked by size, largest first, then by fingerprint so the order is stable. */
export function clusterDivergences(divergences: ReadonlyArray<Divergence>): ReadonlyArray<Cluster> {
  const byFingerprint = new Map<DivergenceFingerprint, { count: number; sample: string }>();
  for (const divergence of divergences) {
    const fingerprint = fingerprintOf(divergence);
    const existing = byFingerprint.get(fingerprint);
    if (existing === undefined) {
      byFingerprint.set(fingerprint, { count: 1, sample: divergence.subjectId });
      continue;
    }
    existing.count += 1;
  }

  return [...byFingerprint.entries()]
    .map(([fingerprint, { count, sample }]) => ({ fingerprint, count, sampleSubjectId: sample }))
    .sort(byCountThenFingerprint);
}

/** Cluster sizes keyed by fingerprint, as stored in a baseline. */
export function clusterCounts(
  clusters: ReadonlyArray<Cluster>,
): ReadonlyMap<DivergenceFingerprint, number> {
  return new Map(clusters.map((cluster) => [cluster.fingerprint, cluster.count]));
}

function byCountThenFingerprint(left: Cluster, right: Cluster): number {
  if (left.count !== right.count) return right.count - left.count;
  return left.fingerprint < right.fingerprint ? -1 : left.fingerprint > right.fingerprint ? 1 : 0;
}
