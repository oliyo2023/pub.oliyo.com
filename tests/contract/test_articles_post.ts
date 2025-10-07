/**
 * Contract test for POST /api/v1/articles
 */

import { assertEquals, assertExists, assertArrayIncludes } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/articles";

Deno.test("POST /api/v1/articles - Success with valid data", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "Test Article Title",
    content: "This is a test article content. It should be at least 10 characters long.",
    tags: ["test", "article"],
    ai_model_used: "DEEPSEEK",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 201);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();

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
  assertExists(body.ai_model_used);

  // Verify data matches request
  assertEquals(body.title, articleData.title);
  assertEquals(body.status, "DRAFT"); // Default status
  assertEquals(body.ai_model_used, articleData.ai_model_used);
  assertArrayIncludes(body.tags, articleData.tags);

  // Verify default values
  assertEquals(body.status, "DRAFT");
  assertEquals(typeof body.word_count, "number");
  assertEquals(body.word_count > 0, true);
  assertEquals(Array.isArray(body.tags), true);
});

Deno.test("POST /api/v1/articles - Success with minimal data", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "Minimal Test Article",
    content: "This is minimal content for testing purposes.",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 201);

  const body = await response.json();
  assertEquals(body.title, articleData.title);
  assertEquals(body.status, "DRAFT");
  assertEquals(Array.isArray(body.tags), true);
  assertEquals(body.tags.length, 0);
});

Deno.test("POST /api/v1/articles - Failure with missing title", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    content: "Content without title should fail.",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.error.includes("title"), true);
});

Deno.test("POST /api/v1/articles - Failure with missing content", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "Article without content",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
  assertEquals(body.error.includes("content"), true);
});

Deno.test("POST /api/v1/articles - Failure with empty title", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "",
    content: "Content with empty title should fail.",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/articles - Failure with title too long", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "a".repeat(201), // Exceeds 200 character limit
    content: "Content with very long title should fail.",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/articles - Failure with content too large", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "Test Article",
    content: "a".repeat(1048577), // Exceeds 1MB limit
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/articles - Failure with too many tags", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "Test Article",
    content: "Content with too many tags should fail.",
    tags: Array(11).fill("tag"), // Exceeds 10 tag limit
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/articles - Failure with invalid AI model", async () => {
  const client = await createFreshTestClient();

  const articleData = {
    title: "Test Article",
    content: "Content with invalid AI model should fail.",
    ai_model_used: "INVALID_MODEL",
  };

  const response = await client.post(testEndpoint, articleData);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/articles - Failure with invalid JSON", async () => {
  const client = await createFreshTestClient();

  const response = await client.post(testEndpoint, "invalid json", {
    headers: { "content-type": "application/json" },
  });

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("POST /api/v1/articles - Failure with missing content-type", async () => {
  const client = await createFreshTestClient();

  const response = await client.post(testEndpoint, "some data");

  assertEquals(response.status, 400);
});