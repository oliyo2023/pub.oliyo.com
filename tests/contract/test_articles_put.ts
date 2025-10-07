/**
 * Contract test for PUT /api/v1/articles/{id}
 */

import { assertEquals, assertExists, assertArrayIncludes } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/articles";

Deno.test("PUT /api/v1/articles/{id} - Success with valid update", async () => {
  const client = await createFreshTestClient();

  // First create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Original Title",
    content: "Original content for update test.",
    tags: ["original"],
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update the article
  const updateData = {
    title: "Updated Title",
    content: "Updated content for testing purposes.",
    tags: ["updated", "test"],
    status: "PUBLISHED",
    change_summary: "Updated title and content",
  };

  const updateResponse = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(updateResponse.status, 200);

  const body = await updateResponse.json();

  // Verify response structure
  assertExists(body.id);
  assertExists(body.title);
  assertExists(body.slug);
  assertExists(body.status);
  assertExists(body.current_version_id);
  assertExists(body.author_id);
  assertExists(body.created_at);
  assertExists(body.updated_at);
  assertExists(body.word_count);
  assertExists(body.tags);

  // Verify data matches update
  assertEquals(body.title, updateData.title);
  assertEquals(body.status, updateData.status);
  assertArrayIncludes(body.tags, updateData.tags);
  assertEquals(body.updated_at > createdArticle.updated_at, true);
});

Deno.test("PUT /api/v1/articles/{id} - Success with partial update", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Partial Update Test",
    content: "Original content for partial update test.",
    tags: ["original"],
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update only title
  const updateData = {
    title: "Updated Title Only",
  };

  const updateResponse = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(updateResponse.status, 200);

  const body = await updateResponse.json();
  assertEquals(body.title, updateData.title);
  // Other fields should remain unchanged
  assertEquals(body.status, createdArticle.status);
  assertArrayIncludes(body.tags, createdArticle.tags);
});

Deno.test("PUT /api/v1/articles/{id} - Success with only title update", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Title Update Test",
    content: "Content for title update test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update only title
  const updateData = {
    title: "New Title",
  };

  const updateResponse = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(updateResponse.status, 200);

  const body = await updateResponse.json();
  assertEquals(body.title, updateData.title);
  assertEquals(body.content, createdArticle.content);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with invalid article ID", async () => {
  const client = await createFreshTestClient();

  const updateData = {
    title: "Updated Title",
    content: "Updated content.",
  };

  const response = await client.put(`${testEndpoint}/invalid-uuid`, updateData);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with non-existent article", async () => {
  const client = await createFreshTestClient();

  const updateData = {
    title: "Updated Title",
    content: "Updated content.",
  };

  const response = await client.put(`${testEndpoint}/00000000-0000-0000-0000-000000000000`, updateData);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with empty title", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Test Article",
    content: "Content for testing.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Try to update with empty title
  const updateData = {
    title: "",
  };

  const response = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with title too long", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Test Article",
    content: "Content for testing.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Try to update with title too long
  const updateData = {
    title: "a".repeat(201), // Exceeds 200 character limit
  };

  const response = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with invalid status", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Test Article",
    content: "Content for testing.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Try to update with invalid status
  const updateData = {
    status: "INVALID_STATUS",
  };

  const response = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with change summary too long", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Test Article",
    content: "Content for testing.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Try to update with change summary too long
  const updateData = {
    change_summary: "a".repeat(501), // Exceeds 500 character limit
  };

  const response = await client.put(`${testEndpoint}/${articleId}`, updateData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("PUT /api/v1/articles/{id} - Failure with invalid JSON", async () => {
  const client = await createFreshTestClient();

  const response = await client.put(`${testEndpoint}/some-id`, "invalid json", {
    headers: { "content-type": "application/json" },
  });

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});