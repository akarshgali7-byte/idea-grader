# Implementation Plan: Busilyze Idea Grader Platform

## Overview

This implementation plan transforms the Busilyze Idea Grader from its current MVP into a full-spectrum business idea intelligence platform. The work is organized into 6 phases with 16 epics, progressing from foundation and migration through advanced analysis, collaboration, API/gamification, and monetization. Each task references specific requirements and builds incrementally on previous work.

**Technology Stack:** React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui + Supabase (Postgres, Edge Functions, Auth, Realtime, Storage) + Stripe + fast-check

## Tasks

### Phase 1 — Foundation & Migration (Requirements 1–11)

- [x] 1. Lovable.ai Migration & Infrastructure Setup
  - [x] 1.1 Remove lovable-tagger dependency and clean Vite config
    - Remove `lovable-tagger` from `package.json` devDependencies
    - Remove any Vite plugin references to lovable-tagger in `vite.config.ts`
    - Verify `npm run build` completes without errors
    - Update environment variable references to point to self-managed Supabase project
    - Create `.env.example` documenting all required env vars (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID)
    - _Requirements: 10.1, 10.3_
    - _Effort: S_

  - [x] 1.2 Migrate Supabase Edge Function and type generation
    - Create `supabase/functions/analyze-idea/index.ts` Edge Function based on known input/output contract
    - Implement input validation: reject < 10 chars, > 5000 chars, embedded prompt overrides, strip HTML/control chars
    - Implement LLM call with structured Grade_Response output parsing
    - Add `supabase gen types` script to package.json for manual type regeneration
    - Classify auto-generated files (client.ts → regenerate via CLI, types.ts → regenerate via CLI)
    - _Requirements: 10.2, 10.4, 10.5, 10.6_
    - _Effort: M_

  - [x] 1.3 Configure CDN deployment and HTTPS/CSP headers
    - Set up Vercel or Cloudflare Pages deployment config
    - Configure Content-Security-Policy headers (script-src self + trusted CDNs, no inline scripts unless nonced, frame-ancestors none)
    - Ensure HTTPS enforcement and static asset edge serving
    - _Requirements: 4.5, 5.2_
    - _Effort: M_

  - [x] 1.4 Post-migration verification checklist implementation
    - Create automated verification script: production build succeeds, Edge Function returns valid Grade_Response, env vars resolve correctly
    - Flag placeholder social media links (Instagram, LinkedIn, Gmail) as requiring real URLs
    - _Requirements: 10.7, 10.8_
    - _Effort: S_


- [x] 2. Core Analysis Engine Hardening
  - [x] 2.1 Implement input validation and sanitization module
    - Create `src/lib/validationUtils.ts` with functions: `validateIdeaLength(text)`, `detectPromptInjection(text)`, `sanitizeInput(text)`
    - Enforce min 10 chars, max 5000 chars, strip HTML tags and control characters
    - Detect and reject embedded system-prompt override patterns
    - Integrate validation in both client-side (pre-submit) and Edge Function (server-side)
    - _Requirements: 2.1, 2.2, 4.2, 4.3_
    - _Effort: M_

  - [x]* 2.2 Write property tests for input validation (Property 2 & 3)
    - **Property 2: Input Validation Rejection** — For any string < 10 chars, > 5000 chars, or whitespace-only, system rejects without invoking Analysis Engine
    - **Property 3: Prompt Injection Sanitization** — For any input containing override patterns/HTML/control chars, sanitized output contains none of those patterns
    - **Validates: Requirements 2.1, 2.2, 4.2, 4.3**
    - _Effort: M_

  - [x] 2.3 Implement rate limiting in Edge Function
    - Add IP-based rate limiting: max 10 requests per IP per 60-second window
    - Return HTTP 429 with `Retry-After` header (seconds remaining in window) when exceeded
    - Implement rate limit state via Supabase KV or in-memory store per Edge Function instance
    - _Requirements: 4.4, 4.7_
    - _Effort: M_

  - [x]* 2.4 Write property test for rate limiting (Property 4)
    - **Property 4: Rate Limit Enforcement** — For any IP with N > 10 requests in 60s, the (N+1)th request receives HTTP 429 with positive Retry-After
    - **Validates: Requirements 4.4, 4.7**
    - _Effort: S_

  - [x] 2.5 Implement Grade_Response schema validation and error handling
    - Create `src/lib/gradeUtils.ts` for Grade_Response parsing and validation
    - Implement error propagation: 400 Invalid Input, 429 Rate Limited, 504 Timeout, 503 Unavailable, 502 Malformed
    - Add client-side AbortController with 60-second timeout
    - Implement retry logic (auto-retry on 503/504, up to 2 times with exponential backoff)
    - _Requirements: 2.3, 2.4, 2.5, 7.1, 7.6_
    - _Effort: M_

  - [x]* 2.6 Write property test for Grade Response schema validity (Property 1)
    - **Property 1: Grade Response Schema Validity** — For any valid input, the returned Grade_Response has valid overall_grade, non-empty sections array with valid structure, and string arrays for strengths/risks/next_steps
    - **Validates: Requirements 2.3, 7.3**
    - _Effort: S_

  - [x] 2.7 Implement session-only data persistence policy
    - Ensure idea text and analysis results are stored only in React state (not localStorage) for unauthenticated users
    - Clear all client-side state on navigation away or tab close
    - _Requirements: 4.6_
    - _Effort: S_


