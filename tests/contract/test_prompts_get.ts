/**
 * Contract test for GET /api/v1/prompts
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/prompts";

Deno.test("GET /api/v1/prompts - Success with empty list", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(testEndpoint);

  assertEquals(response.status, 200);
  assertExists(response.headers.get("content-type"));
  assertExists(response.headers.get("content-type")?.includes("application/json"));

  const body = await response.json();
  assertExists(body.prompts);
  assertExists(body.pagination);
  assertEquals(Array.isArray(body.prompts), true);
  assertEquals(Array.isArray(body.pagination), false);

  // Verify pagination structure
  const { pagination } = body;
  assertExists(pagination.page);
  assertExists(pagination.limit);
  assertExists(pagination.total);
  assertExists(pagination.totalPages);
});

Deno.test("GET /api/v1/prompts - Success with pagination parameters", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?page=1&limit=10`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.pagination.page, 1);
  assertEquals(body.pagination.limit, 10);
});

Deno.test("GET /api/v1/prompts - Success with category filter", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?category=blog_post`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.prompts);
  assertExists(body.pagination);

  // All returned prompts should have the specified category
  if (body.prompts.length > 0) {
    body.prompts.forEach((prompt: any) => {
      assertEquals(prompt.category, "blog_post");
    });
  }
});

Deno.test("GET /api/v1/prompts - Success with search query", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?search=article`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.prompts);
  assertExists(body.pagination);
});

Deno.test("GET /api/v1/prompts - Success with category and search filter", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?category=tutorial&search=tech`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.prompts);
  assertExists(body.pagination);

  // Should filter by both category and search
  if (body.prompts.length > 0) {
    body.prompts.forEach((prompt: any) => {
      assertEquals(prompt.category, "tutorial");
      // Search might be in title or content
      const searchMatch =
        prompt.title?.toLowerCase().includes("tech") ||
        prompt.content?.toLowerCase().includes("tech");
      assertEquals(searchMatch, true);
    });
  }
});

Deno.test("GET /api/v1/prompts - Invalid pagination parameters", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?page=0&limit=-1`);

  assertEquals(response.status, 400);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("GET /api/v1/prompts - Invalid category filter", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?category=invalid_category_with_very_long_name`);

  // This might succeed or fail depending on validation
  assert([200, 400].includes(response.status));

  if (response.status === 400) {
    const body = await response.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});

Deno.test("GET /api/v1/prompts - Success with large limit", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?limit=100`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.pagination.limit, 100);
  assertExists(body.prompts);
});

Deno.test("GET /api/v1/prompts - Response schema validation", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(testEndpoint);

  assertEquals(response.status, 200);

  const body = await response.json();

  // Validate prompts array structure
  if (body.prompts.length > 0) {
    const prompt = body.prompts[0];

    // Verify required fields
    const requiredFields = [
      "id", "content", "category", "used_count", "success_rate",
      "created_by", "created_at", "updated_at"
    ];

    requiredFields.forEach(field => {
      assertExists(prompt[field]);
    });

    // Verify field types
    assertEquals(typeof prompt.id, "string");
    assertEquals(typeof prompt.content, "string");
    assertEquals(typeof prompt.category, "string");
    assertEquals(typeof prompt.used_count, "number");
    assertEquals(typeof prompt.success_rate, "number");
    assertEquals(typeof prompt.created_by, "string");
    assertEquals(typeof prompt.created_at, "number");
    assertEquals(typeof prompt.updated_at, "number");

    // Verify optional fields
    if (prompt.title !== null) {
      assertEquals(typeof prompt.title, "string");
    }

    if (prompt.ai_model_preference !== null) {
      assertEquals(typeof prompt.ai_model_preference, "string");
      assertEquals(
        ["DEEPSEEK", "GLM46", "HYBRID"].includes(prompt.ai_model_preference),
        true
      );
    }

    if (prompt.last_used_at !== null) {
      assertEquals(typeof prompt.last_used_at, "number");
    }

    // Verify data constraints
    assertEquals(prompt.used_count >= 0, true);
    assertEquals(prompt.success_rate >= 0 && prompt.success_rate <= 1, true);
    assertEquals(prompt.content.length >= 10, true);
    assertEquals(prompt.content.length <= 2000, true);
  }

  // Validate pagination structure
  const { pagination } = body;
  assertEquals(typeof pagination.page, "number");
  assertEquals(typeof pagination.limit, "number");
  assertEquals(typeof pagination.total, "number");
  assertEquals(typeof pagination.totalPages, "number");
});

Deno.test("GET /api/v1/prompts - Success sorting by used_count", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?sort=used_count&order=desc`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.prompts);

  // Verify prompts are sorted by used_count (descending)
  if (body.prompts.length > 1) {
    for (let i = 0; i < body.prompts.length - 1; i++) {
      assertEquals(
        body.prompts[i].used_count >= body.prompts[i + 1].used_count,
        true
      );
    }
  }
});

Deno.test("GET /api/v1/prompts - Success sorting by success_rate", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?sort=success_rate&order=desc`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.prompts);

  // Verify prompts are sorted by success_rate (descending)
  if (body.prompts.length > 1) {
    for (let i = 0; i < body.prompts.length - 1; i++) {
      assertEquals(
        body.prompts[i].success_rate >= body.prompts[i + 1].success_rate,
        true
      );
    }
  }
});

Deno.test("GET /api/v1/prompts - Success sorting by last_used_at", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}?sort=last_used_at&order=desc`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertExists(body.prompts);

  // Verify prompts are sorted by last_used_at (descending, nulls last)
  const sortedPrompts = body.prompts.filter((p: any) => p.last_used_at !== null);
  if (sortedPrompts.length > 1) {
    for (let i = 0; i < sortedPrompts.length - 1; i++) {
      assertEquals(
        sortedPrompts[i].last_used_at >= sortedPrompts[i + 1].last_used_at,
        true
      );
    }
  }
});

Deno.test("GET /api/v1/prompts - Content validation", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(testEndpoint);

  assertEquals(response.status, 200);

  const body = await response.json();

  // Validate prompt content
  if (body.prompts.length > 0) {
    body.prompts.forEach((prompt: any) => {
      // Content should be within length limits
      assertEquals(prompt.content.length >= 10, true);
      assertEquals(prompt.content.length <= 2000, true);

      // Category should not be empty
      assertEquals(prompt.category.length > 0, true);
      assertEquals(prompt.category.length <= 50, true);

      // Title (if present) should be within limits
      if (prompt.title) {
        assertEquals(prompt.title.length <= 100, true);
      }
    });
  }
});

Deno.test("GET /api/v1/prompts - Empty result handling", async () => {
  const client = await createFreshTestClient();

  // Search for something that likely doesn't exist
  const response = await client.get(`${testEndpoint}?search=nonexistent_search_term_xyz123`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.prompts.length, 0);
  assertEquals(body.pagination.total, 0);
  assertEquals(body.pagination.totalPages, 0);
});

Deno.test("GET /api/v1/prompts - Multiple category filter", async () => {
  const client = await createFreshTestClient();

  // This might not be supported, but test the behavior
  const response = await client.get(`${testEndpoint}?category=blog_post&category=tutorial`);

  // Should either return 400 (not supported) or return results for one category
  assert([200, 400].includes(response.status));

  if (response.status === 200) {
    const body = await response.json();
    assertExists(body.prompts);
  }
});

Deno.test("GET /api/v1/prompts - Pagination edge cases", async () => {
  const client = await createFreshTestClient();

  // Test page beyond available data
  const response = await client.get(`${testEndpoint}?page=999&limit=10`);

  assertEquals(response.status, 200);

  const body = await response.json();
  assertEquals(body.prompts.length, 0);
  assertEquals(body.pagination.page, 999);
  assertEquals(body.pagination.totalPages >= 0, true);
});