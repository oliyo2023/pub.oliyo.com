/**
 * Contract test for POST /api/v1/prompts
 */

import { assertEquals, assertExists, assertArrayIncludes } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/prompts";

Deno.test("POST /api/v1/prompts - Success with valid data", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "写一篇关于{主题}的详细博客文章，要求：结构清晰，内容详实，字数在800-1200字之间。",
    title: "博客文章生成模板",
    category: "blog_post",
    ai_model_preference: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();

  // Verify response structure
  assertExists(body.id);
  assertExists(body.content);
  assertExists(body.title);
  assertExists(body.category);
  assertExists(body.used_count);
  assertExists(body.success_rate);
  assertExists(body.created_by);
  assertExists(body.created_at);
  assertExists(body.updated_at);

  // Verify data matches request
  assertEquals(body.content, promptData.content);
  assertEquals(body.title, promptData.title);
  assertEquals(body.category, promptData.category);
  assertEquals(body.ai_model_preference, promptData.ai_model_preference);

  // Verify default values
  assertEquals(body.used_count, 0);
  assertEquals(body.success_rate, 0.0);
  assertEquals(body.last_used_at, null);

  // Verify data types
  assertEquals(typeof body.id, "string");
  assertEquals(typeof body.content, "string");
  assertEquals(typeof body.title, "string");
  assertEquals(typeof body.category, "string");
  assertEquals(typeof body.used_count, "number");
  assertEquals(typeof body.success_rate, "number");
  assertEquals(typeof body.created_by, "string");
  assertEquals(typeof body.created_at, "number");
  assertEquals(typeof body.updated_at, "number");
});

Deno.test("POST /api/v1/prompts - Success with minimal data", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "生成关于{主题}的基础介绍内容。",
    category: "basic",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.content, promptData.content);
  assertEquals(body.category, promptData.category);
  assertEquals(body.title, null);
  assertEquals(body.ai_model_preference, null);
});

Deno.test("POST /api/v1/prompts - Success with all optional fields", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "创建一个关于{技术}的详细教程，包含：概述、环境准备、详细步骤、常见问题和总结。",
    title: "技术教程模板",
    category: "tutorial",
    ai_model_preference: "GLM46",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.content, promptData.content);
  assertEquals(body.title, promptData.title);
  assertEquals(body.category, promptData.category);
  assertEquals(body.ai_model_preference, promptData.ai_model_preference);
});

Deno.test("POST /api/v1/prompts - Success with different AI model preferences", async () => {
  const client = await createFreshTestClient();

  const aiModels = ["DEEPSEEK", "GLM46", "HYBRID"];

  for (const aiModel of aiModels) {
    const promptData = {
      content: `使用${aiModel}模型生成关于{主题}的内容。`,
      title: `${aiModel} 模型测试`,
      category: "test",
      ai_model_preference: aiModel,
    };

    const response = await client.post(testEndpoint, promptData);

    assertEquals(response.status, 201);

    const body = await response.json();
    assertEquals(body.ai_model_preference, aiModel);
  }
});

Deno.test("POST /api/v1/prompts - Failure with missing content", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    title: "Prompt without content",
    category: "test",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.error.includes("content"), true);
});

Deno.test("POST /api/v1/prompts - Failure with content too short", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "太短", // Less than 10 characters
    title: "Too short content",
    category: "test",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/prompts - Failure with content too long", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "a".repeat(2001), // Exceeds 2000 character limit
    title: "Content too long",
    category: "test",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/prompts - Failure with title too long", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Valid content for testing title length.",
    title: "a".repeat(101), // Exceeds 100 character limit
    category: "test",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/prompts - Failure with category too long", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Valid content for testing category length.",
    title: "Category length test",
    category: "a".repeat(51), // Exceeds 50 character limit
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/prompts - Failure with missing category", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Valid content without category.",
    title: "No category test",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.error.includes("category"), true);
});

Deno.test("POST /api/v1/prompts - Failure with invalid AI model preference", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Valid content for testing invalid AI model.",
    title: "Invalid AI model test",
    category: "test",
    ai_model_preference: "INVALID_MODEL",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/prompts - Success with Chinese content", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "请写一篇关于{主题}的中文文章，要求：语言流畅，逻辑清晰，内容丰富，适合中文读者阅读。",
    title: "中文文章生成模板",
    category: "chinese_article",
    ai_model_preference: "GLM46",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.content, promptData.content);
  assertEquals(body.title, promptData.title);
  assertEquals(body.category, promptData.category);
  assertEquals(body.ai_model_preference, promptData.ai_model_preference);

  // Verify Chinese content is preserved
  assertEquals(/[\u4e00-\u9fff]/.test(body.content), true);
});

Deno.test("POST /api/v1/prompts - Success with special characters in content", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Write an article about {topic} with special characters: !@#$%^&*()_+-=[]{}|;':\",./<>?",
    title: "Special Characters Test",
    category: "special_chars",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.content, promptData.content);
  assertEquals(body.title, promptData.title);
});

Deno.test("POST /api/v1/prompts - Success with template variables", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Write a detailed article about {topic} for {audience}. The article should be around {word_count} words and written in {tone} tone. Include sections about {section1} and {section2}.",
    title: "Advanced Template with Variables",
    category: "template",
    ai_model_preference: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.content, promptData.content);

  // Verify template variables are preserved
  assertEquals(body.content.includes("{topic}"), true);
  assertEquals(body.content.includes("{audience}"), true);
  assertEquals(body.content.includes("{word_count}"), true);
});

Deno.test("POST /api/v1/prompts - Success with multiline content", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: `Write a comprehensive article about {topic}.

Structure:
1. Introduction to {topic}
2. Key concepts and terminology
3. Practical applications
4. Future trends and developments
5. Conclusion

Requirements:
- Be thorough and informative
- Use clear examples
- Target audience: {audience}
- Length: approximately {word_count} words`,
    title: "Multiline Template",
    category: "structured",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.content, promptData.content);

  // Verify multiline content is preserved
  assertEquals(body.content.includes("\n"), true);
});

Deno.test("POST /api/v1/prompts - Failure with invalid JSON", async () => {
  const client = await createFreshTestClient();

  const response = await client.post(testEndpoint, "invalid json", {
    headers: { "content-type": "application/json" },
  });

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/prompts - Failure with missing content-type", async () => {
  const client = await createFreshTestClient();

  const response = await client.post(testEndpoint, "some data");

  assertEquals(response.status, 400);
});

Deno.test("POST /api/v1/prompts - Response headers validation", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "Test content for header validation.",
    title: "Header Test",
    category: "test",
  };

  const response = await client.post(testEndpoint, promptData);

  assertEquals(response.status, 201);

  // Verify Location header for created resource
  const location = response.headers.get("location");
  if (location) {
    assertEquals(location.includes(testEndpoint), true);
    assertEquals(location.includes(body.id), true);
  }

  // Verify content-type
  assertEquals(response.headers.get("content-type")?.includes("application/json"), true);
});

Deno.test("POST /api/v1/prompts - Duplicate content handling", async () => {
  const client = await createFreshTestClient();

  const promptData = {
    content: "This is a test prompt for duplicate handling.",
    title: "Duplicate Test",
    category: "test",
  };

  // Create first prompt
  const response1 = await client.post(testEndpoint, promptData);
  assertEquals(response1.status, 201);

  // Try to create duplicate
  const response2 = await client.post(testEndpoint, promptData);

  // This might succeed (allowing duplicates) or fail (preventing duplicates)
  assert([201, 400, 409].includes(response2.status));

  if (response2.status === 400 || response2.status === 409) {
    const body = await response2.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});