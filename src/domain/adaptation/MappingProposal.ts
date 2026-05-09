import { DomainName } from '../../shared/primitives';
import { AmbiguousMapping } from './AmbiguousMapping';
import { ProposalStatus } from './ProposalStatus';
import { VariableMapping } from './VariableMapping';

/**
 * The output of one run of the injection pipeline for a single domain.
 * Produced by the VariableMapper; carries the full mapping result across all
 * tiers that ran.
 *
 * Invariant: no site variable appears in both the confident and ambiguous sets.
 * Enforced at construction time by createMappingProposal.
 */
export interface MappingProposal {
  readonly domain: DomainName;
  readonly confident: ReadonlyArray<VariableMapping>;
  readonly ambiguous: ReadonlyArray<AmbiguousMapping>;
  readonly status: ProposalStatus;
}

/**
 * Creates a new MappingProposal in Draft status.
 * Throws if any variable appears in both the confident and ambiguous sets.
 */
export function createMappingProposal(
  domain: DomainName,
  confident: ReadonlyArray<VariableMapping>,
  ambiguous: ReadonlyArray<AmbiguousMapping>,
): MappingProposal {
  const confidentVariables = new Set(confident.map((m) => m.siteVariable));
  for (const amb of ambiguous) {
    if (confidentVariables.has(amb.siteVariable)) {
      throw new Error(
        `Invariant violation: "${amb.siteVariable}" appears in both confident and ambiguous sets`,
      );
    }
  }
  return { domain, confident, ambiguous, status: ProposalStatus.Draft };
}

export function submitMappingProposal(proposal: MappingProposal): MappingProposal {
  return { ...proposal, status: ProposalStatus.AwaitingApproval };
}

export function resolveMappingProposal(proposal: MappingProposal): MappingProposal {
  return { ...proposal, status: ProposalStatus.Resolved };
}

export function rejectMappingProposal(proposal: MappingProposal): MappingProposal {
  return { ...proposal, status: ProposalStatus.Rejected };
}
