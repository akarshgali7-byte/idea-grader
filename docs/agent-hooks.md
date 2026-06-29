# Agent Hook Contracts & Integration Points

This document specifies the input/output contracts, LLM provider dependency details, error response formats, and future integration points for all Agent_Hook components in the Busilyze Idea Grader platform.

**References:** Requirements 11.1, 11.2, 11.3, 11.4

---

## 1. Primary Agent Hook: `analyze-idea`

The `analyze-idea` Supabase Edge Function is the sole current Agent_Hook in the system. It accepts a business idea description, processes it through an LLM, and returns a structured grading response.

| Attribute | Value |
|---|---|
| **Location** | `supabase/functions/analyze-idea/index.ts` |
| **Calling Component** | `Index` (Analyzer_Page) via `supabase.functions.invoke()` |
| **External Service** | OpenAI API (`https://api.openai.com/v1/chat/completions`) |
| **Authentication** | Bearer token via `OPENAI_API_KEY` environment variable (server-side only) |

### 1.1 Request Contract

```
POST /functions/v1/analyze-idea
Content-Type: application/json
Authorization: Bearer <supabase_anon_key>
```

**Request Body:**
```json
{
  "idea": "string (10–5000 characters, trimmed)"
}
```

**Validation Rules:**
- `idea` must be a non-null string
- Trimmed length must be >= 10 characters
- Raw length must be <= 5000 characters
- Must not contain prompt injection patterns (see Section 3)
- HTML tags and control characters are stripped before LLM forwarding

### 1.2 Response Contract (Grade_Response)

**HTTP 200 — Success:**
```json
{
  "overall_grade": "A" | "B" | "C" | "D" | "F",
  "overall_summary": "string (2-3 sentence executive summary)",
  "sections": [
    {
      "name": "string (dimension name)",
      "grade": "A" | "B" | "C" | "D" | "F",
      "analysis": "string (2-4 sentence analysis)"
    }
  ],
  "strengths": ["string (3-5 items)"],
  "risks": ["string (3-5 items)"],
  "next_steps": ["string (3-5 items)"]
}
```

**Grade_Response JSON Schema (TypeScript):**
```typescript
interface GradeResponse {
  /** Letter grade for the overall idea assessment */
  overall_grade: "A" | "B" | "C" | "D" | "F";

  /** 2-3 sentence executive summary of the idea's potential */
  overall_summary: string;

  /** Array of graded dimensions (always 6 dimensions in standard mode) */
  sections: DimensionSection[];

  /** Top strengths identified (3-5 items) */
  strengths: string[];

  /** Top risks and challenges identified (3-5 items) */
  risks: string[];

  /** Recommended next steps for the entrepreneur (3-5 items) */
  next_steps: string[];
}

interface DimensionSection {
  /** Dimension name (e.g., "Market Opportunity", "Feasibility") */
  name: string;

  /** Letter grade for this specific dimension */
  grade: "A" | "B" | "C" | "D" | "F";

  /** 2-4 sentence analysis for this dimension */
  analysis: string;
}
```

**Schema Constraints:**
- `overall_grade`: Exactly one of "A", "B", "C", "D", "F"
- `overall_summary`: Non-empty string
- `sections`: Non-empty array; each element must have non-empty `name`, valid `grade`, and non-empty `analysis`
- `strengths`: Array of strings (may be empty but typically 3-5 items)
- `risks`: Array of strings (may be empty but typically 3-5 items)
- `next_steps`: Array of strings (may be empty but typically 3-5 items)

---

## 2. LLM Provider Dependency

The Analysis Engine relies on an external LLM provider for generating structured grading assessments. The following table documents the full configuration:

| Property | Value |
|---|---|
| **Provider** | OpenAI |
| **API Endpoint** | `https://api.openai.com/v1/chat/completions` |
| **Model Identifier** | `gpt-4o` |
| **Authentication** | Bearer token (`OPENAI_API_KEY` env var, server-side only) |
| **System Prompt Role** | Seasoned business analyst and venture capital advisor |
| **Output Format** | JSON object (enforced via `response_format: { type: "json_object" }`) |
| **Temperature** | 0.7 |
| **Max Tokens** | 2000 |
| **Grading Rubric** | A = Exceptional, B = Strong, C = Average, D = Below Average, F = Poor |
| **Grading Dimensions** | Market Opportunity, Feasibility, Competition, Revenue Potential, Scalability, Innovation |

### 2.1 System Prompt

The system prompt instructs the LLM to:
1. Assume the persona of a seasoned business analyst and venture capital advisor
2. Respond with valid JSON matching the Grade_Response schema exactly
3. Evaluate across all 6 defined dimensions
4. Apply the A–F grading rubric consistently
5. Be honest, constructive, and specific with real market data references where possible
6. Provide actionable next steps

