# System Design & Data Flow

This document describes the system architecture, data flows, interfaces, module classification, and error propagation for the Busilyze Idea Grader application.

---

## 1. Analysis Data Flow

The core analysis follows a synchronous request-response pattern from user input to rendered results:

1. **User enters idea text** in the `<Textarea>` component on the Index page (`/`)
2. **Index page validates input** — calls client-side validation ensuring the trimmed text is at least 10 characters; if too short, displays a toast notification and aborts
3. **Index page invokes Supabase Edge Function** — calls `supabase.functions.invoke("analyze-idea", { body: { idea: sanitizedText } })` where `sanitizedText` is the trimmed user input
4. **Supabase Client sends POST request** to the Edge Function at `/functions/v1/analyze-idea` with JSON payload:
   ```json
   { "idea": "<user's sanitized text>" }
   ```
5. **Edge Function validates and sanitizes input (server-side)** — checks length (10–5000 chars), detects prompt injection patterns via regex matching, strips HTML tags and control characters using `sanitizeInput()`
6. **Edge Function builds system prompt with grading rubric** — constructs the system message containing the role description ("seasoned business analyst and venture capital advisor"), the Grade_Response JSON schema, the A–F rating scale definitions, and the 6 evaluation dimensions (Market Opportunity, Feasibility, Competition, Revenue Potential, Scalability, Innovation)
7. **Edge Function calls OpenAI GPT-4o** with structured JSON output format — sends a `POST` to `https://api.openai.com/v1/chat/completions` with model `gpt-4o`, temperature `0.7`, max_tokens `2000`, and `response_format: { type: "json_object" }`
8. **LLM returns structured JSON** — the completion's `choices[0].message.content` contains a JSON string conforming to the Grade_Response schema
9. **Edge Function validates response against Grade_Response schema** — calls `validateGradeResponse()` to verify all required fields, types, and grade enumerations are present and correct
10. **Edge Function returns Grade_Response JSON to Supabase Client** — responds with HTTP 200 and `Content-Type: application/json`
11. **Supabase Client surfaces data to Index page** — the resolved `{ data, error }` object from `supabase.functions.invoke()` provides the parsed Grade_Response as `data`
12. **Index page renders AnalysisResults component with grade data** — sets `analysis` state, which triggers rendering of the `<AnalysisResults>` component displaying overall grade, dimension breakdown, strengths, risks, and next steps

---

## 2. PDF Generation Data Flow

The PDF export is entirely client-side, requiring no additional network requests:

1. **User clicks "Preview PDF" button** — triggers `setPreviewOpen(true)` which opens the `<PdfPreviewDialog>` component
2. **PdfPreviewDialog receives `analysis` (Grade_Response) and `idea` text as props** — the dialog component accepts `{ open, onOpenChange, analysis, idea }` props
3. **Calls `generateAnalysisPdf(analysis, idea)` from `generatePdf.ts`** — invoked inside a `useEffect` hook when `open` becomes `true`
4. **jsPDF constructs A4 document** with the following content sections:
   - Branding header: "BUSILYZE" text (amber color) with current date aligned right
   - "The Idea" section: renders the user's original idea text
   - Overall Rating: color-coded grade badge (rounded rectangle with white letter) and executive summary
   - Dimension Breakdown: each section with colored grade badge, dimension name, and analysis text
   - Strengths: bulleted list of all strength items
   - Risks: bulleted list of all risk items
   - Next Steps: bulleted list of all next step items
   - Page numbers: "Busilyze · Page X of Y" centered in footer on every page
5. **Returns `{ filename, blob, save }` object** — `filename` is `busilyze-analysis-{timestamp}.pdf`, `blob` is the raw PDF binary as a `Blob`, and `save()` calls `doc.save()` to trigger a direct download
6. **Blob is used for iframe preview OR `save()` triggers browser download** — `URL.createObjectURL(blob)` creates an object URL for the `<iframe>` preview; clicking "Download PDF" creates a temporary anchor element with `download` attribute to initiate the browser download

---

## 3. Grade_Response JSON Schema

The canonical response payload returned by the `analyze-idea` Edge Function:

