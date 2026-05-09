/**
 * Branded primitive types shared across all domain layers.
 *
 * Branding prevents accidental assignment of raw strings/numbers to
 * semantically distinct types (e.g. a plain string cannot be passed
 * where a DomainName is required without going through a factory).
 */

/** Hostname only — e.g. "github.com". No scheme, path, or trailing slash. */
export type DomainName = string & { readonly __brand: 'DomainName' };

export function toDomainName(value: string | null | undefined): DomainName {
  if (value == null || value.trim() === '' || value.includes('/') || value.includes('://')) {
    throw new Error(`Invalid DomainName: "${value}" — must be a bare hostname`);
  }
  return value as DomainName;
}

/** CSS custom property name — must begin with "--". */
export type CSSVariableName = string & { readonly __brand: 'CSSVariableName' };

export function toCSSVariableName(value: string | null | undefined): CSSVariableName {
  if (value == null || !value.startsWith('--')) {
    throw new Error(`Invalid CSSVariableName: "${value}" — must begin with "--"`);
  }
  return value as CSSVariableName;
}

/** Unix epoch milliseconds. */
export type Timestamp = number & { readonly __brand: 'Timestamp' };

export function now(): Timestamp {
  return Date.now() as Timestamp;
}

export function toTimestamp(value: number): Timestamp {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid Timestamp: ${value}`);
  }
  return value as Timestamp;
}
