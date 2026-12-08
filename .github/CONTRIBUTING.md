# Contributing to Aksara

Thank you for contributing to Nakafa's content infrastructure.

## Contribution License

Aksara is source-available, not open source. Read `LICENSE`,
`CONTENT_LICENSE.md`, and `TRADEMARKS.md` before contributing.

You may create a GitHub fork only to prepare and submit contributions back to
Nakafa. The fork must not be used as a standalone project, hosted service,
mirror, product, rebrand, or distribution channel.

By submitting a pull request, patch, issue attachment, content correction,
translation, design, dataset, documentation change, or any other contribution,
you certify that:

- You have the right to submit the contribution.
- The contribution is your original work, or you have permission to submit it.
- The contribution does not include secrets, private data, copied proprietary
  material, or material with license terms that conflict with Nakafa.
- You grant PT NAKAFA TEKNO KREATIF a perpetual, worldwide, non-exclusive,
  royalty-free, sublicensable, and transferable license to use, reproduce,
  modify, distribute, publicly display, publicly perform, create derivative
  works from, and relicense the contribution as part of Nakafa.
- PT NAKAFA TEKNO KREATIF may use the contribution in source-available,
  commercial, proprietary, hosted, educational, and internal versions of Nakafa
  without owing you payment.

Do not submit a contribution if you cannot grant these rights.

## Getting Started

### Prerequisites

- Node.js 24
- Bun, using the version declared in `package.json`
- Git
- GitHub CLI, authenticated with `gh auth login`

### Development Setup

```bash
gh repo fork nakafaai/aksara --clone --remote
cd aksara
bun install --frozen-lockfile
```

Before editing, read root `AGENTS.md` and the nearest nested `AGENTS.md`. For
Effect work, read `repos/effect/.agents/AGENTS.md`, then inspect the matching
implementation, tests, type-level tests, module structure, and API design.
Treat the vendored subtree as read-only application reference material.

## Project Structure

- `apps/cli` runs the actual Nakafa local-preview boundary.
- `packages/contracts` owns signed wire and renderer contracts.
- `packages/compiler` validates and compiles trusted MDX.
- `packages/corpus` owns reviewed Nakafa source and non-React registries.
- `packages/publisher` prepares and publishes signed releases through injected
  source and target interfaces.
- `packages/utilities` owns only generic cross-package primitives with real
  callers.
- `packages/typescript-config` owns the shared TypeScript configuration.

Aksara contains Nakafa's reviewed real corpus. Do not add substitute
educational content or fixtures.

## Making Changes

### Development Commands

```bash
bun run format
bun run lint
bun run deprecations
bun run security:audit
bun run names
bun run jsdocs
bun run locales
bun run points
bun run workflows
bun run boundaries
bun run native
bun run typecheck
bun run test
bun run build
bun run verify:consumer
```

### Code Standards

- Keep TypeScript strict and Effect-native.
- Use package aliases instead of relative TypeScript imports.
- Name every file and folder with exactly one semantic word; `bun run names`
  enforces it. Content identities such as lesson, article, curriculum, page,
  and question-bank source folders keep their exact names. `AGENTS.md` lists
  every convention the check allows.
- Keep handwritten TypeScript modules focused at a target of 300 non-JSDoc lines or less, with the organization-wide hard limit of 500 non-JSDoc lines enforced by `bun run native`. Before splitting a module, identify its Module, Interface, Implementation, Seam, Depth, Leverage, and Locality, and decompose by real capability into deep modules that pass the deletion test rather than cutting files mechanically.
- Document stable callable declarations with useful JSDoc.
- Maintain 100% per-file statement, branch, function, and line coverage for
  production modules under `packages/*/src`. Repository and package scripts are
  typechecked, linted, and exercised by the commands listed above.
- Do not add invented content, placeholder packages, or compatibility layers.
- Bump `packages/contracts/package.json` only when the verified release archive
  bytes change. The contracts workflow compares the archive with the latest
  immutable release.

### Submitting Changes

1. Branch from `main`.
2. Make one cohesive change with a clear commit message.
3. Run every command listed above.
4. Push the branch and create a ready-for-review pull request.

## Get Help

- GitHub Discussions: https://github.com/nakafaai/nakafa.com/discussions
- Security: https://github.com/nakafaai/aksara/security/advisories/new
