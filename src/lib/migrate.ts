#!/usr/bin/env deno run --allow-read --allow-write --allow-env

/**
 * 数据库迁移脚本
 */

import { runMigrations, closeDatabase } from "./database.ts";

/**
 * 主函数
 */
async function main() {
  console.log("Starting database migrations...");

  try {
    runMigrations();
    console.log("✅ Database migrations completed successfully");
  } catch (error) {
    console.error("❌ Database migrations failed:", error);
    Deno.exit(1);
  } finally {
    closeDatabase();
  }
}

// 如果直接运行此脚本
if (import.meta.main) {
  await main();
}