# Verified session

[Dashboard](../README.md) chooses the target through the installed SDK. liveProject checks the local origin and selected network. useSnapshot manages one client per world and block selection, refreshes live data at 12-second intervals and closes stale connections. Turning off automatic refresh also pauses focus and reconnect refreshes. Manual reads remain available through the Vara menu. Fixed snapshots stay read-only. On a failed refresh, lastVerified retains the previous client identity for rendering cached public rule data only. It cannot enable wallet actions. Query keys for record reads include the finalized hash. Never take RPC endpoints or credentials from a URL.

useWallet subscribes to the injected account list after an explicit connection. It calls selectAccount with the original provider value and uses the returned canonical ID for permissions. Neither step signs a message. New account lists, changes, disconnects and client replacement invalidate earlier selections and drafts. A revision distinguishes repeated selections of the same address. The connection generation prevents a late provider callback from restoring a previous wallet.

Exercise pinned links, mismatched worlds, connection loss and recovery with `npm run test:dev` from the repository root.
