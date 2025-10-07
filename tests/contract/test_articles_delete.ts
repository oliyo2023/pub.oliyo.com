/**
 * Contract test for DELETE /api/v1/articles/{id}
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/articles";

Deno.test("DELETE /api/v1/articles/{id} - Success with valid article ID", async () => {
  const client = await createFreshTestClient();

  // First create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Article to Delete",
    content: "This article will be deleted in the test.",
    tags: ["delete", "test"],
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Delete the article
  const deleteResponse = await client.delete(`${testEndpoint}/${articleId}`);

  assertEquals(deleteResponse.status, 204);

  // Verify response body is empty for 204
  const bodyText = await deleteResponse.text();
  assertEquals(bodyText, "");

  // Verify article is actually deleted by trying to get it
  const getResponse = await client.get(`${testEndpoint}/${articleId}`);
  assertEquals(getResponse.status, 404);
});

Deno.test("DELETE /api/v1/articles/{id} - Failure with invalid article ID", async () => {
  const client = await createFreshTestClient();

  const response = await client.delete(`${testEndpoint}/invalid-uuid`);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("DELETE /api/v1/articles/{id} - Failure with non-existent article", async () => {
  const client = await createFreshTestClient();

  const response = await client.delete(`${testEndpoint}/00000000-0000-0000-0000-000000000000`);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("DELETE /api/v1/articles/{id} - Success with article that has versions", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Article with Versions",
    content: "Original content.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update the article to create a new version
  const updateResponse = await client.put(`${testEndpoint}/${articleId}`, {
    title: "Updated Article with Versions",
    content: "Updated content.",
    change_summary: "Created new version",
  });
  assertEquals(updateResponse.status, 201);

  // Delete the article (should cascade delete versions)
  const deleteResponse = await client.delete(`${testEndpoint}/${articleId}`);

  assertEquals(deleteResponse.status, 204);

  // Verify article is deleted
  const getResponse = await client.get(`${testEndpoint}/${articleId}`);
  assertEquals(getResponse.status, 404);
});

Deno.test("DELETE /api/v1/articles/{id} - Success with published article", async () => {
  const client = await createFreshTestClient();

  // Create and publish an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Published Article to Delete",
    content: "This published article will be deleted.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update status to published
  const publishResponse = await client.put(`${testEndpoint}/${articleId}`, {
    status: "PUBLISHED",
  });
  assertEquals(publishResponse.status, 200);

  // Delete the published article
  const deleteResponse = await client.delete(`${testEndpoint}/${articleId}`);

  assertEquals(deleteResponse.status, 204);

  // Verify article is deleted
  const getResponse = await client.get(`${testEndpoint}/${articleId}`);
  assertEquals(getResponse.status, 404);
});

Deno.test("DELETE /api/v1/articles/{id} - Idempotent delete (delete already deleted)", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Article to Delete Twice",
    content: "This article will be deleted twice.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // First delete
  const firstDeleteResponse = await client.delete(`${testEndpoint}/${articleId}`);
  assertEquals(firstDeleteResponse.status, 204);

  // Second delete (should also return 404)
  const secondDeleteResponse = await client.delete(`${testEndpoint}/${articleId}`);
  assertEquals(secondDeleteResponse.status, 404);

  const body = await secondDeleteResponse.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("DELETE /api/v1/articles/{id} - Success with article that has tags", async () => {
  const client = await createFreshTestClient();

  // Create article with multiple tags
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Article with Many Tags",
    content: "Article with multiple tags to delete.",
    tags: ["tag1", "tag2", "tag3", "tag4", "tag5"],
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Delete the article
  const deleteResponse = await client.delete(`${testEndpoint}/${articleId}`);

  assertEquals(deleteResponse.status, 204);

  // Verify article is deleted
  const getResponse = await client.get(`${testEndpoint}/${articleId}`);
  assertEquals(getResponse.status, 404);
});

Deno.test("DELETE /api/v1/articles/{id} - Failure with missing ID parameter", async () => {
  const client = await createFreshTestClient();

  const response = await client.delete(`${testEndpoint}/`);

  // This should likely return 404 or 400 depending on routing implementation
  assert([404, 400].includes(response.status));
});

Deno.test("DELETE /api/v1/articles/{id} - Response headers validation", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Article for Header Test",
    content: "Content for header validation test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Delete the article
  const deleteResponse = await client.delete(`${testEndpoint}/${articleId}`);

  assertEquals(deleteResponse.status, 204);

  // 204 responses should not have content-type header
  assertEquals(deleteResponse.headers.get("content-type"), null);

  // Verify content length is 0
  assertEquals(deleteResponse.headers.get("content-length"), "0");
});