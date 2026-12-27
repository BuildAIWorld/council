# Browser application

[Local commands and build profiles](../README.md) · [Project Council](project/README.md)

`main.tsx` installs the compiled styles and mounts React with HashRouter. Use relative imports inside a feature and `@/` for shared dependencies.

- `app/` composes the three routes, header, navigation, language selector and application CSS. For the local project route it provides separate DOM slots for session-owned network and wallet triggers beside the language selector. Page selection never grants authority.
- `shared/` contains the five-language resolver, hall metadata, preview search, UI primitives including the labelled Field with associated hints and errors, destination checks and base styles. Keep live reads and wallet code out of this layer.
- `home/` owns the [home scene](home/README.md) and entry sequence.
- `forum/` renders public guidance with links to the corresponding evidence topics. It has no publication or signing channel.
- `project/` provides [static guidance and the local dashboard](project/README.md). Access to the installed Vara client is restricted to the local build.

Run `npm run check` and `npm run test:browser` from the repository root for offline rendering, routes and browser behaviour.