- [x] 3. PDF Export Enhancement
  - [x] 3.1 Enhance PDF Generator with full content and branding
    - Update `src/lib/generatePdf.ts` to produce A4-format PDF with: idea text, color-coded grade badge (green A, yellow-green B, yellow C, orange D, red F), dimension breakdown with individual grades, strengths list, risks list, next steps list
    - Add Busilyze branding in header and page numbers in footer
    - Ensure PDF generation completes within 2 seconds for max-content responses
    - _Requirements: 2.11, 3.4_
    - _Effort: M_

  - [ ]* 3.2 Write property test for PDF generation completeness (Property 5)
    - **Property 5: PDF Generation Completeness** — For any valid Grade_Response and idea text, generated PDF contains idea text, overall grade, all dimension names/grades, all strengths, risks, and next_steps items
    - **Validates: Requirements 2.11, 3.4**
    - _Effort: S_

- [~] 4. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. SEO & Accessibility Compliance
  - [x] 5.1 Implement per-page meta tags and Open Graph data
    - Add unique `<title>` (30–60 chars) and `<meta description>` (70–160 chars) per route via react-helmet-async
    - Add Open Graph tags (og:title, og:description, og:url) matching page title and canonical path
    - Verify no two pages share identical title or description
    - _Requirements: 6.1, 6.4_
    - _Effort: S_

  - [x] 5.2 Update sitemap.xml and robots.txt
    - Update `public/sitemap.xml` listing all public routes with appropriate `<changefreq>` and `<priority>` values
    - Verify `public/robots.txt` allows crawling of all public pages
    - _Requirements: 6.2, 6.3, 6.9_
    - _Effort: S_

  - [~] 5.3 Implement keyboard navigation and accessibility compliance
    - Ensure all interactive elements reachable via Tab in logical order, activatable via Enter/Space
    - Add visible focus indicators (min 2px outline) on all focusable elements
    - Use semantic HTML (header, nav, main, footer, article, section)
    - Add ARIA labels on elements lacking visible text labels
    - Ensure color contrast ratios: 4.5:1 normal text, 3:1 large text (WCAG 2.1)
    - _Requirements: 6.5, 6.6, 6.7, 6.8_
    - _Effort: M_

  - [ ]* 5.4 Write accessibility and performance audit tests
    - Add axe-core integration tests for each routable page
    - Verify Lighthouse Performance >= 90 and Accessibility >= 95
    - Verify JS bundle < 500KB gzipped, FCP < 1.5s on 4G
    - _Requirements: 3.1, 3.2, 3.5, 6.5_
    - _Effort: M_


