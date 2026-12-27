# Home route

[Application](../README.md) · [Scene controls and verification](../../README.md#interactive-home-scene)

Home mounts zoom handling and the entrance sequence. HeroBackground owns scene visibility, reduced motion, interaction and teardown. Stage loads Three.js and the assets SDK on demand. Keep the fragment shader and responsive WebP fallbacks next to the renderer. The home route only receives the build profile for game navigation.

Run the scene tests with `npm test`. Rebuild and run `npm run test:browser` for loading failures and gestures. Only regenerate posters after a visual change with `node test/posters.mjs` from the repository root.