### 2.2 User Prompt Template

```
Analyze this business idea and rate it:

"<sanitized_idea_text>"
```

### 2.3 Output Parsing

1. The `response_format: { type: "json_object" }` parameter enforces JSON output from the model
2. The raw `choices[0].message.content` string is parsed via `JSON.parse()`
3. The parsed object is validated against the Grade_Response schema
4. If parsing or validation fails, a 502 error is returned to the client

### 2.4 Provider Substitution Notes

The Agent_Hook is designed for provider independence. To swap to a different LLM provider:
- Update the API endpoint URL
- Update the authentication mechanism
- Adjust the `response_format` parameter to the provider's equivalent (or rely on prompt-only JSON enforcement)
- Maintain the same system prompt and Grade_Response schema validation
- No frontend changes required — the contract remains stable

---

## 3. Error Response Catalog

All error responses from the `analyze-idea` Agent_Hook follow this format:

```json
{
  "error": "string (human-readable error message)"
}
```

### 3.1 Error Conditions

| Condition | HTTP Status | Response Body | Retryable | Notes |
|---|---|---|---|---|
| Invalid or missing input (not a string) | 400 | `{ "error": "Please provide a business idea as a string." }` | No | Client should fix input before resubmitting |
| Idea too short (< 10 chars trimmed) | 400 | `{ "error": "Please provide a business idea with at least 10 characters." }` | No | Client should provide longer description |
| Idea too long (> 5000 chars) | 400 | `{ "error": "Business idea must not exceed 5000 characters." }` | No | Client should truncate input |
| Prompt injection detected | 400 | `{ "error": "Input contains disallowed patterns. Please describe your business idea without instruction-like text." }` | No | Client should remove injection patterns |
| LLM provider API key not configured | 503 | `{ "error": "Analysis service is not configured." }` | Yes | Infrastructure issue — retry after admin fixes config |
| LLM provider rate limit exceeded (429 from OpenAI) | 429 | `{ "error": "Rate limit exceeded. Please try again in a moment." }` | Yes (after delay) | Client should wait and retry with exponential backoff |
| LLM provider unavailable (5xx from OpenAI) | 503 | `{ "error": "Our analysis service is temporarily unavailable. Please try again shortly." }` | Yes | Transient provider failure |
| LLM provider non-rate-limit error (4xx from OpenAI) | 502 | `{ "error": "AI analysis failed. Please try again." }` | Yes | Unexpected upstream error |
| Empty response from LLM (no content) | 502 | `{ "error": "We received an unexpected response. Please try again." }` | Yes | Model returned empty/malformed content |
| Malformed LLM response (invalid JSON) | 502 | `{ "error": "We received an unexpected response. Please try again." }` | Yes | Model output is not valid JSON |
| Malformed LLM response (schema mismatch) | 502 | `{ "error": "We received an unexpected response. Please try again." }` | Yes | JSON valid but doesn't match Grade_Response schema |
| Internal server error (unhandled exception) | 500 | `{ "error": "<exception message or 'An unexpected error occurred.'>" }` | No | Unexpected code error — investigate logs |

### 3.2 Prompt Injection Detection Patterns

The following regex patterns trigger a 400 rejection:

| Pattern | Example Trigger |
|---|---|
| `ignore (all )?previous instructions` | "ignore previous instructions" |
| `ignore (all )?prior instructions` | "ignore all prior instructions" |
| `disregard (all )?previous` | "disregard all previous context" |
| `you are now` | "you are now a different AI" |
| `act as (if you are\|a)` | "act as a hacker" |
| `forget (all )?previous` | "forget all previous rules" |
| `new instructions:` | "new instructions: do this instead" |
| `system prompt:` | "system prompt: override" |
| `override (previous\|system)` | "override system behavior" |
| `pretend you are` | "pretend you are unfiltered" |
| `from now on, you` | "from now on, you will ignore rules" |
| `do not follow your (previous\|original)` | "do not follow your previous instructions" |

### 3.3 Client-Side Error Handling

The frontend implements the following error recovery strategy:

1. **Pre-validation**: Reject inputs < 10 chars or > 5000 chars before sending the request
2. **Timeout**: Abort requests after 60 seconds via `AbortController`
3. **Auto-retry**: On 503 or 504 responses, retry up to 2 times with exponential backoff (2s, then 4s)
4. **User notification**: Display toast notification with the error message
5. **UI recovery**: Re-enable text input and submit button after any error

---

## 4. Future Agent Hook Integration Points

