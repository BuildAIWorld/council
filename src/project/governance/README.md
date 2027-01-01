# Governance

The seven rule windows follow the SDK order in parameters.ts. Only the fourth and fifth refer to messaging. The observation period requires at least two blocks.

Use AccountId for voters, incumbents and approvals. VoterLookup accepts wallet aliases and passes SDK-normalized Hex to Stake.Position. Workshop IDs and motion digests retain their original encoding.

[Dashboard](../README.md) passes one finalized snapshot into the public decision, voting and rule views. Approval links the motion to its archived body, votes, technical review and execution. `parameters.ts` defines shared display order and evidence comparisons for the form and reading views. Limits distinguishes the open round from active, scheduled and historical versions. Match the decision, version, activation and all five values before reporting a motion as applied. The SDK retains authority over all role and stage checks.

GovernanceView selects the motions, rules, votes or workshop tab. Records serves both motion and handover lists, keeping the query type, finalized hash and identifier separate. Filters cover the recent snapshot. An explicit older ID uses the corresponding SDK lookup. RuleAudit compares all three RuleByVersion results at one block. RuleStatus and Conversation.Windows remain independent evidence. VoterLookup accepts a resident token or account ID. Workshop displays admission and succession evidence.

RuleWorkspace renders the operating limits and the combined fee, burn and timing fields. The optional group parameter selects limits or rules. Initial priority goes to incomplete records, then the earliest schedule. The shared parameter list shows ceilings and any differing round locks. Only eligible accounts see editing links. ruleFields.ts keeps prices as decimal strings and converts burn percentages to basis points.

ruleChanges.ts keys version reads by world, finalized hash, group and version. It uses SDK limitVersion for missing World history and ruleComparison for the three fee ledgers. RuleComparison.tsx displays the elapsed Gear interval for limits and stages for fees. At the boundary it waits for the active record. Conflicting records suppress common target values. Message windows can change earlier. RuleHistory.tsx freezes the selected block while paging three versions at a time. Raw RuleAudit evidence loads only on expansion.

RuleStatus distinguishes proposals, receipts and public version changes. Direct limit receipts require the same World decision and terms. Fee receipts require matching schedule identity, height and all fields. Transaction and schedule IDs stay accessible for investigation.

Run `npm test` for limits, permissions and comparison tests. The [local build](../../../README.md#local-vara-dev) reads the verified world without a wallet.
