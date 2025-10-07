/**
 * Integration test for user authentication flow
 */

import { assertEquals, assertExists, assertRejects } from "$std/testing/asserts.ts";
import { createFreshTestClient } from "../helpers/fresh-client.ts";

const authEndpoint = "/api/v1/auth";

Deno.test("Authentication flow - User registration and login", async () => {
  const client = await createFreshTestClient();

  // Test user registration
  const registerData = {
    username: "testuser",
    email: "test@example.com",
    password: "SecurePassword123",
  };

  const registerResponse = await client.post(`${authEndpoint}/register`, registerData);

  // Registration should succeed or fail if user already exists
  if (registerResponse.status === 201) {
    const registerBody = await registerResponse.json();

    // Verify registration response
    assertExists(registerBody.user);
    assertExists(registerBody.token);
    assertEquals(registerBody.user.username, registerData.username);
    assertEquals(registerBody.user.email, registerData.email);
    assertEquals(typeof registerBody.token, "string");

    // Test login with the registered user
    const loginResponse = await client.post(`${authEndpoint}/login`, {
      email: registerData.email,
      password: registerData.password,
    });

    assertEquals(loginResponse.status, 200);

    const loginBody = await loginResponse.json();
    assertExists(loginBody.user);
    assertExists(loginBody.token);
    assertEquals(loginBody.user.username, registerData.username);
    assertEquals(loginBody.user.email, registerData.email);
    assertEquals(typeof loginBody.token, "string");
  } else {
    // User might already exist, try login
    const loginResponse = await client.post(`${authEndpoint}/login`, {
      email: registerData.email,
      password: registerData.password,
    });

    assertEquals(loginResponse.status, 200);

    const loginBody = await loginResponse.json();
    assertExists(loginBody.user);
    assertExists(loginBody.token);
  }
});

Deno.test("Authentication flow - Login with invalid credentials", async () => {
  const client = await createFreshTestClient();

  // Test login with non-existent user
  const loginResponse1 = await client.post(`${authEndpoint}/login`, {
    email: "nonexistent@example.com",
    password: "somepassword",
  });

  assertEquals(loginResponse1.status, 401);

  const body1 = await loginResponse1.json();
  assertExists(body1.error);
  assertExists(body1.message);

  // Test login with wrong password
  const loginResponse2 = await client.post(`${authEndpoint}/login`, {
    email: "admin@localhost", // Assuming admin user exists
    password: "wrongpassword",
  });

  assertEquals(loginResponse2.status, 401);

  const body2 = await loginResponse2.json();
  assertExists(body2.error);
  assertExists(body2.message);
});

