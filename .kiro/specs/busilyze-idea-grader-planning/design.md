# Technical Design Document — Busilyze Idea Grader Platform

## Overview

This document defines the comprehensive technical design for the **Busilyze Idea Grader** platform — an AI-powered business idea analysis system that grades entrepreneurial concepts across multiple dimensions (market potential, feasibility, competition, etc.) and provides actionable insights.

The design encompasses two phases:
1. **Current MVP** (Requirements 1–11): A React/TypeScript SPA with Supabase Edge Functions for LLM-powered analysis, PDF export, architecture documentation, migration plan, and SEO/accessibility.
2. **Expanded Platform** (Requirements 12–22): Idea history and comparison, iterative refinement, advanced market analysis, business model canvas generation, team collaboration, shareable reports, developer API, gamification, freemium tiers, vertical industry models, and investor-ready deliverables.

**Key Design Decisions:**
- **Frontend**: React 18 + TypeScript + Vite for fast development iteration and sub-second HMR
- **Backend**: Supabase (Postgres + Edge Functions + Auth + Realtime + Storage) for rapid full-stack delivery with built-in RLS
- **AI Layer**: LLM provider (OpenAI GPT-4o / Anthropic Claude) via Supabase Edge Functions with structured output parsing
- **Payments**: Stripe for subscription management and checkout
- **Deployment**: CDN (Vercel or Cloudflare Pages) for frontend, Supabase Cloud for backend
- **State Management**: TanStack Query for server state + React Context for UI state

---

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        SPA[React SPA<br/>Vite + TypeScript]
        PWA[Chrome Extension]
        SLACK[Slack Bot]
    end

    subgraph "CDN / Edge"
        CDN[Vercel / Cloudflare Pages<br/>Static Assets]
    end

    subgraph "API Gateway"
        APIGW[Supabase API Gateway<br/>Auth + Rate Limiting]
    end

    subgraph "Backend Services (Supabase Edge Functions)"
        EF_ANALYZE[analyze-idea]
        EF_REFINE[refine-idea]
        EF_MARKET[market-analysis]
        EF_CANVAS[generate-canvas]
        EF_PITCH[generate-pitch-deck]
        EF_API[api-v1-analyze]
    end

    subgraph "AI Layer"
        LLM[LLM Provider<br/>OpenAI / Anthropic]
    end

    subgraph "Data Layer"
        PG[(PostgreSQL<br/>Supabase Managed)]
        STORAGE[Supabase Storage<br/>PDFs, Exports]
        REALTIME[Supabase Realtime<br/>Collaboration]
    end

    subgraph "External Services"
        STRIPE[Stripe<br/>Payments]
        EMAIL[Email Provider<br/>Resend/SendGrid]
    end

    SPA --> CDN
    CDN --> APIGW
    PWA --> APIGW
    SLACK --> APIGW
    APIGW --> EF_ANALYZE
    APIGW --> EF_REFINE
    APIGW --> EF_MARKET
    APIGW --> EF_CANVAS
    APIGW --> EF_PITCH
    APIGW --> EF_API
    EF_ANALYZE --> LLM
    EF_REFINE --> LLM
    EF_MARKET --> LLM
    EF_CANVAS --> LLM
    EF_PITCH --> LLM
    EF_ANALYZE --> PG
    EF_REFINE --> PG
    EF_MARKET --> PG
    EF_CANVAS --> PG
    EF_PITCH --> PG
    EF_API --> EF_ANALYZE
    APIGW --> REALTIME
    APIGW --> STRIPE
    APIGW --> EMAIL
