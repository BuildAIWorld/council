# Verified session

[Dashboard](../README.md) chooses the target through the installed SDK. liveProject checks the local origin and selected network. useSnapshot manages one client per world and block selection, refreshes live data at 12-second intervals and closes stale connections. Turning off automatic refresh also pauses focus and reconnect refreshes. Manual reads remain available through the Vara menu. Fixed snapshots stay read-only. Query keys for record reads include the finalized hash. Never take RPC endpoints or credentials from a URL.

useWallet owns the injected account subscription, login expiry and disconnect handling. Changing the selected address while verified ends the SDK session and reconnects to the same provider. A replacement account list invalidates outstanding login replies. Connecting does not request a signature. Only explicit verification calls login. Session credentials remain in memory. Losing the verified live client also closes the wallet session.

Exercise pinned links, mismatched worlds, connection loss and recovery with `npm run test:dev` from the repository root.
