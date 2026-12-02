import { NodeHttpClient, NodeServices } from "@effect/platform-node";
import { ExactProcess } from "@nakafa/aksara-utilities/process/exact";
import { Effect, Schema } from "effect";

import { makeCliProgram } from "#cli/program";
import { unusedExactProcess } from "#test/process";

const ReleaseCommandSchema = Schema.Struct({
  command: Schema.String,
  releaseId: Schema.String,
});

const RecoveryCommandSchema = Schema.Struct({
  command: Schema.String,
  recoveryId: Schema.String,
  releaseId: Schema.String,
});

const RetentionSchema = Schema.Struct({ recoveryId: Schema.String });

const ProgramCallsSchema = Schema.Struct({
  abort: ReleaseCommandSchema.pipe(Schema.UndefinedOr, Schema.mutableKey),
  accept: RecoveryCommandSchema.pipe(Schema.UndefinedOr, Schema.mutableKey),
  args: Schema.String.pipe(Schema.Array, Schema.mutableKey),
  check: Schema.String.pipe(Schema.UndefinedOr, Schema.mutableKey),
  cleanup: ReleaseCommandSchema.pipe(Schema.UndefinedOr, Schema.mutableKey),
  document: Schema.String,
  info: Schema.Struct({
    command: Schema.Literals(["help", "version"]),
    version: Schema.String,
  }).pipe(Schema.UndefinedOr, Schema.mutableKey),
  open: Schema.Struct({
    cwd: Schema.String,
    environment: Schema.Struct({ nakafaAppDir: Schema.String }),
    requestedDocument: Schema.String,
  }).pipe(Schema.UndefinedOr, Schema.mutableKey),
  parity: RecoveryCommandSchema.pipe(Schema.UndefinedOr, Schema.mutableKey),
  production: Schema.Struct({
    args: Schema.Struct({
      command: Schema.String,
      releaseId: Schema.String,
      retention: RetentionSchema,
    }),
    cwd: Schema.String,
  }).pipe(Schema.UndefinedOr, Schema.mutableKey),
  recover: RecoveryCommandSchema.pipe(Schema.UndefinedOr, Schema.mutableKey),
  status: Schema.mutableKey(Schema.Boolean),
});

/** Mutable observations isolated and reset around every CLI program test. */
export type ProgramCalls = typeof ProgramCallsSchema.Type;

/** Builds one CLI program with the real Node boundary services. */
export const runProgram = Effect.fn("AksaraCliTest.runProgram")(
  (args: readonly string[]) =>
    makeCliProgram({ args, cwd: "/code/aksara", version: "9.8.7" }).pipe(
      Effect.provide(NodeHttpClient.layerNodeHttp),
      Effect.provideService(ExactProcess, unusedExactProcess),
      Effect.provide(NodeServices.layer)
    )
);
