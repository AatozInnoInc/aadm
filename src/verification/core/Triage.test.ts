import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { OutcomeDivergence } from './Divergence';
import { clusterCounts, clusterDivergences } from './Triage';

function wrongRole(subjectId: string, expected: string, actual: string): OutcomeDivergence {
  return { kind: 'outcome', subjectId, checkpoint: 'C2', expected, actual };
}

describe('Triage', () => {
  it('groups divergences with the same fingerprint into one cluster', () => {
    const clusters = clusterDivergences([
      wrongRole('a', 'none', 'text-inverse'),
      wrongRole('b', 'none', 'text-inverse'),
      wrongRole('c', 'text-primary', 'bg-base'),
    ]);
    expect(clusters).toEqual([
      { fingerprint: 'C2|expected=none|actual=text-inverse', count: 2, sampleSubjectId: 'a' },
      { fingerprint: 'C2|expected=text-primary|actual=bg-base', count: 1, sampleSubjectId: 'c' },
    ]);
  });

  it('accounts for every divergence exactly once, whatever the input order', () => {
    const divergence = fc
      .record({
        subjectId: fc.string(),
        expected: fc.constantFrom('none', 'bg-base', 'text-primary'),
        actual: fc.constantFrom('ambiguous', 'bg-base', 'error'),
      })
      .map(({ subjectId, expected, actual }) => wrongRole(subjectId, expected, actual));

    fc.assert(
      fc.property(fc.array(divergence), (divergences) => {
        const clusters = clusterDivergences(divergences);
        const total = clusters.reduce((sum, cluster) => sum + cluster.count, 0);
        expect(total).toBe(divergences.length);
        expect(clusterCounts(clusterDivergences([...divergences].reverse()))).toEqual(
          clusterCounts(clusters),
        );
      }),
    );
  });
});
