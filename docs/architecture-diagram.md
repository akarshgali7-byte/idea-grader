# Architecture Diagram — Busilyze Idea Grader

This document provides a comprehensive tree-structured view of all pages, modules, components, and agent hooks in the Busilyze Idea Grader application.

**Notation:**
- `→` = renders (parent renders child)
- `←` = imports-from (child imports/consumes from a library module)
- Indentation = nesting depth (one level per indent)

---

## 1. Routes

| URL Pattern | Page Component | Description |
|---|---|---|
| `/` | `Index` (Analyzer_Page) | Business idea input, analysis results display, PDF export |
| `/best-practices` | `BestPractices` (Best_Practices_Page) | Guidance on writing effective idea prompts |
| `*` | `NotFound` | Catch-all 404 page (standalone, no Layout wrapper) |

---

## 2. Component Hierarchy (Rendering Relationships)

```
App
├→ QueryClientProvider
│  └→ TooltipProvider
│     ├→ Toaster
│     ├→ Sonner
│     └→ BrowserRouter
│        └→ Routes
│           ├→ Index (route: "/")
│           │  └→ Layout
│           │     ├→ TopNav
│           │     │  ├→ NavLink (logo link, wraps Logo)
│           │     │  │  └→ Logo
│           │     │  └→ nav
│           │     │     ├→ NavLink (to="/", label: "Analyze")
│           │     │     └→ NavLink (to="/best-practices", label: "Best Practices")
│           │     ├→ main
│           │     │  ├→ Textarea (idea input)
│           │     │  ├→ Button (submit: "Analyze My Idea")
│           │     │  ├→ AnalysisResults
│           │     │  │  ├→ GradeBadge (overall grade, size="lg")
│           │     │  │  ├→ GradeBadge (per-dimension grade, size="sm") [×N sections]
│           │     │  │  └→ Card [strengths, risks, next_steps]
│           │     │  ├→ Button (PDF preview)
│           │     │  ├→ Button (reset)
│           │     │  └→ PdfPreviewDialog
│           │     │     └→ Dialog → DialogContent
│           │     │        ├→ iframe (PDF preview)
│           │     │        └→ Button (download)
│           │     └→ Footer
│           │        └→ SocialLink [×3: Instagram, LinkedIn, Gmail]
│           │
│           ├→ BestPractices (route: "/best-practices")
│           │  └→ Layout
│           │     ├→ TopNav (same as above)
│           │     ├→ main
│           │     │  └→ article (structured guidance content)
│           │     └→ Footer (same as above)
│           │
│           └→ NotFound (route: "*")
│              └→ (standalone — no Layout wrapper)
```

---

## 3. Agent_Hook Integration Points

### 3.1 `analyze-idea` Supabase Edge Function

| Attribute | Value |
|---|---|
| **Calling component** | `Index` (Analyzer_Page) |
| **Function name** | `supabase.functions.invoke("analyze-idea", { body: { idea } })` |
| **External service** | LLM provider via `https://ai.gateway.lovable.dev/v1/chat/completions` |
| **Model** | `google/gemini-3-flash-preview` |
| **Location** | `supabase/functions/analyze-idea/index.ts` |

**Request contract:**
```json
{ "idea": "<string, 10–5000 characters>" }
```

**Response contract (Grade_Response):**
```json
{
  "overall_grade": "A" | "B" | "C" | "D" | "F",
  "overall_summary": "<string>",
  "sections": [
    { "name": "<string>", "grade": "A"|"B"|"C"|"D"|"F", "analysis": "<string>" }
  ],
  "strengths": ["<string>"],
  "risks": ["<string>"],
  "next_steps": ["<string>"]
}
```

### 3.2 LLM Provider Endpoint

| Attribute | Value |
|---|---|
| **Calling component** | `analyze-idea` Edge Function (server-side) |
| **Function name** | `fetch("https://ai.gateway.lovable.dev/v1/chat/completions", ...)` |
| **External service** | AI Gateway (Lovable) → Google Gemini 3 Flash Preview |
| **Authentication** | Bearer token via `LOVABLE_API_KEY` environment variable |
| **System prompt role** | Seasoned business analyst and venture capital advisor |
| **Output format** | Tool-call forced response using `rate_business_idea` function schema |
| **Grading rubric** | A (exceptional), B (strong), C (average), D (below average), F (poor) |
| **Dimensions** | Market Opportunity, Feasibility, Competition, Revenue Potential, Scalability, Innovation |

