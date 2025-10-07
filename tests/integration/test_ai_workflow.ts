/**
 * Integration test for AI article generation workflow
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

Deno.test("AI workflow - Complete article generation cycle", async () => {
  const client = await createFreshTestClient();

  // Step 1: Login to get authentication token
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const authHeaders = {
    "authorization": `Bearer ${token}`,
  };

  // Step 2: Create a prompt template
  const promptData = {
    content: "写一篇关于{主题}的技术文章，要求：结构清晰，内容详实，包含实际应用案例。",
    title: "技术文章模板",
    category: "tech_article",
    ai_model_preference: "DEEPSEEK",
  };

  const promptResponse = await client.post("/api/v1/prompts", promptData, {
    headers: authHeaders,
  });

  assertEquals(promptResponse.status, 201);
  const prompt = await promptResponse.json();

  // Step 3: Generate an article using the prompt
  const generateData = {
    prompt: "写一篇关于人工智能在医疗领域应用的技术文章，要求：结构清晰，内容详实，包含实际应用案例。",
    ai_model: "DEEPSEEK",
    save_as_draft: true,
    title: "人工智能在医疗领域的应用",
  };

  const generateResponse = await client.post("/api/v1/generate", generateData, {
    headers: authHeaders,
  });

  assertEquals(generateResponse.status, 200);
  const generateResult = await generateResponse.json();

  assertEquals(generateResult.success, true);
  assertExists(generateResult.content);
  assertExists(generateResult.article_id);
  assertEquals(generateResult.ai_model_used, "DEEPSEEK");

  const articleId = generateResult.article_id;

  // Step 4: Retrieve the generated article
  const articleResponse = await client.get(`/api/v1/articles/${articleId}`, {
    headers: authHeaders,
  });

  assertEquals(articleResponse.status, 200);
  const article = await articleResponse.json();

  assertEquals(article.id, articleId);
  assertEquals(article.title, generateData.title);
  assertEquals(article.status, "DRAFT");
  assertEquals(article.ai_model_used, "DEEPSEEK");

  // Step 5: Update the article (create new version)
  const updateData = {
    title: "人工智能在医疗领域的应用（更新版）",
    content: generateResult.content + "\n\n## 更新内容\n\n本文已根据最新研究进行了更新。",
    change_summary: "添加了最新研究内容",
  };

  const updateResponse = await client.put(`/api/v1/articles/${articleId}`, updateData, {
    headers: authHeaders,
  });

  assertEquals(updateResponse.status, 200);
  const updatedArticle = await updateResponse.json();

  assertEquals(updatedArticle.title, updateData.title);
  assertEquals(updatedArticle.current_version_id !== article.current_version_id, true);

  // Step 6: Get article versions
  const versionsResponse = await client.get(`/api/v1/articles/${articleId}/versions`, {
    headers: authHeaders,
  });

  assertEquals(versionsResponse.status, 200);
  const versionsData = await versionsResponse.json();

  assertEquals(versionsData.versions.length, 2);

  // Step 7: Update prompt usage statistics
  const promptUsageResponse = await client.get(`/api/v1/prompts/${prompt.id}`, {
    headers: authHeaders,
  });

  if (promptUsageResponse.status === 200) {
    const updatedPrompt = await promptUsageResponse.json();
    assertEquals(updatedPrompt.used_count >= 1, true);
  }

  console.log("✅ Complete AI article generation workflow test passed");
});

Deno.test("AI workflow - Multi-model generation comparison", async () => {
  const client = await createFreshTestClient();

  // Login
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const authHeaders = {
    "authorization": `Bearer ${token}`,
  };

  const basePrompt = "写一篇关于区块链技术的简短介绍，说明其基本原理和主要特点。";

  // Generate with DeepSeek
  const deepseekResponse = await client.post("/api/v1/generate", {
    prompt: basePrompt,
    ai_model: "DEEPSEEK",
    save_as_draft: false,
  }, {
    headers: authHeaders,
  });

  assertEquals(deepseekResponse.status, 200);
  const deepseekResult = await deepseekResponse.json();

  // Generate with GLM-4.6
  const glmResponse = await client.post("/api/v1/generate", {
    prompt: basePrompt,
    ai_model: "GLM46",
    save_as_draft: false,
  }, {
    headers: authHeaders,
  });

  assertEquals(glmResponse.status, 200);
  const glmResult = await glmResponse.json();

  // Generate with Hybrid
  const hybridResponse = await client.post("/api/v1/generate", {
    prompt: basePrompt,
    ai_model: "HYBRID",
    save_as_draft: false,
  }, {
    headers: authHeaders,
  });

  assertEquals(hybridResponse.status, 200);
  const hybridResult = await hybridResponse.json();

  // Verify all models produced content
  assertEquals(deepseekResult.success, true);
  assertEquals(glmResult.success, true);
  assertEquals(hybridResult.success, true);

  assertExists(deepseekResult.content);
  assertExists(glmResult.content);
  assertExists(hybridResult.content);

  // Verify different models were used
  assertEquals(deepseekResult.ai_model_used, "DEEPSEEK");
  assertEquals(glmResult.ai_model_used, "GLM46");
  assertEquals(hybridResult.ai_model_used, "HYBRID");

  // Content should be different between models
  assertEquals(deepseekResult.content !== glmResult.content, true);
  assertEquals(glmResult.content !== hybridResult.content, true);

  console.log("✅ Multi-model generation comparison test passed");
});

Deno.test("AI workflow - Batch generation with different models", async () => {
  const client = await createFreshTestClient();

  // Login
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const authHeaders = {
    "authorization": `Bearer ${token}`,
  };

  const prompts = [
    "写一篇关于云计算优势的文章",
    "分析物联网技术的应用前景",
    "探讨大数据技术的发展趋势",
  ];

  // Submit batch generation
  const batchResponse = await client.post("/api/v1/generate/batch", {
    prompts: prompts,
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });

  assertEquals(batchResponse.status, 200);
  const batchResult = await batchResponse.json();

  assertEquals(batchResult.status, "SUBMITTED");
  assertEquals(batchResult.total_prompts, 3);
  assertExists(batchResult.task_id);

  console.log("✅ Batch generation test passed");
});

Deno.test("AI workflow - Error handling and retry", async () => {
  const client = await createFreshTestClient();

  // Login
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const authHeaders = {
    "authorization": `Bearer ${token}`,
  };

  // Test with very long prompt that might fail
  const longPrompt = "a".repeat(2001); // Exceeds limit

  const response = await client.post("/api/v1/generate", {
    prompt: longPrompt,
    ai_model: "DEEPSEEK",
  }, {
    headers: authHeaders,
  });

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);

  // Test with invalid model
  const invalidModelResponse = await client.post("/api/v1/generate", {
    prompt: "Valid prompt",
    ai_model: "INVALID_MODEL",
  }, {
    headers: authHeaders,
  });

  assertEquals(invalidModelResponse.status, 400);

  console.log("✅ Error handling test passed");
});

Deno.test("AI workflow - Content quality validation", async () => {
  const client = await createFreshTestClient();

  // Login
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const authHeaders = {
    "authorization": `Bearer ${token}`,
  };

  const qualityPrompt = "写一篇关于机器学习的高质量技术文章，要求：1) 结构清晰，包含引言、核心概念、实际应用、未来展望；2) 内容专业，适合技术读者；3) 字数在800-1200字之间。";

  const response = await client.post("/api/v1/generate", {
    prompt: qualityPrompt,
    ai_model: "GLM46",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });

  assertEquals(response.status, 200);
  const result = await response.json();

  assertEquals(result.success, true);
  assertExists(result.content);

  const content = result.content;

  // Basic quality checks
  assertEquals(content.length > 200, true); // Reasonable length
  assertEquals(/机器学习/.test(content), true); // Contains relevant topic

  // Structure checks
  const hasStructure =
    /引言|前言|概述/.test(content) ||
    /概念|原理/.test(content) ||
    /应用|实践/.test(content) ||
    /未来|展望|趋势/.test(content);

  assertEquals(hasStructure, true);

  // Verify article was created
  assertExists(result.article_id);

  // Check created article
  const articleResponse = await client.get(`/api/v1/articles/${result.article_id}`, {
    headers: authHeaders,
  });

  assertEquals(articleResponse.status, 200);
  const article = await articleResponse.json();

  assertEquals(article.word_count > 100, true);
  assertEquals(article.content, content);

  console.log("✅ Content quality validation test passed");
});

Deno.test("AI workflow - Authentication integration", async () => {
  const client = await createFreshTestClient();

  // Test without authentication
  const unauthResponse = await client.post("/api/v1/generate", {
    prompt: "Test prompt",
    ai_model: "DEEPSEEK",
  });

  assertEquals(unauthResponse.status, 401);

  // Login and get token
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  // Test with valid token
  const authResponse = await client.post("/api/v1/generate", {
    prompt: "Test prompt with authentication",
    ai_model: "DEEPSEEK",
  }, {
    headers: {
      "authorization": `Bearer ${token}`,
    },
  });

  assertEquals(authResponse.status, 200);

  // Test with invalid token
  const invalidAuthResponse = await client.post("/api/v1/generate", {
    prompt: "Test prompt",
    ai_model: "DEEPSEEK",
  }, {
    headers: {
      "authorization": "Bearer invalid-token",
    },
  });

  assertEquals(invalidAuthResponse.status, 401);

  console.log("✅ Authentication integration test passed");
});