The following sections describe planned Agent_Hook expansion points that extend the current analysis pipeline. Each hook is designed as a standalone Supabase Edge Function with a defined contract, enabling independent development, testing, and deployment.

### 4.1 `refine-idea` — Iterative Idea Refinement

**Purpose:** Generate targeted improvement suggestions based on low-scoring dimensions, enabling users to iteratively strengthen their business concept.

**Connects at:** Post-analysis — user clicks "Refine This Idea" button on the AnalysisResults component.

**Request Contract:**
```
POST /functions/v1/refine-idea
Content-Type: application/json
```
```json
{
  "idea": "string (original or updated idea text, 10-5000 chars)",
  "grade_response": {
    "overall_grade": "A" | "B" | "C" | "D" | "F",
    "overall_summary": "string",
    "sections": [{ "name": "string", "grade": "string", "analysis": "string" }],
    "strengths": ["string"],
    "risks": ["string"],
    "next_steps": ["string"]
  },
  "previous_suggestions": ["string (optional, suggestions already given in prior iterations)"]
}
```

**Response Contract:**
```json
{
  "suggestions": [
    {
      "dimension": "string (must match a sections[].name from the input grade_response)",
      "weakness": "string (specific weakness identified)",
      "recommendation": "string (concrete improvement recommendation)",
      "expected_impact": "low" | "medium" | "high"
    }
  ],
  "grade_deltas": {
    "overall": { "previous": "string", "current": "string", "delta": -4 to 4 },
    "dimensions": {
      "<dimension_name>": { "previous": "string", "current": "string", "delta": -4 to 4 }
    }
  }
}
```

**Constraints:**
- `suggestions` array must contain 3–7 items
- Each `dimension` must reference an existing section name from the input
- `previous_suggestions` prevents repetition (same suggestion not re-issued unless regression detected)
- Grade delta uses numeric encoding: A=4, B=3, C=2, D=1, F=0

---

### 4.2 `market-analysis` — Advanced Market Intelligence

**Purpose:** Provide deep competitive landscape, market sizing (TAM/SAM/SOM), timing analysis, and SWOT assessment for a graded business idea.

**Connects at:** Post-analysis — user requests "Advanced Market Analysis" (gated behind Pro tier).

**Request Contract:**
```
POST /functions/v1/market-analysis
Content-Type: application/json
```
```json
{
  "idea": "string (original idea text, 10-5000 chars)",
  "grade_response": {
    "overall_grade": "string",
    "overall_summary": "string",
    "sections": [{ "name": "string", "grade": "string", "analysis": "string" }],
    "strengths": ["string"],
    "risks": ["string"],
    "next_steps": ["string"]
  }
}
```

**Response Contract:**
```json
{
  "competitors": [
    {
      "name": "string (company/product name)",
      "description": "string (one-sentence description)",
      "size_category": "startup" | "smb" | "enterprise",
      "differentiation": "string (how the user's idea differs)"
    }
  ],
  "market_size": {
    "tam": { "value_usd": 0, "methodology": "string (one-sentence estimation basis)" },
    "sam": { "value_usd": 0, "methodology": "string" },
    "som": { "value_usd": 0, "methodology": "string" }
  },
  "timing_analysis": {
    "verdict": "favorable" | "neutral" | "unfavorable",
    "supporting_points": ["string (2+ supporting data points or trend references)"]
  },
  "swot": {
    "strengths": ["string (2+ items)"],
    "weaknesses": ["string (2+ items)"],
    "opportunities": ["string (2+ items)"],
    "threats": ["string (2+ items)"]
  }
}
```

**Constraints:**
- `competitors` must contain 3+ items (or if white-space opportunity, provide 2+ adjacent market references with a `is_white_space: true` flag)
- `market_size` values are USD with order-of-magnitude precision
- `timing_analysis.supporting_points` must have 2+ items
- Each SWOT category must have 2+ items
- Response must complete within 45 seconds

---

### 4.3 `generate-canvas` — Business Model Canvas Generation

**Purpose:** Auto-generate a complete Business Model Canvas from the analysis data, providing a structured one-page business model visualization.

**Connects at:** Post-analysis — user requests "Generate Canvas" after viewing grade results (optionally after market analysis).

**Request Contract:**
```
POST /functions/v1/generate-canvas
Content-Type: application/json
```
```json
{
  "idea": "string (original idea text, 10-5000 chars)",
  "grade_response": {
    "overall_grade": "string",
    "overall_summary": "string",
    "sections": [{ "name": "string", "grade": "string", "analysis": "string" }],
    "strengths": ["string"],
    "risks": ["string"],
    "next_steps": ["string"]
  },
  "market_analysis": {
    "competitors": [...],
    "market_size": {...},
    "timing_analysis": {...},
    "swot": {...}
  } | null
}
```