---

## 4. Library Modules

### 4.1 `src/lib/generatePdf.ts` (PDF_Generator)

| Attribute | Value |
|---|---|
| **File** | `src/lib/generatePdf.ts` |
| **Export** | `generateAnalysisPdf(analysis, idea)` |
| **Returns** | `{ filename: string, blob: Blob, save: () => void }` |
| **Consumed by** | `PdfPreviewDialog` ← `generatePdf.ts` |
| **Dependencies** | `jspdf` |

### 4.2 `src/integrations/supabase/client.ts` (Supabase_Client)

| Attribute | Value |
|---|---|
| **File** | `src/integrations/supabase/client.ts` |
| **Export** | `supabase` (SupabaseClient instance) |
| **Consumed by** | `Index` (Analyzer_Page) ← `supabase/client.ts` |
| **Dependencies** | `@supabase/supabase-js` |
| **Env vars** | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |

### 4.3 `src/lib/utils.ts` (Utility Module)

| Attribute | Value |
|---|---|
| **File** | `src/lib/utils.ts` |
| **Export** | `cn(...inputs: ClassValue[])` |
| **Consumed by** | `NavLink`, `GradeBadge`, `Footer`, and all shadcn/ui components ← `utils.ts` |
| **Dependencies** | `clsx`, `tailwind-merge` |

### 4.4 `src/hooks/use-toast.ts` (Toast Hook)

| Attribute | Value |
|---|---|
| **File** | `src/hooks/use-toast.ts` |
| **Export** | `useToast()`, `toast()` |
| **Consumed by** | `Index` (Analyzer_Page) ← `use-toast.ts` |
| **Purpose** | Toast notifications for error feedback (analysis failure, input too short) |

### 4.5 `src/hooks/use-mobile.tsx` (Mobile Detection Hook)

| Attribute | Value |
|---|---|
| **File** | `src/hooks/use-mobile.tsx` |
| **Export** | `useIsMobile()` |
| **Consumed by** | UI components requiring responsive behavior (Layout/TopNav) ← `use-mobile.tsx` |
| **Purpose** | Detects viewport width < 768px for responsive layout adjustments |

---

## 5. Dependency Map (Consolidated)

```
Index (Analyzer_Page)
├← src/integrations/supabase/client.ts   (Supabase_Client — API calls)
├← src/hooks/use-toast.ts                (error notifications)
├→ Layout
│  ├← (none — pure wrapper)
│  ├→ TopNav
│  │  ├← src/lib/utils.ts               (cn utility — via NavLink)
│  │  ├→ Logo
│  │  └→ NavLink
│  │     ├← src/lib/utils.ts            (cn utility)
│  │     └← react-router-dom            (NavLink routing)
│  └→ Footer
│     └← src/lib/utils.ts               (cn utility)
├→ AnalysisResults
│  ├← src/lib/utils.ts                  (cn utility — via GradeBadge)
│  └→ GradeBadge
│     └← src/lib/utils.ts              (cn utility)
└→ PdfPreviewDialog
   └← src/lib/generatePdf.ts            (PDF_Generator — PDF generation)

BestPractices (Best_Practices_Page)
├→ Layout (same hierarchy as above)
└← (no additional library imports)

NotFound
└← react-router-dom                      (useLocation for path logging)
```

---

## 6. Module Classification

| Category | Modules |
|---|---|
| **Page Components** (route-level orchestration & state) | `Index`, `BestPractices`, `NotFound` |
| **Shared Components** (reusable UI rendering) | `Layout`, `TopNav`, `Footer`, `AnalysisResults`, `GradeBadge`, `PdfPreviewDialog`, `Logo`, `NavLink` |
| **Library Modules** (stateless utility & generation logic) | `src/lib/generatePdf.ts`, `src/lib/utils.ts`, `src/integrations/supabase/client.ts` |
| **Hooks** (React state & side-effect logic) | `src/hooks/use-toast.ts`, `src/hooks/use-mobile.tsx` |
| **Edge Functions** (server-side AI processing & external API) | `supabase/functions/analyze-idea/index.ts` |
