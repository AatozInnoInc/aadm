/**
 * Lifecycle state of a MappingProposal.
 *
 * - Draft:             pipeline has run; proposal is being assembled.
 * - AwaitingApproval:  proposal is complete and shown to the user as a preview.
 * - Resolved:          user approved; mappings are committed to SharedMappingLibrary.
 * - Rejected:          user dismissed or the domain was blocklisted.
 */
export enum ProposalStatus {
  Draft = 'Draft',
  AwaitingApproval = 'AwaitingApproval',
  Resolved = 'Resolved',
  Rejected = 'Rejected',
}
