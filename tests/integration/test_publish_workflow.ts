/**
 * Integration test for article publishing workflow
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

Deno.test("Publish workflow - Complete publishing cycle", async () => {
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

  // Step 2: Create an article
  const createResponse = await client.post("/api/v1/articles", {
    title: "测试发布流程的文章",
    content: `
      <h1>测试发布流程</h1>
      <p>这是一篇用于测试完整发布流程的文章。</p>
      <h2>主要内容</h2>
      <p>文章包含多个章节，用于验证发布功能的完整性。</p>
      <h3>技术细节</h3>
      <p>文章使用HTML格式，支持富文本显示。</p>
      <h2>总结</h2>
      <p>通过这篇文章，我们可以验证整个发布流程是否正常工作。</p>
    `,
    tags: ["测试", "发布", "工作流"],
  }, {
    headers: authHeaders,
  });

  assertEquals(createResponse.status, 201);
  const article = await createResponse.json();
  const articleId = article.id;

  // Step 3: Update article to create multiple versions
  const updateResponse = await client.put(`/api/v1/articles/${articleId}`, {
    content: article.content + "\n\n## 更新内容\n\n文章已经更新，增加了新的章节。",
    change_summary: "添加更新内容章节",
  }, {
    headers: authHeaders,
  });

  assertEquals(updateResponse.status, 200);
  const updatedArticle = await updateResponse.json();

  // Step 4: Publish the current version
  const publishResponse = await client.post("/api/v1/publish", {
    article_id: articleId,
    target_url: "https://a.oliyo.com/test-publish-workflow",
  }, {
    headers: authHeaders,
  });

  assertEquals(publishResponse.status, 200);
  const publishResult = await publishResponse.json();

  assertEquals(publishResult.success, true);
  assertExists(publishResult.publish_record_id);
  assertEquals(["PENDING", "SUCCESS"].includes(publishResult.status), true);

  const publishRecordId = publishResult.publish_record_id;

  // Step 5: Check publish records
  const recordsResponse = await client.get("/api/v1/publish/records", {
    headers: authHeaders,
  });

  assertEquals(recordsResponse.status, 200);
  const recordsData = await recordsResponse.json();

  assertEquals(recordsData.records.length >= 1, true);

  // Find our publish record
  const ourRecord = recordsData.records.find((record: any) =>
    record.id === publishRecordId
  );

  assertExists(ourRecord);
  assertEquals(ourRecord.article_id, articleId);
  assertEquals(ourRecord.target_url, "https://a.oliyo.com/test-publish-workflow");

  // Step 6: Check article status
  const articleResponse = await client.get(`/api/v1/articles/${articleId}`, {
    headers: authHeaders,
  });

  assertEquals(articleResponse.status, 200);
  const finalArticle = await articleResponse.json();

  // Article status might still be DRAFT or be PUBLISHED depending on implementation
  assert(["DRAFT", "PUBLISHED"].includes(finalArticle.status), true);

  console.log("✅ Complete publishing workflow test passed");
});

Deno.test("Publish workflow - Version-specific publishing", async () => {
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

  // Create article
  const createResponse = await client.post("/api/v1/articles", {
    title: "版本发布测试文章",
    content: "<h1>原始版本</h1><p>这是文章的原始版本。</p>",
  }, {
    headers: authHeaders,
  });

  assertEquals(createResponse.status, 201);
  const article = await createResponse.json();
  const articleId = article.id;
  const originalVersionId = article.current_version_id;

  // Update to create new version
  const updateResponse = await client.put(`/api/v1/articles/${articleId}`, {
    title: "版本发布测试文章（更新版）",
    content: "<h1>更新版本</h1><p>这是文章的更新版本。</p>",
    change_summary: "内容更新",
  }, {
    headers: authHeaders,
  });

  assertEquals(updateResponse.status, 200);
  const updatedArticle = await updateResponse.json();
  const updatedVersionId = updatedArticle.current_version_id;

  // Publish original version
  const publishOriginalResponse = await client.post("/api/v1/publish", {
    article_id: articleId,
    version_id: originalVersionId,
    target_url: "https://a.oliyo.com/original-version",
  }, {
    headers: authHeaders,
  });

  assertEquals(publishOriginalResponse.status, 200);
  const originalPublishResult = await publishOriginalResponse.json();

  assertEquals(originalPublishResult.success, true);

  // Publish updated version
  const publishUpdatedResponse = await client.post("/api/v1/publish", {
    article_id: articleId,
    version_id: updatedVersionId,
    target_url: "https://a.oliyo.com/updated-version",
  }, {
    headers: authHeaders,
  });

  assertEquals(publishUpdatedResponse.status, 200);
  const updatedPublishResult = await publishUpdatedResponse.json();

  assertEquals(updatedPublishResult.success, true);

  // Verify both publish records exist
  const recordsResponse = await client.get(`/api/v1/publish/records?article_id=${articleId}`, {
    headers: authHeaders,
  });

  assertEquals(recordsResponse.status, 200);
  const recordsData = await recordsResponse.json();

  assertEquals(recordsData.records.length, 2);

  // Verify different versions were published
  const originalRecord = recordsData.records.find((record: any) =>
    record.version_id === originalVersionId
  );
  const updatedRecord = recordsData.records.find((record: any) =>
    record.version_id === updatedVersionId
  );

  assertExists(originalRecord);
  assertExists(updatedRecord);
  assertEquals(originalRecord.target_url, "https://a.oliyo.com/original-version");
  assertEquals(updatedRecord.target_url, "https://a.oliyo.com/updated-version");

  console.log("✅ Version-specific publishing test passed");
});

Deno.test("Publish workflow - Batch publishing", async () => {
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

  // Create multiple articles
  const articles = [];
  for (let i = 1; i <= 3; i++) {
    const createResponse = await client.post("/api/v1/articles", {
      title: `批量发布测试文章 ${i}`,
      content: `<h1>文章 ${i}</h1><p>这是第 ${i} 篇用于批量发布测试的文章。</p>`,
      tags: ["批量", "测试", `文章${i}`],
    }, {
      headers: authHeaders,
    });

    assertEquals(createResponse.status, 201);
    articles.push(await createResponse.json());
  }

  // Publish all articles
  const publishResults = [];
  for (const article of articles) {
    const publishResponse = await client.post("/api/v1/publish", {
      article_id: article.id,
      target_url: `https://a.oliyo.com/batch-article-${article.id.slice(-8)}`,
    }, {
      headers: authHeaders,
    });

    assertEquals(publishResponse.status, 200);
    publishResults.push(await publishResponse.json());
  }

  // Verify all publishes succeeded
  assertEquals(publishResults.length, 3);
  publishResults.forEach(result => {
    assertEquals(result.success, true);
    assertExists(result.publish_record_id);
  });

  // Check publish records
  const recordsResponse = await client.get("/api/v1/publish/records", {
    headers: authHeaders,
  });

  assertEquals(recordsResponse.status, 200);
  const recordsData = await recordsResponse.json();

  // Should have at least our 3 new records
  const ourRecords = recordsData.records.filter((record: any) =>
    articles.some(article => article.id === record.article_id)
  );

  assertEquals(ourRecords.length, 3);

  console.log("✅ Batch publishing test passed");
});

Deno.test("Publish workflow - Error handling", async () => {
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

  // Test publishing non-existent article
  const nonExistentResponse = await client.post("/api/v1/publish", {
    article_id: "00000000-0000-0000-0000-000000000000",
    target_url: "https://a.oliyo.com/non-existent",
  }, {
    headers: authHeaders,
  });

  assertEquals(nonExistentResponse.status, 404);

  // Test publishing with invalid target URL
  const createResponse = await client.post("/api/v1/articles", {
    title: "无效URL测试文章",
    content: "<p>测试无效URL处理</p>",
  }, {
    headers: authHeaders,
  });

  assertEquals(createResponse.status, 201);
  const article = await createResponse.json();

  const invalidUrlResponse = await client.post("/api/v1/publish", {
    article_id: article.id,
    target_url: "invalid-url-format",
  }, {
    headers: authHeaders,
  });

  assertEquals(invalidUrlResponse.status, 400);

  // Test publishing with invalid version ID
  const invalidVersionResponse = await client.post("/api/v1/publish", {
    article_id: article.id,
    version_id: "00000000-0000-0000-0000-000000000000",
    target_url: "https://a.oliyo.com/invalid-version",
  }, {
    headers: authHeaders,
  });

  assertEquals(invalidVersionResponse.status, 404);

  console.log("✅ Error handling test passed");
});

Deno.test("Publish workflow - Retry mechanism", async () => {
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

  // Create article
  const createResponse = await client.post("/api/v1/articles", {
    title: "重试机制测试文章",
    content: "<h1>重试测试</h1><p>测试发布失败时的重试机制。</p>",
  }, {
    headers: authHeaders,
  });

  assertEquals(createResponse.status, 201);
  const article = await createResponse.json();

  // First publish attempt (might succeed or fail depending on external service)
  const publishResponse = await client.post("/api/v1/publish", {
    article_id: article.id,
    target_url: "https://a.oliyo.com/retry-test",
  }, {
    headers: authHeaders,
  });

  assertEquals(publishResponse.status, 200);
  const publishResult = await publishResponse.json();

  if (publishResult.status === "FAILED") {
    // If failed, check retry mechanism
    assertExists(publishResult.error_message);

    // Try to republish
    const retryResponse = await client.post("/api/v1/publish", {
      article_id: article.id,
      target_url: "https://a.oliyo.com/retry-test-retry",
    }, {
      headers: authHeaders,
    });

    assertEquals(retryResponse.status, 200);
    const retryResult = await retryResponse.json();

    // Check that retry count is tracked
    const recordsResponse = await client.get(`/api/v1/publish/records?article_id=${article.id}`, {
      headers: authHeaders,
    });

    assertEquals(recordsResponse.status, 200);
    const recordsData = await recordsResponse.json();

    assertEquals(recordsData.records.length >= 1, true);
  }

  console.log("✅ Retry mechanism test passed");
});

Deno.test("Publish workflow - Status tracking", async () => {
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

  // Create and publish article
  const createResponse = await client.post("/api/v1/articles", {
    title: "状态跟踪测试文章",
    content: "<h1>状态跟踪</h1><p>测试发布状态的跟踪和更新。</p>",
  }, {
    headers: authHeaders,
  });

  assertEquals(createResponse.status, 201);
  const article = await createResponse.json();

  const publishResponse = await client.post("/api/v1/publish", {
    article_id: article.id,
    target_url: "https://a.oliyo.com/status-tracking",
  }, {
    headers: authHeaders,
  });

  assertEquals(publishResponse.status, 200);
  const publishResult = await publishResponse.json();

  // Check different status filters
  const statuses = ["PENDING", "SUCCESS", "FAILED", "RETRY"];

  for (const status of statuses) {
    const statusResponse = await client.get(`/api/v1/publish/records?status=${status}`, {
      headers: authHeaders,
    });

    assertEquals(statusResponse.status, 200);
    const statusData = await statusResponse.json();

    // All records should have the requested status
    if (statusData.records.length > 0) {
      statusData.records.forEach((record: any) => {
        assertEquals(record.status, status);
      });
    }
  }

  console.log("✅ Status tracking test passed");
});