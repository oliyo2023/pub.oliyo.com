#!/usr/bin/env deno run --allow-read --allow-write --allow-env --allow-net --allow-run

import { build } from "$fresh/src/build/mod.ts";
import manifest from "./fresh.gen.ts";

await build(manifest, {
  outDir: "./_fresh",
});