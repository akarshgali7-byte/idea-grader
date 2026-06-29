import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// --- CORS Headers ---
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// --- Rate Limiting ---
// In-memory rate limiter using a Map keyed by IP address.
// Each entry tracks the request count and the window start time (epoch ms).
// NOTE: This works for single-instance deployments. For horizontal scaling,
// a Redis/KV-based solution would be needed.

const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 60_000; // 60 seconds

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();

/**
 * Extracts the client IP address from request headers.
 * Checks x-forwarded-for and x-real-ip headers, falling back to "unknown".
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    // x-forwarded-for can contain multiple IPs; the first is the client
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "unknown";
}

/**
 * Checks rate limit for the given IP.
 * Returns { allowed: true } if under limit, or { allowed: false, retryAfter: number }
 * where retryAfter is the seconds remaining until the current window resets.
 * Also cleans up stale entries from other IPs.
 */
function checkRateLimit(ip: string): { allowed: true } | { allowed: false; retryAfter: number } {
  const now = Date.now();

  // Clean up stale entries (windows that have expired)
  for (const [key, entry] of rateLimitMap) {
    if (now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
      rateLimitMap.delete(key);
    }
  }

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

// --- Input Validation ---

/** Patterns that indicate a prompt injection attempt */
const PROMPT_INJECTION_PATTERNS = [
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
 * Strips HTML tags and control characters from input text.
 * Preserves normal whitespace (spaces, tabs, newlines).
 */
function sanitizeInput(text: string): string {
  // Strip HTML tags
  let sanitized = text.replace(/<[^>]*>/g, "");
  // Strip control characters (U+0000-U+001F and U+007F-U+009F) except \n, \r, \t
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, "");
  return sanitized;
}

/**
 * Detects prompt injection patterns in the text.
 * Returns true if an injection pattern is found.
 */
function detectPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Validates the idea input text.
 * Returns { valid: true, sanitized: string } or { valid: false, error: string }.
 */
function validateInput(
  idea: unknown
): { valid: true; sanitized: string } | { valid: false; error: string } {
  if (!idea || typeof idea !== "string") {
    return { valid: false, error: "Please provide a business idea as a string." };
  }

  const trimmed = idea.trim();

  if (trimmed.length < 10) {
    return {
      valid: false,
      error: "Please provide a business idea with at least 10 characters.",
    };
  }

  if (idea.length > 5000) {
    return {
      valid: false,
      error: "Business idea must not exceed 5000 characters.",
    };
  }

  if (detectPromptInjection(trimmed)) {
    return {
      valid: false,
      error: "Input contains disallowed patterns. Please describe your business idea without instruction-like text.",
    };
  }

  const sanitized = sanitizeInput(trimmed);

  return { valid: true, sanitized };
}

// --- LLM Interaction ---

const SYSTEM_PROMPT = `You are a seasoned business analyst and venture capital advisor. You analyze business ideas and provide structured ratings.

You MUST respond with valid JSON matching the exact schema below. Do not include any text outside the JSON object.

JSON Schema:
{
  "overall_grade": "A" | "B" | "C" | "D" | "F",
  "overall_summary": "2-3 sentence executive summary of the idea's potential",
  "sections": [
    {
      "name": "Dimension name (e.g., Market Opportunity, Feasibility, Competition, Revenue Potential, Scalability, Innovation)",
      "grade": "A" | "B" | "C" | "D" | "F",
      "analysis": "2-4 sentence analysis for this dimension"
    }
  ],
  "strengths": ["Top strengths of the idea (3-5 items)"],
  "risks": ["Top risks and challenges (3-5 items)"],
  "next_steps": ["Recommended next steps (3-5 items)"]
}

Rating scale:
- A: Exceptional — strong market fit, clear competitive advantage, highly feasible
- B: Strong — good potential with some areas needing development
- C: Average — viable but lacks differentiation or has significant challenges
- D: Below Average — major concerns in multiple dimensions
- F: Poor — fundamental flaws that make the idea unlikely to succeed

You MUST evaluate across these 6 dimensions: Market Opportunity, Feasibility, Competition, Revenue Potential, Scalability, Innovation.

Be honest, constructive, and specific. Reference real market data and trends when possible. Provide actionable next steps.`;

interface GradeResponse {
  overall_grade: "A" | "B" | "C" | "D" | "F";
  overall_summary: string;
  sections: Array<{ name: string; grade: string; analysis: string }>;
  strengths: string[];
  risks: string[];
  next_steps: string[];
}

/**
 * Validates the parsed LLM response conforms to the Grade_Response schema.
 */
function validateGradeResponse(data: unknown): data is GradeResponse {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;

  const validGrades = ["A", "B", "C", "D", "F"];

  if (!validGrades.includes(obj.overall_grade as string)) return false;
  if (typeof obj.overall_summary !== "string" || obj.overall_summary.length === 0) return false;

  if (!Array.isArray(obj.sections) || obj.sections.length === 0) return false;
  for (const section of obj.sections) {
    if (typeof section !== "object" || section === null) return false;
    if (typeof section.name !== "string" || section.name.length === 0) return false;
    if (typeof section.grade !== "string" || !validGrades.includes(section.grade)) return false;
    if (typeof section.analysis !== "string" || section.analysis.length === 0) return false;
  }

  if (!Array.isArray(obj.strengths) || !obj.strengths.every((s: unknown) => typeof s === "string"))
    return false;
  if (!Array.isArray(obj.risks) || !obj.risks.every((s: unknown) => typeof s === "string"))
    return false;
  if (!Array.isArray(obj.next_steps) || !obj.next_steps.every((s: unknown) => typeof s === "string"))
    return false;

  return true;
}

// --- Main Handler ---

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // --- Rate Limiting Check (before input validation) ---
  const clientIp = getClientIp(req);
  const rateLimitResult = checkRateLimit(clientIp);

  if (!rateLimitResult.allowed) {
    const retryAfter = rateLimitResult.retryAfter;
    return new Response(
      JSON.stringify({
        error: `You've made too many requests. Please try again in ${retryAfter} seconds.`,
      }),
      {
        status: 429,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Retry-After": String(retryAfter),
        },
      }
    );
  }

  try {
    const body = await req.json();
    const validation = validateInput(body.idea);

    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const sanitizedIdea = validation.sanitized;

    // Get OpenAI API key from environment
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "Analysis service is not configured." }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const userPrompt = `Analyze this business idea and rate it:\n\n"${sanitizedIdea}"`;

    // Call OpenAI API using Deno-native fetch
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2000,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      const errorText = await response.text();
      console.error("OpenAI API error:", status, errorText);

      if (status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (status >= 500) {
        return new Response(
          JSON.stringify({ error: "Our analysis service is temporarily unavailable. Please try again shortly." }),
          {
            status: 503,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({ error: "AI analysis failed. Please try again." }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error("No content in OpenAI response:", JSON.stringify(data));
      return new Response(
        JSON.stringify({ error: "We received an unexpected response. Please try again." }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Parse the JSON response from the LLM
    let analysis: unknown;
    try {
      analysis = JSON.parse(content);
    } catch {
      console.error("Failed to parse LLM response as JSON:", content);
      return new Response(
        JSON.stringify({ error: "We received an unexpected response. Please try again." }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate the response matches the Grade_Response schema
    if (!validateGradeResponse(analysis)) {
      console.error("LLM response does not match Grade_Response schema:", JSON.stringify(analysis));
      return new Response(
        JSON.stringify({ error: "We received an unexpected response. Please try again." }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify(analysis), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-idea error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "An unexpected error occurred.",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
