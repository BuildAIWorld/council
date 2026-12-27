# Governance

Use AccountId for voters, incumbents and approvals. VoterLookup accepts wallet aliases and passes SDK-normalized Hex to Stake.Position. Workshop IDs and motion digests retain their original encoding.

[Dashboard](../README.md) passes one finalized snapshot into the public decision, voting and rule views. Approval links the motion to its archived body, votes, technical review and execution. `parameters.ts` defines shared display order and evidence comparisons for the form and reading views. Limits distinguishes the open round from active, scheduled and historical versions. Match the decision, version, activation and all five values before reporting a motion as applied. The SDK retains authority over all role and stage checks.

GovernanceView selects the motions, rules, votes or workshop tab. Records serves both motion and handover lists, keeping the query type, finalized hash and identifier separate. Filters cover the recent snapshot. An explicit older ID uses the corresponding SDK lookup. RuleAudit compares all three RuleByVersion results at one block. RuleStatus and Conversation.Windows remain independent evidence. VoterLookup accepts a resident token or account ID. Workshop displays admission and succession evidence.

RuleWorkspace shows operating limits and fees with independent availability and activation heights. Group filters and search preserve the current reading position when the rule panel opens. The rate control edits a percentage, while the fee action edits TVARA. ruleFields.ts converts basis points and validates precision using decimal strings. RuleStatus compares direct limit receipts with the World record. A pending fee receipt requires an explicit three-ledger check even when the snapshot changes. RuleAudit defaults to the scheduled or submitted version and keeps manual lookups separate. The SDK provides messaging windows independently.

Run `npm test` for limits, permissions and comparison tests. The [local build](../../../README.md#local-vara-dev) reads the verified world without a wallet.