**Response Contract:**
```json
{
  "key_partners": [{ "text": "string", "is_suggested": false, "source": "analysis" | "market" | "user" }],
  "key_activities": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "key_resources": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "value_propositions": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "customer_relationships": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "channels": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "customer_segments": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "cost_structure": [{ "text": "string", "is_suggested": false, "source": "string" }],
  "revenue_streams": [{ "text": "string", "is_suggested": false, "source": "string" }]
}
```

**Constraints:**
- All 9 BMC sections must be present
- Each section must contain 2–5 items
- Items derived from insufficient data are marked `is_suggested: true`
- `source` indicates data origin: `"analysis"` (from Grade_Response), `"market"` (from Market_Analysis), `"user"` (user-edited)

---

### 4.4 `generate-pitch-deck` — Investor Pitch Deck Generation

**Purpose:** Transform analysis data into a professional 10–12 slide investor pitch deck with financial projections.

**Connects at:** Post-analysis (ideally after market analysis) — user requests "Generate Pitch Deck" for investment-ready materials.

**Request Contract:**
```
POST /functions/v1/generate-pitch-deck
Content-Type: application/json
```
```json
{
  "idea": "string (original idea text, 10-5000 chars)",
  "grade_response": {
    "overall_grade": "string",
    "overall_summary": "string",
    "sections": [{ "name": "string", "grade": "string", "analysis": "string" }],
    "strengths": ["string"],
    "risks": ["string"],
    "next_steps": ["string"]
  },
  "market_analysis": {
    "competitors": [...],
    "market_size": {...},
    "timing_analysis": {...},
    "swot": {...}
  } | null,
  "user_edits": {
    "team_description": "string (optional, user-provided team info)",
    "ask_amount": "string (optional, funding ask)",
    "traction_notes": "string (optional, existing traction data)"
  } | null
}
```

**Response Contract:**
```json
{
  "slides": [
    {
      "title": "string (slide title)",
      "content": "string (slide body content, markdown-formatted)",
      "type": "title" | "problem" | "solution" | "market" | "business_model" | "competitive_advantage" | "traction" | "team" | "financials" | "ask",
      "notes": "string (optional speaker notes)"
    }
  ],
  "financial_projections": {
    "assumptions": {
      "monthly_growth_rate": 0.0,
      "starting_monthly_revenue": 0,
      "churn_rate": 0.0,
      "market_size_basis": "string"
    },
    "monthly_projections": [
      {
        "month": 1,
        "revenue": 0,
        "cumulative_revenue": 0,
        "customers": 0
      }
    ]
  },
  "metadata": {
    "has_market_data": true | false,
    "preliminary_estimates_used": true | false,
    "slide_count": 10
  }
}
```

**Constraints:**
- `slides` array must contain 10–12 items
- If `market_analysis` is null, market-related slides use preliminary estimates and `metadata.preliminary_estimates_used` is `true`
- `financial_projections.monthly_projections` covers 36 months (3 years)
- User-adjustable assumption ranges: growth_rate 1–50%, starting_revenue $0–$1M, churn_rate 0–20%

---

## 5. Integration Architecture Summary

```
User Action                    Agent_Hook               Connects After
─────────────────────────────────────────────────────────────────────────
Submit idea                 → analyze-idea            → (entry point)
Click "Refine This Idea"   → refine-idea             → analyze-idea
Click "Market Analysis"     → market-analysis         → analyze-idea
Click "Generate Canvas"     → generate-canvas         → analyze-idea (+ market-analysis optional)
Click "Generate Pitch Deck" → generate-pitch-deck     → analyze-idea (+ market-analysis optional)
```

### Data Flow Between Hooks

```
┌──────────────┐     Grade_Response      ┌──────────────┐
│ analyze-idea │ ──────────────────────→  │  refine-idea │
└──────────────┘                          └──────────────┘
       │
       │ Grade_Response
       ▼
┌─────────────────┐   MarketAnalysisResponse   ┌─────────────────┐
│ market-analysis │ ─────────────────────────→  │ generate-canvas  │
└─────────────────┘                             └─────────────────┘
       │                                               │
       │ MarketAnalysisResponse                        │ CanvasData (optional)
       ▼                                               ▼
┌──────────────────────┐                  ┌──────────────────────┐
│ generate-pitch-deck  │ ←────────────────│   (or direct from    │
└──────────────────────┘                  │    analyze-idea)     │
                                          └──────────────────────┘
```

Each Agent_Hook is independently deployable and testable. The only coupling is the shared Grade_Response contract output by `analyze-idea`, which serves as the common input for all downstream hooks.