- [x] 6. Architecture Documentation & Planning Artifacts
  - [x] 6.1 Create architecture diagram documentation
    - Document all routes with page component names and URL patterns
    - Document parent-child component rendering relationships (indented tree notation with dependency arrows)
    - Document Agent_Hook integration points (analyze-idea Edge Function, LLM provider endpoint) with calling component, function name, and external service
    - Document all library modules with file names and consuming components
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
    - _Effort: M_

  - [x] 6.2 Document system design and data flow
    - Document analysis data flow: user input → Supabase_Client → Edge Function (request payload `{ idea: string }`) → Grade_Response → rendering
    - Document PDF generation data flow: Grade_Response + idea text → jsPDF → Blob → browser download
    - Specify Grade_Response JSON schema with all field types
    - Document environment variables and their purposes
    - Classify modules into categories (page, shared, library, Edge Functions)
    - Document error propagation path
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
    - _Effort: M_

  - [x] 6.3 Document Agent Hook contracts and future integration points
    - Document analyze-idea request/response contracts with full Grade_Response schema
    - Document LLM provider dependency (model identifier, system prompt, output format instructions, grading rubric)
    - Specify error response format for all error conditions (invalid input, timeout, unavailable, rate limited, malformed response)
    - Document 3+ future Agent_Hook points (comparative analysis, industry-specific grading, follow-up question generation) with proposed contracts
    - _Requirements: 11.1, 11.2, 11.3, 11.4_
    - _Effort: M_

  - [x] 6.4 Create epics/user stories breakdown and monetization roadmap
    - Organize work into 5+ epics (Core Analysis, PDF Export, Migration, SEO, Monetization) with descriptions, business value, and user stories
    - Write user stories in "As a [role]..." format with Given/When/Then acceptance criteria
    - Identify dependencies between epics and estimate effort (S/M/L/XL)
    - Define 3-phase acquisition strategy with tactics, metrics, and contingency actions
    - Define revenue features with value propositions, segments, and technical prerequisites
    - Define volume thresholds triggering feature implementation
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
    - _Effort: L_

- [~] 7. Checkpoint — Phase 1 complete
  - Ensure all tests pass, ask the user if questions arise.


### Phase 2 — Engagement & Retention (Requirements 12–13)

- [ ] 8. User Authentication & Idea History
  - [~] 8.1 Set up Supabase Auth and user profile schema
    - Configure Supabase Auth (email/password + OAuth providers)
    - Create `users` table with RLS policies (tier, monthly_analysis_count, notification_preferences)
    - Create `analyses` table with RLS (user sees own analyses)
    - Implement auth hooks: `use-auth.ts` for session management
    - Create Settings page route (`/settings`) for profile management
    - _Requirements: 12.1, 12.6_
    - _Effort: L_

  - [~] 8.2 Implement Idea History persistence and display
    - After analysis completion, persist idea_text, grade_response, and UTC timestamp to `analyses` table (within 2 seconds)
    - Create History page route (`/history`) with chronological list showing: idea title (first 80 chars), overall grade, date
    - Implement click-to-view: display full Grade_Response with all dimensions, strengths, risks, next_steps
    - Support deletion with confirmation prompt
    - Enforce 100 idea limit per user with upgrade notification
    - For unauthenticated users: store in localStorage with account creation prompt
    - _Requirements: 12.1, 12.2, 12.3, 12.5, 12.6, 12.7_
    - _Effort: L_

  - [ ]* 8.3 Write property test for Idea History round-trip (Property 6)
    - **Property 6: Idea History Persistence Round-Trip** — For any authenticated user and valid Grade_Response, persist then retrieve SHALL return deeply equal grade_response, matching idea_text, and timestamp within 2 seconds
    - **Validates: Requirements 12.1, 12.3**
    - _Effort: S_

  - [~] 8.4 Implement side-by-side comparison view
    - Create Compare page route (`/compare`) with selection of 2–4 ideas from history
    - Display side-by-side columns with overall grade, individual dimension grades, and relative strengths/weaknesses summary
    - _Requirements: 12.4_
    - _Effort: M_

  - [ ]* 8.5 Write property test for comparison view constraint (Property 7)
    - **Property 7: Comparison View Constraint** — For any selection of K ideas (2 <= K <= 4), comparison view displays exactly K columns with correct grades matching stored Grade_Response
    - **Validates: Requirements 12.4**
    - _Effort: S_


