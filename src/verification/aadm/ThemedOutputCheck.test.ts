import { describe, expect, it } from 'vitest';
import { AMBIGUOUS_OUTCOME, Checkpoint } from '../core/Checkpoint';
import { AadmVariableRole, siteOf } from './AdapterTestBuilders';
import { contrastRatio } from './ColorContrast';
import { referenceTheme } from './SeedCorpusVerification';
import { ThemeContrastCheck, UnreadableOutputCheck } from './ThemedOutputCheck';

const synthwave = referenceTheme();

describe('contrastRatio', () => {
  it('spans 1 for identical colours to 21 for black on white', () => {
    expect(contrastRatio('#2a2139', '#2a2139')).toBe(1);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#848bbd', '#34294f')).toBe(contrastRatio('#34294f', '#848bbd'));
  });

  it('refuses a value it cannot parse', () => {
    expect(() => contrastRatio('oklch(1 0 0)', '#000000')).toThrow('unparseable');
  });
});

describe("ThemeContrastCheck (C6) on Synthwave '84", () => {
  it('finds the five pairs that miss their contrast target', () => {
    const misses = new ThemeContrastCheck(synthwave)
      .inspect()
      .map((d) => `${d.foreground}/${d.background}`);
    expect(misses).toEqual([
      'text-secondary/bg-elevated',
      'error/bg-base',
      'text-inverse/accent-primary',
      'border-default/bg-base',
      'border-default/bg-elevated',
    ]);
  });
});

describe('UnreadableOutputCheck (C6)', () => {
  const site = siteOf([
    ['--on-background', '#1d1b20', AadmVariableRole.TextPrimary],
    ['--on-surface', '#1d1b20', AadmVariableRole.TextPrimary],
    ['--outline-variant', '#cac4d0', AadmVariableRole.BorderSubtle],
  ]);

  function observations(outcomes: ReadonlyArray<string>) {
    return new Map(
      site.specimens.map((specimen, index) => [
        specimen.id,
        {
          specimenId: specimen.id,
          checkpoint: Checkpoint.Alias,
          outcome: outcomes[index] ?? AMBIGUOUS_OUTCOME,
          guesses: [],
        },
      ]),
    );
  }

  it('flags text painted with the page background colour', () => {
    const found = new UnreadableOutputCheck(synthwave).inspect(
      site,
      observations([AadmVariableRole.BgBase, AMBIGUOUS_OUTCOME, AadmVariableRole.BorderDefault]),
    );
    expect(found).toEqual([
      {
        kind: 'unreadable',
        subjectId: 'fixture:--on-background',
        expected: 'text-primary',
        actual: 'bg-base',
      },
    ]);
  });

  it('leaves readable output and non-text roles alone', () => {
    const found = new UnreadableOutputCheck(synthwave).inspect(
      site,
      observations([
        AadmVariableRole.TextSecondary,
        AadmVariableRole.TextPrimary,
        AadmVariableRole.BgBase,
      ]),
    );
    expect(found).toEqual([]);
  });
});
