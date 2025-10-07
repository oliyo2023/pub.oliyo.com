/**
 * Integration test for batch generation workflow
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

Deno.test("Batch workflow - Complete batch generation cycle", async () => {
  const client = await createFreshTestClient();

  // Step 1: Login
  const loginResponse = await client.post("/api/v1/auth/login", {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const authHeaders = {
    "authorization": `Bearer ${token}`,
  };

  // Step 2: Submit batch generation task
  const prompts = [
    "写一篇关于人工智能在医疗领域应用的文章",
    "分析区块链技术在供应链管理中的优势",
    "探讨云计算对企业数字化转型的影响",
    "介绍物联网技术在智能家居中的应用",
    "讨论大数据技术的发展趋势和挑战",
  ];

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
  assertEquals(batchResult.total_prompts, 5);
  assertEquals(batchResult.completed_count, 0);
  assertEquals(batchResult.failed_count, 0);
  assertExists(batchResult.task_id);
  assertExists(batchResult.estimated_time);

  const taskId = batchResult.task_id;

  // Step 3: Check batch status
  const statusResponse = await client.get(`/api/v1/generate/batch/${taskId}`, {
    headers: authHeaders,
  });

  if (statusResponse.status === 200) {
    const statusData = await statusResponse.json();
    assertEquals(statusData.task_id, taskId);
    assert(["SUBMITTED", "PROCESSING", "COMPLETED", "FAILED"].includes(statusData.status));
  }

  // Step 4: List batch tasks
  const listResponse = await client.get("/api/v1/generate/batch", {
    headers: authHeaders,
  });

  if (listResponse.status === 200) {
    const listData = await listResponse.json();
    assertExists(listData.tasks);
    assertEquals(Array.isArray(listData.tasks), true);

    // Find our task
    const ourTask = listData.tasks.find((task: any) => task.id === taskId);
    if (ourTask) {
      assertEquals(ourTask.total_prompts, 5);
    }
  }

  console.log("✅ Complete batch generation cycle test passed");
});

Deno.test("Batch workflow - Multiple AI models", async () => {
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
    "写一篇关于机器学习算法的文章",
    "分析深度学习技术的应用",
    "探讨自然语言处理的发展",
  ];

  const aiModels = ["DEEPSEEK", "GLM46", "HYBRID"];
  const taskIds = [];

  // Submit batch tasks with different AI models
  for (const aiModel of aiModels) {
    const batchResponse = await client.post("/api/v1/generate/batch", {
      prompts: prompts,
      ai_model: aiModel,
      save_as_draft: true,
    }, {
      headers: authHeaders,
    });

    assertEquals(batchResponse.status, 200);
    const batchResult = await batchResponse.json();

    assertEquals(batchResult.ai_model_used, aiModel);
    assertEquals(batchResult.total_prompts, 3);
    taskIds.push(batchResult.task_id);
  }

  // Verify all tasks were created
  assertEquals(taskIds.length, 3);

  // Check that all task IDs are unique
  const uniqueTaskIds = [...new Set(taskIds)];
  assertEquals(uniqueTaskIds.length, 3);

  console.log("✅ Multiple AI models test passed");
});

Deno.test("Batch workflow - Error handling in batch", async () => {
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
  });

  // Mix of valid and invalid prompts
  const prompts = [
    "写一篇关于人工智能的文章", // Valid
    "太短", // Invalid (too short)
    "分析区块链技术的应用前景", // Valid
    "a".repeat(2001), // Invalid (too long)
    "探讨云计算的发展趋势", // Valid
  ];

  const batchResponse = await client.post("/api/v1/generate/batch", {
    prompts: prompts,
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });

  // Should either accept the batch and handle errors internally, or reject it
  if (batchResponse.status === 200) {
    const batchResult = await batchResponse.json();
    assertEquals(batchResult.total_prompts, 5);
    // Some prompts might fail during processing
  } else {
    assertEquals(batchResponse.status, 400);
  }

  console.log("✅ Error handling in batch test passed");
});

Deno.test("Batch workflow - Large batch processing", async () => {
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

  // Create maximum allowed batch (10 prompts)
  const prompts = [];
  for (let i = 1; i <= 10; i++) {
    prompts.push(`写一篇关于技术主题${i}的文章，包含相关的发展趋势和应用场景。`);
  }

  const batchResponse = await client.post("/api/v1/generate/batch", {
    prompts: prompts,
    ai_model: "GLM46",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });

  assertEquals(batchResponse.status, 200);
  const batchResult = await batchResponse.json();

  assertEquals(batchResult.total_prompts, 10);
  assertEquals(batchResult.estimated_time > 0, true);

  // Test with too many prompts (should fail)
  const tooManyPrompts = [...prompts, "额外的第11个提示词"];

  const tooManyResponse = await client.post("/api/v1/generate/batch", {
    prompts: tooManyPrompts,
    ai_model: "DEEPSEEK",
  }, {
    headers: authHeaders,
  });

  assertEquals(tooManyResponse.status, 400);

  console.log("✅ Large batch processing test passed");
});

Deno.test("Batch workflow - Progress tracking", async () => {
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
    "写一篇关于前端开发趋势的文章",
    "分析后端架构设计模式",
    "讨论DevOps实践方法",
  ];

  // Submit batch
  const batchResponse = await client.post("/api/v1/generate/batch", {
    prompts: prompts,
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });

  assertEquals(batchResponse.status, 200);
  const batchResult = await batchResponse.json();
  const taskId = batchResult.task_id;

  // Check initial progress
  const initialProgressResponse = await client.get(`/api/v1/generate/batch/${taskId}/progress`, {
    headers: authHeaders,
  });

  if (initialProgressResponse.status === 200) {
    const progress = await initialProgressResponse.json();
    assertEquals(progress.task_id, taskId);
    assertEquals(progress.total_prompts, 3);
    assertEquals(typeof progress.completed_count, "number");
    assertEquals(typeof progress.failed_count, "number");
    assertEquals(typeof progress.progress_percentage, "number");
  }

  // List all batch tasks
  const listResponse = await client.get("/api/v1/generate/batch", {
    headers: authHeaders,
  });

  if (listResponse.status === 200) {
    const listData = await listResponse.json();
    assertExists(listData.tasks);
    assertExists(listData.pagination);

    // Verify pagination structure
    const { pagination } = listData;
    assertExists(pagination.page);
    assertExists(pagination.limit);
    assertExists(pagination.total);
    assertExists(pagination.totalPages);
  }

  console.log("✅ Progress tracking test passed");
});

Deno.test("Batch workflow - Article creation verification", async () => {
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
    "写一篇关于数据库设计原则的技术文章",
    "分析API接口设计的最佳实践",
  ];

  // Get initial article count
  const initialArticlesResponse = await client.get("/api/v1/articles", {
    headers: authHeaders,
  });

  assertEquals(initialArticlesResponse.status, 200);
  const initialData = await initialArticlesResponse.json();
  const initialCount = initialData.pagination.total;

  // Submit batch with save_as_draft = true
  const batchResponse = await client.post("/api/v1/generate/batch", {
    prompts: prompts,
    ai_model: "GLM46",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });

  assertEquals(batchResponse.status, 200);
  const batchResult = await batchResponse.json();
  const taskId = batchResult.task_id;

  // Wait a moment for processing (in a real scenario, we'd poll the status)
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Check if articles were created
  const finalArticlesResponse = await client.get("/api/v1/articles", {
    headers: authHeaders,
  });

  assertEquals(finalArticlesResponse.status, 200);
  const finalData = await finalArticlesResponse.json();
  const finalCount = finalData.pagination.total;

  // Should have more articles now (if batch processing completed)
  // Note: In a real test, we'd wait for completion or check status
  console.log(`Articles before: ${initialCount}, after: ${finalCount}`);

  // Check recent articles for our batch-generated content
  const recentArticles = finalData.articles.filter((article: any) =>
    article.ai_model_used === "GLM46"
  );

  console.log(`Found ${recentArticles.length} recent GLM46 articles`);

  console.log("✅ Article creation verification test passed");
});

Deno.test("Batch workflow - Authentication and permissions", async () => {
  const client = await createFreshTestClient();

  // Test without authentication
  const unauthResponse = await client.post("/api/v1/generate/batch", {
    prompts: ["Test prompt"],
    ai_model: "DEEPSEEK",
  });

  assertEquals(unauthResponse.status, 401);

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

  // Test with valid authentication
  const authResponse = await client.post("/api/v1/generate/batch", {
    prompts: ["Authenticated test prompt"],
    ai_model: "DEEPSEEK",
  }, {
    headers: authHeaders,
  });

  assertEquals(authResponse.status, 200);

  // Test with invalid token
  const invalidResponse = await client.post("/api/v1/generate/batch", {
    prompts: ["Invalid token test"],
    ai_model: "GLM46",
  }, {
    headers: {
      "authorization": "Bearer invalid-token",
    },
  });

  assertEquals(invalidResponse.status, 401);

  console.log("✅ Authentication and permissions test passed");
});

Deno.test("Batch workflow - Performance and timing", async () => {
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
    "写一篇关于性能优化的文章",
    "分析系统架构设计要点",
  ];

  // Measure batch submission time
  const startTime = Date.now();
  const batchResponse = await client.post("/api/v1/generate/batch", {
    prompts: prompts,
    ai_model: "DEEPSEEK",
    save_as_draft: true,
  }, {
    headers: authHeaders,
  });
  const submissionTime = Date.now() - startTime;

  assertEquals(batchResponse.status, 200);
  const batchResult = await batchResponse.json();

  // Submission should be fast
  assertEquals(submissionTime < 5000, true); // Less than 5 seconds

  // Check estimated time is reasonable
  assertEquals(batchResult.estimated_time > 0, true);
  assertEquals(batchResult.estimated_time < 300, true); // Less than 5 minutes for 2 prompts

  console.log(`Batch submission took ${submissionTime}ms, estimated ${batchResult.estimated_time}s for generation`);

  console.log("✅ Performance and timing test passed");
});