```json
{
  "overall_grade": "A" | "B" | "C" | "D" | "F",
  "overall_summary": "string (2-3 sentence executive summary)",
  "sections": [
    {
      "name": "string (dimension name, e.g. Market Opportunity)",
      "grade": "A" | "B" | "C" | "D" | "F",
      "analysis": "string (2-4 sentence analysis for this dimension)"
    }
  ],
  "strengths": ["string (3-5 items)"],
  "risks": ["string (3-5 items)"],
  "next_steps": ["string (3-5 items)"]
}
```

### Field Type Definitions

| Field | Type | Constraints |
|-------|------|-------------|
| `overall_grade` | `string` | Enum: exactly one of `"A"`, `"B"`, `"C"`, `"D"`, `"F"` |
| `overall_summary` | `string` | Non-empty; typically 2–3 sentences |
| `sections` | `Array<object>` | Non-empty array; each element has `name`, `grade`, `analysis` |
| `sections[].name` | `string` | Non-empty dimension name |
| `sections[].grade` | `string` | Enum: exactly one of `"A"`, `"B"`, `"C"`, `"D"`, `"F"` |
| `sections[].analysis` | `string` | Non-empty analysis text |
| `strengths` | `Array<string>` | Array of non-empty strings (typically 3–5 items) |
| `risks` | `Array<string>` | Array of non-empty strings (typically 3–5 items) |
| `next_steps` | `Array<string>` | Array of non-empty strings (typically 3–5 items) |

### TypeScript Interface

```typescript
interface GradeResponse {
  overall_grade: "A" | "B" | "C" | "D" | "F";
  overall_summary: string;
  sections: Array<{
    name: string;
    grade: "A" | "B" | "C" | "D" | "F";
    analysis: string;
  }>;
  strengths: string[];
  risks: string[];
  next_steps: string[];
}
```

---

## 4. Environment Variables

| Variable | Scope | Purpose |
|----------|-------|---------|
| `VITE_SUPABASE_URL` | Frontend (client-side) | Full URL to the Supabase project instance (e.g., `https://<project-id>.supabase.co`). Used by the Supabase Client to establish the connection. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend (client-side) | Public anonymous (anon) key for the Supabase project. Safe to expose in the browser; grants access only through Row-Level Security policies. |
| `VITE_SUPABASE_PROJECT_ID` | Frontend (CLI tooling) | The unique project identifier (subdomain portion of the URL). Used by Supabase CLI commands for type generation and local development. |
| `OPENAI_API_KEY` | Edge Function only (server-side) | API key for the OpenAI LLM provider. Used exclusively within the `analyze-idea` Edge Function to authenticate requests to `https://api.openai.com/v1/chat/completions`. **Never exposed to the client.** |

### Security Notes

- All `VITE_`-prefixed variables are embedded into the client bundle at build time by Vite and are publicly visible in the browser.
- `OPENAI_API_KEY` is configured as a Supabase Edge Function secret (via `supabase secrets set`) and is only accessible within the Deno runtime of the Edge Function.
- No secret keys are stored in the frontend bundle or client-side code.

---

## 5. Module Classification