```

### Component Hierarchy (Frontend)

```mermaid
graph TD
    App --> QueryClientProvider
    QueryClientProvider --> TooltipProvider
    TooltipProvider --> BrowserRouter
    BrowserRouter --> Routes

    Routes --> IndexPage["Index (/)"]
    Routes --> HistoryPage["History (/history)"]
    Routes --> ComparePage["Compare (/compare)"]
    Routes --> WorkspacePage["Workspace (/workspace/:id)"]
    Routes --> SettingsPage["Settings (/settings)"]
    Routes --> SharedReportPage["SharedReport (/idea/:slug)"]
    Routes --> ApiDocsPage["ApiDocs (/api/docs)"]
    Routes --> BestPracticesPage["BestPractices (/best-practices)"]
    Routes --> NotFoundPage["NotFound (*)"]

    IndexPage --> Layout
    Layout --> TopNav
    Layout --> Main["main content"]
    Layout --> Footer

    IndexPage --> IdeaInput
    IndexPage --> VerticalSelector
    IndexPage --> AnalysisResults
    IndexPage --> RefinementPanel
    AnalysisResults --> GradeBadge
    AnalysisResults --> DimensionCard
    IndexPage --> PdfPreviewDialog
    IndexPage --> CanvasView
    IndexPage --> PitchDeckPreview

    HistoryPage --> IdeaList
    HistoryPage --> ComparisonSelector

    WorkspacePage --> MemberList
    WorkspacePage --> CommentThread
    WorkspacePage --> VotingControls
```

### Data Flow — Core Analysis

```mermaid
sequenceDiagram
    participant User
    participant SPA as React SPA
    participant SC as Supabase Client
    participant EF as Edge Function<br/>(analyze-idea)
    participant LLM as LLM Provider
    participant DB as PostgreSQL

    User->>SPA: Enter idea text + select vertical
    SPA->>SPA: Validate input (≥10 chars, ≤5000 chars)
    SPA->>SC: supabase.functions.invoke("analyze-idea", {idea, vertical})
    SC->>EF: POST /functions/v1/analyze-idea
    EF->>EF: Validate & sanitize input
    EF->>EF: Build prompt with grading rubric
    EF->>LLM: Chat completion request
    LLM-->>EF: Structured JSON response
    EF->>EF: Parse & validate Grade_Response schema
    EF->>DB: INSERT INTO analyses (if authenticated)
    EF-->>SC: Grade_Response JSON
    SC-->>SPA: data object
    SPA->>SPA: Render AnalysisResults
    User->>SPA: Click "Download PDF"
    SPA->>SPA: generateAnalysisPdf(analysis, idea)
    SPA->>User: Browser download triggered
```

---

## Components and Interfaces

### Frontend Module Boundaries

| Category | Modules | Responsibility |
|----------|---------|---------------|
| **Page Components** | `Index`, `History`, `Compare`, `Workspace`, `Settings`, `SharedReport`, `ApiDocs`, `BestPractices`, `NotFound` | Route-level orchestration, state management, data fetching |
| **Shared Components** | `Layout`, `TopNav`, `Footer`, `AnalysisResults`, `GradeBadge`, `PdfPreviewDialog`, `Logo`, `NavLink`, `VerticalSelector`, `RefinementPanel`, `CanvasView`, `PitchDeckPreview`, `ComparisonGrid`, `CommentThread`, `VotingControls`, `MemberList`, `BadgeDisplay`, `StreakIndicator`, `TierGate` | Reusable UI rendering |
| **Library Modules** | `generatePdf.ts`, `generatePptx.ts`, `utils.ts`, `gradeUtils.ts`, `validationUtils.ts`, `apiClient.ts` | Stateless utility and generation logic |
| **Hooks** | `use-toast.ts`, `use-mobile.tsx`, `use-analysis.ts`, `use-history.ts`, `use-workspace.ts`, `use-subscription.ts`, `use-streak.ts` | Custom React hooks for data fetching and UI state |
| **Edge Functions** | `analyze-idea`, `refine-idea`, `market-analysis`, `generate-canvas`, `generate-pitch-deck`, `api-v1-analyze`, `api-v1-usage`, `stripe-webhook`, `create-checkout`, `manage-subscription` | Server-side AI processing, payment handling, external API communication |

### Key Interfaces

#### Grade_Response (Core Analysis Output)

```typescript
interface GradeResponse {
  overall_grade: "A" | "B" | "C" | "D" | "F";
  overall_summary: string;
  sections: DimensionSection[];
  strengths: string[];
  risks: string[];
  next_steps: string[];
  vertical_insights?: string[]; // Present when Vertical_Model is selected
}

