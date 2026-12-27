# Project Council

[Application](../README.md) · [Local verification](../../README.md#local-vara-dev)

ProjectCouncil resolves public bookmarks and renders the static guide. Dashboard and its live.css styles load together in the local profile. It composes the verified snapshot, active section and optional task panel. Keep existing section IDs stable even if presentation order changes. The responses section uses the localized guide with search confined to that section. Its links preserve the world and pinned block.

- `session/` manages the [verified client](session/README.md), lifetime and snapshot state.
- `ui/` supplies shared records, addresses, proxy group details, inclusion evidence and status labels. It does not authorize transactions.
- `overview/` links snapshot summaries and deadlines to the corresponding public records.
- `land/` provides public map, observations and round lookups. Player actions stay in the game.
- `offices/` displays incumbents, nominations and independent epochs, with links to handovers.
- `governance/` presents [decisions, rules and voting](governance/README.md).
- `finance/` presents [vault, proxy and business ledgers](finance/README.md).
- `duties/` contains [action forms and review](duties/README.md).
- `explorer/` provides [catalog diagnostics](explorer/README.md).

Run `npm run build:council` and serve the resulting build on loopback 4178 for `npm run test:dev`. Reuse the existing 9944 DEV node. The public profile needs neither service.
