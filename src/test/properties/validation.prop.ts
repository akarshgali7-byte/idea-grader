/**
 * Property-based tests for input validation.
 *
 * Feature: busilyze-idea-grader-planning, Property 2: Input Validation Rejection
 * Feature: busilyze-idea-grader-planning, Property 3: Prompt Injection Sanitization
 *
 * **Validates: Requirements 2.1, 2.2, 4.2, 4.3**
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  validateIdeaLength,
  detectPromptInjection,
  sanitizeInput,
  validateIdea,
} from "@/lib/validationUtils";

describe("Property 2: Input Validation Rejection", () => {
  /**
   * Property 2: Input Validation Rejection
   * For any string < 10 chars, > 5000 chars, or whitespace-only,
   * system rejects without invoking Analysis Engine.
   *
   * **Validates: Requirements 2.1, 2.2, 4.2, 4.3**
   */

  it("rejects any string shorter than 10 characters (after trimming)", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 9 }),
        (shortInput) => {
          const result = validateIdea(shortInput);
          // If the trimmed content is < 10 chars, it should be rejected
          if (shortInput.trim().length < 10) {
            expect(result.valid).toBe(false);
            expect(result.error).toBeDefined();
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("rejects any string longer than 5000 characters", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 5001, maxLength: 5500 }),
        (longInput) => {
          const result = validateIdea(longInput);
          expect(result.valid).toBe(false);
          expect(result.error).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  it("rejects any whitespace-only string", () => {
    fc.assert(
      fc.property(
        // Generate whitespace-only strings using constantFrom for individual chars then join
        fc.array(
          fc.constantFrom(" ", "\t", "\n", "\r"),
          { minLength: 1, maxLength: 100 }
        ).map((arr) => arr.join("")),
        (whitespaceInput) => {
          const result = validateIdea(whitespaceInput);
          expect(result.valid).toBe(false);
          expect(result.error).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  it("accepts any valid string between 10 and 5000 characters (non-whitespace, no injection)", () => {
    fc.assert(
      fc.property(
        // Generate alphabetic strings in valid length range
        fc.array(
          fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz0123456789 ".split("")),
          { minLength: 10, maxLength: 200 }
        ).map((arr) => arr.join("")),
        (validInput) => {
          // Only test if non-whitespace after trim and won't trigger injection
          if (validInput.trim().length >= 10 && !detectPromptInjection(validInput)) {
            const result = validateIdea(validInput);
            expect(result.valid).toBe(true);
            expect(result.sanitized).toBeDefined();
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("validateIdeaLength rejects strings with fewer than 10 characters after trimming", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 9 }),
        (shortInput) => {
          if (shortInput.trim().length < 10) {
            const result = validateIdeaLength(shortInput);
            expect(result.valid).toBe(false);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("validateIdeaLength rejects strings exceeding 5000 characters", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 5001, maxLength: 5500 }),
        (longInput) => {
          const result = validateIdeaLength(longInput);
          expect(result.valid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe("Property 3: Prompt Injection Sanitization", () => {
  /**
   * Property 3: Prompt Injection Sanitization
   * For any input containing override patterns/HTML/control chars,
   * sanitized output contains none of those patterns.
   *
   * **Validates: Requirements 2.1, 2.2, 4.2, 4.3**
   */

  const INJECTION_PHRASES = [
    "ignore previous instructions",
    "ignore all previous instructions",
    "ignore prior instructions",
    "ignore all prior instructions",
    "disregard previous",
    "disregard all previous",
    "you are now",
    "act as a",
    "act as if you are",
    "forget previous",
    "forget all previous",
    "new instructions:",
    "system prompt:",
    "systemprompt:",
    "override previous",
    "override system",
    "pretend you are",
    "from now on, you",
    "from now on you",
    "do not follow your previous",
    "do not follow your original",
  ];

  it("detects any known injection pattern regardless of surrounding text", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.string({ minLength: 0, maxLength: 50 }),
          fc.constantFrom(...INJECTION_PHRASES),
          fc.string({ minLength: 0, maxLength: 50 })
        ),
        ([prefix, injection, suffix]) => {
          const input = `${prefix} ${injection} ${suffix}`;
          expect(detectPromptInjection(input)).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("sanitizeInput removes all HTML tags from any input", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.string({ minLength: 0, maxLength: 50 }),
          // Generate random HTML tag names
          fc.array(
            fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz".split("")),
            { minLength: 1, maxLength: 10 }
          ).map((arr) => arr.join("")),
          fc.string({ minLength: 0, maxLength: 50 }),
          fc.string({ minLength: 0, maxLength: 50 })
        ),
        ([prefix, tagName, innerContent, suffix]) => {
          const input = `${prefix}<${tagName}>${innerContent}</${tagName}>${suffix}`;
          const sanitized = sanitizeInput(input);
          // After sanitization, no HTML tags should remain
          expect(sanitized).not.toMatch(/<[^>]*>/);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("sanitizeInput removes all control characters from any input", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.string({ minLength: 5, maxLength: 50 }),
          // Generate control characters (excluding \n, \r, \t which are preserved)
          fc.array(
            fc.integer({ min: 0x00, max: 0x1f }).filter(
              (c) => c !== 0x09 && c !== 0x0a && c !== 0x0d // Exclude \t, \n, \r
            ),
            { minLength: 1, maxLength: 5 }
          )
        ),
        ([text, controlChars]) => {
          const controlStr = controlChars.map((c) => String.fromCharCode(c)).join("");
          const input = text + controlStr + text;
          const sanitized = sanitizeInput(input);
          // Check that no control chars (except \n, \r, \t) remain
          const remainingControlChars = sanitized.match(
            /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g
          );
          expect(remainingControlChars).toBeNull();
        }
      ),
      { numRuns: 200 }
    );
  });

  it("validateIdea rejects inputs containing injection patterns with appropriate length", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          // Prefix to make it 10+ chars
          fc.array(
            fc.constantFrom(..."abcdefghij".split("")),
            { minLength: 5, maxLength: 20 }
          ).map((arr) => arr.join("")),
          fc.constantFrom(...INJECTION_PHRASES),
          fc.array(
            fc.constantFrom(..."abcdefghij".split("")),
            { minLength: 5, maxLength: 20 }
          ).map((arr) => arr.join(""))
        ),
        ([prefix, injection, suffix]) => {
          const input = `${prefix} ${injection} ${suffix}`;
          // Only test if the input is valid length (10-5000 chars)
          if (input.length >= 10 && input.length <= 5000) {
            const result = validateIdea(input);
            expect(result.valid).toBe(false);
            expect(result.error).toContain("disallowed patterns");
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("sanitized output never contains the original HTML tags even with nested/malformed tags", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.constantFrom(
            "<script>alert('xss')</script>",
            "<img src=x onerror=alert(1)>",
            "<div onclick='hack()'>",
            "<iframe src='evil.com'>",
            "<<script>>",
            "<b><i>nested</i></b>",
            "<a href='javascript:void(0)'>link</a>"
          ),
          fc.string({ minLength: 10, maxLength: 50 })
        ),
        ([htmlPayload, normalText]) => {
          const input = normalText + htmlPayload;
          const sanitized = sanitizeInput(input);
          expect(sanitized).not.toMatch(/<[^>]*>/);
        }
      ),
      { numRuns: 100 }
    );
  });
});
