import {
  Array as Arr,
  Effect,
  FileSystem,
  MutableHashMap,
  Option,
  PlatformError,
} from "effect";

/** Provides deterministic corpus reads and private replay-spool writes in tests. */
export function testFileLayer(seed: Iterable<readonly [string, string]>) {
  const files = MutableHashMap.fromIterable(seed);
  let temporaryDirectory = 0;
  return FileSystem.layerNoop({
    makeDirectory: () => Effect.void,
    makeTempDirectoryScoped: () =>
      Effect.sync(() => {
        temporaryDirectory += 1;
        return `/test/aksara-spool-${temporaryDirectory}`;
      }),
    readDirectory: (root) =>
      files.pipe(
        MutableHashMap.keys,
        Arr.filter((path) => path.startsWith(`${root}/`)),
        Arr.map((path) => path.slice(root.length + 1)),
        Effect.succeed
      ),
    readFileString: (path) => {
      const source = files.pipe(
        MutableHashMap.get(path),
        Option.getOrUndefined
      );
      if (source !== undefined) {
        return Effect.succeed(source);
      }
      return Effect.fail(
        PlatformError.systemError({
          _tag: "NotFound",
          method: "readFileString",
          module: "FileSystem",
          pathOrDescriptor: path,
        })
      );
    },
    writeFileString: (path, data) =>
      Effect.sync(() => {
        MutableHashMap.set(files, path, data);
      }),
  });
}