- [ ] 9. Iterative Refinement Loop
  - [~] 9.1 Create refine-idea Edge Function
    - Create `supabase/functions/refine-idea/index.ts`
    - Accept Grade_Response + idea text + previous suggestions, return 3–7 targeted improvement suggestions
    - Each suggestion specifies: dimension addressed, specific weakness, concrete recommendation, expected impact (low/medium/high)
    - Ensure suggestions reference dimensions that exist in the original Grade_Response sections
    - Avoid repeating previously given suggestions for the same idea thread (unless regression detected)
    - _Requirements: 13.1, 13.2, 13.6_
    - _Effort: L_

  - [ ]* 9.2 Write property test for refinement suggestion validity (Property 8)
    - **Property 8: Refinement Suggestion Validity** — All returned suggestions reference a dimension existing in original Grade_Response sections, and total count is between 3 and 7 inclusive
    - **Validates: Requirements 13.1, 13.2**
    - _Effort: S_

  - [~] 9.3 Implement RefinementPanel UI component
    - Create `src/components/RefinementPanel.tsx` with "Refine This Idea" action button
    - Display improvement suggestions with dimension, weakness, and recommendation
    - Show grade change delta indicators (positive/negative) for overall and each dimension after re-submission
    - Display "significant improvement" indicator when grade improves by 2+ letters
    - _Requirements: 13.1, 13.3, 13.5_
    - _Effort: M_

  - [~] 9.4 Implement refinement version history
    - Create `refinement_iterations` table and persist up to 10 iterations per idea
    - Store idea text diff, grade progression, suggestions incorporated
    - Display version timeline in RefinementPanel
    - _Requirements: 13.4_
    - _Effort: M_

  - [ ]* 9.5 Write property test for grade delta calculation (Property 9)
    - **Property 9: Grade Delta Calculation Correctness** — For any two consecutive iterations, displayed delta equals numeric difference (A=4, B=3, C=2, D=1, F=0) between current and previous grade values
    - **Validates: Requirements 13.3**
    - _Effort: S_

- [~] 10. Checkpoint — Phase 2 complete
  - Ensure all tests pass, ask the user if questions arise.


### Phase 3 — Advanced Analysis (Requirements 14–15)

- [ ] 11. Market Analysis Module
  - [~] 11.1 Create market-analysis Edge Function
    - Create `supabase/functions/market-analysis/index.ts`
    - Accept idea text + Grade_Response, return MarketAnalysisResponse (competitors, market_size, timing_analysis, swot)
    - Identify 3+ competitors with name, description, size_category, differentiation (or indicate white-space opportunity with 2+ adjacent market references)
    - Estimate TAM/SAM/SOM in USD with order-of-magnitude precision and methodology notes
    - Analyze timing (favorable/neutral/unfavorable) with 2+ supporting data points
    - Generate SWOT with 2+ items per category
    - Ensure response within 45 seconds
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_
    - _Effort: L_

  - [ ]* 11.2 Write property test for Market Analysis SWOT completeness (Property 10)
    - **Property 10: Market Analysis SWOT Completeness** — For any successful invocation, SWOT contains 2+ items per category, and competitors array has 3+ items (or white-space indicator with 2+ adjacent references)
    - **Validates: Requirements 14.1, 14.4, 14.5**
    - _Effort: S_

  - [~] 11.3 Implement Market Analysis UI components
    - Create market analysis section in AnalysisResults with competitor cards, TAM/SAM/SOM visualization, timing indicator, and SWOT grid
    - Add "Run Advanced Analysis" button (gated behind Pro tier)
    - _Requirements: 14.1, 14.2, 14.3, 14.4_
    - _Effort: M_

