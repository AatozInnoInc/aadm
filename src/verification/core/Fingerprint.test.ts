import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Divergence } from './Divergence';
import { fingerprintOf } from './Fingerprint';

const role = fc.constantFrom(
  'bg-base',
  'bg-elevated',
  'text-primary',
  'border-default',
  'error',
  'none',
);

describe('Fingerprint', () => {
  it('keeps the formats recorded in the approved baseline', () => {
    expect(
      fingerprintOf({
        kind: 'outcome',
        subjectId: 'x',
        checkpoint: 'C2',
        expected: 'none',
        actual: 'text-inverse',
      }),
    ).toBe('C2|expected=none|actual=text-inverse');
    expect(
      fingerprintOf({
        kind: 'guesses',
        subjectId: 'x',
        expected: 'bg-elevated',
        guesses: ['text-primary', 'bg-base', 'text-inverse'],
      }),
    ).toBe('C3-guesses|expected=bg-elevated|guesses=bg-base+text-inverse+text-primary');
    expect(
      fingerprintOf({ kind: 'sufficiency', subjectId: 'x', expected: false, actual: true }),
    ).toBe('C5|expected=insufficient|actual=sufficient');
    expect(
      fingerprintOf({
        kind: 'contrast',
        subjectId: 'x',
        foreground: 'error',
        background: 'bg-base',
        target: 4.5,
      }),
    ).toBe('C6-contrast|fg=error|bg=bg-base|target=4.5');
    expect(
      fingerprintOf({
        kind: 'unreadable',
        subjectId: 'x',
        expected: 'text-primary',
        actual: 'bg-base',
      }),
    ).toBe('C6-unreadable|expected=text-primary|actual=bg-base');
  });

  it('never carries the subject id, so clusters hold no site, variable or value', () => {
    const subject = fc.string({ minLength: 12 }).map((text) => `--subject-${text}`);
    const divergence: fc.Arbitrary<Divergence> = fc.oneof(
      fc.record({
        kind: fc.constant('outcome' as const),
        subjectId: subject,
        checkpoint: fc.constantFrom('C1', 'C2', 'C3', 'C4'),
        expected: role,
        actual: role,
      }),
      fc.record({
        kind: fc.constant('guesses' as const),
        subjectId: subject,
        expected: role,
        guesses: fc.array(role),
      }),
      fc.record({
        kind: fc.constant('unreadable' as const),
        subjectId: subject,
        expected: role,
        actual: role,
      }),
    );
    fc.assert(
      fc.property(divergence, (generated) => {
        expect(fingerprintOf(generated)).not.toContain(generated.subjectId);
      }),
    );
  });

  it('ignores the order and repetition of guesses', () => {
    fc.assert(
      fc.property(role, fc.array(role, { minLength: 1 }), (expected, guesses) => {
        const reordered = [...guesses].reverse().concat(guesses);
        expect(fingerprintOf({ kind: 'guesses', subjectId: 'a', expected, guesses })).toBe(
          fingerprintOf({ kind: 'guesses', subjectId: 'b', expected, guesses: reordered }),
        );
      }),
    );
  });
});
