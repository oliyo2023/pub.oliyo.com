/**
 * Contract test for POST /api/v1/publish
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/publish";
const articlesEndpoint = "/api/v1/articles";

Deno.test("POST /api/v1/publish - Success with valid article and version", async () => {
  const client = await createFreshTestClient();

  // Create an article first
  const createResponse = await client.post(articlesEndpoint, {
    title: "Article to Publish",
    content: "This article will be published for testing.",
    tags: ["publish", "test"],
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Publish the article
  const publishData = {
    article_id: articleId,
    target_url: "https://example.com/published-article",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 200);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();

  // Verify response structure
  assertExists(body.success);
  assertExists(body.publish_record_id);
  assertExists(body.status);
  assertEquals(typeof body.success, "boolean");
  assertEquals(typeof body.publish_record_id, "string");
  assertEquals(typeof body.status, "string");

  // Should have successfully initiated publishing
  assertEquals(body.success, true);
  assertEquals(body.publish_record_id.length > 0, true);
  assertEquals(["PENDING", "SUCCESS"].includes(body.status), true);

  // Optional fields
  if (body.published_url) {
    assertEquals(typeof body.published_url, "string");
  }

  if (body.error_message) {
    assertEquals(typeof body.error_message, "string");
  }
});

Deno.test("POST /api/v1/publish - Success with default target URL", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Article with Default URL",
    content: "This article will use default target URL.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Publish without specifying target_url
  const publishData = {
    article_id: articleId,
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(["PENDING", "SUCCESS"].includes(body.status), true);
});

Deno.test("POST /api/v1/publish - Success with specific version", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Multi-Version Article",
    content: "Original content.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update to create a new version
  const updateResponse = await client.put(`${articlesEndpoint}/${articleId}`, {
    title: "Updated Multi-Version Article",
    content: "Updated content for publishing.",
    change_summary: "Updated for publishing",
  });
  assertEquals(updateResponse.status, 200);

  const updatedArticle = await updateResponse.json();
  const currentVersionId = updatedArticle.current_version_id;

  // Publish the current version
  const publishData = {
    article_id: articleId,
    version_id: currentVersionId,
    target_url: "https://example.com/versioned-article",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(body.publish_record_id.length > 0, true);
});

Deno.test("POST /api/v1/publish - Failure with invalid article ID", async () => {
  const client = await createFreshTestClient();

  const publishData = {
    article_id: "invalid-uuid",
    target_url: "https://example.com",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/publish - Failure with non-existent article", async () => {
  const client = await createFreshTestClient();

  const publishData = {
    article_id: "00000000-0000-0000-0000-000000000000",
    target_url: "https://example.com",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/publish - Failure with missing article ID", async () => {
  const client = await createFreshTestClient();

  const publishData = {
    target_url: "https://example.com",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/publish - Failure with invalid target URL", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Article with Invalid URL",
    content: "Content for invalid URL test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  const publishData = {
    article_id: articleId,
    target_url: "invalid-url",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/publish - Failure with invalid version ID", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Article with Invalid Version",
    content: "Content for invalid version test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  const publishData = {
    article_id: articleId,
    version_id: "invalid-uuid",
    target_url: "https://example.com",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/publish - Failure with non-existent version", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Article with Non-existent Version",
    content: "Content for non-existent version test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  const publishData = {
    article_id: articleId,
    version_id: "00000000-0000-0000-0000-000000000000",
    target_url: "https://example.com",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.success, false);
});

Deno.test("POST /api/v1/publish - Success with draft article", async () => {
  const client = await createFreshTestClient();

  // Create a draft article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Draft Article to Publish",
    content: "This draft article will be published.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  assertEquals(createdArticle.status, "DRAFT");

  const articleId = createdArticle.id;

  // Publish the draft
  const publishData = {
    article_id: articleId,
    target_url: "https://example.com/draft-article",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.success, true);
  assertEquals(body.publish_record_id.length > 0, true);
});

Deno.test("POST /api/v1/publish - Success with already published article", async () => {
  const client = await createFreshTestClient();

  // Create and publish an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Already Published Article",
    content: "This article is already published.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // First publish
  const firstPublishResponse = await client.post(testEndpoint, {
    article_id: articleId,
    target_url: "https://example.com/first-publish",
  });
  assertEquals(firstPublishResponse.status, 200);

  // Second publish (should create a new publish record)
  const secondPublishResponse = await client.post(testEndpoint, {
    article_id: articleId,
    target_url: "https://example.com/second-publish",
  });

  assertEquals(secondPublishResponse.status, 200);

  const body = await secondPublishResponse.json();
  assertEquals(body.success, true);
  assertEquals(body.publish_record_id.length > 0, true);
});

Deno.test("POST /api/v1/publish - Response status validation", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Status Validation Article",
    content: "Content for status validation.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Publish the article
  const publishData = {
    article_id: articleId,
    target_url: "https://example.com/status-validation",
  };

  const response = await client.post(testEndpoint, publishData);

  assertEquals(response.status, 200);

  const body = await response.json();

  // Status should be one of the expected values
  const validStatuses = ["PENDING", "SUCCESS", "FAILED"];
  assertEquals(validStatuses.includes(body.status), true);
});

Deno.test("POST /api/v1/publish - Publish record ID uniqueness", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(articlesEndpoint, {
    title: "Unique ID Test Article",
    content: "Content for unique ID test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Publish twice
  const publish1Response = await client.post(testEndpoint, {
    article_id: articleId,
    target_url: "https://example.com/publish-1",
  });

  const publish2Response = await client.post(testEndpoint, {
    article_id: articleId,
    target_url: "https://example.com/publish-2",
  });

  assertEquals(publish1Response.status, 200);
  assertEquals(publish2Response.status, 200);

  const body1 = await publish1Response.json();
  const body2 = await publish2Response.json();

  // Publish record IDs should be different
  assertEquals(body1.publish_record_id !== body2.publish_record_id, true);
});