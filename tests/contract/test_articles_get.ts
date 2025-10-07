/**
 * Contract test for GET /api/v1/articles
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient, FreshClient } from "../helpers/fresh-client.ts";

// Test data
const testEndpoint = "/api/v1/articles";

Deno.test("GET /api/v1/articles - Success with empty list", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(testEndpoint);

  assertEquals(response.status, 200);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();
  assertExists(body.articles);
  assertExists(body.pagination);
  assertEquals(Array.isArray(body.articles), true);
  assertEquals(Array.isArray(body.pagination), false);

  // Verify pagination structure
  const { pagination } = body;
  assertExists(pagination.page);
  assertExists(pagination.limit);
  assertExists(pagination.total);
  assertExists(pagination.totalPages);
});

Deno.test("GET /api/v1/articles - Success with pagination parameters", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?page=1&limit=10`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.pagination.page, 1);
  assertEquals(body.pagination.limit, 10);
});

Deno.test("GET /api/v1/articles - Success with status filter", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?status=DRAFT`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.articles);
  // All returned articles should have DRAFT status
  body.articles.forEach((article: any) => {
    assertEquals(article.status, "DRAFT");
  });
});

Deno.test("GET /api/v1/articles - Success with search query", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?search=test`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.articles);
  assertExists(body.pagination);
});

Deno.test("GET /api/v1/articles - Invalid pagination parameters", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?page=0&limit=-1`);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("GET /api/v1/articles - Invalid status filter", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?status=INVALID_STATUS`);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("GET /api/v1/articles - Response schema validation", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(testEndpoint);

  assertEquals(response.status, 200);

  const body = await response.json();

  // Validate articles array structure
  if (body.articles.length > 0) {
    const article = body.articles[0];
    assertExists(article.id);
    assertExists(article.title);
    assertExists(article.slug);
    assertExists(article.status);
    assertExists(article.created_at);
    assertExists(article.updated_at);
    assertExists(article.word_count);
    assertExists(article.tags);
    assertEquals(Array.isArray(article.tags), true);

    // Validate status enum
    assert(["DRAFT", "PUBLISHED", "ARCHIVED"].includes(article.status));
  }

  // Validate pagination structure
  const { pagination } = body;
  assertExists(pagination.page);
  assertExists(pagination.limit);
  assertExists(pagination.total);
  assertExists(pagination.totalPages);
  assertEquals(typeof pagination.page, "number");
  assertEquals(typeof pagination.limit, "number");
  assertEquals(typeof pagination.total, "number");
  assertEquals(typeof pagination.totalPages, "number");
});