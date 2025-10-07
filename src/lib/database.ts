/**
 * 数据库连接和管理
 */

import { DB } from "https://deno.land/x/sqlite@v3.9/mod.ts";
import { getConfig } from "./config.ts";

/**
 * 数据库连接实例
 */
let dbInstance: DB | null = null;

/**
 * 获取数据库连接
 */
export function getDatabase(): DB {
  if (!dbInstance) {
    const config = getConfig();

    // 确保数据目录存在
    const dbPath = new URL(config.databaseUrl, import.meta.url).pathname;
    const dbDir = dbPath.substring(0, dbPath.lastIndexOf("/"));

    try {
      Deno.mkdirSync(dbDir, { recursive: true });
    } catch (error) {
      if (!(error instanceof Deno.errors.AlreadyExists)) {
        throw error;
      }
    }

    dbInstance = new DB(config.databaseUrl);

    // 启用外键约束
    dbInstance.execute("PRAGMA foreign_keys = ON");

    // 设置WAL模式以提高并发性能
    dbInstance.execute("PRAGMA journal_mode = WAL");

    console.log(`Database connected: ${config.databaseUrl}`);
  }

  return dbInstance;
}

/**
 * 关闭数据库连接
 */
export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
    console.log("Database connection closed");
  }
}

/**
 * 数据库事务包装器
 */
export function withTransaction<T>(
  fn: (db: DB) => T
): T {
  const db = getDatabase();

  try {
    db.execute("BEGIN TRANSACTION");
    const result = fn(db);
    db.execute("COMMIT");
    return result;
  } catch (error) {
    db.execute("ROLLBACK");
    throw error;
  }
}

/**
 * 执行数据库迁移
 */
export function runMigrations(): void {
  const db = getDatabase();

  // 创建迁移历史表
  db.execute(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      executed_at INTEGER NOT NULL
    )
  `);

  // 获取已执行的迁移
  const executedMigrations = db.query<[string]>(
    "SELECT name FROM migrations ORDER BY executed_at"
  ).map(row => row[0]);

  // 定义迁移列表
  const migrations = [
    "001_create_users_table.sql",
    "002_create_articles_table.sql",
    "003_create_article_versions_table.sql",
    "004_create_prompts_table.sql",
    "005_create_publish_records_table.sql",
    "006_create_indexes.sql",
  ];

  // 执行未执行的迁移
  for (const migration of migrations) {
    if (!executedMigrations.includes(migration)) {
      console.log(`Running migration: ${migration}`);

      try {
        const migrationSQL = Deno.readTextFileSync(
          new URL(`../migrations/${migration}`, import.meta.url)
        );

        db.execute(migrationSQL);

        // 记录迁移历史
        db.execute(
          "INSERT INTO migrations (name, executed_at) VALUES (?, ?)",
          [migration, Date.now()]
        );

        console.log(`Migration completed: ${migration}`);
      } catch (error) {
        console.error(`Migration failed: ${migration}`, error);
        throw error;
      }
    }
  }

  console.log("All migrations completed");
}

/**
 * 数据库健康检查
 */
export function healthCheck(): boolean {
  try {
    const db = getDatabase();
    db.query("SELECT 1");
    return true;
  } catch (error) {
    console.error("Database health check failed:", error);
    return false;
  }
}

/**
 * 获取数据库统计信息
 */
export function getDatabaseStats() {
  const db = getDatabase();

  const stats = {
    users: db.query<[number]>("SELECT COUNT(*) FROM users")[0][0],
    articles: db.query<[number]>("SELECT COUNT(*) FROM articles")[0][0],
    articleVersions: db.query<[number]>("SELECT COUNT(*) FROM article_versions")[0][0],
    prompts: db.query<[number]>("SELECT COUNT(*) FROM prompts")[0][0],
    publishRecords: db.query<[number]>("SELECT COUNT(*) FROM publish_records")[0][0],
    databaseSize: 0,
  };

  // 获取数据库文件大小
  try {
    const config = getConfig();
    const dbPath = new URL(config.databaseUrl, import.meta.url).pathname;
    const fileInfo = Deno.statSync(dbPath);
    stats.databaseSize = fileInfo.size;
  } catch {
    // 忽略获取文件大小的错误
  }

  return stats;
}