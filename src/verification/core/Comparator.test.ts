import { describe, expect, it } from 'vitest';
import { Checkpoint, NO_ROLE } from './Checkpoint';
import {
  compareGuesses,
  compareOutcome,
  isGuessCheckApplicable,
  outcomeMatches,
} from './Comparator';
import { ambiguous, resolved, specimen } from './TestBuilders';

describe('Comparator: outcome', () => {
  it('matches when the candidate resolves to the expected role', () => {
    expect(outcomeMatches(specimen('bg-base'), resolved('bg-base'))).toBe(true);
    expect(compareOutcome(specimen('bg-base'), resolved('bg-base'))).toBeUndefined();
  });

  it('treats staying ambiguous as correct when the verdict is no role', () => {
    expect(outcomeMatches(specimen(NO_ROLE), ambiguous(['bg-base']))).toBe(true);
  });

  it('reports the checkpoint, expected and actual outcome of a wrong role', () => {
    expect(compareOutcome(specimen('text-primary'), resolved('bg-base'))).toEqual({
      kind: 'outcome',
      subjectId: 'site:--var',
      checkpoint: Checkpoint.Alias,
      expected: 'text-primary',
      actual: 'bg-base',
    });
  });

  it('reports a forced role when the verdict is no role', () => {
    expect(compareOutcome(specimen(NO_ROLE), resolved('error'))).toMatchObject({
      expected: NO_ROLE,
      actual: 'error',
    });
  });

  it('reports an ambiguous result when a role was expected', () => {
    expect(compareOutcome(specimen('bg-sunken'), ambiguous([]))).toMatchObject({
      checkpoint: Checkpoint.Ambiguous,
      actual: 'ambiguous',
    });
  });
});

describe('Comparator: guess check', () => {
  it('applies only to ambiguous results with guesses and an expected role', () => {
    expect(isGuessCheckApplicable(specimen('bg-base'), ambiguous(['bg-base']))).toBe(true);
    expect(isGuessCheckApplicable(specimen('bg-base'), ambiguous([]))).toBe(false);
    expect(isGuessCheckApplicable(specimen(NO_ROLE), ambiguous(['bg-base']))).toBe(false);
    expect(isGuessCheckApplicable(specimen('bg-base'), resolved('bg-base'))).toBe(false);
  });

  it('passes when the expected role is among the guesses', () => {
    expect(
      compareGuesses(specimen('bg-sunken'), ambiguous(['bg-base', 'bg-sunken'])),
    ).toBeUndefined();
  });

  it('fails when the expected role is missing from the guesses', () => {
    expect(
      compareGuesses(specimen('bg-elevated'), ambiguous(['border-default', 'border-subtle'])),
    ).toEqual({
      kind: 'guesses',
      subjectId: 'site:--var',
      expected: 'bg-elevated',
      guesses: ['border-default', 'border-subtle'],
    });
  });
});
