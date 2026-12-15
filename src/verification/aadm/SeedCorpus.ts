import { AadmVariableRole } from '../../domain/adaptation/AadmVariableRole';
import { NO_ROLE } from '../core/Checkpoint';
import type { Corpus, Site, Specimen } from '../core/Specimen';

/**
 * Anti-corruption layer for the corpus file: validates the checked-in JSON
 * and translates it into the verifier's Corpus. Every expected role must be
 * a real AadmVariableRole (or NO_ROLE), so a typo in a label fails loudly
 * instead of becoming a permanent divergence.
 */

const KNOWN_ROLES: ReadonlySet<string> = new Set<string>(Object.values(AadmVariableRole));

export function specimenId(siteId: string, variable: string): string {
  return `${siteId}:${variable}`;
}

export function parseSeedCorpus(document: unknown): Corpus {
  const root = requireRecord(document, 'corpus');
  const version = requireText(root['corpus'], 'corpus');
  const sites = requireArray(root['sites'], 'sites').map((site, index) =>
    parseSite(site, `sites[${String(index)}]`),
  );

  const siteIds = new Set<string>();
  for (const site of sites) {
    if (siteIds.has(site.id)) throw new Error(`Corpus has two sites with id "${site.id}"`);
    siteIds.add(site.id);
  }
  return { version, sites };
}

function parseSite(value: unknown, path: string): Site {
  const site = requireRecord(value, path);
  const id = requireText(site['id'], `${path}.id`);
  const designSystem = requireText(site['designSystem'], `${path}.designSystem`);
  const mode = requireText(site['mode'], `${path}.mode`);
  const variables = requireArray(site['variables'], `${path}.variables`);

  const specimens: Specimen[] = [];
  const seen = new Set<string>();
  variables.forEach((entry, index) => {
    const variablePath = `${path}.variables[${String(index)}]`;
    const variable = requireRecord(entry, variablePath);
    const input = requireText(variable['variable'], `${variablePath}.variable`);
    const expected = requireText(variable['expectedRole'], `${variablePath}.expectedRole`);
    if (!input.startsWith('--')) throw new Error(`${variablePath}.variable must begin with "--"`);
    if (expected !== NO_ROLE && !KNOWN_ROLES.has(expected)) {
      throw new Error(`${variablePath}.expectedRole "${expected}" is not an AadmVariableRole`);
    }
    if (seen.has(input)) throw new Error(`Site "${id}" lists "${input}" twice`);
    seen.add(input);
    specimens.push({
      id: specimenId(id, input),
      siteId: id,
      input,
      value: requireText(variable['value'], `${variablePath}.value`),
      expected,
    });
  });

  return { id, tags: { designSystem, mode }, specimens };
}

function requireRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new Error(`${path} must be an object`);
}

function requireArray(value: unknown, path: string): ReadonlyArray<unknown> {
  if (Array.isArray(value)) return value as ReadonlyArray<unknown>;
  throw new Error(`${path} must be an array`);
}

function requireText(value: unknown, path: string): string {
  if (typeof value === 'string' && value.trim() !== '') return value;
  throw new Error(`${path} must be a non-empty string`);
}
