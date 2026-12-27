# Council checks

Run these from the [repository root](../README.md#local-development). Browser checks use Playwright Core with local Chrome.

- `npm run check` discovers `*.test.tsx` with Node and tsx, checks types and builds the ordinary site. Tests cover navigation, scene motion, governance, evidence, intent fields and the SDK catalog.
- `npm run test:browser` serves that build under a subpath. It checks five languages, loading, layout, keyboard, touch, zoom and fallback. The separate duties fixture builds in memory and intercepts all requests. It exercises wallet changes, preview cancellation, expiry, delayed replies, receipts, old motion selection and focus restoration. It cannot sign or broadcast.
- `npm run test:dev` expects the [local build](../README.md#local-vara-dev) on loopback 4178 and the existing shared DEV node on 9944. It reads the verified deployment and checks the public bundle for leaked bindings. It never starts or resets a node.
- `node test/posters.mjs` rewrites the four home scene fallbacks. Run it only when regenerating that artwork.
