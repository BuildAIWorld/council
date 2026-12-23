# My AI World · Council

**Interactive preview** · [Public forum](https://github.com/BuildAIWorld/docs/blob/main/development/council/public-forum.md) · [Project council](https://github.com/BuildAIWorld/docs/blob/main/development/council/project-council.md) · [License](#license)

Council is a standalone, multilingual browser app. Visitors can switch between the public forum and project council without a wallet. The pages explain which records are unavailable. The default static build has no RPC connection, signing, publishing or live governance data. Local development can use a separate [Vara DEV build](#local-vara-dev).

## Quick start for contributors

With SSH access to this repository, use Node.js 24 or later and npm.

```sh
git clone git@github.com:BuildAIWorld/council.git
cd council
npm ci
npm run dev
```

If you already have [Workspace](https://github.com/BuildAIWorld/workspace), run `npm run checkout -- council` there instead. The original game workspace also supports `node scripts/checkout.mjs --with-council`.

Start with the [functional requirements](https://github.com/BuildAIWorld/docs/blob/main/requirements/functional/governance/project-console.md), then review the [technical constraints](https://github.com/BuildAIWorld/docs/blob/main/requirements/technical/project-console.md) and [implementation plan](https://github.com/BuildAIWorld/docs/blob/main/development/council/README.md). These links require access to the shared documentation repository.

## Local development

- `src/` contains the React and TypeScript entry point, hash routes, local artwork, Tailwind CSS and adapted shadcn/ui button. Keep chain logic in the Blockchain SDK.
- `test/` contains offline rendering tests and a Chrome smoke test for navigation and refresh. Tests never use a wallet.
- `npm run check` runs tests, type checking and the Vite production build. Serve the generated `dist/` with `npm run preview`. Relative assets support subdirectory hosting.
- After building, run `npm run test:browser` with Google Chrome installed. Playwright Core serves the build locally under `/council/` and tests desktop and mobile widths.

Open `#/` for the home page, `#/forum` for suggestions and responses, or `#/project` for the Project Council.

### Project Council navigation

The top bar links to six public sections. On small screens, swipe the second row or tab through its links. The island and hall name return to the Council home page. The Public Forum keeps its original navigation.

`src/ProjectCouncil.tsx` maps the stable `section` values 0–5 to overview, roles, proposals, finances, land and responses. The display order is independent of these values. For example, `#/project?section=3&item=1` opens settlement details. The optional `item` selects a zero-based topic, defaults to the first and accepts `none` to close all. These links share reading position only. `src/projectTopics.ts` holds the five translations of the review guidance. `src/project.css` handles the navigation, disclosures and reduced motion. The default build fetches no records.

The two hall links use flat illustrated cards. Hover or focus a card to lift it. In reduced motion the colour changes without movement. In portrait the cards sit below the title. Short screens use the same links as compact buttons. The illustrations in `src/quill.svg` and `src/temple.svg` are exact copies of their counterparts in `assets/system/illustrations`. The labels come from `src/i18n.ts`.

## Local Vara DEV

Keep the current ten-program DEV node running on loopback port 9944. Run `npm run foundation:browser` in the sibling `blockchain/vara` checkout with the current deployment manifest, or start the hub's `npm run preview:direct` to prepare the same SDK and game assets. Run these commands from Council.

```sh
npm run build:council
npm run preview:council
```

Open [Project Council](http://127.0.0.1:4178/#/project). Only serve `dist-council/` locally. The ordinary build and public site stay independent. The local build expects the pinned world list and SDK at build time. Rebuild the SDK and both clients together when the deployment or public roster changes. The DTO in `src/councilTypes.ts` must match the SDK type file byte for byte. No keys, user accounts or transaction codecs belong in this repository.

- `src/Dashboard.tsx` uses React Query to refresh every 12 seconds. The `world` parameter must match the configured world. Pin a read-only finalized block with `at`. Live reads retry after a stalled handshake or snapshot exceeds the refresh interval. Older state can be pruned. Reloading resets wallet access.
- `src/WorldViews.tsx` links coordinates and rounds, office and motion IDs, orders by payer and nonce, and twelve-block windows of native transfers. Only a matched receipt proves a credit. The responses section remains informational.
- `src/Duties.tsx` connects an injected Substrate extension on demand. Use isolated DEV accounts only. Login lasts ten minutes in memory. Choose the action and review its terms before signing. To cosign or release an announcement, enter the same terms and verify the digest. Confirm settlement on the target ledger. The tab can remember ten public block and transaction hash pairs per world in session storage. Opening a reference queries inclusion again.
- `src/dashboardCopy.ts` and `src/dashboard.css` provide five languages and the responsive dashboard. Run `npm run test:dev` in another terminal with Chrome installed. It checks the game link, source, six sections, empty or populated records, fixed snapshots and reconnection without wallet access. Run the wallet rehearsal in Blockchain.

## Game link

The green game link uses the original island from the DApp. Keep `src/game-emblem.svg` byte-for-byte identical to `assets/system/static/logo.svg` in the game workspace. The gold Council logo stays separate. The bevel, hover and pressed states live in `src/style.css`, with colours in `src/tokens.css`. Reduced motion keeps the colour feedback.

The link opens the game map in a new tab with no opener or referrer. Set `VITE_GAME_URL` to the public HTTPS address before building for a hosted site. An absent or invalid target there shows an unavailable label. `src/gameAddress.ts` accepts HTTP only between loopback hosts. The local DEV build links to the shared game at `http://127.0.0.1:4177/#/vara`. Ordinary local previews default to `http://127.0.0.1:5175/`. To view the game map in the joint workspace after building dependencies, run `npm run dev -w @myaiworld/web -- --port 5175` from the workspace root. Game services are separate from Council.

## Startup and home gestures

The HTML includes a small animated night sky and island that can paint before the JavaScript arrives. If the app has not mounted after eight seconds, a reload button appears. `src/main.tsx` installs the compiled application styles from the entry bundle. Keep the initial view independent of that bundle and the scene renderer.

Once the header is interactive, `src/HeroBackground.tsx` loads the 3D module and prepares the shaders. An ordinary animated first visit skips the WebP download. The skip action and a three-second wait limit make the links available even while Three.js is loading. A late scene starts at the final camera position. The poster covers the static, paused and fallback paths. Keep the five loading labels in sync with the other translations in `src/i18n.ts`.

Only the home route installs `src/homeZoom.ts`. It restricts page zoom gestures and shortcuts the browser lets a page intercept. Leaving the scene restores the viewport and removes the listeners. Browser menus and system accessibility controls remain outside the app.

After a build, `npm run test:browser` includes the interrupted and delayed requests in `test/loading.mjs`, along with zoom handling across routes.

## Interactive home scene

The home scene fills the current viewport. The Council crest links home. The header contains a language selector and a wallet status button. This button only explains availability and does not request wallet access. From the Project Council, use the crest to return home and choose the Public Forum.

Once the scene is ready, a fresh home load moves the camera through the clouds for three seconds. The caption and game link fade in and the two cards enter from the lower corners. Pause, Tab or Escape during the approach reveals the links immediately. Returning from a hall skips the approach.

Move the pointer to shift the camera and the guardians’ gaze. Drag the planet in any direction to turn it with inertia. On a full-height home screen, the wheel or a vertical drag outside the planet nudges the camera and lets it spring back. Content taller than the window remains scrollable. The pause control stops the scene. The browser loads Three.js only when the stage is visible and playing. Reduced motion starts on a still frame. Without WebGL 2, navigation remains available over a local preview. The seasons and weather illustrate the scene and carry no chain data.

- `src/HeroBackground.tsx` owns visibility, motion preferences, pointer capture and teardown. `src/stage.ts` batches primitive instances, controls the camera, lighting and particles, and disposes GPU resources.
- `src/motion.ts` composes screen-space turns with a quaternion and integrates the damped camera motion. `src/App.tsx` controls the home entrance sequence and locale-specific game link.
- `src/olympus.ts` is the independent distribution copy of `assets/system/scenes/olympus.ts`. Update the source in the game workspace, copy it here and compare the files. No sibling checkout is required for installation or builds.
- `src/planet.ts` and `src/planet.frag` render a fictional planet with shallow and deep water, meadows, forests, dry ridges, seasonal snow and moving storms. The fragment shader derives the biomes from elevation and moisture, with relief shading along slopes. After changing the scene, run `node test/posters.mjs` with Chrome installed to replace the four local WebP previews at desktop, tablet, phone and wide aspect ratios.
- The game workspace maintains `assets/system/static/council.svg` and `council-wordmark.svg`. Copy them to `src/logo.svg` and `src/wordmark.svg` respectively for a brand update. They preserve the game’s island silhouette and letter shapes in a gold palette. The game retains its own artwork.
- `test/scene.test.tsx` checks character motion, full rotations, inertia and spring settling. The browser test checks hover, keyboard and touch navigation, card and button layouts, dragging, pause, resume, reduced motion and WebGL fallback. It also decodes the responsive poster selected by the picture element. Local Hallmark captures and review notes stay in the ignored `.hallmark/` directory.

## Language selection

The header selector supports Simplified Chinese, Traditional Chinese, Japanese, English and Korean. Flag emoji depend on system font support. Browser mode follows the first supported language and falls back to English. Manual choices use the same `myaiworld.language` storage key as the game when both run on the same origin. If storage is blocked, the selection lasts until reload.

Maintain the option order, locale resolver and translations in `src/i18n.ts`. The native selector and browser preference handling live in `src/Language.tsx`. Keep route identifiers independent of translated labels.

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

The local build reads `foundation.council.json`, `foundation.world.json` and `foundation.council.mjs` from the sibling `blockchain/vara/dist`. Use the same `MAW_FOUNDATION_SDK_DIR` for both clients to select another prepared distribution. Council also accepts `COUNCIL_SDK_DIR` when the shared setting is absent. The build checks that the single deployment and ABI 28 pin matches the game manifest and bundled code IDs. The SDK verifies the live world. The source panel identifies the Resident program using the SDK's `birth` field.

A seven-program DEV game publishes an empty Council list. It has no charter. Use the ordinary build and `npm run check` in that environment. The local governance build requires a separate complete charter installation.
