import { describe, expect, it } from 'vitest';
import { AMBIGUOUS_OUTCOME, Checkpoint } from '../core/Checkpoint';
import { AadmCandidate } from './AadmCandidate';
import { AadmVariableRole, libraryOf, siteOf } from './AdapterTestBuilders';

function observeOne(candidate: AadmCandidate, variable: string, value: string) {
  const [observation] = candidate.observe(siteOf([[variable, value]]));
  return observation;
}

describe('AadmCandidate', () => {
  it('reports an alias hit at C2', () => {
    expect(observeOne(new AadmCandidate(), '--background', '#ffffff')).toEqual({
      specimenId: 'fixture:--background',
      checkpoint: Checkpoint.Alias,
      outcome: AadmVariableRole.BgBase,
      guesses: [],
    });
  });

  it('reports a single luminance guess at C3', () => {
    expect(observeOne(new AadmCandidate(), '--brand-red', '#d32f2f')).toMatchObject({
      checkpoint: Checkpoint.Luminance,
      outcome: AadmVariableRole.Error,
    });
  });

  it('reports an ambiguous variable at C4 with its guesses', () => {
    expect(observeOne(new AadmCandidate(), '--surface-x', '#f6f8fa')).toEqual({
      specimenId: 'fixture:--surface-x',
      checkpoint: Checkpoint.Ambiguous,
      outcome: AMBIGUOUS_OUTCOME,
      guesses: [
        AadmVariableRole.BgBase,
        AadmVariableRole.TextPrimary,
        AadmVariableRole.TextInverse,
      ],
    });
  });

  it('reports an unreadable value at C4 with no guesses', () => {
    expect(observeOne(new AadmCandidate(), '--surface-x', 'oklch(0.97 0 0)')).toMatchObject({
      checkpoint: Checkpoint.Ambiguous,
      guesses: [],
    });
  });

  it('reports a library hit at C1, ahead of the alias rules', () => {
    const library = libraryOf([['--background', AadmVariableRole.BgSunken]]);
    expect(
      observeOne(new AadmCandidate(undefined, library), '--background', '#ffffff'),
    ).toMatchObject({
      checkpoint: Checkpoint.Library,
      outcome: AadmVariableRole.BgSunken,
    });
  });

  it('shows the newest library approval winning for every site that uses the name', () => {
    const library = libraryOf(
      [['--primary', AadmVariableRole.AccentPrimary]],
      [['--primary', AadmVariableRole.TextPrimary]],
    );
    expect(observeOne(new AadmCandidate(undefined, library), '--primary', '#000000')).toMatchObject(
      {
        checkpoint: Checkpoint.Library,
        outcome: AadmVariableRole.TextPrimary,
      },
    );
  });

  it('returns exactly one observation per variable of the site', () => {
    const site = siteOf([
      ['--background', '#ffffff'],
      ['--brand-red', '#d32f2f'],
      ['--surface-x', '#f6f8fa'],
    ]);
    const ids = new AadmCandidate().observe(site).map((observation) => observation.specimenId);
    expect(ids.sort()).toEqual(site.specimens.map((specimen) => specimen.id).sort());
  });
});
