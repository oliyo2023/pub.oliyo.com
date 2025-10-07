/**
 * Fresh test client helper for contract testing
 */

import { assertEquals } from "$std/testing/asserts.ts";

export interface FreshClient {
  get(url: string, headers?: Record<string, string>): Promise<Response>;
  post(url: string, body?: any, options?: RequestInit): Promise<Response>;
  put(url: string, body?: any, options?: RequestInit): Promise<Response>;
  delete(url: string, options?: RequestInit): Promise<Response>;
  patch(url: string, body?: any, options?: RequestInit): Promise<Response>;
}

export class FreshTestClient implements FreshClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;

  constructor(baseUrl: string = "http://localhost:8000", defaultHeaders: Record<string, string> = {}) {
    this.baseUrl = baseUrl;
    this.defaultHeaders = {
      "content-type": "application/json",
      ...defaultHeaders,
    };
  }

  async request(url: string, options: RequestInit): Promise<Response> {
    const fullUrl = url.startsWith("http") ? url : `${this.baseUrl}${url}`;

    const response = await fetch(fullUrl, {
      ...options,
      headers: {
        ...this.defaultHeaders,
        ...options.headers,
      },
    });

    return response;
  }

  async get(url: string, headers?: Record<string, string>): Promise<Response> {
    return this.request(url, {
      method: "GET",
      headers,
    });
  }

  async post(url: string, body?: any, options: RequestInit = {}): Promise<Response> {
    return this.request(url, {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
      ...options,
    });
  }

  async put(url: string, body?: any, options: RequestInit = {}): Promise<Response> {
    return this.request(url, {
      method: "PUT",
      body: typeof body === "string" ? body : JSON.stringify(body),
      ...options,
    });
  }

  async delete(url: string, options: RequestInit = {}): Promise<Response> {
    return this.request(url, {
      method: "DELETE",
      ...options,
    });
  }

  async patch(url: string, body?: any, options: RequestInit = {}): Promise<Response> {
    return this.request(url, {
      method: "PATCH",
      body: typeof body === "string" ? body : JSON.stringify(body),
      ...options,
    });
  }
}

export async function createFreshTestClient(
  baseUrl?: string,
  defaultHeaders?: Record<string, string>
): Promise<FreshClient> {
  // For now, return a test client that will fail
  // In a real implementation, this would start a Fresh server and return a client
  return new FreshTestClient(baseUrl, defaultHeaders);
}

/**
 * Helper to create authenticated client
 */
export async function createAuthenticatedFreshClient(
  token: string,
  baseUrl?: string
): Promise<FreshClient> {
  return new FreshTestClient(baseUrl, {
    "authorization": `Bearer ${token}`,
  });
}

/**
 * Helper to assert response structure
 */
export function assertApiResponse(
  response: Response,
  expectedStatus: number,
  expectedContentType?: string
) {
  assertEquals(response.status, expectedStatus);

  if (expectedContentType) {
    const contentType = response.headers.get("content-type");
    assertEquals(contentType?.includes(expectedContentType), true);
  }
}

/**
 * Helper to assert error response structure
 */
export async function assertErrorResponse(
  response: Response,
  expectedStatus: number = 400
) {
  assertEquals(response.status, expectedStatus);

  const body = await response.json();
  assertEquals(typeof body.error, "string");
  assertEquals(typeof body.message, "string");
}