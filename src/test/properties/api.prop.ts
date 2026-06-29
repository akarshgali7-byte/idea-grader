/**
 * Property-based tests for rate limiting logic.
 *
 * Feature: busilyze-idea-grader-planning, Property 4: Rate Limit Enforcement
 *
 * **Validates: Requirements 4.4, 4.7**
 *
 * NOTE: We test the rate limiting logic extracted as a pure function.
 * The actual Edge Function uses the same logic server-side, but we
 * can test the algorithmic correctness here without needing Deno.
 */

import { describe, it, expect, beforeEach } from "vitest";
import * as fc from "fast-check";

// --- Extracted Rate Limiting Logic (mirrors the Edge Function implementation) ---

const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 60_000; // 60 seconds

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

/**
 * Pure rate limit checker using an injectable map and timestamp.
 * This mirrors the logic in supabase/functions/analyze-idea/index.ts
 * but allows deterministic testing.
 */
function checkRateLimit(
  rateLimitMap: Map<string, RateLimitEntry>,
  ip: string,
  now: number
): { allowed: true } | { allowed: false; retryAfter: number } {
  const entry = rateLimitMap.get(ip);

  if (!entry || now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
    // No entry or window expired — start a new window
    rateLimitMap.set(ip, { count: 1, windowStart: now });
    return { allowed: true };
  }

  // Window is still active
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    // Rate limit exceeded
    const elapsedMs = now - entry.windowStart;
    const remainingMs = RATE_LIMIT_WINDOW_MS - elapsedMs;
    const retryAfter = Math.ceil(remainingMs / 1000);
    return { allowed: false, retryAfter: Math.max(retryAfter, 1) };
  }

  // Increment counter
  entry.count++;
  return { allowed: true };
}

describe("Property 4: Rate Limit Enforcement", () => {
  /**
   * Property 4: Rate Limit Enforcement
   * For any IP with N > 10 requests in 60s, the (N+1)th request
   * receives HTTP 429 with positive Retry-After.
   *
   * **Validates: Requirements 4.4, 4.7**
   */

  let rateLimitMap: Map<string, RateLimitEntry>;

  beforeEach(() => {
    rateLimitMap = new Map();
  });

  it("allows the first 10 requests from any IP within a 60-second window", () => {
    fc.assert(
      fc.property(
        // Generate a random IP-like string
        fc.tuple(
          fc.integer({ min: 1, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 })
        ).map(([a, b, c, d]) => `${a}.${b}.${c}.${d}`),
        // Random starting timestamp
        fc.integer({ min: 1_000_000_000, max: 2_000_000_000 }),
        (ip, startTime) => {
          const localMap = new Map<string, RateLimitEntry>();

          // Make 10 requests within the same second
          for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
            const result = checkRateLimit(localMap, ip, startTime + i * 100);
            expect(result.allowed).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("rejects the 11th request from any IP within a 60-second window with positive retryAfter", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.integer({ min: 1, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 }),
          fc.integer({ min: 0, max: 255 })
        ).map(([a, b, c, d]) => `${a}.${b}.${c}.${d}`),
        fc.integer({ min: 1_000_000_000, max: 2_000_000_000 }),
        (ip, startTime) => {
          const localMap = new Map<string, RateLimitEntry>();

          // Make 10 successful requests
          for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
            checkRateLimit(localMap, ip, startTime + i * 100);
          }

          // The 11th request should be rejected
          const result = checkRateLimit(localMap, ip, startTime + RATE_LIMIT_MAX_REQUESTS * 100);
          expect(result.allowed).toBe(false);
          if (!result.allowed) {
            expect(result.retryAfter).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("for any N > 10 requests, the (N+1)th always returns positive retryAfter within window", () => {
    fc.assert(
      fc.property(
        // N additional requests beyond 10 (between 1 and 50 extra attempts)
        fc.integer({ min: 1, max: 50 }),
        fc.integer({ min: 1_000_000_000, max: 2_000_000_000 }),
        (extraRequests, startTime) => {
          const localMap = new Map<string, RateLimitEntry>();
          const ip = "192.168.1.1";

          // Fill up the rate limit
          for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
            checkRateLimit(localMap, ip, startTime + i * 100);
          }

          // Each additional request should be rejected with positive retryAfter
          for (let i = 0; i < extraRequests; i++) {
            const elapsed = (RATE_LIMIT_MAX_REQUESTS + i) * 100;
            // Only test within the window
            if (elapsed < RATE_LIMIT_WINDOW_MS) {
              const result = checkRateLimit(localMap, ip, startTime + elapsed);
              expect(result.allowed).toBe(false);
              if (!result.allowed) {
                expect(result.retryAfter).toBeGreaterThan(0);
                expect(result.retryAfter).toBeLessThanOrEqual(60);
              }
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("resets the rate limit after the window expires allowing new requests", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1_000_000_000, max: 2_000_000_000 }),
        (startTime) => {
          const localMap = new Map<string, RateLimitEntry>();
          const ip = "10.0.0.1";

          // Exhaust the rate limit
          for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
            checkRateLimit(localMap, ip, startTime);
          }

          // Verify rejected
          const rejected = checkRateLimit(localMap, ip, startTime + 1000);
          expect(rejected.allowed).toBe(false);

          // After 60 seconds, should be allowed again
          const afterWindow = checkRateLimit(localMap, ip, startTime + RATE_LIMIT_WINDOW_MS + 1);
          expect(afterWindow.allowed).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("different IPs have independent rate limits", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1_000_000_000, max: 2_000_000_000 }),
        (startTime) => {
          const localMap = new Map<string, RateLimitEntry>();
          const ip1 = "192.168.1.1";
          const ip2 = "192.168.1.2";

          // Exhaust rate limit for ip1
          for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
            checkRateLimit(localMap, ip1, startTime);
          }

          // ip1 should be rejected
          const ip1Result = checkRateLimit(localMap, ip1, startTime + 1000);
          expect(ip1Result.allowed).toBe(false);

          // ip2 should still be allowed
          const ip2Result = checkRateLimit(localMap, ip2, startTime + 1000);
          expect(ip2Result.allowed).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});