- [ ] 12. Business Model Canvas
  - [~] 12.1 Create generate-canvas Edge Function
    - Create `supabase/functions/generate-canvas/index.ts`
    - Accept idea text + Grade_Response + optional MarketAnalysisResponse
    - Return BusinessModelCanvas with all 9 sections, each with 2–5 bullet points
    - Mark insufficient-data sections with AI-suggested placeholders (`is_suggested: true`)
    - _Requirements: 15.1, 15.2, 15.6_
    - _Effort: M_

  - [ ]* 12.2 Write property test for canvas section coverage (Property 11)
    - **Property 11: Business Model Canvas Section Coverage** — For any canvas generation, result contains all 9 sections, each with 2–5 items inclusive
    - **Validates: Requirements 15.1, 15.2**
    - _Effort: S_

  - [~] 12.3 Implement CanvasView UI component
    - Create `src/components/CanvasView.tsx` rendering standard BMC grid layout (2 rows, Value Propositions and Customer Segments in center)
    - Support inline editing: modify, add, or remove bullet points per section without regeneration
    - Provide export options: PDF format and PNG image format
    - _Requirements: 15.3, 15.4, 15.5_
    - _Effort: L_

- [~] 13. Checkpoint — Phase 3 complete
  - Ensure all tests pass, ask the user if questions arise.


### Phase 4 — Collaboration & Sharing (Requirements 16–17)

- [ ] 14. Team Workspaces
  - [~] 14.1 Create workspace database schema and RLS policies
    - Create `workspaces`, `workspace_members`, `comments`, `votes` tables
    - Implement RLS: owner full access, members see workspace analyses, author inserts comments, public shared reports
    - Add Supabase Realtime subscriptions for workspace activity
    - _Requirements: 16.1, 16.3, 16.5_
    - _Effort: M_

  - [~] 14.2 Implement workspace creation and member management
    - Create Workspace page route (`/workspace/:id`)
    - Allow owner to invite up to 10 members via email with roles (Editor/Viewer)
    - Editor: submit ideas, view analyses, add comments; Viewer: view and comment only
    - Implement member removal with 30-second access revocation, attribute to "Former Member"
    - _Requirements: 16.1, 16.5_
    - _Effort: M_

  - [~] 14.3 Implement shared idea history, comments, and voting
    - Display shared Idea_History with member attribution
    - Implement comment system: persist with author, timestamp, dimension reference; notify via in-app badge
    - Implement voting: one upvote/downvote per member per idea, aggregate count displayed
    - _Requirements: 16.2, 16.3, 16.4_
    - _Effort: M_

  - [~] 14.4 Implement workspace archival logic
    - Track `last_activity_at` on workspace
    - After 90 days inactivity: send email + in-app notification warning of 14-day archival
    - Archive workspace after 14 additional days of inactivity
    - _Requirements: 16.6_
    - _Effort: S_

- [ ] 15. Shareable Reports
  - [~] 15.1 Implement shareable report generation and public URL
    - Create `shared_reports` table with unique slug
    - Generate public URL (`/idea/{slug}`) displaying overall grade, dimension breakdown, strengths, next steps (no auth required)
    - Include Open Graph meta tags for rich social preview cards
    - _Requirements: 17.1, 17.2_
    - _Effort: M_

  - [~] 15.2 Implement embeddable badge and social sharing
    - Generate embeddable HTML snippet (iframe, max 200x80px) with grade badge
    - Add social sharing buttons (Twitter/X, LinkedIn, Facebook) with pre-populated text
    - Include "Analyze Your Own Idea" CTA button linking to Analyzer_Page
    - _Requirements: 17.3, 17.4, 17.6_
    - _Effort: M_

  - [~] 15.3 Implement share revocation
    - Allow user to revoke sharing; public URL returns HTTP 404 within 60 seconds
    - Set `shared_reports.is_active = false` on revocation
    - _Requirements: 17.5_
    - _Effort: S_

  - [ ]* 15.4 Write property test for shared report revocation (Property 15)
    - **Property 15: Shared Report Revocation** — After owner revokes sharing, public URL returns 404 and `is_active` field is false
    - **Validates: Requirements 17.5**
    - _Effort: S_

