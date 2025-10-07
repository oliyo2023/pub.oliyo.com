#!/usr/bin/env deno run --allow-read --allow-write --allow-env

/**
 * 数据库种子数据脚本
 */

import { getDatabase, withTransaction } from "./database.ts";
import { generateUUID } from "./utils.ts";
import { createHash } from "https://deno.land/std@0.224.0/crypto/mod.ts";

/**
 * 密码哈希
 */
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * 插入管理员用户
 */
function seedAdminUser(): string {
  const adminId = generateUUID();
  const now = Date.now();

  getDatabase().execute(`
    INSERT INTO users (id, username, email, password_hash, created_at, updated_at, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
    adminId,
    "admin",
    "admin@localhost",
    "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8", // password
    now,
    now,
    1,
  ]);

  console.log("✅ Admin user created (username: admin, password: password)");
  return adminId;
}

/**
 * 插入示例提示词
 */
function seedPrompts(adminId: string): void {
  const now = Date.now();
  const prompts = [
    {
      title: "博客文章生成",
      content: "写一篇关于{主题}的博客文章，要求：结构清晰，内容详实，字数在800-1200字之间。",
      category: "blog_post",
      aiModelPreference: "DEEPSEEK",
    },
    {
      title: "技术教程",
      content: "创建一个关于{技术}的详细教程，包含：概述、环境准备、详细步骤、常见问题和总结。",
      category: "tutorial",
      aiModelPreference: "GLM46",
    },
    {
      title: "产品介绍",
      content: "写一篇{产品}的产品介绍文章，突出其特点、优势和适用场景。",
      category: "product",
      aiModelPreference: "DEEPSEEK",
    },
    {
      title: "创意写作",
      content: "以{主题}为主题进行创意写作，要求：想象力丰富，文笔优美，引人入胜。",
      category: "creative",
      aiModelPreference: "HYBRID",
    },
    {
      title: "新闻资讯",
      content: "就{事件}写一篇客观、准确的新闻报道，包含：事件背景、详细经过、影响分析和未来展望。",
      category: "news",
      aiModelPreference: "GLM46",
    },
  ];

  for (const prompt of prompts) {
    const promptId = generateUUID();
    getDatabase().execute(`
      INSERT INTO prompts (id, title, content, category, ai_model_preference, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      promptId,
      prompt.title,
      prompt.content,
      prompt.category,
      prompt.aiModelPreference,
      adminId,
      now,
      now,
    ]);
  }

  console.log(`✅ ${prompts.length} sample prompts created`);
}

/**
 * 插入示例文章
 */
function seedArticles(adminId: string): void {
  const now = Date.now();

  // 创建示例文章
  const articleId = generateUUID();
  const versionId = generateUUID();

  // 插入文章
  getDatabase().execute(`
    INSERT INTO articles (id, title, slug, status, current_version_id, author_id, ai_model_used, created_at, updated_at, word_count, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    articleId,
    "欢迎使用AI文章生成系统",
    "welcome-to-ai-article-system",
    "DRAFT",
    versionId,
    adminId,
    "DEEPSEEK",
    now,
    now,
    500,
    JSON.stringify(["系统介绍", "AI生成"]),
  ]);

  // 插入文章版本
  getDatabase().execute(`
    INSERT INTO article_versions (id, article_id, version_number, content, content_raw, change_summary, created_by, created_at, word_count, is_major_version)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    versionId,
    articleId,
    1,
    "<h1>欢迎使用AI文章生成系统</h1>\n<p>这是一个基于Deno构建的智能文章生成和管理系统，支持多种AI模型的内容生成。</p>\n<h2>主要功能</h2>\n<ul>\n<li>AI文章自动生成</li>\n<li>多版本管理</li>\n<li>内容编辑和优化</li>\n<li>一键发布</li>\n</ul>",
    "欢迎使用AI文章生成系统\n\n这是一个基于Deno构建的智能文章生成和管理系统，支持多种AI模型的内容生成。\n\n主要功能\n\n- AI文章自动生成\n- 多版本管理\n- 内容编辑和优化\n- 一键发布",
    "初始版本",
    adminId,
    now,
    200,
    1,
  ]);

  console.log("✅ Sample article created");
}

/**
 * 主函数
 */
async function main() {
  console.log("Starting database seeding...");

  try {
    withTransaction(() => {
      const adminId = seedAdminUser();
      seedPrompts(adminId);
      seedArticles(adminId);
    });

    console.log("✅ Database seeding completed successfully");
  } catch (error) {
    console.error("❌ Database seeding failed:", error);
    Deno.exit(1);
  } finally {
    const { closeDatabase } = await import("./database.ts");
    closeDatabase();
  }
}

// 如果直接运行此脚本
if (import.meta.main) {
  await main();
}