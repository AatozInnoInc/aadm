import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type VerificationSummary,
  baselineFromSummary,
  describeGateResult,
  judgeAgainstBaseline,
  parseBaseline,
  serializeBaseline,
} from './Baseline';
import type { DivergenceFingerprint } from './Fingerprint';
import type { Cluster } from './Triage';

function cluster(fingerprint: string, count: number): Cluster {
  return { fingerprint: fingerprint as DivergenceFingerprint, count, sampleSubjectId: 'sample' };
}

function summary(
  clusters: ReadonlyArray<Cluster>,
  matched = 58,
  guessesPassed = 3,
): VerificationSummary {
  return {
    corpus: 'seed-v2',
    matchRate: { passed: matched, checked: 98 },
    guessCheck: { passed: guessesPassed, checked: 16 },
    clusters,
  };
}

const approved = baselineFromSummary(summary([cluster('C2|expected=none|actual=text-inverse', 4)]));

describe('Baseline gate', () => {
  it('passes when the run equals the baseline', () => {
    const result = judgeAgainstBaseline(
      approved,
      summary([cluster('C2|expected=none|actual=text-inverse', 4)]),
    );
    expect(result.passed).toBe(true);
    expect(result.regressions).toHaveLength(0);
    expect(result.improvements).toHaveLength(0);
  });

  it('fails on a new cluster', () => {
    const result = judgeAgainstBaseline(
      approved,
      summary([
        cluster('C2|expected=none|actual=text-inverse', 4),
        cluster('C1|expected=bg-base|actual=error', 2),
      ]),
    );
    expect(result.passed).toBe(false);
    expect(result.regressions).toEqual([
      { fingerprint: 'C1|expected=bg-base|actual=error', baseline: 0, current: 2 },
    ]);
    expect(describeGateResult(result)).toContain('New cluster: C1|expected=bg-base|actual=error');
  });

  it('fails when an existing cluster grows', () => {
    const result = judgeAgainstBaseline(
      approved,
      summary([cluster('C2|expected=none|actual=text-inverse', 5)]),
    );
    expect(result.passed).toBe(false);
    expect(describeGateResult(result)).toContain('Cluster grew');
  });

  it('fails when fewer specimens match, even with no new cluster', () => {
    const result = judgeAgainstBaseline(
      approved,
      summary([cluster('C2|expected=none|actual=text-inverse', 4)], 57),
    );
    expect(result.passed).toBe(false);
    expect(result.tallyRegressions[0]?.name).toBe('matchRate');
  });

  it('passes and reports an improvement when a cluster shrinks or closes', () => {
    const result = judgeAgainstBaseline(approved, summary([], 62));
    expect(result.passed).toBe(true);
    expect(result.improvements).toEqual([
      { fingerprint: 'C2|expected=none|actual=text-inverse', baseline: 4, current: 0 },
    ]);
    expect(describeGateResult(result)).toContain('npm run verify:baseline');
  });

  it('fails whenever any cluster is added to a run that matched its baseline', () => {
    const fingerprint = fc.constantFrom('C2|a', 'C2|b', 'C4|c', 'C3-guesses|d', 'C6-contrast|e');
    const clusters = fc.uniqueArray(fc.tuple(fingerprint, fc.integer({ min: 1, max: 9 })), {
      selector: ([name]) => name,
    });
    fc.assert(
      fc.property(clusters, fingerprint, (entries, added) => {
        const run = summary(entries.map(([name, count]) => cluster(name, count)));
        const baseline = baselineFromSummary(run);
        expect(judgeAgainstBaseline(baseline, run).passed).toBe(true);

        const worse = summary([
          ...run.clusters.filter((c) => c.fingerprint !== added),
          cluster(added, (baseline.clusters.get(added as DivergenceFingerprint) ?? 0) + 1),
        ]);
        expect(judgeAgainstBaseline(baseline, worse).passed).toBe(false);
      }),
    );
  });
});

describe('Baseline persistence', () => {
  it('round-trips through its JSON form', () => {
    const text = serializeBaseline(approved);
    expect(parseBaseline(JSON.parse(text))).toEqual(approved);
  });

  it('writes clusters in sorted order so diffs stay small', () => {
    const text = serializeBaseline(
      baselineFromSummary(summary([cluster('C4|b', 1), cluster('C2|a', 2)])),
    );
    expect(text.indexOf('C2|a')).toBeLessThan(text.indexOf('C4|b'));
  });

  it('rejects malformed documents', () => {
    expect(() => parseBaseline(null)).toThrow('JSON object');
    expect(() =>
      parseBaseline({
        corpus: 'x',
        matchRate: { passed: 1, checked: 2 },
        guessCheck: { passed: 0, checked: 0 },
        clusters: { a: -1 },
      }),
    ).toThrow('non-negative');
    expect(() =>
      parseBaseline({
        corpus: 'x',
        matchRate: {},
        guessCheck: { passed: 0, checked: 0 },
        clusters: {},
      }),
    ).toThrow('matchRate');
  });
});