interface DimensionSection {
  name: string;
  grade: "A" | "B" | "C" | "D" | "F";
  analysis: string;
  weight?: number; // Vertical-specific weighting
}
```

#### Refinement Response

```typescript
interface RefinementResponse {
  suggestions: RefinementSuggestion[];
  grade_deltas: GradeDelta;
}

interface RefinementSuggestion {
  dimension: string;
  weakness: string;
  recommendation: string;
  expected_impact: "low" | "medium" | "high";
}

interface GradeDelta {
  overall: { previous: string; current: string; delta: number };
  dimensions: Record<string, { previous: string; current: string; delta: number }>;
}
```

#### Market Analysis Response

```typescript
interface MarketAnalysisResponse {
  competitors: Competitor[];
  market_size: MarketSize;
  timing_analysis: TimingAnalysis;
  swot: SWOT;
}

interface Competitor {
  name: string;
  description: string;
  size_category: "startup" | "smb" | "enterprise";
  differentiation: string;
}

interface MarketSize {
  tam: { value_usd: number; methodology: string };
  sam: { value_usd: number; methodology: string };
  som: { value_usd: number; methodology: string };
}

interface TimingAnalysis {
  verdict: "favorable" | "neutral" | "unfavorable";
  supporting_points: string[];
}

interface SWOT {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}
```

#### Business Model Canvas

```typescript
interface BusinessModelCanvas {
  key_partners: CanvasItem[];
  key_activities: CanvasItem[];
  key_resources: CanvasItem[];
  value_propositions: CanvasItem[];
  customer_relationships: CanvasItem[];
  channels: CanvasItem[];
  customer_segments: CanvasItem[];
  cost_structure: CanvasItem[];
  revenue_streams: CanvasItem[];
}

interface CanvasItem {
  text: string;
  is_suggested: boolean; // true = AI-generated placeholder
  source: "analysis" | "market" | "user";
}
```

#### Developer API

```typescript
// POST /api/v1/analyze
interface ApiAnalyzeRequest {
  idea: string; // 10–5000 characters
  vertical?: string; // Optional vertical model
}

// Response: GradeResponse (same as above)

// GET /api/v1/usage
interface ApiUsageResponse {
  current_count: number;
  daily_limit: number;
  reset_at: string; // ISO 8601
}

