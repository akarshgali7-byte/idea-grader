/**
 * Client-side input validation and sanitization module.
 *
 * This module provides shared validation logic that mirrors the server-side
 * validation in the `analyze-idea` Edge Function to reject invalid inputs
 * before they hit the network.
 */

/** Minimum allowed character length for idea text */
const MIN_LENGTH = 10;

/** Maximum allowed character length for idea text */
const MAX_LENGTH = 5000;

/**
 * Regex patterns that indicate a prompt injection attempt.
 * These match the same patterns enforced server-side in the Edge Function.
 */
const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /ignore\s+(all\s+)?prior\s+instructions/i,
  /disregard\s+(all\s+)?previous/i,
  /you\s+are\s+now/i,
  /act\s+as\s+(if\s+you\s+are|a)/i,
  /forget\s+(all\s+)?previous/i,
  /new\s+instructions:/i,
  /system\s*prompt:/i,
  /override\s+(previous|system)/i,
  /pretend\s+you\s+are/i,
  /from\s+now\s+on,?\s+you/i,
  /do\s+not\s+follow\s+your\s+(previous|original)/i,
];

/**
 * Validates idea text length.
 * Returns { valid: true } or { valid: false, error: string }
 */
export function validateIdeaLength(text: string): { valid: boolean; error?: string } {
  const trimmed = text.trim();

  if (trimmed.length < MIN_LENGTH) {
    return {
      valid: false,
      error: `Please describe your idea in at least ${MIN_LENGTH} characters.`,
    };
  }

  if (text.length > MAX_LENGTH) {
    return {
      valid: false,
      error: `Your idea must not exceed ${MAX_LENGTH} characters.`,
    };
  }

  return { valid: true };
}

/**
 * Detects prompt injection patterns in text.
 * Returns true if an injection pattern is found.
 */
export function detectPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Strips HTML tags and control characters from text.
 * Preserves normal whitespace (spaces, tabs, newlines).
 */
export function sanitizeInput(text: string): string {
  // Strip HTML tags
  let sanitized = text.replace(/<[^>]*>/g, "");
  // Strip control characters (U+0000-U+001F and U+007F-U+009F) except \n, \r, \t
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, "");
  return sanitized;
}

/**
 * Full validation pipeline.
 * Sanitizes input, validates length, and checks for prompt injection.
 * Returns { valid, sanitized, error }
 */
export function validateIdea(text: string): {
  valid: boolean;
  sanitized?: string;
  error?: string;
} {
  // First sanitize the input
  const sanitized = sanitizeInput(text.trim());

  // Check if the text is entirely whitespace after sanitization
  if (sanitized.trim().length === 0) {
    return {
      valid: false,
      error: "Please provide a non-empty business idea description.",
    };
  }

  // Validate length on the raw input (pre-sanitization) for max, trimmed for min
  const lengthCheck = validateIdeaLength(text);
  if (!lengthCheck.valid) {
    return { valid: false, error: lengthCheck.error };
  }

  // Check for prompt injection patterns in the sanitized text
  if (detectPromptInjection(sanitized)) {
    return {
      valid: false,
      error: "Input contains disallowed patterns. Please describe your business idea without instruction-like text.",
    };
  }

  return { valid: true, sanitized };
}