| Category | Module | File Path | Responsibility |
|----------|--------|-----------|---------------|
| **Page Components** | Index | `src/pages/Index.tsx` | Route-level orchestration for the main analyzer; manages idea input state, analysis submission, loading state, and result display |
| **Page Components** | BestPractices | `src/pages/BestPractices.tsx` | Route-level page presenting structured guidance on writing effective idea prompts |
| **Page Components** | NotFound | `src/pages/NotFound.tsx` | Route-level catch-all for unmatched URLs; displays 404 messaging |
| **Shared Components** | Layout | `src/components/Layout.tsx` | Reusable page wrapper providing consistent structure (TopNav, main content area, Footer) |
| **Shared Components** | TopNav | `src/components/TopNav.tsx` | Reusable navigation bar with route links and active state indication |
| **Shared Components** | Footer | `src/components/Footer.tsx` | Reusable footer with brand name and social media links |
| **Shared Components** | AnalysisResults | `src/components/AnalysisResults.tsx` | Reusable UI for rendering Grade_Response data (overall grade, dimensions, insights) |
| **Shared Components** | GradeBadge | `src/components/GradeBadge.tsx` | Reusable color-coded letter grade display badge |
| **Shared Components** | PdfPreviewDialog | `src/components/PdfPreviewDialog.tsx` | Reusable dialog for PDF preview via iframe and download trigger |
| **Shared Components** | Logo | `src/components/Logo.tsx` | Reusable brand logo rendering component |
| **Shared Components** | NavLink | `src/components/NavLink.tsx` | Reusable navigation link with active route styling |
| **Library Modules** | generatePdf.ts | `src/lib/generatePdf.ts` | Stateless PDF generation logic using jsPDF; transforms Grade_Response + idea text into an A4 PDF Blob |
| **Library Modules** | validationUtils.ts | `src/lib/validationUtils.ts` | Stateless input validation and sanitization (length checks, prompt injection detection, HTML stripping) |
| **Library Modules** | utils.ts | `src/lib/utils.ts` | General-purpose utility functions (e.g., `cn()` for Tailwind class merging) |
| **Library Modules** | supabase/client.ts | `src/integrations/supabase/client.ts` | Supabase Client instantiation from environment variables; single shared client instance |
| **Hooks** | use-toast.ts | `src/hooks/use-toast.ts` | Custom React hook for managing toast notification state and triggers |
| **Hooks** | use-mobile.tsx | `src/hooks/use-mobile.tsx` | Custom React hook for detecting mobile viewport breakpoints |
| **Edge Functions** | analyze-idea | `supabase/functions/analyze-idea/index.ts` | Server-side AI processing: validates input, builds LLM prompt, calls OpenAI GPT-4o, validates response schema, returns Grade_Response JSON |

---

## 6. Error Propagation Path

When the Analysis Engine encounters an error, the following propagation path is followed:

### Error Flow Diagram

```
Edge Function error occurs
    ↓
Edge Function returns error HTTP response (4xx/5xx)
    ↓
Supabase Client receives error object in { data, error } response
    ↓
Index page catches error in try/catch block
    ↓
Shows toast notification with user-facing message
    ↓
Re-enables input controls (sets loading = false)
```

### Detailed Error Propagation

#### Step 1: Edge Function Returns Error Response

The Edge Function returns an HTTP error with a JSON body:

```json
{ "error": "<user-facing error message>" }
```

| HTTP Status | Condition | Error Message |
|-------------|-----------|---------------|
| 400 | Input too short, too long, or contains prompt injection patterns | "Please provide a business idea with at least 10 characters." / "Business idea must not exceed 5000 characters." / "Input contains disallowed patterns..." |
| 429 | LLM provider rate limit exceeded | "Rate limit exceeded. Please try again in a moment." |
| 502 | LLM response is empty, unparseable as JSON, or fails Grade_Response schema validation | "We received an unexpected response. Please try again." |
| 503 | `OPENAI_API_KEY` not configured, or LLM provider returns 5xx | "Analysis service is not configured." / "Our analysis service is temporarily unavailable. Please try again shortly." |
| 504 | Client-side timeout (request exceeds 60 seconds) | Handled by AbortController on the client |

#### Step 2: Supabase Client Surfaces the Error

When `supabase.functions.invoke()` receives a non-2xx response, it populates the `error` field in the returned `{ data, error }` object. Additionally, if the response body contains an `error` field in the JSON data, the Index page checks `data?.error` as a secondary error signal.

#### Step 3: Index Page Catches Error

The `handleAnalyze` function wraps the invocation in a `try/catch` block:
- If `error` is truthy from the Supabase response, it `throw`s the error
- If `data.error` is truthy, it `throw`s a new `Error(data.error)`
- The `catch` block proceeds to Step 4

#### Step 4: Toast Notification Displayed

The caught error triggers a toast notification:
```typescript
toast({
  title: "Analysis failed",
  description: e.message || "Something went wrong. Please try again.",
  variant: "destructive",
});
```

The toast appears as a transient red/destructive notification containing the error message from the Edge Function.

#### Step 5: Input Controls Re-enabled

The `finally` block sets `setLoading(false)`, which:
- Removes the loading spinner from the submit button
- Re-enables the `<Textarea>` input (removes `disabled` attribute)
- Re-enables the submit button
- Allows the user to modify their input and retry
