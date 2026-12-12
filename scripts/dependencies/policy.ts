import { Array as Arr, Order, pipe, Schema } from "effect";

const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u;

const DeclarationSourceSchema = Schema.Literals([
  "catalog",
  "node-runtime",
  "override",
  "package-manager",
  "root-dev-dependency",
]);

/** One reviewed hold: the approved declaration, the reviewed upstream, and the reason for the hold. */
export const DependencyHoldSchema = Schema.Struct({
  approvedCurrent: Schema.String,
  cohort: Schema.String,
  dependency: Schema.String,
  reason: Schema.String,
  registry: Schema.String,
  reviewedLatest: Schema.String,
  source: DeclarationSourceSchema,
});
export type DependencyHold = typeof DependencyHoldSchema.Type;

/** Explicit review decisions for dependency cohorts that cannot float safely. */
export const DEPENDENCY_HOLDS: readonly DependencyHold[] = [
  {
    approvedCurrent: "4.2.0",
    cohort: "Effect",
    dependency: "effect",
    reason:
      "The contracts and both consumers share one exact Effect v4 peer cohort, and `bun run native` compares its pins with nakafa.com, so nakafa.com moves first (docs/adr/compiler.md); the contracts lead only when a release removes an API they call. 4.2.0 adds data-first String helpers, a PathFilter input for FileSystem.glob, ChildProcess exitStatus, SqlClient.batch, ML-DSA signatures in effect/crypto, Match.whenFilter and Semaphore.withPermitsTraced, and Yaml parseAll, stringify and stringifyAll. Its breaking edges do not reach Aksara except FileSystem.glob, whose call sites now pass one PathFilter input. 4.2.1 is a patch release of fixes, such as Array.sort and Chunk.sort honoring the ordering for undefined elements, Record.filter returning the accepted values, and Number.round keeping large integers, that removes no API the contracts call. The cohort stays on 4.2.0 until nakafa.com moves to 4.2.1; the native pin then names that nakafa.com commit, and this hold follows in the same change.",
    registry: "effect@latest",
    reviewedLatest: "4.2.1",
    source: "catalog",
  },
  {
    approvedCurrent: "4.2.0",
    cohort: "Effect",
    dependency: "@effect/platform-node",
    reason:
      "All Effect ecosystem packages must use one exact cohort. The cohort moves as described on the effect entry.",
    registry: "@effect/platform-node@latest",
    reviewedLatest: "4.2.1",
    source: "catalog",
  },
  {
    approvedCurrent: "4.2.0",
    cohort: "Effect",
    dependency: "@effect/vitest",
    reason:
      "The test adapter must match the installed Effect cohort. The cohort moves as described on the effect entry.",
    registry: "@effect/vitest@latest",
    reviewedLatest: "4.2.1",
    source: "catalog",
  },
  {
    approvedCurrent: "4.2.0",
    cohort: "Effect",
    dependency: "@effect/platform-node-shared",
    reason:
      "An override that pins the shared platform package to the Effect cohort. The cohort moves as described on the effect entry.",
    registry: "@effect/platform-node-shared@latest",
    reviewedLatest: "4.2.1",
    source: "override",
  },
  {
    approvedCurrent: "5.1.2",
    cohort: "Effect testing",
    dependency: "vitest",
    reason:
      "The Effect 4 test adapter requires Vitest version 5; @effect/vitest 4.2.0 admits >=5.0.0 <6.0.0. 5.1.2 is the latest release of that line, and nakafa.com runs the same 5.1.2.",
    registry: "vitest@latest",
    reviewedLatest: "5.1.2",
    source: "catalog",
  },
  {
    approvedCurrent: "5.1.2",
    cohort: "Effect testing",
    dependency: "@vitest/coverage-istanbul",
    reason:
      "Coverage instrumentation must match the supported Vitest runner; 5.1.2 peers vitest 5.1.2 exactly.",
    registry: "@vitest/coverage-istanbul@latest",
    reviewedLatest: "5.1.2",
    source: "catalog",
  },
  {
    approvedCurrent: "0.76.0",
    cohort: "Effect tooling",
    dependency: "@effect/tsgo",
    reason:
      "Compiler patching is reviewed with tsrs and Effect. Every rule is decided in packages/typescript-config/base.json, and that rule block matches nakafa.com's (docs/adr/compiler.md), whose rule record, docs/adr/0021-rules.md, gives each reason. 0.76.0 patches tsrs 7.1.0-beta.tsrs2, tsrs4, tsrs7 and tsrs9 (the version table of its README), which replaces the TypeScript package: prepare runs effect-tsgo patch --tsrs --no-typescript. base.json decides the rules this version adds: preferEffectNumber stays off with the other effectNative preferences, sqlTaggedRowTypeToSqlSchema is an error, which no Aksara module reaches, and the deprecated preferSchemaOverJson alias is not declared because globalJson and globalJsonInEffect already decide that policy and declaring the alias is itself a deprecatedRuleName warning. missedPipeableOpportunity is still an error, and 0.75 widened it to data-first and data-last nested calls, so the same change clears every finding it adds. Every later version must decide its new rules in base.json in the same change. 0.77.1 patches tsrs 7.1.0-beta.tsrs7, 7.1.0-rc.1 and 7.1.0-rc.3 but not tsrs9, so it moves with tsrs 7.1.0-rc.3 and the Effect cohort once nakafa.com has moved and decided its rules.",
    registry: "@effect/tsgo@latest",
    reviewedLatest: "0.77.1",
    source: "root-dev-dependency",
  },
  {
    approvedCurrent: "7.1.0-beta.tsrs9",
    cohort: "TypeScript",
    dependency: "tsrs",
    reason:
      "tsrs is the Rust port of the TypeScript 7.1 compiler: every typecheck, package build, language server, and AST reader runs it, pinned to 7.1.0-beta.tsrs9, the latest beta revision and one of the four that @effect/tsgo 0.76.0 patches. 7.1.0-rc.3 is the latest release: only @effect/tsgo 0.77 patches it, and it is part of the Effect cohort that `bun run native` compares with nakafa.com, so it moves with that cohort. Its version names the TypeScript release it targets and a tsrs revision, so a newer revision of the same beta is one release channel (scripts/dependencies/release.ts), and its JavaScript API and tsdk are unchanged from 0.25.0-ts7.1.0-beta.",
    registry: "tsrs@latest",
    reviewedLatest: "7.1.0-beta.tsrs9",
    source: "catalog",
  },
  {
    approvedCurrent: "26.15.0",
    cohort: "Node 26",
    dependency: "node",
    reason:
      "Aksara runs on the current Node 26 LTS line, which nakafa.com also runs. The published contracts and CLI admit Node 24 and 26, so a Node 24 consumer, such as a Convex Node action, still loads them. 26.15.0 is the 9 December 2026 security release of that line: it fixes high-severity http2, tls and crypto advisories, among them FileHandle lifetime during http2 reads, renegotiation authorization, bracketed IPv6 server identities and public PEM parsing, and updates OpenSSL to 3.5.10 and its bundled undici to 8.14.1, with no breaking change for this repository.",
    registry: "node@26",
    reviewedLatest: "26.15.0",
    source: "node-runtime",
  },
  {
    approvedCurrent: "26.6.12",
    cohort: "Node 26",
    dependency: "@types/node",
    reason: "Node declarations must stay on the supported runtime major.",
    registry: "@types/node@26",
    reviewedLatest: "26.6.12",
    source: "root-dev-dependency",
  },
  {
    approvedCurrent: "1.4.5",
    cohort: "Bun",
    dependency: "bun",
    reason:
      "Bun is the package manager and writes bun.lock, which records every resolved version. 1.4.5 is the newest Bun release, a security release (lsquic, c-ares, SQLite, llhttp and BoringSSL) that changes no install, lockfile, or catalog behavior, so packageManager pins it exactly.",
    registry: "bun@latest",
    reviewedLatest: "1.4.5",
    source: "package-manager",
  },
  {
    approvedCurrent: "12.4.1",
    cohort: "Mermaid",
    dependency: "mermaid",
    reason:
      "The compiler parses every authored Mermaid diagram with the Mermaid that nakafa.com draws it with, the exact pin in nakafa.com's packages/design-system/package.json, so a diagram that passes here draws there. Both repositories move to a new release in one step: nakafa.com moved to 12.4.1 first, then this hold.",
    registry: "mermaid@latest",
    reviewedLatest: "12.4.1",
    source: "catalog",
  },
];

/** Extracts the exact version from a direct, alias, or package-manager spec. */
export function declaredVersion(spec: string): string | undefined {
  return spec.match(
    new RegExp(`(${VERSION_PATTERN.source.slice(1, -1)})$`, "u")
  )?.[1];
}

/** Returns every dependency that routine updates must leave untouched. */
export function expectedIgnoredDependencies() {
  return pipe(
    DEPENDENCY_HOLDS,
    Arr.filter(({ source }) => source !== "package-manager"),
    Arr.map(({ dependency }) => dependency),
    Arr.sort(Order.String)
  );
}
