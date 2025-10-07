/// <reference types="$fresh/" />

import { Start } from "$fresh/server.ts";
import { runMigrations } from "./src/lib/database.ts";
import manifest from "./fresh.gen.ts";

import twindPlugin from "$fresh/plugins/twind.ts";
import twindConfig from "./twind.config.ts";

// 运行数据库迁移
try {
  runMigrations();
  console.log("Database migrations completed");
} catch (error) {
  console.error("Database migration failed:", error);
  Deno.exit(1);
}

// 启动Fresh应用
await Start(manifest, {
  plugins: [twindPlugin(twindConfig)],
});
