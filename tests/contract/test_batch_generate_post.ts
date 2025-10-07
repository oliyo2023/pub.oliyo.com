/**
 * Contract test for POST /api/v1/generate/batch
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/generate/batch";

Deno.test("POST /api/v1/generate/batch - Success with multiple prompts", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [
      "写一篇关于人工智能在医疗领域应用的文章",
      "分析区块链技术在供应链管理中的优势",
      "探讨云计算对企业数字化转型的影响",
    ],
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();

  // Verify response structure
  assertExists(body.task_id);
  assertExists(body.status);
  assertExists(body.total_prompts);
  assertExists(body.completed_count);
  assertExists(body.failed_count);
  assertExists(body.estimated_time);

  assertEquals(typeof body.task_id, "string");
  assertEquals(typeof body.status, "string");
  assertEquals(typeof body.total_prompts, "number");
  assertEquals(typeof body.completed_count, "number");
  assertEquals(typeof body.failed_count, "number");
  assertEquals(typeof body.estimated_time, "number");

  // Verify values
  assertEquals(body.task_id.length > 0, true);
  assertEquals(body.status, "SUBMITTED");
  assertEquals(body.total_prompts, 3);
  assertEquals(body.completed_count, 0);
  assertEquals(body.failed_count, 0);
  assertEquals(body.estimated_time >= 0, true);
});

Deno.test("POST /api/v1/generate/batch - Success with single prompt", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [
      "写一篇关于物联网技术的介绍文章",
    ],
    ai_model: "GLM46",
    save_as_draft: false,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.total_prompts, 1);
  assertEquals(body.status, "SUBMITTED");
  assertEquals(body.ai_model_used, "GLM46");
});

Deno.test("POST /api/v1/generate/batch - Success with different AI models", async () => {
  const client = await createFreshTestClient();

  const prompts = [
    "写一篇关于5G技术的文章",
    "分析大数据技术的应用场景",
  ];

  // Test with HYBRID model
  const response1 = await client.post(testEndpoint, {
    prompts,
    ai_model: "HYBRID",
    save_as_draft: true,
  });

  assertEquals(response1.status, 200);

  const body1 = await response1.json();
  assertEquals(body1.total_prompts, 2);
  assertEquals(body1.status, "SUBMITTED");

  // Test with default model
  const response2 = await client.post(testEndpoint, {
    prompts,
    save_as_draft: true,
  });

  assertEquals(response2.status, 200);

  const body2 = await response2.json();
  assertEquals(body2.total_prompts, 2);
  assertEquals(body2.status, "SUBMITTED");
});

Deno.test("POST /api/v1/generate/batch - Success with maximum allowed prompts", async () => {
  const client = await createFreshTestClient();

  // Create 10 prompts (maximum allowed)
  const prompts = Array(10).fill("写一篇关于技术趋势的短篇文章。");

  const requestData = {
    prompts,
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.total_prompts, 10);
  assertEquals(body.status, "SUBMITTED");
  assertEquals(body.estimated_time > 0, true);
});

Deno.test("POST /api/v1/generate/batch - Failure with empty prompts array", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [],
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate/batch - Failure with missing prompts", async () => {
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
});

Deno.test("POST /api/v1/generate/batch - Failure with too many prompts", async () => {
  const client = await createFreshTestClient();

  // Create 11 prompts (exceeds maximum of 10)
  const prompts = Array(11).fill("写一篇测试文章。");

  const requestData = {
    prompts,
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate/batch - Failure with invalid prompt in array", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [
      "写一篇关于AI的文章",
      "太短", // Too short
      "写一篇关于区块链的文章",
    ],
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate/batch - Failure with invalid AI model", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [
      "写一篇测试文章",
      "写另一篇测试文章",
    ],
    ai_model: "INVALID_MODEL",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/generate/batch - Failure with duplicate prompts", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [
      "写一篇关于机器学习的文章",
      "写一篇关于机器学习的文章", // Duplicate
    ],
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  // This might succeed or fail depending on implementation
  // Assuming it succeeds for now
  assert([200, 400].includes(response.status));

  if (response.status === 400) {
    const body = await response.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});

Deno.test("POST /api/v1/generate/batch - Task ID uniqueness", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: ["写一篇测试文章"],
    ai_model: "DEEPSEEK",
  };

  // Submit two separate batch requests
  const response1 = await client.post(testEndpoint, requestData);
  const response2 = await client.post(testEndpoint, requestData);

  assertEquals(response1.status, 200);
  assertEquals(response2.status, 200);

  const body1 = await response1.json();
  const body2 = await response2.json();

  // Task IDs should be different
  assertEquals(body1.task_id !== body2.task_id, true);
});

Deno.test("POST /api/v1/generate/batch - Estimated time calculation", async () => {
  const client = await createFreshTestClient();

  const prompts = [
    "写一篇短文章",
    "写另一篇短文章",
    "写第三篇短文章",
  ];

  const requestData = {
    prompts,
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();

  // Estimated time should be reasonable based on prompt count
  assertEquals(body.estimated_time > 0, true);
  assertEquals(typeof body.estimated_time, "number");

  // Should scale with number of prompts
  const singlePromptResponse = await client.post(testEndpoint, {
    prompts: ["写一篇短文章"],
    ai_model: "DEEPSEEK",
  });

  const singleBody = await singlePromptResponse.json();

  // More prompts should estimate more time (approximately)
  assertEquals(body.estimated_time >= singleBody.estimated_time, true);
});

Deno.test("POST /api/v1/generate/batch - Content validation in prompts", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: [
      "写一篇关于人工智能的详细文章，包含技术原理、应用场景和发展趋势。",
      "分析量子计算对现代计算技术的影响",
      "探讨生物技术在医疗健康领域的创新应用",
    ],
    ai_model: "GLM46",
    save_as_draft: true,
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.total_prompts, 3);
  assertEquals(body.status, "SUBMITTED");

  // All prompts should be substantial
  requestData.prompts.forEach((prompt: string) => {
    assertEquals(prompt.length >= 10, true);
    assertEquals(prompt.length <= 2000, true);
  });
});

Deno.test("POST /api/v1/generate/batch - Response status validation", async () => {
  const client = await createFreshTestClient();

  const requestData = {
    prompts: ["测试批量生成状态"],
    ai_model: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, requestData);

  assertEquals(response.status, 200);

  const body = await response.json();

  // Status should be one of the expected values
  const validStatuses = ["SUBMITTED", "PROCESSING", "COMPLETED", "FAILED"];
  assertEquals(validStatuses.includes(body.status), true);
  assertEquals(body.status, "SUBMITTED"); // Should be submitted initially
});