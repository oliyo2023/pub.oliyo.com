/**
 * Contract test for GET /api/v1/articles/{id}/versions
 */

import { assertEquals, assertExists } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const testEndpoint = "/api/v1/articles";

Deno.test("GET /api/v1/articles/{id}/versions - Success with article having versions", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Version Test Article",
    content: "Original content for version test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update the article to create a new version
  await client.put(`${testEndpoint}/${articleId}`, {
    title: "Updated Version Test Article",
    content: "Updated content for version test.",
    change_summary: "Created new version",
  });

  // Get article versions
  const versionsResponse = await client.get(`${testEndpoint}/${articleId}/versions`);

  assertEquals(versionsResponse.status, 200);
  assertExists(versionsResponse.headers.get("content-type"));
  assertExists(versionsResponse.headers.get("content-type")?.includes("application/json"));

  const body = await versionsResponse.json();
  assertExists(body.versions);
  assertEquals(Array.isArray(body.versions), true);
  assertEquals(body.versions.length, 2);

  // Verify version structure
  const versions = body.versions;
  versions.forEach((version: any) => {
    assertExists(version.id);
    assertExists(version.article_id);
    assertExists(version.version_number);
    assertExists(version.content);
    assertExists(version.content_raw);
    assertExists(version.created_by);
    assertExists(version.created_at);
    assertExists(version.word_count);
    assertExists(version.is_major_version);
    assertEquals(typeof version.version_number, "number");
    assertEquals(typeof version.word_count, "number");
    assertEquals(typeof version.is_major_version, "boolean");
  });

  // Verify versions are ordered correctly (newest first)
  assertEquals(versions[0].version_number, 2);
  assertEquals(versions[1].version_number, 1);
});

Deno.test("GET /api/v1/articles/{id}/versions - Success with single version article", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Single Version Article",
    content: "Content for single version test.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Get article versions
  const versionsResponse = await client.get(`${testEndpoint}/${articleId}/versions`);

  assertEquals(versionsResponse.status, 200);

  const body = await versionsResponse.json();
  assertEquals(body.versions.length, 1);
  assertEquals(body.versions[0].version_number, 1);
  assertEquals(body.versions[0].is_major_version, 1);
});

Deno.test("GET /api/v1/articles/{id}/versions - Failure with invalid article ID", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}/invalid-uuid/versions`);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("GET /api/v1/articles/{id}/versions - Failure with non-existent article", async () => {
  const client = await createFreshTestClient();

  const response = await client.get(`${testEndpoint}/00000000-0000-0000-0000-000000000000/versions`);

  assertEquals(response.status, 404);

  const body = await response.json();
  assertExists(body.error);
  assertExists(body.message);
});

Deno.test("GET /api/v1/articles/{id}/versions - Success with multiple major versions", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Multi Major Version Article",
    content: "Original content.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Create several updates
  await client.put(`${testEndpoint}/${articleId}`, {
    title: "First Major Update",
    content: "First major update content.",
    change_summary: "First major version",
  });

  await client.put(`${testEndpoint}/${articleId}`, {
    title: "Second Major Update",
    content: "Second major update content.",
    change_summary: "Second major version",
  });

  // Get versions
  const versionsResponse = await client.get(`${testEndpoint}/${articleId}/versions`);

  assertEquals(versionsResponse.status, 200);

  const body = await versionsResponse.json();
  assertEquals(body.versions.length, 3);

  // Verify version numbers and major version flags
  const versions = body.versions;
  assertEquals(versions[0].version_number, 3);
  assertEquals(versions[1].version_number, 2);
  assertEquals(versions[2].version_number, 1);

  // All versions should be major versions in this test
  versions.forEach((version: any) => {
    assertEquals(version.is_major_version, 1);
  });
});

Deno.test("GET /api/v1/articles/{id}/versions - Success with empty change summaries", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Empty Summary Test Article",
    content: "Original content.",
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Update without change summary
  await client.put(`${testEndpoint}/${articleId}`, {
    content: "Updated content without summary.",
  });

  // Get versions
  const versionsResponse = await client.get(`${testEndpoint}/${articleId}/versions`);

  assertEquals(versionsResponse.status, 200);

  const body = await versionsResponse.json();
  assertEquals(body.versions.length, 2);

  // First version should have null change_summary
  assertEquals(body.versions[1].change_summary, null);

  // Second version might have null or a default change_summary
  const changeSummary = body.versions[0].change_summary;
  assertEquals(changeSummary === null || typeof changeSummary === "string", true);
});

Deno.test("GET /api/v1/articles/{id}/versions - Response schema validation", async () => {
  const client = await createFreshTestClient();

  // Create an article
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Schema Validation Article",
    content: "Content for schema validation.",
    tags: ["schema", "validation"],
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Get versions
  const versionsResponse = await client.get(`${testEndpoint}/${articleId}/versions`);

  assertEquals(versionsResponse.status, 200);

  const body = await versionsResponse.json();

  // Verify response structure
  assertExists(body.versions);
  assertEquals(Array.isArray(body.versions), true);

  if (body.versions.length > 0) {
    const version = body.versions[0];

    // Verify all required fields exist
    const requiredFields = [
      "id", "article_id", "version_number", "content", "content_raw",
      "created_by", "created_at", "word_count", "is_major_version"
    ];

    requiredFields.forEach(field => {
      assertExists(version[field]);
    });

    // Verify field types
    assertEquals(typeof version.id, "string");
    assertEquals(typeof version.article_id, "string");
    assertEquals(typeof version.version_number, "number");
    assertEquals(typeof version.content, "string");
    assertEquals(typeof version.content_raw, "string");
    assertEquals(typeof version.created_by, "string");
    assertEquals(typeof version.created_at, "number"); // timestamp
    assertEquals(typeof version.word_count, "number");
    assertEquals(typeof version.is_major_version, "boolean");

    // Verify optional field types
    if (version.change_summary !== null) {
      assertEquals(typeof version.change_summary, "string");
    }

    // Verify content length is reasonable
    assertEquals(version.content.length > 0, true);
    assertEquals(version.content_raw.length > 0, true);
  }
});

Deno.test("GET /api/v1/articles/{id}/versions - Content validation", async () => {
  const client = await createFreshTestClient();

  const testContent = `
    <h1>Test Article</h1>
    <p>This is a <strong>test article</strong> with <em>HTML</em> content.</p>
    <ul>
      <li>Item 1</li>
      <li>Item 2</li>
    </ul>
  `;

  // Create an article with HTML content
  const createResponse = await client.post(`${testEndpoint}`, {
    title: "Content Validation Article",
    content: testContent,
  });
  assertEquals(createResponse.status, 201);

  const createdArticle = await createResponse.json();
  const articleId = createdArticle.id;

  // Get versions
  const versionsResponse = await client.get(`${testEndpoint}/${articleId}/versions`);

  assertEquals(versionsResponse.status, 200);

  const body = await versionsResponse.json();
  assertEquals(body.versions.length, 1);

  const version = body.versions[0];

  // Verify HTML content is preserved
  assertEquals(version.content, testContent);

  // Verify raw content is plain text (HTML stripped)
  assertEquals(version.content_raw.includes("<h1>"), false);
  assertEquals(version.content_raw.includes("<strong>"), false);
  assertEquals(version.content_raw.includes("Test Article"), true);
  assertEquals(version.content_raw.includes("test article"), true);
});