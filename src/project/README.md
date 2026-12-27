# Project Council

[Application](../README.md) · [Local verification](../../README.md#local-vara-dev)

ProjectCouncil resolves public bookmarks and renders the static guide. Dashboard and its live.css styles load together in the local profile. It composes the verified snapshot, active section and optional task panel. Keep existing section IDs stable even if presentation order changes. The responses section uses the localized guide with search confined to that section. Its links preserve the world and pinned block.

- `session/` manages the [verified client](session/README.md), lifetime and snapshot state.
- `ui/` supplies shared records, addresses (AccountId for Vara SS58 display, copy and expandable Hex, PublicId for raw hashes and programs), proxy group details, inclusion evidence and status labels. Its layout.css aligns query inputs, selects and actions on a shared grid. Multi-field lookups switch to two or one column according to the article width. ChainMenu.tsx renders the Radix network dialog through the header slot from Dashboard. It shares the current session and snapshot link builder. WalletMenu.tsx hosts a separate dialog, with the session and actions supplied by Duties. Opening it leaves the route unchanged. Neither trigger authorizes transactions.
- `overview/` owns the four indicators, origin distribution, settlement comparisons, round use, rule schedules and governance deadlines. data.ts keeps amount strings separate from relative widths. Origins.tsx loads the ECharts 6.1.0 SVG renderer and scatter/bar series from charts.ts on demand. It keeps a native selector, switches to a list on load failure and releases the chart and observer on unmount. The observation query uses the selected coordinates and displayed hash.
- `land/` provides public map, observations and round lookups. Player actions stay in the game.
- `offices/` displays incumbents, nominations and independent epochs, with links to handovers.
- `governance/` presents [decisions, rules and voting](governance/README.md).
- `finance/` presents [vault, proxy and business ledgers](finance/README.md).
- `duties/` contains [action forms and review](duties/README.md).
- `explorer/` provides [catalog diagnostics](explorer/README.md).

Dashboard keeps the last rule transaction per family in the active wallet session. The session view exposes the tracking results and a refresh callback. Disconnecting or replacing the signer clears the in-memory association. Public receipt references are handled separately in Duties.

Run `npm run build:council` and serve the resulting build on loopback 4178 for `npm run test:dev`. Reuse the existing 9944 DEV node. The public profile needs neither service.