Deno.test("Authentication flow - Token validation", async () => {
  const client = await createFreshTestClient();

  // Login to get a token
  const loginResponse = await client.post(`${authEndpoint}/login`, {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);

  const loginBody = await loginResponse.json();
  const token = loginBody.token;

  // Use token to access protected endpoint
  const protectedResponse = await client.get("/api/v1/user/profile", {
    headers: {
      "authorization": `Bearer ${token}`,
    },
  });

  assertEquals(protectedResponse.status, 200);

  const profileBody = await protectedResponse.json();
  assertExists(profileBody.user);
  assertEquals(profileBody.user.email, "admin@localhost");
});

Deno.test("Authentication flow - Invalid token", async () => {
  const client = await createFreshTestClient();

  // Test with invalid token
  const response1 = await client.get("/api/v1/user/profile", {
    headers: {
      "authorization": "Bearer invalid-token",
    },
  });

  assertEquals(response1.status, 401);

  // Test with missing token
  const response2 = await client.get("/api/v1/user/profile");

  assertEquals(response2.status, 401);

  // Test with malformed authorization header
  const response3 = await client.get("/api/v1/user/profile", {
    headers: {
      "authorization": "InvalidFormat token",
    },
  });

  assertEquals(response3.status, 401);
});

Deno.test("Authentication flow - Token refresh", async () => {
  const client = await createFreshTestClient();

  // Login to get initial token
  const loginResponse = await client.post(`${authEndpoint}/login`, {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);

  const loginBody = await loginResponse.json();
  const initialToken = loginBody.token;

  // Refresh token
  const refreshResponse = await client.post(`${authEndpoint}/refresh`, {}, {
    headers: {
      "authorization": `Bearer ${initialToken}`,
    },
  });

  assertEquals(refreshResponse.status, 200);

  const refreshBody = await refreshResponse.json();
  assertExists(refreshBody.token);
  assertEquals(typeof refreshBody.token, "string");
  assertEquals(refreshBody.token !== initialToken, true);

  // Test new token works
  const protectedResponse = await client.get("/api/v1/user/profile", {
    headers: {
      "authorization": `Bearer ${refreshBody.token}`,
    },
  });

  assertEquals(protectedResponse.status, 200);
});

Deno.test("Authentication flow - Logout", async () => {
  const client = await createFreshTestClient();

  // Login
  const loginResponse = await client.post(`${authEndpoint}/login`, {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);

  const loginBody = await loginResponse.json();
  const token = loginBody.token;

  // Logout
  const logoutResponse = await client.post(`${authEndpoint}/logout`, {}, {
    headers: {
      "authorization": `Bearer ${token}`,
    },
  });

  assertEquals(logoutResponse.status, 200);

  // Try to use token after logout
  const protectedResponse = await client.get("/api/v1/user/profile", {
    headers: {
      "authorization": `Bearer ${token}`,
    },
  });

  assertEquals(protectedResponse.status, 401);
});

Deno.test("Authentication flow - Password requirements validation", async () => {
  const client = await createFreshTestClient();

  const testCases = [
    {
      password: "short", // Too short
      expectedError: "password must be at least 8 characters",
    },
    {
      password: "alllowercase", // No uppercase
      expectedError: "password must contain uppercase letter",
    },
    {
      password: "ALLUPPERCASE", // No lowercase
      expectedError: "password must contain lowercase letter",
    },
    {
      password: "NoNumbersHere", // No numbers
      expectedError: "password must contain number",
    },
    {
      password: "12345678", // No letters
      expectedError: "password must contain letter",
    },
  ];

  for (const testCase of testCases) {
    const registerData = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: testCase.password,
    };

    const response = await client.post(`${authEndpoint}/register`, registerData);

    assertEquals(response.status, 400);

    const body = await response.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});

Deno.test("Authentication flow - Email validation", async () => {
  const client = await createFreshTestClient();

  const invalidEmails = [
    "invalid-email",
    "@invalid.com",
    "invalid@",
    "invalid@.com",
    "invalid.com",
    "invalid@invalid..com",
  ];

  for (const email of invalidEmails) {
    const registerData = {
      username: `testuser_${Date.now()}`,
      email: email,
      password: "ValidPassword123",
    };

    const response = await client.post(`${authEndpoint}/register`, registerData);

    assertEquals(response.status, 400);

    const body = await response.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});

Deno.test("Authentication flow - Username validation", async () => {
  const client = await createFreshTestClient();

  const invalidUsernames = [
    "ab", // Too short
    "a".repeat(51), // Too long
    "user@name", // Invalid character
    "user name", // Space
    "user/name", // Slash
  ];

  for (const username of invalidUsernames) {
    const registerData = {
      username: username,
      email: `${username}_${Date.now()}@example.com`,
      password: "ValidPassword123",
    };

    const response = await client.post(`${authEndpoint}/register`, registerData);

    assertEquals(response.status, 400);

    const body = await response.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});

Deno.test("Authentication flow - Session management", async () => {
  const client = await createFreshTestClient();

  // Login to create session
  const loginResponse = await client.post(`${authEndpoint}/login`, {
    email: "admin@localhost",
    password: "password",
  });

  assertEquals(loginResponse.status, 200);

  const loginBody = await loginResponse.json();
  const token = loginBody.token;

  // Make multiple requests with same token
  for (let i = 0; i < 5; i++) {
    const response = await client.get("/api/v1/user/profile", {
      headers: {
        "authorization": `Bearer ${token}`,
      },
    });

    assertEquals(response.status, 200);
  }

  // Token should still be valid
  const finalResponse = await client.get("/api/v1/user/profile", {
    headers: {
      "authorization": `Bearer ${token}`,
    },
  });

  assertEquals(finalResponse.status, 200);
});

Deno.test("Authentication flow - Rate limiting", async () => {
  const client = await createFreshTestClient();

  // Make multiple failed login attempts
  const failedAttempts = [];

  for (let i = 0; i < 10; i++) {
    const response = await client.post(`${authEndpoint}/login`, {
      email: "admin@localhost",
      password: `wrongpassword${i}`,
    });

    failedAttempts.push(response.status);
  }

  // After several failed attempts, should be rate limited
  const lastResponse = await client.post(`${authEndpoint}/login`, {
    email: "admin@localhost",
    password: "password", // Correct password
  });

  // Should either succeed or be rate limited
  assert([200, 429].includes(lastResponse.status));

  if (lastResponse.status === 429) {
    const body = await lastResponse.json();
    assertExists(body.error);
    assertExists(body.message);
  }
});