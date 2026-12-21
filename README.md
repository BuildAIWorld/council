# My AI World · Council

**Design stage** · [Public forum](https://github.com/BuildAIWorld/docs/blob/main/development/council/public-forum.md) · [Project council](https://github.com/BuildAIWorld/docs/blob/main/development/council/project-council.md) · [License](#license)

Council is the proposed public interface for following My AI World proposals, decisions, and project finances. The design gives visitors two ways to explore the same public record, with wallet authorization for specific actions.

> **Repository status**
> This checkout contains the project brief, contributor instructions, and license. There is no runnable application, wallet connection, build command, or hosted deployment yet.

## Quick start for contributors

With SSH access to this repository, inspect the checkout and read the project brief.

```sh
git clone git@github.com:BuildAIWorld/council.git
cd council
git status -sb
```

If you already have [Workspace](https://github.com/BuildAIWorld/workspace), run `npm run checkout -- council` there instead. The original game workspace also supports `node scripts/checkout.mjs --with-council`.

Start with the [functional requirements](https://github.com/BuildAIWorld/docs/blob/main/requirements/functional/governance/project-console.md), then review the [technical constraints](https://github.com/BuildAIWorld/docs/blob/main/requirements/technical/project-console.md) and [implementation plan](https://github.com/BuildAIWorld/docs/blob/main/development/council/README.md). These links require access to the shared documentation repository.

## Two public views

| View | What visitors should see | Who can act |
| --- | --- | --- |
| Public forum | Suggestions, their status, and public responses | A wallet holder can sign a suggestion once submissions are enabled. |
| Project council | Project metrics, proposals, approvals, and execution records | A wallet can perform only the operations authorized for its current roles. |

Both views are designed for read-only access without login. A wallet may hold several roles. Each action must identify the role used, what the signer is authorizing, and whether the chain accepted it. A public suggestion carries no authority to spend funds or change the world.

## Integration boundaries

- **Council** owns the static browser interface, public navigation, action previews, confirmations, and result display.
- **[Blockchain](https://github.com/BuildAIWorld/blockchain)** owns the programs, ABI, wallet integration, signing payloads, native treasury tools, and chain authorization. The browser should use its SDK and public RPC endpoints.
- **Shared documentation** owns the [work board](https://github.com/BuildAIWorld/docs/blob/main/planning/boards/council/README.md) and [acceptance criteria](https://github.com/BuildAIWorld/docs/blob/main/verification/council/README.md).

The static site must work independently of the game client, game server, personal nodes, and private databases. Keep keys, recovery phrases, tokens, and development signing scripts out of the browser bundle.

## Contributing

Read [AGENTS.md](AGENTS.md) before changing the project. For a proposed action, document the public data source, required role, transaction preview, and how a visitor can verify the outcome.

## License

[GNU GPL v3.0 or later with the Classpath exception 2.0](LICENSE)

`SPDX-License-Identifier: GPL-3.0-or-later WITH Classpath-exception-2.0`
