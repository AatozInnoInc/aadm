import { describe, expect, it } from 'vitest';
import { toCSSVariableName } from '../../shared/primitives';
import { AadmVariableRole } from './AadmVariableRole';
import { AliasDictionary } from './AliasDictionary';

function lookup(name: string): AadmVariableRole | undefined {
  return AliasDictionary.lookup(toCSSVariableName(name));
}

// ---------------------------------------------------------------------------
// "on-<fill>" names: text drawn on top of a filled colour
// ---------------------------------------------------------------------------

describe('AliasDictionary "on" rules', () => {
  it.each([
    ['--md-sys-color-on-primary'],
    ['--color-on-accent'],
    ['--on_primary'],
  ])('maps %s to TextInverse', (name) => {
    expect(lookup(name)).toBe(AadmVariableRole.TextInverse);
  });

  // The seed corpus found that "on" also matched the letters inside
  // "container", so Material's tonal containers came back as TextInverse
  // with High confidence. "on" must be a whole word of the name.
  it.each([
    ['--md-sys-color-primary-container'],
    ['--md-sys-color-secondary-container'],
    ['--accent-container'],
    ['--button-primary'],
    ['--font-primary'],
  ])('does not treat the letters "on" inside a word as the word "on" (%s)', (name) => {
    expect(lookup(name)).not.toBe(AadmVariableRole.TextInverse);
  });

  // Text on a tonal container is drawn on a pale tint, so it is dark text,
  // the opposite of inverse text. The approved corpus label for these is
  // "no role".
  it.each([['--md-sys-color-on-primary-container'], ['--color-on-accent-container']])(
    'leaves text on a tonal container (%s) without a role',
    (name) => {
      expect(lookup(name)).toBeUndefined();
    },
  );
});

// ---------------------------------------------------------------------------
// Tonal containers: pale tints of a colour, used as fills behind dark text
// ---------------------------------------------------------------------------

describe('AliasDictionary tonal containers', () => {
  // Once "on" no longer matches inside "container", these names would fall
  // through to the Material primary rule. A container is a pale tint, so it
  // must not take the accent role either.
  it('leaves a tonal container without a role', () => {
    expect(lookup('--md-sys-color-primary-container')).toBeUndefined();
  });

  it('still maps the primary colour itself to AccentPrimary', () => {
    expect(lookup('--md-sys-color-primary')).toBe(AadmVariableRole.AccentPrimary);
  });
});
