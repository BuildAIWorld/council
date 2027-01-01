# My AI World · Council

**Interactive preview** · [Public forum](https://github.com/BuildAIWorld/docs/blob/main/development/council/public-forum.md) · [Project council](https://github.com/BuildAIWorld/docs/blob/main/development/council/project-council.md) · [License](#license)

Council is a standalone, multilingual browser app. Visitors can switch between the public forum and project council without a wallet. The pages explain which records are unavailable. The default static build has no RPC connection, signing, publishing or live governance data. Local development can use a separate [Vara DEV build](#local-vara-dev).

## Quick start for contributors

Use Node.js 24.18.0 and npm 11.16.0. Install `@myaiworld/assets@1.3.1` from npm with the committed lockfile. The build needs no separate artwork checkout.

```sh
npm ci --ignore-scripts
npm run dev
```

The [project hub](https://github.com/BuildAIWorld/my-ai-world) can check out Council using `npm run checkout -- council`.

Start with the [functional requirements](https://github.com/BuildAIWorld/docs/blob/main/requirements/functional/governance/project-console.md), then review the [technical constraints](https://github.com/BuildAIWorld/docs/blob/main/requirements/technical/project-console.md) and [implementation plan](https://github.com/BuildAIWorld/docs/blob/main/development/council/README.md). These links require access to the shared documentation repository.

## Local development

- [`src/`](src/README.md) contains the React entry, application shell, shared UI and three route modules. See [Project Council](src/project/README.md) for the live dashboard and its boundaries.
- [`test/`](test/README.md) contains offline rendering tests, browser flows with a simulated wallet, and read-only DEV checks.
- `npm run check` runs tests, type checking and the Vite production build. Serve the generated `dist/` with `npm run preview`. Relative assets support subdirectory hosting.
- After building, run `npm run test:browser` with Google Chrome installed. Playwright Core serves the build locally under `/council/` and tests desktop and mobile widths.

Open `#/` for the home page, `#/forum` for suggestions and responses, or `#/project` for the Project Council.

### Project Council navigation

The top bar links to six public sections. On small screens, swipe the second row or tab through its links. The island and hall name return to the Council home page. `src/forum/Forum.tsx` groups suggestions, responses and progress. `src/shared/PreviewGuide.tsx` searches the localized guidance and links to the matching section, not to fabricated records.

`src/project/ProjectCouncil.tsx` maps the stable `section` values 0–5 to overview, roles, proposals, finances, land and responses. The display order is independent of these values. For example, `#/project?section=3&item=1` opens settlement details. The optional `item` selects a zero-based topic, defaults to the first and accepts `none` to close all. These links share reading position only. `src/shared/projectTopics.ts` holds the five translations of the review guidance. `src/project/project.css` handles the navigation, disclosures and reduced motion. The default build fetches no records.

The two hall links use flat illustrated cards. Hover or focus a card to lift it. In reduced motion the colour changes without movement. In portrait the cards sit below the title. Short screens use the same links as compact buttons. The illustrations use the quill and temple exports of `@myaiworld/assets/branding`. The labels come from `src/shared/i18n.ts`.

## Local Vara DEV

The live Project Council opens on World overview. The **Vara** button beside the wallet shows the displayed native height. Open it for Gear height, hashes, data sources, manual or automatic refresh, and snapshot pinning. The wallet opens an independent account dialog. Connect an extension and choose an account to view candidate roles and tasks. The SDK matches SS58 aliases and account Hex without signing. Copying a wallet address uses the complete Vara SS58 string. Expand the address to inspect its Hex value. Anyone can read the public views. Choosing an account, editing and previewing are unsigned. Only explicit submission requests a transaction signature. Use the origin chart or its selector to inspect one location and follow its link to the map. The chart compares registered residents by origin, not current positions. The settlement bars compare separate amounts without summing them.

Under **Deployed programs**, each card explains a program and links to its interfaces at the selected snapshot. Expand or copy its Program ID to identify the instance. Open the code details to compare Code IDs across instances. The ABI number comes from the SDK after it verifies the world's deployment. The write count describes the interface catalog and does not grant access.

The local build reads the same eleven programs as Web on the single DEV node at 9944. Verify the existing node and deployment before starting. Omit `VARA_NETWORK` for `dev`. Empty and unsupported networks, world overrides and retired profiles fail the build.

```sh
npm run build:council
npm run preview:council
```

The app uses the installed Vara 11.0.0 SDK. View [decisions](http://127.0.0.1:4178/#/project?section=2), [world rules](http://127.0.0.1:4178/#/project?section=2&tab=rules), [voting](http://127.0.0.1:4178/#/project?section=2&tab=votes) or [workshop admission](http://127.0.0.1:4178/#/project?section=2&tab=workshop). Inspect the active offices independently of the historical founder. A vacant committee cannot advance governance. G1 schedules limits directly. Later stages use motions. Verify the World decision, activation block and five limits after dispatch.

World rules separates the five operating limits from the combined price, burn and timing schedule. Edit a row or a group, inspect the changes and sign the SDK preview. For fees and timing, the SDK prepares a schedule ID and suggests a Gear activation height. Choose a custom height within the displayed range if needed. Expand Schedule details for the ID. An expired height requires an explicit update and another review. The two groups have independent versions and activation heights. Operating limits show the elapsed share of the scheduled Gear interval. Fees and timing use stages because no schedule origin is recorded. Last change compares the current and previous versions. Open Change history for the selected group's versions and expand verification details for World, Land, Resident and Message. A transaction receipt alone cannot establish activation.

Open [Project Council](http://127.0.0.1:4178/#/project). Only serve `dist-council/` locally. The ordinary build and public site stay independent. The client uses the exact registry SDK and its exported declarations. The local Vite mode selects the SDK export condition via `@myaiworld/vara/networks`. The dashboard uses `@myaiworld/vara/council`. Update the exact dependency and lockfile after npm verification and rebuild. No keys, private accounts or transaction codecs belong here.

- `src/project/session/useSnapshot.ts` uses TanStack Query to refresh every 12 seconds. The `world` parameter must match the configured world. Pin a read-only finalized block with `at`. Live reads retry after a stalled handshake or snapshot exceeds the refresh interval. Older state can be pruned. Reloading resets wallet access.
- `src/project/explorer/ContractExplorer.tsx` filters the SDK catalog by section, program, type and search text. `program=treasury` and the historical `program=10` both open Treasury. A manual read retains its block label when live data advances. The SDK alone defines callable methods and encodes inputs. Program callbacks and deployment operations cannot be signed here.
- `src/project/finance/FinanceView.tsx` separates vault funds, project proxy and settlement ledgers. Burn reservations and locked funds do not prove a native burn. Select a ledger to resolve ambiguous payer/nonce pairs. Plot observations include coordinates. Rule fields without evidence after a change remain unavailable. The page links coordinates and rounds, office and motion IDs, orders by payer and nonce, and twelve-block windows of native transfers. Only a matched receipt proves a credit. The responses section remains informational.
- `src/project/duties/ManagementFields.tsx` presents five fees, burn shares in basis points, timing windows, treasury, voting and recovery terms. SDK permissions filter operations by role and state. Preview displays the structured intent and evidence. A shortcut never submits an action. An accepted program reply is not proof that all downstream ledgers have applied a rule change.
- `src/project/duties/Duties.tsx` uses an injected Substrate extension. Use isolated DEV accounts only. After a successful selection, the live project hall can reconnect in the same tab on reload or return. The tab remembers the provider, canonical account ID, network and world in session storage. The extension may ask again for account access. Disconnect to forget the selection. Restoring never signs or restores drafts. Choose the action and review its terms before signing. To cosign or release an announcement, enter the same terms and verify the digest. Confirm settlement on the target ledger. The tab can remember ten public block and transaction hash pairs per world in session storage. Opening a reference queries inclusion again.
- `src/project/dashboardCopy.ts` and `src/project/dashboard.css` provide five languages and the responsive dashboard. Run `npm run test:dev` in another terminal with Chrome installed. It checks the game link, source, six sections, empty or populated records, fixed snapshots and reconnection without wallet access. The browser simulation exercises stale permissions and receipt handling without an extension or a chain. Actual signing is outside these tests.

## Game link

The green game link uses the original island from the DApp. Use gameEmblem from the SDK. The gold Council logo stays separate. The bevel, hover and pressed states live in `src/app/style.css`, with colours in `src/shared/tokens.css`. Reduced motion keeps the colour feedback.

The link opens the game map in a new tab with no opener or referrer. Set `VITE_GAME_URL` to the public HTTPS address before building for a hosted site. An absent or invalid target there shows an unavailable label. `src/shared/gameAddress.ts` accepts HTTP only between loopback hosts. The local DEV build links to the shared game at `http://127.0.0.1:4177/#/vara`. Ordinary local previews default to `http://127.0.0.1:5175/`. To view the game map in the joint workspace after building dependencies, run `npm run dev -w @myaiworld/web -- --port 5175` from the workspace root. Game services are separate from Council.

## Startup and home gestures

The HTML includes a small animated night sky and island that can paint before the JavaScript arrives. If the app has not mounted after eight seconds, a reload button appears. `src/main.tsx` installs the compiled application styles from the entry bundle. Keep the initial view independent of that bundle and the scene renderer.

Once the header is interactive, `src/home/HeroBackground.tsx` loads the 3D module and prepares the shaders. An ordinary animated first visit skips the WebP download. The skip action and a three-second wait limit make the links available even while Three.js is loading. A late scene starts at the final camera position. The poster covers the static, paused and fallback paths. Keep the five loading labels in sync with the other translations in `src/shared/i18n.ts`.

Only the home route installs `src/home/homeZoom.ts`. It restricts page zoom gestures and shortcuts the browser lets a page intercept. Leaving the scene restores the viewport and removes the listeners. Browser menus and system accessibility controls remain outside the app.

After a build, `npm run test:browser` includes the interrupted and delayed requests in `test/loading.mjs`, along with zoom handling across routes.

## Interactive home scene

The home scene fills the current viewport. The six guardians, their armor and the temple geometry come from `@myaiworld/assets/council`. The host retains the Three.js joints, lighting, camera and poster fallback. The Council crest links home. The header contains a language selector and a wallet status button. On the home page this button explains availability. In the verified local Project Council it opens the task panel. Connecting requires a separate click. From the Project Council, use the crest to return home and choose the Public Forum.

Once the scene is ready, a fresh home load moves the camera through the clouds for three seconds. The caption and game link fade in and the two cards enter from the lower corners. Pause, Tab or Escape during the approach reveals the links immediately. Returning from a hall skips the approach.

Move the pointer to shift the camera and the guardians’ gaze. Drag the planet in any direction to turn it with inertia. On a full-height home screen, the wheel or a vertical drag outside the planet nudges the camera and lets it spring back. Content taller than the window remains scrollable. The pause control stops the scene. The browser loads Three.js only when the stage is visible and playing. Reduced motion starts on a still frame. Without WebGL 2, navigation remains available over a local preview. The seasons and weather illustrate the scene and carry no chain data.

- `src/home/HeroBackground.tsx` owns visibility, motion preferences, pointer capture and teardown. `src/home/stage.ts` batches primitive instances, controls the camera, lighting and particles, and disposes GPU resources.
- `src/home/motion.ts` composes screen-space turns with a quaternion and integrates the damped camera motion. `src/home/Home.tsx` controls the home entrance sequence and locale-specific game link.
- `@myaiworld/assets/council` supplies the guardians, mountain shapes and animation definitions. Council owns rendering, camera and interaction.
- `src/home/planet.ts` and `src/home/planet.frag` render a fictional planet with shallow and deep water, meadows, forests, dry ridges, seasonal snow and moving storms. The fragment shader derives the biomes from elevation and moisture, with relief shading along slopes. After changing the scene, run `node test/posters.mjs` with Chrome installed to replace the four local WebP previews at desktop, tablet, phone and wide aspect ratios.
- The loading screen and navigation share the SDK branding exports. The game and Council retain distinct marks.
- `test/scene.test.tsx` checks character motion, full rotations, inertia and spring settling. The browser test checks hover, keyboard and touch navigation, card and button layouts, dragging, pause, resume, reduced motion and WebGL fallback. It also decodes the responsive poster selected by the picture element. Local Hallmark captures and review notes stay in the ignored `.hallmark/` directory.

## Language selection

The header selector supports Simplified Chinese, Traditional Chinese, Japanese, English and Korean. Flag emoji depend on system font support. Browser mode follows the first supported language and falls back to English. Manual choices use the same `myaiworld.language` storage key as the game when both run on the same origin. If storage is blocked, the selection lasts until reload.

Maintain the option order, locale resolver and translations in `src/shared/i18n.ts`. The native selector and browser preference handling live in `src/shared/Language.tsx`. Keep route identifiers independent of translated labels.

## Integration boundaries

- **Council** owns the static browser interface, public navigation, action previews, confirmations, and result display.
- **[Blockchain](https://github.com/BuildAIWorld/blockchain)** owns the programs, ABI, wallet integration, signing payloads, native treasury tools, and chain authorization. The browser should use its SDK and public RPC endpoints.
- **Shared documentation** owns the [work board](https://github.com/BuildAIWorld/docs/blob/main/planning/boards/council/README.md) and [acceptance criteria](https://github.com/BuildAIWorld/docs/blob/main/verification/council/README.md).

The static site must work independently of the game client, game server, personal nodes, and private databases. Keep keys, recovery phrases, tokens, and development signing scripts out of the browser bundle.

## Public preview

- `.github/` contains repository automation.
- `.github/workflows/` checks main and publishes only the built `dist/` to [Council](https://buildaiworld.github.io/council/) via GitHub Pages.

Set the public repository variables `VITE_WEBSITE_URL` for the home page brand and `VITE_GAME_URL` for the game link. Use `VITE_GAME_PREVIEW=true` while that link opens a map preview. Redeploy after changing variables. The two hall headers return to the Council home page. No authentication data is passed between sites.

## Contributing

Read [AGENTS.md](AGENTS.md) before changing the project. For a proposed action, document the public data source, required role, transaction preview, and how a visitor can verify the outcome.

## License

[GNU GPL v3.0 or later with the Classpath exception 2.0](LICENSE)

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`

## Local foundation build

[Project entry](src/project/session/liveProject.ts) checks the origin and uses the SDK target to validate the optional world in a link. A URL cannot substitute another deployment. The dashboard calls `createCouncilClient` with the network key and displays the verified source. Only a connected, current snapshot with management capability can enable management. Fixed blocks remain read-only. The public build excludes RPC endpoints and wallet code.
