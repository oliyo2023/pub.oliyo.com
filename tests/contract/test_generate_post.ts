/**
 * Contract test for POST /api/v1/generate
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/generate";

Deno.test("POST /api/v1/generate - Success with DeepSeek model", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇关于人工智能未来发展的文章，要求结构清晰，内容详实。",
    ai_model: "DEEPSEEK",
    save_as_draft: true,
    title: "人工智能的未来发展",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();

  // Verify response structure
  assertExists(body.success);
  assertExists(body.ai_model_used);
  assertExists(body.generation_time);
  assertEquals(typeof body.success, "boolean");
  assertEquals(typeof body.ai_model_used, "string");
  assertEquals(typeof body.generation_time, "number");

  // Should have successfully generated content
  assertEquals(body.success, true);
  assertEquals(body.ai_model_used, "DEEPSEEK");

  // Should have content fields
  assertExists(body.content);
  assertExists(body.title);
  assertExists(body.word_count);

  if (body.content) {
    assertEquals(typeof body.content, "string");
    assertEquals(body.content.length > 0, true);
  }

  if (body.title) {
    assertEquals(typeof body.title, "string");
    assertEquals(body.title.length > 0, true);
  }

  if (body.word_count) {
    assertEquals(typeof body.word_count, "number");
    assertEquals(body.word_count > 0, true);
  }

  // If saved as draft, should have article_id
  if (requestData.save_as_draft) {
    assertExists(body.article_id);
    assertEquals(typeof body.article_id, "string");
  }
});

Deno.test("POST /api/v1/generate - Success with GLM-4.6 model", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇关于区块链技术的应用前景分析。",
    ai_model: "GLM46",
    save_as_draft: false,
    title: "区块链技术应用前景",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(body.ai_model_used, "GLM46");
  assertEquals(body.article_id, null); // Not saved as draft
});

Deno.test("POST /api/v1/generate - Success with Hybrid model", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "分析云计算技术的发展趋势。",
    ai_model: "HYBRID",
    save_as_draft: true,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(body.ai_model_used, "HYBRID");
});

Deno.test("POST /api/v1/generate - Success with default model", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇简短的技术介绍文章。",
    save_as_draft: true,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(body.ai_model_used, "DEEPSEEK"); // Default model
});

Deno.test("POST /api/v1/generate - Failure with missing prompt", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/generate - Failure with prompt too short", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "太短", // Less than 10 characters
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate - Failure with prompt too long", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "a".repeat(2001), // Exceeds 2000 character limit
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate - Failure with invalid AI model", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇关于测试的文章。",
    ai_model: "INVALID_MODEL",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate - Failure with title too long", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇测试文章。",
    title: "a".repeat(201), // Exceeds 200 character limit
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate - Service unavailable (AI service down)", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "测试AI服务不可用的情况。",
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  // This should return 503 if AI service is unavailable
  // In a real test environment, this might be mocked
  assert([200, 503].includes(response.status));

  if (response.status === 503) {
    const body = await response.json();
    assertExists(body.error);
    assertExists(body.message);
    assertEquals(body.success, false);
  }
});

Deno.test("POST /api/v1/generate - Success with Chinese prompt", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "请写一篇关于量子计算技术原理和应用的科普文章，要求通俗易懂，适合普通读者。",
    ai_model: "GLM46",
    save_as_draft: true,
    title: "量子计算技术原理与应用",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(body.ai_model_used, "GLM46");

  if (body.content) {
    // Should contain Chinese characters
    assertEquals(/[\u4e00-\u9fff]/.test(body.content), true);
  }
});

Deno.test("POST /api/v1/generate - Generation time validation", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇简短的测试文章。",
    ai_model: "DEEPSEEK",
  };

  const startTime = Date.now();
  const response = await client.post(testEndpoint, requestData);
  const endTime = Date.now();

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);

  // Generation time should be reasonable (between 0 and actual elapsed time)
  assertEquals(body.generation_time > 0, true);
  assertEquals(body.generation_time <= (endTime - startTime) / 1000, true);
});

Deno.test("POST /api/v1/generate - Content quality validation", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompt: "写一篇关于机器学习基础概念的文章，包含定义、类型和应用。",
    ai_model: "DEEPSEEK",
    save_as_draft: false,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);

  if (body.content) {
    // Content should be substantial
    assertEquals(body.content.length > 100, true);

    // Should contain relevant keywords
    const content = body.content.toLowerCase();
    const hasRelevantContent =
      content.includes("机器学习") ||
      content.includes("machine learning") ||
      content.includes("定义") ||
      content.includes("类型") ||
      content.includes("应用");

    assertEquals(hasRelevantContent, true);
  }
});