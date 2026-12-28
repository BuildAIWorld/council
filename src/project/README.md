# Project Council

[Application](../README.md) · [Local verification](../../README.md#local-vara-dev)

ProjectCouncil resolves public bookmarks and renders the static guide. Dashboard and its live.css styles load together in the local profile. It composes the verified snapshot, active section and optional task panel. Keep existing section IDs stable even if presentation order changes. The responses section uses the localized guide with search confined to that section. Its links preserve the world and pinned block.

The live route shares `ui/ProjectLoading.tsx` between the lazy module fallback and the first snapshot wait. Keep its styles in `project.css`, which loads before the dashboard chunk. The animated ring respects reduced motion. Existing data remains visible during refresh, and the offline alert replaces the indicator on failure.

- `session/` manages the [verified client](session/README.md), lifetime, snapshot state and tab-scoped wallet restoration.
- `ui/` supplies shared records, addresses (AccountId for Vara SS58 display, copy and expandable Hex, PublicId for raw hashes and programs), proxy group details, inclusion evidence and status labels. Its layout.css aligns query inputs, selects and actions on a shared grid. Multi-field lookups switch to two or one column according to the article width. ChainMenu.tsx renders the Radix network dialog through the header slot from Dashboard. It shares the current session and snapshot link builder. WalletMenu.tsx hosts a separate dialog, with the session and actions supplied by Duties. Opening it leaves the route unchanged. Neither trigger authorizes transactions.
- `overview/` owns the four indicators, origin distribution, settlement comparisons, round use, rule schedules, governance deadlines and deployed program cards. Programs.tsx joins SDK programs to the method catalog by role. It uses the verified deployment ABI and Code IDs, shows a Program ID only when all addresses for that role agree, and counts distinct read and write methods. Missing catalog entries leave the counts unknown and hide the interface link. programCopy.ts supplies localized descriptions and icons, with a generic fallback for new modules. programs.css adapts the grid to its container. data.ts keeps amount strings separate from relative widths. Origins.tsx loads the ECharts 6.1.0 SVG renderer and scatter/bar series from charts.ts on demand. It keeps a native selector, switches to a list on load failure and releases the chart and observer on unmount. The observation query uses the selected coordinates and displayed hash.
- `land/` provides public map, observations and round lookups. [Address lookup](land/plotLookup.ts) uses the verified client's grid codec for current-world navigation. The coordinate form remains available independently. Player actions stay in the game.
- `offices/` displays incumbents, nominations and independent epochs, with links to handovers for the relevant office holder.
- `governance/` presents [decisions, rules and voting](governance/README.md), including public change comparisons and history by group.
- `finance/` presents [vault, proxy and business ledgers](finance/README.md).
- `duties/` contains [action forms and review](duties/README.md).
- `explorer/` provides [catalog diagnostics](explorer/README.md).

Dashboard computes permissions from the current SDK selection and finalized snapshot, including after a same-tab reconnection. The wallet button shows a connected state only after selection succeeds. Public readers retain the full record views. Only eligible accounts see action links. Dashboard keeps the last rule transaction per family in the active wallet session. The session view exposes the tracking results, paused and disconnected flags and a refresh callback. The rules page retains the last verified snapshot on a failed refresh. Disconnecting or replacing the signer clears the in-memory association. Public receipt references are handled separately in Duties.

Run `npm run build:council` and serve the resulting build on loopback 4178 for `npm run test:dev`. Reuse the existing 9944 DEV node. The public profile needs neither service.
