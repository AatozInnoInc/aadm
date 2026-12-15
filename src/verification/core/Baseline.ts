import type { DivergenceFingerprint } from './Fingerprint';
import type { Cluster } from './Triage';

/**
 * Triage context: the accepted state of a corpus run at a commit, and the
 * merge gate that compares a new run with it. A change may shrink the
 * baseline. Growing it means a reviewer has accepted a regression, so it
 * only happens through a reviewed pull request that says why.
 */

/** How many checks of one kind ran, and how many passed. */
export interface Tally {
  readonly passed: number;
  readonly checked: number;
}

/** What one corpus run found, in the shape a baseline stores. */
export interface VerificationSummary {
  readonly corpus: string;
  readonly matchRate: Tally;
  readonly guessCheck: Tally;
  readonly clusters: ReadonlyArray<Cluster>;
}

export interface Baseline {
  readonly corpus: string;
  readonly matchRate: Tally;
  readonly guessCheck: Tally;
  readonly clusters: ReadonlyMap<DivergenceFingerprint, number>;
}

export interface ClusterChange {
  readonly fingerprint: DivergenceFingerprint;
  readonly baseline: number;
  readonly current: number;
}

export interface TallyChange {
  readonly name: 'matchRate' | 'guessCheck';
  readonly baseline: Tally;
  readonly current: Tally;
}

export interface GateResult {
  readonly passed: boolean;
  /** Clusters that are new or larger than the baseline allows. */
  readonly regressions: ReadonlyArray<ClusterChange>;
  /** Pass counts that fell below the baseline. */
  readonly tallyRegressions: ReadonlyArray<TallyChange>;
  /** Clusters that shrank or closed; the baseline should be updated to lock them in. */
  readonly improvements: ReadonlyArray<ClusterChange>;
}

export function baselineFromSummary(summary: VerificationSummary): Baseline {
  return {
    corpus: summary.corpus,
    matchRate: summary.matchRate,
    guessCheck: summary.guessCheck,
    clusters: new Map(summary.clusters.map((cluster) => [cluster.fingerprint, cluster.count])),
  };
}

export function judgeAgainstBaseline(baseline: Baseline, summary: VerificationSummary): GateResult {
  const current = baselineFromSummary(summary).clusters;
  const fingerprints = new Set([...baseline.clusters.keys(), ...current.keys()]);

  const regressions: ClusterChange[] = [];
  const improvements: ClusterChange[] = [];
  for (const fingerprint of [...fingerprints].sort()) {
    const change = {
      fingerprint,
      baseline: baseline.clusters.get(fingerprint) ?? 0,
      current: current.get(fingerprint) ?? 0,
    };
    if (change.current > change.baseline) regressions.push(change);
    if (change.current < change.baseline) improvements.push(change);
  }

  const tallyRegressions: TallyChange[] = [];
  if (summary.matchRate.passed < baseline.matchRate.passed) {
    tallyRegressions.push({
      name: 'matchRate',
      baseline: baseline.matchRate,
      current: summary.matchRate,
    });
  }
  if (summary.guessCheck.passed < baseline.guessCheck.passed) {
    tallyRegressions.push({
      name: 'guessCheck',
      baseline: baseline.guessCheck,
      current: summary.guessCheck,
    });
  }

  return {
    passed: regressions.length === 0 && tallyRegressions.length === 0,
    regressions,
    tallyRegressions,
    improvements,
  };
}

/** Plain-text explanation of a gate result, written for the person reading a failed CI run. */
export function describeGateResult(result: GateResult): string {
  const lines: string[] = [];
  if (result.passed)
    lines.push('Verification gate passed: no cluster is new or larger than the baseline.');
  for (const change of result.regressions) {
    const label = change.baseline === 0 ? 'New cluster' : 'Cluster grew';
    lines.push(
      `${label}: ${change.fingerprint} (baseline ${String(change.baseline)}, now ${String(change.current)})`,
    );
  }
  for (const change of result.tallyRegressions) {
    lines.push(
      `${change.name} fell: ${formatTally(change.baseline)} in the baseline, ${formatTally(change.current)} now`,
    );
  }
  for (const change of result.improvements) {
    lines.push(
      `Improved: ${change.fingerprint} (baseline ${String(change.baseline)}, now ${String(change.current)}). Run npm run verify:baseline to record it.`,
    );
  }
  return lines.join('\n');
}

/** Formats a tally as "passed of checked" for reports and gate messages. */
export function formatTally(tally: Tally): string {
  return `${String(tally.passed)} of ${String(tally.checked)}`;
}

// ---------------------------------------------------------------------------
// Persistence: the baseline is a checked-in JSON file with sorted keys, so a
// change to it reads as a small, reviewable diff.
// ---------------------------------------------------------------------------

interface BaselineDocument {
  readonly corpus: string;
  readonly matchRate: Tally;
  readonly guessCheck: Tally;
  readonly clusters: Readonly<Record<string, number>>;
}

export function serializeBaseline(baseline: Baseline): string {
  const clusters: Record<string, number> = {};
  for (const fingerprint of [...baseline.clusters.keys()].sort()) {
    clusters[fingerprint] = baseline.clusters.get(fingerprint) ?? 0;
  }
  const document: BaselineDocument = {
    corpus: baseline.corpus,
    matchRate: baseline.matchRate,
    guessCheck: baseline.guessCheck,
    clusters,
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

/** Validates an untyped document (such as an imported JSON file) into a Baseline. Throws on any malformed field. */
export function parseBaseline(document: unknown): Baseline {
  if (!isRecord(document)) throw new Error('Baseline must be a JSON object');
  const { corpus, matchRate, guessCheck, clusters } = document;
  if (typeof corpus !== 'string' || corpus.trim() === '') {
    throw new Error('Baseline "corpus" must be a non-empty string');
  }
  if (!isRecord(clusters)) throw new Error('Baseline "clusters" must be an object');

  const parsedClusters = new Map<DivergenceFingerprint, number>();
  for (const [fingerprint, count] of Object.entries(clusters)) {
    if (!isNonNegativeInteger(count)) {
      throw new Error(`Baseline cluster "${fingerprint}" must have a non-negative integer count`);
    }
    parsedClusters.set(fingerprint as DivergenceFingerprint, count);
  }

  return {
    corpus,
    matchRate: parseTally(matchRate, 'matchRate'),
    guessCheck: parseTally(guessCheck, 'guessCheck'),
    clusters: parsedClusters,
  };
}

function parseTally(value: unknown, name: string): Tally {
  if (
    isRecord(value) &&
    isNonNegativeInteger(value['passed']) &&
    isNonNegativeInteger(value['checked'])
  ) {
    return { passed: value['passed'], checked: value['checked'] };
  }
  throw new Error(`Baseline "${name}" must hold non-negative integer "passed" and "checked"`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}