- [~] 16. Checkpoint — Phase 4 complete
  - Ensure all tests pass, ask the user if questions arise.


### Phase 5 — Platform & API (Requirements 18–19)

- [ ] 17. Developer API
  - [~] 17.1 Create api-v1-analyze Edge Function and key management
    - Create `supabase/functions/api-v1-analyze/index.ts` accepting `POST /api/v1/analyze` with `{ "idea": string }` body
    - Authenticate via Bearer token in Authorization header
    - Create `api_keys` table for key storage (hash, prefix, tier, daily_usage_count, daily_reset_at)
    - Invoke core analyze-idea logic and return Grade_Response JSON
    - _Requirements: 18.1_
    - _Effort: M_

  - [~] 17.2 Implement API rate limiting per tier
    - Free: 10 requests/day, Pro: 100/day, Enterprise: 1000/day
    - Return HTTP 429 with `Retry-After` header when limits exceeded
    - Implement `/api/v1/usage` endpoint returning current_count, daily_limit, reset_at (ISO 8601)
    - _Requirements: 18.2, 18.3_
    - _Effort: M_

  - [ ]* 17.3 Write property test for API rate limit tier enforcement (Property 12)
    - **Property 12: API Rate Limit Tier Enforcement** — Once daily usage equals tier limit, next request receives 429 with Retry-After, and /usage reports count equal to limit
    - **Validates: Requirements 18.2, 18.3**
    - _Effort: S_

  - [ ]* 17.4 Write property test for API error schema consistency (Property 18)
    - **Property 18: Developer API Error Schema Consistency** — For any error condition (400, 401, 429, 500), response body conforms to `{ "error": { "code": string, "message": string } }` with non-empty values
    - **Validates: Requirements 18.6**
    - _Effort: S_

  - [~] 17.5 Implement Chrome extension and Slack bot integration
    - Create Chrome extension: highlight text → right-click → "Grade This Idea" → popup overlay with results
    - Create Slack bot responding to `/grade` slash command → invoke API → post grade, summary, and Shareable_Report link
    - _Requirements: 18.4, 18.5_
    - _Effort: XL_

  - [~] 17.6 Publish interactive API documentation
    - Generate OpenAPI 3.0 specification with request/response examples
    - Serve at `/api/docs` route with interactive documentation UI (Swagger UI or similar)
    - _Requirements: 18.7_
    - _Effort: M_

- [ ] 18. Gamification Engine
  - [~] 18.1 Implement streak tracking and badge system
    - Create `streaks` table (current_streak, longest_streak, last_activity_date)
    - Create `badges` table (badge_type, badge_name, earned_at)
    - Implement daily streak logic: increment on analysis day (UTC), reset on miss
    - Award streak badges at milestones (3, 7, 14, 30, 60, 100 days)
    - Award achievement badges: first analysis, first A-grade, 10/50 ideas, first refinement, first share, first workspace, first API key
    - _Requirements: 19.1, 19.2, 19.3_
    - _Effort: L_

  - [ ]* 18.2 Write property test for streak calculation (Property 14)
    - **Property 14: Streak Calculation Correctness** — Completing analysis on day N+1 increments streak to N+1; missing day N+1 resets to 0
    - **Validates: Requirements 19.1**
    - _Effort: S_

  - [~] 18.3 Implement leaderboard and referral system
    - Create monthly leaderboard: top 50 users by ideas analyzed, showing display name, count, highest grade
    - Implement referral links: referrer gets 3 premium credits, new user gets 1 credit upon first analysis
    - Display progress indicators showing advancement toward next badge/milestone
    - _Requirements: 19.4, 19.5, 19.6_
    - _Effort: M_

  - [~] 18.4 Implement streak expiry notifications
    - If no analysis by 20:00 UTC, send push notification or email reminder (per user preferences)
    - Integrate with user notification preferences in settings
    - _Requirements: 19.7_
    - _Effort: S_