// Error response (all endpoints)
interface ApiError {
  error: {
    code: string; // "INVALID_INPUT" | "UNAUTHORIZED" | "RATE_LIMITED" | "INTERNAL_ERROR"
    message: string;
  };
}
```

---

## Data Models

### Database Schema (PostgreSQL via Supabase)

```mermaid
erDiagram
    users ||--o{ analyses : "submits"
    users ||--o{ api_keys : "owns"
    users ||--o{ subscriptions : "has"
    users ||--o{ badges : "earns"
    users ||--o{ streaks : "maintains"
    users ||--o{ workspace_members : "belongs to"
    users ||--o{ referrals : "creates"

    analyses ||--o{ refinement_iterations : "refines"
    analyses ||--o{ market_analyses : "extends"
    analyses ||--o{ canvases : "generates"
    analyses ||--o{ comments : "receives"
    analyses ||--o{ votes : "receives"
    analyses ||--o| shared_reports : "publishes"

    workspaces ||--o{ workspace_members : "contains"
    workspaces ||--o{ analyses : "holds"

    users {
        uuid id PK
        text email
        text display_name
        text avatar_url
        text tier "free|pro|enterprise"
        int monthly_analysis_count
        timestamp tier_expires_at
        jsonb notification_preferences
        timestamp created_at
        timestamp updated_at
    }

    analyses {
        uuid id PK
        uuid user_id FK
        uuid workspace_id FK "nullable"
        text idea_text
        text vertical_model "nullable"
        jsonb grade_response
        text overall_grade
        timestamp analyzed_at
        boolean is_deleted
    }

    refinement_iterations {
        uuid id PK
        uuid analysis_id FK
        int iteration_number
        text idea_text_diff
        jsonb grade_response
        jsonb suggestions_given
        jsonb grade_deltas
        timestamp created_at
    }

    market_analyses {
        uuid id PK
        uuid analysis_id FK
        jsonb competitors
        jsonb market_size
        jsonb timing_analysis
        jsonb swot
        timestamp created_at
    }

    canvases {
        uuid id PK
        uuid analysis_id FK
        jsonb canvas_data
        timestamp created_at
        timestamp updated_at
    }

    workspaces {
        uuid id PK
        uuid owner_id FK
        text name
        timestamp last_activity_at
        boolean is_archived
        timestamp created_at
    }

    workspace_members {
        uuid id PK
        uuid workspace_id FK
        uuid user_id FK
        text role "editor|viewer"
        timestamp joined_at
    }

    comments {
        uuid id PK
        uuid analysis_id FK
        uuid author_id FK
        text body
        text dimension_reference "nullable"
        timestamp created_at
    }

    votes {
        uuid id PK
        uuid analysis_id FK
        uuid user_id FK
        int value "1 or -1"
        timestamp created_at
    }

    shared_reports {
        uuid id PK
        uuid analysis_id FK
        text slug UK
        boolean is_active
        timestamp created_at
        timestamp revoked_at "nullable"
    }

    api_keys {
        uuid id PK
        uuid user_id FK
        text key_hash
        text key_prefix "first 8 chars for display"
        text tier "free|pro|enterprise"
        int daily_usage_count
        timestamp daily_reset_at
        boolean is_active
        timestamp created_at
    }

    subscriptions {
        uuid id PK
        uuid user_id FK
        text stripe_subscription_id
        text stripe_customer_id
        text plan "pro_monthly|pro_yearly|enterprise"
        text status "active|past_due|canceled|trialing"
        timestamp current_period_start
        timestamp current_period_end
        timestamp created_at
    }

    badges {
        uuid id PK
        uuid user_id FK
        text badge_type
        text badge_name
        timestamp earned_at
    }

    streaks {
        uuid id PK
        uuid user_id FK
        int current_streak
        int longest_streak
        date last_activity_date
        timestamp updated_at
    }

    referrals {
        uuid id PK
        uuid referrer_id FK
        uuid referred_user_id FK "nullable until signup"
        text referral_code UK
        int credits_awarded
        timestamp created_at
        timestamp redeemed_at "nullable"
    }

    vertical_models {
        uuid id PK
        text slug UK
        text name
        text description
        jsonb dimensions "array of {name, weight, description}"
        jsonb benchmarks
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
```

### Row-Level Security Policies

| Table | Policy | Rule |
|-------|--------|------|
| `analyses` | Users see own analyses | `auth.uid() = user_id` |
| `analyses` | Workspace members see workspace analyses | `workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid())` |
| `workspaces` | Owner full access | `owner_id = auth.uid()` |
| `workspace_members` | Members see own workspace | `user_id = auth.uid()` |
| `comments` | Workspace members can read | `analysis_id IN (accessible analyses)` |
| `comments` | Author can insert | `author_id = auth.uid()` |
| `shared_reports` | Public read when active | `is_active = true` (no auth required) |
| `api_keys` | Owner only | `user_id = auth.uid()` |
| `subscriptions` | Owner only | `user_id = auth.uid()` |
| `badges`, `streaks` | Owner only | `user_id = auth.uid()` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Grade Response Schema Validity

*For any* valid idea text input (between 10 and 5000 characters, non-empty after sanitization), the Analysis Engine SHALL return a Grade_Response where `overall_grade` is one of "A", "B", "C", "D", "F", `sections` is a non-empty array where each element has a non-empty `name`, a valid grade, and a non-empty `analysis` string, and `strengths`, `risks`, and `next_steps` are each arrays of strings.

**Validates: Requirements 2.3, 7.3**

### Property 2: Input Validation Rejection

*For any* string that is fewer than 10 characters or greater than 5000 characters or composed entirely of whitespace, the system SHALL reject the input without invoking the Analysis Engine, and the analysis state SHALL remain unchanged from before the submission attempt.

**Validates: Requirements 2.1, 2.2, 4.2**

### Property 3: Prompt Injection Sanitization

*For any* input string containing embedded system-prompt override patterns (e.g., "ignore previous instructions", "you are now") or HTML tags or control characters, the Analysis Engine SHALL strip those patterns before forwarding to the LLM, such that the sanitized text forwarded to the LLM contains none of the original dangerous patterns.

**Validates: Requirements 4.2, 4.3**

### Property 4: Rate Limit Enforcement

*For any* IP address that has sent N requests within a 60-second window where N > 10, the (N+1)th request SHALL receive an HTTP 429 response with a `Retry-After` header whose value is a positive integer representing seconds remaining in the window.

**Validates: Requirements 4.4, 4.7**

### Property 5: PDF Generation Completeness

*For any* valid Grade_Response and idea text, the generated PDF SHALL contain the idea text, the overall grade letter, all dimension section names and their grades, all items from the strengths array, all items from the risks array, and all items from the next_steps array.

**Validates: Requirements 2.11, 3.4**

### Property 6: Idea History Persistence Round-Trip

*For any* authenticated user and any valid Grade_Response, persisting the analysis to Idea_History and then retrieving it SHALL return a record whose `grade_response` field is deeply equal to the original Grade_Response, whose `idea_text` matches the original idea text, and whose `analyzed_at` timestamp falls within 2 seconds of the persistence call.

**Validates: Requirements 12.1, 12.3**

### Property 7: Comparison View Constraint

*For any* selection of K ideas from Idea_History where 2 <= K <= 4, the comparison view SHALL display exactly K columns, each containing the correct overall grade and all dimension grades matching the stored Grade_Response for that idea.

**Validates: Requirements 12.4**

### Property 8: Refinement Suggestion Validity

*For any* Grade_Response fed into the Refinement_Loop, all returned suggestions SHALL reference a dimension that exists in the original Grade_Response sections array, and the total number of suggestions SHALL be between 3 and 7 inclusive.

**Validates: Requirements 13.1, 13.2**

### Property 9: Grade Delta Calculation Correctness

*For any* two consecutive refinement iterations of the same idea, the displayed grade delta for each dimension SHALL equal the numeric difference between the current iteration's grade value and the previous iteration's grade value (where A=4, B=3, C=2, D=1, F=0).

**Validates: Requirements 13.3**

### Property 10: Market Analysis SWOT Completeness

*For any* Market_Analysis_Module invocation that returns successfully, the SWOT section SHALL contain at least 2 items in each of the 4 categories (strengths, weaknesses, opportunities, threats), and the competitors array SHALL contain at least 3 items (or, if a white-space opportunity is indicated, at least 2 adjacent market references).

**Validates: Requirements 14.1, 14.4, 14.5**

### Property 11: Business Model Canvas Section Coverage

*For any* canvas generation request for a graded idea, the returned Business_Model_Canvas SHALL contain all 9 sections, and each section SHALL contain between 2 and 5 items inclusive.

**Validates: Requirements 15.1, 15.2**

### Property 12: API Rate Limit Tier Enforcement

*For any* API key with a defined tier (Free=10/day, Pro=100/day, Enterprise=1000/day), once the daily usage count equals the tier's limit, the next request SHALL receive HTTP 429 with a `Retry-After` header, and the `/api/v1/usage` endpoint SHALL report `current_count` equal to the limit.

**Validates: Requirements 18.2, 18.3**

### Property 13: Tier Feature Gating

*For any* user on the Free tier who has used 3 analyses in the current calendar month, attempting a 4th analysis SHALL be rejected with a usage limit notification, and the analysis count SHALL not increment.

**Validates: Requirements 20.1, 20.2**

### Property 14: Streak Calculation Correctness

*For any* user with a streak of N days, completing an analysis on day N+1 (UTC) SHALL increment the streak to N+1, and missing day N+1 entirely (no analysis before midnight UTC) SHALL reset the streak to 0.

**Validates: Requirements 19.1**

### Property 15: Shared Report Revocation

*For any* shared report with an active public URL, after the owner revokes sharing, the public URL SHALL return HTTP 404 and the `shared_reports.is_active` field SHALL be `false`.

**Validates: Requirements 17.5**

### Property 16: Vertical Model Dimension Application

*For any* analysis request that specifies a Vertical_Model, the returned Grade_Response sections SHALL contain dimensions matching the selected vertical's configured dimension definitions, and SHALL include a non-empty `vertical_insights` array with 2 to 4 items.

**Validates: Requirements 21.2, 21.5**

### Property 17: Financial Projection Recalculation Idempotence

*For any* set of financial projection assumptions (growth_rate, starting_revenue, churn_rate), computing the 3-year projection once and computing it a second time with the same inputs SHALL produce identical monthly revenue values.

**Validates: Requirements 22.3, 22.4**

### Property 18: Developer API Error Schema Consistency

*For any* error condition (400, 401, 429, 500) returned by the Developer API, the response body SHALL conform to the schema `{ "error": { "code": string, "message": string } }` where both `code` and `message` are non-empty strings.

**Validates: Requirements 18.6**

---

## Error Handling

### Error Propagation Architecture

```mermaid
flowchart LR
    subgraph "Edge Function"
        VAL[Input Validation] -->|invalid| ERR_400[400 Invalid Input]
        RL[Rate Limiter] -->|exceeded| ERR_429[429 Rate Limited]
        LLM_CALL[LLM Call] -->|timeout| ERR_504[504 Gateway Timeout]
        LLM_CALL -->|unavailable| ERR_503[503 Service Unavailable]
        LLM_CALL -->|malformed response| ERR_502[502 Bad Gateway]
    end

    subgraph "Supabase Client"
        ERR_400 --> CLIENT_ERR[error object]
        ERR_429 --> CLIENT_ERR
        ERR_504 --> CLIENT_ERR
        ERR_503 --> CLIENT_ERR
        ERR_502 --> CLIENT_ERR
    end

    subgraph "React SPA"
        CLIENT_ERR --> TOAST[Toast Notification]
        TOAST --> RE_ENABLE[Re-enable inputs]
    end
```

### Error Response Catalog

| Error Code | HTTP Status | Condition | User-Facing Message | Retryable |
|-----------|-------------|-----------|---------------------|-----------|
| `INVALID_INPUT` | 400 | Input too short/long, failed sanitization | "Your idea description doesn't meet the requirements. Please check length and content." | No |
| `RATE_LIMITED` | 429 | IP or API key rate limit exceeded | "You've made too many requests. Please try again in {retry_after} seconds." | Yes (after delay) |
| `LLM_TIMEOUT` | 504 | LLM provider did not respond within 30s | "Analysis is taking longer than expected. Please try again." | Yes |
| `LLM_UNAVAILABLE` | 503 | LLM provider returned 5xx or connection refused | "Our analysis service is temporarily unavailable. Please try again shortly." | Yes |
| `MALFORMED_RESPONSE` | 502 | LLM returned response that doesn't match Grade_Response schema | "We received an unexpected response. Please try again." | Yes |
| `UNAUTHORIZED` | 401 | Missing or invalid API key / auth token | "Authentication required. Please sign in or provide a valid API key." | No |
| `QUOTA_EXCEEDED` | 403 | Monthly analysis limit reached (Free tier) | "You've used all 3 free analyses this month. Upgrade to Pro for unlimited." | No |
| `PAYMENT_REQUIRED` | 402 | Feature requires Pro/Enterprise tier | "This feature requires a Pro subscription." | No |
| `QUEUE_FULL` | 503 | Request queue at max capacity (500) | "Service is at capacity. Please try again in {retry_after} seconds." | Yes (after delay) |

### Client-Side Error Handling Strategy

1. **Optimistic validation**: Validate input constraints client-side before sending requests
2. **Timeout handling**: Abort requests after 60 seconds with `AbortController`
3. **Retry logic**: Auto-retry on 503/504 up to 2 times with exponential backoff (2s, 4s)
4. **Error boundaries**: React Error Boundary wrapping route-level components to prevent full-page crashes
5. **Offline detection**: Show offline banner and queue actions for when connectivity returns

---

## Testing Strategy

### Testing Approach

The Busilyze Idea Grader platform combines multiple testing strategies appropriate to its different layers:

#### 1. Property-Based Tests (via `fast-check`)

Property-based testing is appropriate for the pure logic layers of this application:
- **Input validation logic**: Testing sanitization, length checks, pattern detection across random inputs
- **Grade calculation logic**: Verifying grade delta computations, streak calculations
- **Data transformation logic**: Grade_Response parsing, financial projection calculations, PDF content generation verification
- **API response schema validation**: Ensuring all responses conform to their defined schemas

**Configuration:**
- Library: `fast-check` (TypeScript property-based testing library)
- Minimum iterations: 100 per property test
- Tag format: `Feature: busilyze-idea-grader-planning, Property {N}: {property_text}`

#### 2. Unit Tests (via `vitest`)

Example-based unit tests cover:
- Specific UI component rendering (correct grades display with correct colors)
- Edge cases in date/time handling (streak midnight boundary, timezone conversions)
- Specific error scenarios and their resulting user notifications
- Canvas section layout logic
- PDF page-break calculations

#### 3. Integration Tests (via `vitest` + MSW for API mocking)

- Edge Function request/response contracts
- Supabase RLS policy enforcement
- Stripe webhook processing
- Authentication flow (sign up, sign in, token refresh)

#### 4. E2E Tests (via `Playwright`)

- Full analysis flow from input to results display
- PDF download verification
- Navigation and route transitions
- Authentication flows
- Tier upgrade and feature gating

#### 5. Accessibility Tests

- `axe-core` integration in component tests
- Lighthouse CI in deployment pipeline (score >= 95)
- Manual keyboard navigation verification

### Test Organization

```
src/test/
  properties/           # Property-based tests
    validation.prop.ts  # Properties 2, 3
    grading.prop.ts     # Properties 1, 9
    pdf.prop.ts         # Property 5
    history.prop.ts     # Properties 6, 7
    refinement.prop.ts  # Property 8
    market.prop.ts      # Property 10
    canvas.prop.ts      # Property 11
    api.prop.ts         # Properties 4, 12, 18
    tiers.prop.ts       # Property 13
    streaks.prop.ts     # Property 14
    sharing.prop.ts     # Property 15
    verticals.prop.ts   # Property 16
    projections.prop.ts # Property 17
  unit/                 # Unit tests
  integration/          # Integration tests
  e2e/                  # Playwright E2E tests
```

### Non-Functional Testing

| Aspect | Tool | Target |
|--------|------|--------|
| Performance | Lighthouse CI | Score >= 90, FCP < 1.5s |
| Bundle Size | `vite-bundle-analyzer` | < 500KB gzipped initial |
| Load Testing | k6 | 100 concurrent, p95 < 30s |
| Security | `helmet` CSP audit + OWASP ZAP | No critical/high findings |
| Accessibility | `axe-core` + Lighthouse | Score >= 95 |