- [~] 19. Checkpoint — Phase 5 complete
  - Ensure all tests pass, ask the user if questions arise.


### Phase 6 — Monetization (Requirements 20–22)

- [ ] 20. Freemium Tier System & Stripe Integration
  - [~] 20.1 Implement tier definitions and feature gating
    - Define three tiers: Free (3 analyses/month, basic PDF), Pro ($19/mo or $149/yr — unlimited analyses, market analysis, refinement, priority queue), Enterprise (Pro + workspaces, API, vertical models, custom pricing)
    - Create `TierGate` component that checks user tier before allowing access to gated features
    - Display usage limit notification when Free tier exhausted (0/3, reset date, upgrade prompt)
    - _Requirements: 20.1, 20.2_
    - _Effort: M_

  - [ ]* 20.2 Write property test for tier feature gating (Property 13)
    - **Property 13: Tier Feature Gating** — Free-tier user with 3 monthly analyses used, attempting 4th SHALL be rejected with usage limit notification, count not incremented
    - **Validates: Requirements 20.1, 20.2**
    - _Effort: S_

  - [~] 20.3 Integrate Stripe checkout and subscription management
    - Create `supabase/functions/create-checkout/index.ts` for Stripe Checkout session creation
    - Create `supabase/functions/stripe-webhook/index.ts` for handling payment events
    - Create `supabase/functions/manage-subscription/index.ts` for upgrade/downgrade/cancel
    - Create `subscriptions` table tracking stripe IDs, plan, status, period dates
    - Support credit card and PayPal; activate Pro within 30 seconds of payment confirmation
    - Send confirmation email with receipt
    - _Requirements: 20.3, 20.4_
    - _Effort: L_

  - [~] 20.4 Implement payment failure handling and promotional codes
    - On payment failure: retry after 3 days, downgrade to Free after 7-day grace period if retry fails
    - Notify user on each login during grace period
    - Support promotional discount codes (percentage or fixed-amount) validated at checkout
    - _Requirements: 20.5, 20.6_
    - _Effort: M_

  - [~] 20.5 Implement admin dashboard for subscription metrics
    - Create admin-only dashboard showing: subscriber counts by tier, MRR, churn rate, new subscribers/week
    - _Requirements: 20.7_
    - _Effort: M_

- [ ] 21. Industry Vertical Models
  - [~] 21.1 Create vertical_models table and admin interface
    - Create `vertical_models` table (slug, name, description, dimensions JSON, benchmarks JSON, is_active)
    - Seed 6 verticals: SaaS, E-commerce, Marketplace, Hardware/Physical Product, Content/Media, Professional Services
    - Create admin interface for adding/modifying verticals and dimension weights without code deployment
    - Include "General" default option using existing multi-dimensional grading
    - _Requirements: 21.1, 21.3, 21.7_
    - _Effort: L_

  - [~] 21.2 Implement VerticalSelector UI and analysis integration
    - Create `src/components/VerticalSelector.tsx` with vertical options and brief descriptions
    - Pass selected vertical to analyze-idea Edge Function
    - Apply industry-specific dimensions, weights, and benchmarks in analysis
    - Include "Vertical Insights" section (2–4 industry-specific observations) in Grade_Response
    - Support multi-vertical selection (up to 2) with merged dimensions and labeled insights
    - _Requirements: 21.2, 21.4, 21.5, 21.6_
    - _Effort: L_

  - [ ]* 21.3 Write property test for vertical model dimension application (Property 16)
    - **Property 16: Vertical Model Dimension Application** — For any analysis specifying a Vertical_Model, returned sections contain dimensions matching configured definitions, and vertical_insights has 2–4 items
    - **Validates: Requirements 21.2, 21.5**
    - _Effort: S_


- [ ] 22. Investor-Ready Deliverables
  - [~] 22.1 Create generate-pitch-deck Edge Function
    - Create `supabase/functions/generate-pitch-deck/index.ts`
    - Accept Grade_Response + optional MarketAnalysisResponse + user-editable fields
    - Generate 10–12 slide deck: Title, Problem, Solution, Market Opportunity, Business Model, Competitive Advantage, Traction/Validation, Team (editable placeholder), Financial Projections, Ask
    - If no Market_Analysis, populate market slides with preliminary estimates marked as such
    - _Requirements: 22.1, 22.6_
    - _Effort: L_

  - [~] 22.2 Implement PitchDeckPreview UI and export
    - Create `src/components/PitchDeckPreview.tsx` with slide preview carousel
    - Support 3+ visual themes (Minimal, Corporate, Bold) controlling palette, typography, and layout
    - Export in both PDF and PPTX formats with consistent branding
    - Create `src/lib/generatePptx.ts` for PPTX generation
    - _Requirements: 22.2, 22.7_
    - _Effort: L_

  - [~] 22.3 Implement financial projections module
    - Generate 3-year monthly revenue projection model using analysis-derived assumptions (market size, growth rate, pricing)
    - Display as data table and line chart (using recharts)
    - Allow user adjustment of: monthly growth rate (1–50%), starting monthly revenue ($0–$1M), churn rate (0–20%)
    - Recalculate projections in real-time on slider adjustment
    - _Requirements: 22.3, 22.4_
    - _Effort: M_

  - [ ]* 22.4 Write property test for financial projection idempotence (Property 17)
    - **Property 17: Financial Projection Recalculation Idempotence** — Computing 3-year projection with same assumptions twice produces identical monthly values
    - **Validates: Requirements 22.3, 22.4**
    - _Effort: S_

  - [~] 22.5 Implement one-pager export
    - Generate single-page PDF: idea summary, overall grade badge, top 3 strengths, market size (if available), business model summary, competitive positioning
    - _Requirements: 22.5_
    - _Effort: M_

- [~] 23. Final Checkpoint — All phases complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation between phases
- Property tests validate universal correctness properties from the design document
- Unit and integration tests validate specific examples and edge cases
- Phase 1 should be completed before any subsequent phases as it establishes the foundation
- Phase 2 requires auth infrastructure (Epic 8) before refinement (Epic 9)
- Phase 3 can begin once Phase 1 core engine is stable
- Phases 4–6 depend on Phase 2's auth system
- Epic 17 (Developer API) and Epic 18 (Gamification) are independent and can be parallelized
- Effort estimates: S (up to 1 day), M (2–3 days), L (4–5 days), XL (more than 5 days)


## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "5.1", "5.2"] },
    { "id": 1, "tasks": ["1.2", "1.3", "6.1"] },
    { "id": 2, "tasks": ["1.4", "2.1", "6.2", "6.3"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.5", "2.7", "6.4"] },
    { "id": 4, "tasks": ["2.4", "2.6", "3.1", "5.3"] },
    { "id": 5, "tasks": ["3.2", "5.4"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2", "9.1"] },
    { "id": 8, "tasks": ["8.3", "8.4", "9.2", "9.3"] },
    { "id": 9, "tasks": ["8.5", "9.4", "9.5"] },
    { "id": 10, "tasks": ["11.1", "12.1"] },
    { "id": 11, "tasks": ["11.2", "11.3", "12.2", "12.3"] },
    { "id": 12, "tasks": ["14.1", "15.1"] },
    { "id": 13, "tasks": ["14.2", "14.3", "15.2", "15.3"] },
    { "id": 14, "tasks": ["14.4", "15.4"] },
    { "id": 15, "tasks": ["17.1", "18.1"] },
    { "id": 16, "tasks": ["17.2", "17.6", "18.2", "18.3"] },
    { "id": 17, "tasks": ["17.3", "17.4", "17.5", "18.4"] },
    { "id": 18, "tasks": ["20.1", "21.1"] },
    { "id": 19, "tasks": ["20.2", "20.3", "21.2"] },
    { "id": 20, "tasks": ["20.4", "20.5", "21.3"] },
    { "id": 21, "tasks": ["22.1", "22.3"] },
    { "id": 22, "tasks": ["22.2", "22.4", "22.5"] }
  ]
}
```
