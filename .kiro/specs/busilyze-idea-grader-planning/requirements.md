# Requirements Document

## Introduction

This document defines the comprehensive planning requirements for the **Busilyze Idea Grader** — an AI-powered business idea analysis platform positioned to become the definitive tool for entrepreneurs validating and refining business ideas. The core application allows users to describe a business idea in natural language and receive an editorial-grade A–F rating across multiple dimensions (market potential, feasibility, competition, etc.), along with strengths, risks, and recommended next steps. Results can be exported as a styled PDF report.

The application is a React/TypeScript single-page application (SPA) built with Vite, Tailwind CSS, shadcn/ui component library, and Supabase Edge Functions for AI analysis. It was originally scaffolded on lovable.ai and requires a migration plan for self-hosted or independent cloud deployment.

**Expanded Vision:** Beyond the current MVP grading engine, Busilyze will evolve into a full-spectrum business idea intelligence platform. The expanded scope includes: persistent idea history with comparison analytics; iterative AI-driven refinement loops; advanced market analysis (competitor landscape, TAM/SAM/SOM estimation, timing signals); automated business model canvas and pitch deck generation; team collaboration workspaces; a developer API and third-party integrations (browser extension, Slack/Discord bots); gamification and engagement mechanics to drive retention and virality; a freemium tier system for sustainable monetization; and industry-specific vertical grading models. These additions are designed to drive organic traffic, deepen user engagement, create competitive moats through data network effects, and unlock multiple revenue streams as the platform scales.

This planning specification covers: application architecture documentation including page/module tree and agent hooks; functional requirements for public release; non-functional requirements (performance, security, scalability, SEO, accessibility); system design and data-flow documentation; task breakdown into epics and user stories; a traffic and monetization roadmap; resolution of lovable.ai migration concerns; and the expanded feature set for platform growth.

## Glossary

- **Busilyze_Idea_Grader**: The complete web application system that accepts business idea descriptions and returns AI-powered analysis with letter grades
- **Analyzer_Page**: The Index route (`/`) containing the idea input form, loading state, and analysis results display
- **Best_Practices_Page**: The route (`/best-practices`) containing guidance on how to write effective idea prompts
- **Analysis_Engine**: The Supabase Edge Function (`analyze-idea`) that processes business idea text through an LLM and returns structured grading data
- **PDF_Generator**: The client-side module (`generatePdf.ts`) that renders analysis results into a downloadable PDF document using jsPDF
- **Agent_Hook**: An integration point in the system architecture where an AI/LLM agent interacts with the application (e.g., the Edge Function that calls an LLM API)
- **Dimension**: A grading category within the analysis (e.g., Market Potential, Feasibility, Competition)
- **Grade_Response**: The structured JSON payload returned by the Analysis_Engine containing overall_grade, overall_summary, sections, strengths, risks, and next_steps
- **Lovable_Tagger**: A dev dependency (`lovable-tagger`) injected by the lovable.ai platform for component attribution tracking; not required for production operation
- **Supabase_Client**: The auto-generated client module (`integrations/supabase/client.ts`) that connects the frontend to the Supabase project instance
- **Architecture_Diagram**: A tree-structured document showing pages, modules, components, and agent hooks with their relationships
- **Migration_Plan**: The documented strategy for decoupling the application from lovable.ai-managed infrastructure
- **Monetization_Roadmap**: A phased plan for user acquisition strategies and revenue-generating features
- **SEO_Module**: The set of meta tags, structured data, canonical URLs, and sitemap configuration that improves search engine visibility
- **Idea_History**: The persistent store of a user's previously analyzed ideas with their grades and timestamps
- **Refinement_Loop**: An iterative AI-driven process where the user receives specific improvement suggestions and can re-analyze an updated version
- **Market_Analysis_Module**: An advanced analysis component that evaluates competitor landscape, market size, and timing
- **Business_Model_Canvas**: A structured one-page business model visualization generated from analysis data
- **Team_Workspace**: A shared environment where multiple users collaborate on idea evaluation
- **Shareable_Report**: A public-facing page displaying an idea's analysis that can be linked or embedded
- **Developer_API**: A REST/GraphQL endpoint enabling third-party applications to invoke analysis programmatically
- **Engagement_Engine**: The gamification subsystem tracking streaks, badges, and referrals
- **Tier_System**: The freemium access control layer managing usage quotas and premium feature gating
- **Vertical_Model**: An industry-specific grading configuration with tailored dimensions and benchmarks
- **Pitch_Deck_Generator**: A module that transforms analysis data into an investor-ready slide presentation

## Requirements

### Requirement 1: Application Architecture Documentation

**User Story:** As a developer or stakeholder, I want a comprehensive tree diagram of all pages, modules, components, and agent hooks, so that I can understand the system structure and identify integration points.

#### Acceptance Criteria

1. THE Architecture_Diagram SHALL document every route in the application: Analyzer_Page (`/`), Best_Practices_Page (`/best-practices`), and NotFound (`*`), listing for each route the page component name and the URL path pattern
2. THE Architecture_Diagram SHALL document every component with its rendering parent-child relationships (which component renders which child component) including Layout, TopNav, Footer, AnalysisResults, GradeBadge, PdfPreviewDialog, Logo, and NavLink, showing each component as a node nested under the component that renders it
3. THE Architecture_Diagram SHALL document all Agent_Hook integration points including the `analyze-idea` Supabase Edge Function and the LLM provider endpoint it invokes, specifying for each integration point: the calling component, the function name, and the external service it communicates with
4. THE Architecture_Diagram SHALL document all library modules including the PDF_Generator (`generatePdf.ts`), Supabase_Client (`client.ts`), utility module (`utils.ts`), and React hooks (`use-toast.ts`, `use-mobile.tsx`), specifying for each module its file name and which components consume it
5. THE Architecture_Diagram SHALL use an indented text-based tree notation where each level of indentation represents one level of nesting depth, and each node is annotated with an arrow indicating its dependency direction (imports-from or renders) relative to its parent node

### Requirement 2: Functional Requirements for Public Release

**User Story:** As a product owner, I want all features needed for a public release documented, so that the development team can build a complete, user-ready product.

#### Acceptance Criteria

1. THE Busilyze_Idea_Grader SHALL provide a text input interface that accepts business idea descriptions with a minimum length of 10 characters and a maximum length of 5000 characters
2. IF a user attempts to submit an idea with fewer than 10 characters, THEN THE Analyzer_Page SHALL display a toast notification indicating the idea is too short and SHALL NOT invoke the Analysis_Engine
3. WHEN a user submits a valid idea, THE Analysis_Engine SHALL return a Grade_Response within 60 seconds containing an overall_grade (one of A, B, C, D, or F), overall_summary, an array of Dimension sections each with name, grade, and analysis text, an array of strengths, an array of risks, and an array of next_steps
4. WHILE the Analysis_Engine is processing a request, THE Analyzer_Page SHALL display a loading indicator and disable both the text input and the submit button
5. IF the Analysis_Engine returns an error or fails to respond within 60 seconds, THEN THE Analyzer_Page SHALL display a toast notification indicating the failure reason and re-enable the text input and submit button
6. WHEN analysis results are displayed, THE Analyzer_Page SHALL provide a button to preview and download a PDF report via the PDF_Generator
7. WHEN analysis results are displayed, THE Analyzer_Page SHALL provide a button to reset the form by clearing the text input and analysis results, returning the page to its initial input state
8. THE Best_Practices_Page SHALL present structured guidance on writing effective idea prompts including required elements, examples of good and bad prompts, tips for accuracy, and common mistakes to avoid
9. THE TopNav SHALL provide navigation links to the Analyzer_Page and Best_Practices_Page, with active state indication for the current route by applying a visually distinct style to the link matching the active URL
10. THE Footer SHALL display the Busilyze brand name and social media links (Instagram, LinkedIn, Gmail) that open in new browser tabs with rel="noopener noreferrer" attributes
11. THE PDF_Generator SHALL produce an A4-format PDF containing the business idea text, overall grade with a color-coded badge (green for A, yellow-green for B, yellow for C, orange for D, red for F), dimension breakdown with individual grades, strengths list, risks list, and next steps list with Busilyze branding in the header and page numbers in the footer

### Requirement 3: Non-Functional Requirements — Performance

**User Story:** As a user, I want the application to load and respond quickly, so that I can get analysis results without frustrating delays.

#### Acceptance Criteria

1. THE Busilyze_Idea_Grader SHALL achieve a Lighthouse Performance score of 90 or higher on the Analyzer_Page when tested in Lighthouse mobile mode with simulated throttling enabled
2. THE Busilyze_Idea_Grader SHALL render the initial page content (First Contentful Paint) within 1.5 seconds on a 4G mobile connection
3. WHILE the system is handling up to 50 concurrent analysis requests, THE Analysis_Engine SHALL return a Grade_Response within 30 seconds for 95% of requests
4. THE PDF_Generator SHALL produce a complete PDF document within 2 seconds for a Grade_Response containing up to 6 Dimension sections, up to 5 strengths, up to 5 risks, and up to 5 next_steps
5. THE Busilyze_Idea_Grader SHALL achieve a total JavaScript bundle size of less than 500KB gzipped for the initial page load
6. IF the Analysis_Engine does not return a Grade_Response within 30 seconds, THEN THE Analyzer_Page SHALL abort the pending request, display a timeout notification to the user, and re-enable input controls

### Requirement 4: Non-Functional Requirements — Security

**User Story:** As a system administrator, I want the application to follow security best practices, so that user data and system integrity are protected.

#### Acceptance Criteria

1. THE Supabase_Client SHALL use only the publishable (anon) key on the client side and store secret keys exclusively in server-side environment variables
2. THE Analysis_Engine SHALL validate the incoming idea text by rejecting inputs that exceed 5,000 characters in length or that contain embedded system-prompt override patterns (e.g., "ignore previous instructions", "you are now"), and SHALL strip any HTML tags and control characters before forwarding the text to the LLM
3. IF the Analysis_Engine detects that an incoming idea text fails input validation, THEN THE Analysis_Engine SHALL reject the request and return an error response indicating that the input is invalid, without forwarding the text to the LLM
4. THE Analysis_Engine SHALL enforce rate limiting of no more than 10 requests per IP address per minute to prevent abuse
5. THE Busilyze_Idea_Grader SHALL serve all pages over HTTPS with Content-Security-Policy headers that restrict script sources to self and explicitly trusted CDN origins, disallow inline scripts unless nonced, and set frame-ancestors to none
6. THE Busilyze_Idea_Grader SHALL not persist user-submitted idea text beyond the browser page session (from page load until navigation away or tab close) unless the user explicitly opts into saving; upon session end, all idea text and analysis results SHALL be cleared from client-side state
7. IF an unauthenticated request exceeds the rate limit, THEN THE Analysis_Engine SHALL return an HTTP 429 status code with a Retry-After header whose value equals the number of seconds remaining until the current rate-limit window resets

### Requirement 5: Non-Functional Requirements — Scalability

**User Story:** As a system architect, I want the application infrastructure to handle growth, so that performance remains consistent as the user base expands.

#### Acceptance Criteria

1. THE Analysis_Engine SHALL support at least 100 concurrent analysis requests while maintaining a 95th-percentile response time no more than 10% above the baseline 95th-percentile response time measured under single-request load
2. THE Busilyze_Idea_Grader SHALL deploy as a static site on a CDN so that frontend assets are served from edge locations independently of the Analysis_Engine backend
3. THE Analysis_Engine SHALL be deployed as a stateless function that retains no session or request data between invocations and scales horizontally by adding instances in proportion to request volume
4. WHILE the Analysis_Engine experiences load exceeding provisioned capacity, THE Analysis_Engine SHALL queue excess requests (up to a maximum of 500 queued requests) and return responses within 60 seconds rather than dropping them
5. IF the Analysis_Engine request queue reaches its maximum depth of 500, THEN THE Analysis_Engine SHALL reject new incoming requests with a service-unavailable indication and a Retry-After header specifying the estimated wait time in seconds

### Requirement 6: Non-Functional Requirements — SEO and Accessibility

**User Story:** As a marketing stakeholder, I want the application to be discoverable by search engines and usable by all people, so that we maximize organic traffic and serve diverse users.

#### Acceptance Criteria

1. THE Busilyze_Idea_Grader SHALL include a unique `<title>` tag (between 30 and 60 characters) and a unique `<meta name="description">` tag (between 70 and 160 characters) on every routable page, rendered via react-helmet-async, where "unique" means no two pages share identical title or description text
2. THE Busilyze_Idea_Grader SHALL provide a valid `sitemap.xml` at the site root listing all public routable pages, each with a `<changefreq>` value of "weekly" for frequently updated pages and "monthly" for static content pages, and a `<priority>` value between 0.0 and 1.0
3. THE Busilyze_Idea_Grader SHALL provide a valid `robots.txt` at the site root allowing search engine crawling of all public pages and disallowing no public paths
4. THE Busilyze_Idea_Grader SHALL include Open Graph meta tags (og:title, og:description, og:url) on every routable page for social sharing previews, where og:title matches the page `<title>` value and og:url contains the canonical path of the page
5. THE Busilyze_Idea_Grader SHALL achieve a Lighthouse Accessibility score of 95 or higher when audited on each routable page in both its default and any alternate theme states
6. THE Busilyze_Idea_Grader SHALL support keyboard navigation for all interactive elements (including the idea textarea, buttons, navigation links, and dialog controls) such that each element is reachable via the Tab key in a logical document order, activatable via Enter or Space, and displays a visible focus indicator with a minimum 2px outline
7. THE Busilyze_Idea_Grader SHALL use semantic HTML elements (header, nav, main, footer, article, section) for page structure, and provide ARIA labels on interactive elements and regions that lack visible text labels or where the element role is not conveyed by the HTML tag alone
8. THE Busilyze_Idea_Grader SHALL maintain a color contrast ratio of at least 4.5:1 for normal text (below 18px regular or 14px bold) and at least 3:1 for large text (18px regular or 14px bold and above) across all theme states, as measured by WCAG 2.1 contrast calculation
9. IF the `sitemap.xml` or `robots.txt` file is requested and the server returns a non-200 HTTP status, THEN THE Busilyze_Idea_Grader SHALL serve the file from a static fallback within 500 milliseconds

### Requirement 7: System Design Documentation

**User Story:** As a developer, I want a documented system architecture showing component responsibilities, data flow, and integration points, so that I can understand how the system works end-to-end.

#### Acceptance Criteria

1. THE Architecture_Diagram SHALL document the analysis data flow as a sequence of numbered steps from user input submission through the Supabase_Client invocation of the Analysis_Engine, specifying the request payload shape (`{ idea: string }`) sent to the Edge Function, and the Grade_Response payload returned, through to the Analyzer_Page rendering of results
2. THE Architecture_Diagram SHALL document the PDF generation data flow as a sequence of numbered steps from the Grade_Response object and original idea text passed to the PDF_Generator, through jsPDF document construction, to the resulting Blob returned to the Analyzer_Page for browser download
3. THE Architecture_Diagram SHALL specify the JSON schema of the Grade_Response payload enumerating the following required fields and their types: `overall_grade` (string, one of "A", "B", "C", "D", "F"), `overall_summary` (string), `sections` (array of objects each containing `name`: string, `grade`: string, and `analysis`: string), `strengths` (array of strings), `risks` (array of strings), and `next_steps` (array of strings)
4. THE Architecture_Diagram SHALL identify all environment variables required for deployment (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID) and their purposes
5. THE Architecture_Diagram SHALL document the component responsibility boundaries by classifying each module into exactly one of the following categories: page components (route-level orchestration and state management), shared components (reusable UI rendering), library modules (stateless utility and generation logic), and Edge Functions (server-side AI processing and external API communication)
6. IF the Analysis_Engine returns an error, THEN THE Architecture_Diagram SHALL document the error propagation path including the error response shape from the Edge Function, how the Supabase_Client surfaces the error, and the resulting toast notification displayed on the Analyzer_Page

### Requirement 8: Task Breakdown into Epics and User Stories

**User Story:** As a project manager, I want all planned work organized into epics with user stories and acceptance criteria, so that the team can plan sprints and track progress.

#### Acceptance Criteria

1. THE Busilyze_Idea_Grader planning documentation SHALL organize work into at least 5 epics that group related functionality, covering at minimum: Core Analysis, PDF Export, Migration, SEO, and Monetization
2. WHEN an epic is defined, THE planning documentation SHALL include a 1-to-3-sentence description, a business value statement explaining the user or business benefit, and a list of at least 1 constituent user story
3. WHEN a user story is defined, THE planning documentation SHALL include the story in "As a [role], I want [feature], so that [benefit]" format and at least 1 acceptance criterion written in Given/When/Then format or EARS pattern
4. THE planning documentation SHALL identify dependencies between epics and user stories that constrain implementation ordering, represented as a directed list or table showing which items must be completed before each dependent item can begin
5. THE planning documentation SHALL estimate relative effort for each user story using the sizing system S (up to 1 day), M (2-3 days), L (4-5 days), XL (more than 5 days)
6. THE planning documentation SHALL provide traceability from each requirement in this document (Requirements 1 through 11) to at least one user story, ensuring all planned work is covered

### Requirement 9: Traffic and Monetization Roadmap

**User Story:** As a business stakeholder, I want a documented user acquisition strategy and revenue plan, so that the product can grow sustainably after launch.

#### Acceptance Criteria

1. THE Monetization_Roadmap SHALL define at least three phases of user acquisition strategy (e.g., organic/SEO, content marketing, paid acquisition) with at least two tactics per phase, where each tactic includes the target channel, the action to be performed, and the expected outcome
2. THE Monetization_Roadmap SHALL identify at least three potential revenue features, where each feature includes a description of the value proposition, the target user segment, and how it integrates with the existing React/Supabase application architecture without requiring a rewrite of core modules
3. THE Monetization_Roadmap SHALL specify at least two measurable metrics per acquisition phase, where each metric includes a numeric target value and a timeframe for achievement (e.g., "1,000 monthly active users within 3 months of launch")
4. THE Monetization_Roadmap SHALL identify technical prerequisites for each revenue feature (e.g., user authentication, payment processing, database tables for history) and indicate the estimated implementation effort using a sizing system (S, M, L, XL)
5. THE Monetization_Roadmap SHALL define a phased timeline with at least two user volume thresholds that trigger the implementation of specific revenue features, and SHALL specify the criteria for transitioning between acquisition phases
6. IF an acquisition phase fails to meet its defined metric targets within the specified timeframe, THEN THE Monetization_Roadmap SHALL document at least one contingency action per phase (e.g., pivot channel, increase budget, extend timeframe)

### Requirement 10: Lovable.ai Migration Plan

**User Story:** As a developer, I want a documented plan for decoupling from lovable.ai-managed infrastructure, so that the application can be self-hosted or deployed to an independent cloud environment.

#### Acceptance Criteria

1. THE Migration_Plan SHALL document the purpose of the `lovable-tagger` dev dependency, identify any Vite configuration references to it, and provide ordered steps to remove it such that `npm run build` completes without errors and the production bundle is unaffected
2. THE Migration_Plan SHALL document the steps to migrate the Supabase Edge Function (`analyze-idea`) from the lovable.ai-managed Supabase project (`uqjkgyxzoiacyouuxweh.supabase.co`) to a self-managed Supabase project or alternative hosting, including the sequence in which migration steps must be performed to avoid downtime
3. THE Migration_Plan SHALL document how to update environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID) to point to the new infrastructure
4. THE Migration_Plan SHALL document the process for managing Supabase type generation (`types.ts`) manually after disconnecting from lovable.ai auto-generation, including the specific CLI command to regenerate types and when regeneration is required
5. THE Migration_Plan SHALL identify all files marked as auto-generated (Supabase client, types) and classify each as "regenerate via CLI tooling," "manually maintain with no tooling dependency," or "replace with custom implementation," with a one-sentence rationale for the classification of each file
6. IF the `analyze-idea` Edge Function source code is not available in the repository, THEN THE Migration_Plan SHALL document how to recreate it based on the known input/output contract (input: `{ idea: string }`, output: Grade_Response JSON)
7. THE Migration_Plan SHALL flag the placeholder social media links (Instagram, LinkedIn, Gmail currently set to `#`) as items requiring real URLs before public release
8. THE Migration_Plan SHALL include a post-migration verification checklist that a developer can execute to confirm successful decoupling, covering at minimum: successful production build, Edge Function invocation returning a valid Grade_Response, and correct environment variable resolution

### Requirement 11: Agent Hook Documentation

**User Story:** As an AI/ML engineer, I want all agent integration points documented with their input/output contracts, so that I can maintain, upgrade, or replace the AI components independently.

#### Acceptance Criteria

1. THE Architecture_Diagram SHALL identify the `analyze-idea` Edge Function as the primary Agent_Hook with its request contract (`{ idea: string }`) and response contract (Grade_Response schema including all fields: overall_grade, overall_summary, sections array with name/grade/analysis per item, strengths array, risks array, and next_steps array with their types)
2. THE Architecture_Diagram SHALL document the LLM provider dependency within the Analysis_Engine including the model identifier, the system prompt role description, the output format instructions given to the model, and any grading rubric or dimension definitions embedded in the prompt
3. THE Architecture_Diagram SHALL specify the error response format from the Agent_Hook enumerating at minimum the following error conditions: invalid or missing input, LLM provider timeout, LLM provider unavailability, rate limit exceeded, and malformed LLM response — documenting for each the error indication returned to the caller and whether the request may be retried
4. THE Architecture_Diagram SHALL document at least 3 potential future Agent_Hook integration points (e.g., comparative analysis, industry-specific grading, follow-up question generation) specifying for each the proposed input contract, output contract, and where in the existing data flow it would connect

### Requirement 12: Idea History and Comparison

**User Story:** As a returning user, I want to save, revisit, and compare multiple analyzed ideas over time, so that I can track my ideation progress and make informed decisions about which ideas to pursue.

#### Acceptance Criteria

1. WHEN a user completes an analysis, THE Idea_History SHALL persist the idea text, Grade_Response, and a UTC timestamp to the user's account storage within 2 seconds of results rendering
2. THE Idea_History SHALL display a chronological list of all previously analyzed ideas showing the idea title (first 80 characters of the input text), overall grade, and analysis date
3. WHEN a user selects a saved idea from the Idea_History, THE Busilyze_Idea_Grader SHALL display the full Grade_Response including all Dimension scores, strengths, risks, and next steps exactly as originally returned
4. WHEN a user selects two or more ideas from the Idea_History (up to a maximum of 4), THE Busilyze_Idea_Grader SHALL display a side-by-side comparison view showing each idea's overall grade, individual Dimension grades, and a summary of relative strengths and weaknesses
5. THE Idea_History SHALL support deletion of individual saved ideas, requiring a confirmation prompt before permanent removal
6. IF the user has not authenticated, THEN THE Busilyze_Idea_Grader SHALL store idea history in browser local storage and display a prompt suggesting account creation to enable cross-device persistence
7. THE Idea_History SHALL support a maximum of 100 saved ideas per user account; WHEN the limit is reached, THE Busilyze_Idea_Grader SHALL notify the user and suggest upgrading to a premium tier for unlimited storage

### Requirement 13: Iterative Idea Refinement

**User Story:** As an entrepreneur, I want AI-powered improvement suggestions for my business idea based on identified weaknesses, so that I can iteratively strengthen my concept before committing resources.

#### Acceptance Criteria

1. WHEN analysis results are displayed, THE Refinement_Loop SHALL provide a "Refine This Idea" action that generates specific, actionable improvement suggestions based on the lowest-scoring Dimensions and identified risks
2. THE Refinement_Loop SHALL generate at least 3 and no more than 7 targeted improvement suggestions per iteration, each specifying which Dimension it addresses, the specific weakness it targets, and a concrete recommendation
3. WHEN the user modifies their idea text based on suggestions and re-submits, THE Refinement_Loop SHALL display a grade change indicator showing the delta (positive or negative) for overall grade and each Dimension compared to the previous iteration
4. THE Refinement_Loop SHALL maintain a version history of refinement iterations (up to 10 per idea) showing the idea text diff, grade progression, and which suggestions were incorporated
5. IF the overall grade improves by two or more letter grades across iterations, THEN THE Refinement_Loop SHALL display a "significant improvement" indicator and suggest the idea may be ready for deeper analysis
6. THE Refinement_Loop SHALL not repeat previously given suggestions for the same idea thread unless the user has regressed on a previously improved Dimension

### Requirement 14: Advanced Market Analysis

**User Story:** As a serious entrepreneur, I want competitor landscape analysis, market size estimation, and timing signals for my business idea, so that I can make data-informed decisions about market entry.

#### Acceptance Criteria

1. WHEN a user requests advanced analysis for a graded idea, THE Market_Analysis_Module SHALL return a competitor landscape section identifying at least 3 existing companies or products operating in a similar space, each with name, one-sentence description, estimated size category (startup, SMB, enterprise), and differentiation from the user's idea
2. THE Market_Analysis_Module SHALL return a market size estimation section containing TAM (Total Addressable Market), SAM (Serviceable Addressable Market), and SOM (Serviceable Obtainable Market) figures expressed in USD with order-of-magnitude precision, each accompanied by a one-sentence methodology note explaining the estimation basis
3. THE Market_Analysis_Module SHALL return a timing analysis section indicating whether current macro trends (technology adoption, regulatory environment, consumer behavior shifts) favor or disfavor the idea's market entry, with at least 2 supporting data points or trend references
4. THE Market_Analysis_Module SHALL return a SWOT analysis section containing at least 2 items each for Strengths, Weaknesses, Opportunities, and Threats, where each item is a single concise sentence
5. IF the Market_Analysis_Module cannot identify relevant competitors for a given idea, THEN THE Market_Analysis_Module SHALL indicate that the space appears to be a white-space opportunity and provide at least 2 adjacent market references for context
6. THE Market_Analysis_Module SHALL complete its analysis and return results within 45 seconds of invocation

### Requirement 15: Business Model Canvas Generation

**User Story:** As a founder, I want an auto-generated Business Model Canvas from my idea analysis, so that I can quickly visualize and communicate my business model to co-founders and advisors.

#### Acceptance Criteria

1. WHEN a user requests canvas generation for a graded idea, THE Busilyze_Idea_Grader SHALL generate a Business_Model_Canvas containing all 9 standard canvas sections: Key Partners, Key Activities, Key Resources, Value Propositions, Customer Relationships, Channels, Customer Segments, Cost Structure, and Revenue Streams
2. THE Business_Model_Canvas SHALL populate each section with 2 to 5 concise bullet points derived from the Grade_Response data, idea text, and Market_Analysis_Module output (if available)
3. THE Business_Model_Canvas SHALL be rendered in a visual grid layout matching the standard Business Model Canvas spatial arrangement (2 rows, with Value Propositions and Customer Segments in center positions)
4. WHEN a Business_Model_Canvas is generated, THE Busilyze_Idea_Grader SHALL provide export options for PDF format and PNG image format
5. THE Business_Model_Canvas SHALL support inline editing by the user, where each section's bullet points can be modified, added, or removed without regenerating the entire canvas
6. IF the idea text provides insufficient detail to populate a canvas section with at least 2 items, THEN THE Busilyze_Idea_Grader SHALL populate that section with AI-suggested placeholders marked with a "suggested" indicator and prompt the user to confirm or replace them

### Requirement 16: Team Workspaces and Collaboration

**User Story:** As a startup co-founder, I want to collaborate with my team members on idea evaluation and refinement, so that we can collectively assess and improve business concepts.

#### Acceptance Criteria

1. WHEN a user creates a Team_Workspace, THE Busilyze_Idea_Grader SHALL allow the owner to invite up to 10 members via email address, assigning each member one of two roles: Editor (can submit ideas, view all analyses, and add comments) or Viewer (can view analyses and add comments only)
2. THE Team_Workspace SHALL display a shared Idea_History showing all ideas submitted by any workspace member, with attribution indicating which member submitted each idea
3. WHEN a workspace member adds a comment on an analysis, THE Team_Workspace SHALL persist the comment with the author's display name, timestamp, and the specific Dimension or section it references, and SHALL notify other workspace members via an in-app notification badge
4. THE Team_Workspace SHALL support a voting mechanism where each member can cast one upvote or downvote per idea, with the aggregate vote count displayed alongside each idea in the shared history
5. WHEN the workspace owner removes a member, THE Team_Workspace SHALL revoke all access for that member within 30 seconds and retain their previously submitted ideas and comments attributed to "Former Member"
6. IF a Team_Workspace has had no activity (no new analyses, comments, or votes) for 90 consecutive days, THEN THE Busilyze_Idea_Grader SHALL notify the workspace owner via email and in-app notification that the workspace will be archived in 14 days unless activity resumes

### Requirement 17: Shareable Idea Reports

**User Story:** As a user, I want to share my idea analysis results publicly via a unique link, embeddable badge, and social media, so that I can get feedback from my network and showcase validated ideas.

#### Acceptance Criteria

1. WHEN a user enables sharing for an analysis, THE Busilyze_Idea_Grader SHALL generate a unique public URL (e.g., `busilyze.com/idea/{slug}`) for the Shareable_Report that displays the overall grade, Dimension breakdown, strengths, and next steps without requiring viewer authentication
2. THE Shareable_Report page SHALL include Open Graph meta tags (og:title, og:description, og:image) so that social media platforms render a rich preview card showing the idea title and overall grade badge
3. WHEN a user enables sharing, THE Busilyze_Idea_Grader SHALL provide an embeddable HTML snippet containing a grade badge (displaying the letter grade and overall score) that the user can place on external websites, rendered as an iframe with maximum dimensions of 200x80 pixels
4. THE Shareable_Report SHALL include social sharing buttons for Twitter/X, LinkedIn, and Facebook that pre-populate the post text with the idea title and grade
5. THE user SHALL be able to revoke sharing at any time, after which the public URL SHALL return an HTTP 404 response within 60 seconds of revocation
6. THE Shareable_Report SHALL display a "Analyze Your Own Idea" call-to-action button linking to the Analyzer_Page, serving as an organic acquisition channel

### Requirement 18: API Access and Integrations

**User Story:** As a developer or platform integrator, I want programmatic access to the analysis engine and pre-built integrations with common tools, so that I can embed idea grading into my own workflows and applications.

#### Acceptance Criteria

1. THE Developer_API SHALL expose a RESTful endpoint (`POST /api/v1/analyze`) that accepts a JSON payload `{ "idea": string }` and returns the Grade_Response JSON, authenticated via an API key passed in the `Authorization` header as a Bearer token
2. THE Developer_API SHALL enforce rate limits per API key tier: Free tier at 10 requests per day, Pro tier at 100 requests per day, and Enterprise tier at 1000 requests per day, returning HTTP 429 with a `Retry-After` header when limits are exceeded
3. THE Developer_API SHALL provide a `/api/v1/usage` endpoint that returns the authenticated key's current usage count, daily limit, and reset timestamp in ISO 8601 format
4. WHEN a user installs the Chrome extension, THE Busilyze_Idea_Grader SHALL provide a browser action that allows the user to highlight text on any webpage, right-click, and select "Grade This Idea" to invoke the Developer_API and display results in a popup overlay
5. THE Busilyze_Idea_Grader SHALL provide a Slack bot integration that responds to a `/grade` slash command followed by idea text, invoking the Developer_API and posting the overall grade, summary, and a link to the full Shareable_Report in the channel
6. THE Developer_API SHALL return responses with a consistent error schema `{ "error": { "code": string, "message": string } }` for all error conditions (400 invalid input, 401 unauthorized, 429 rate limited, 500 internal error)
7. THE Developer_API documentation SHALL be published as an interactive OpenAPI 3.0 specification accessible at `/api/docs` with request/response examples for each endpoint

### Requirement 19: Gamification and Engagement

**User Story:** As a user, I want achievements, streaks, and social recognition for my idea analysis activity, so that I stay motivated to refine my entrepreneurial thinking and return to the platform regularly.

#### Acceptance Criteria

1. THE Engagement_Engine SHALL track a daily analysis streak that increments by 1 for each calendar day (UTC) the user completes at least one idea analysis, and resets to 0 if a calendar day is missed
2. WHEN a user reaches streak milestones (3, 7, 14, 30, 60, 100 consecutive days), THE Engagement_Engine SHALL award a corresponding streak badge displayed on the user's profile
3. THE Engagement_Engine SHALL award achievement badges for the following actions: first idea analyzed, first A-grade idea, 10 ideas analyzed, 50 ideas analyzed, first refinement loop completed, first shared report, first team workspace created, and first API key generated
4. THE Engagement_Engine SHALL maintain a public leaderboard displaying the top 50 users ranked by total number of ideas analyzed in the current calendar month, showing display name, idea count, and highest grade achieved
5. WHEN a user generates a referral link and a new user signs up through that link, THE Engagement_Engine SHALL credit the referrer with 3 premium analysis credits and credit the new user with 1 premium analysis credit upon the new user's first completed analysis
6. THE Engagement_Engine SHALL display a progress indicator showing the user's advancement toward the next badge or milestone, expressed as a fraction (e.g., "7/10 ideas analyzed")
7. IF a user's streak is about to expire (no analysis completed by 20:00 UTC on a given day), THEN THE Engagement_Engine SHALL send a push notification or email reminder (per user notification preferences) indicating the streak is at risk

### Requirement 20: Freemium Tier System

**User Story:** As a product owner, I want a tiered access model with free and premium levels, so that the platform can sustain itself financially while remaining accessible to new users.

#### Acceptance Criteria

1. THE Tier_System SHALL define three access tiers: Free (3 full analyses per calendar month, basic PDF export), Pro (unlimited analyses, advanced market analysis, refinement loop, priority queue, at $19/month or $149/year), and Enterprise (everything in Pro plus team workspaces, API access, custom Vertical_Models, dedicated support, custom pricing)
2. WHEN a Free-tier user exhausts their 3 monthly analyses, THE Tier_System SHALL display a usage limit notification showing analyses remaining (0 of 3), the reset date (first day of the next calendar month), and an upgrade prompt with Pro tier pricing
3. THE Tier_System SHALL integrate with Stripe for payment processing, supporting credit card and PayPal payment methods, with subscription management (upgrade, downgrade, cancel) available from a user settings page
4. WHEN a user upgrades from Free to Pro, THE Tier_System SHALL activate Pro features within 30 seconds of successful payment confirmation and send a confirmation email with a receipt
5. IF a Pro subscription payment fails, THEN THE Tier_System SHALL retry the payment once after 3 days, and if the retry fails, downgrade the account to Free tier after a 7-day grace period during which the user retains Pro access and receives a notification on each login
6. THE Tier_System SHALL support promotional discount codes that apply a percentage or fixed-amount discount to the first billing cycle, validated at checkout before payment processing
7. THE Tier_System SHALL provide an admin dashboard showing subscriber counts by tier, monthly recurring revenue, churn rate (percentage of Pro users downgrading or canceling per month), and new subscriber count per week

### Requirement 21: Industry-Specific Analysis Models

**User Story:** As an entrepreneur in a specialized industry, I want grading that accounts for the unique dynamics of my sector (SaaS, e-commerce, marketplace, hardware, etc.), so that I receive more relevant and actionable analysis.

#### Acceptance Criteria

1. THE Busilyze_Idea_Grader SHALL offer at least 6 Vertical_Models at launch: SaaS, E-commerce, Marketplace, Hardware/Physical Product, Content/Media, and Professional Services, each with tailored Dimension definitions and weighting
2. WHEN a user selects a Vertical_Model before submitting an idea, THE Analysis_Engine SHALL apply industry-specific grading criteria including relevant Dimensions (e.g., "Unit Economics" for E-commerce, "Network Effects" for Marketplace, "CAC/LTV Ratio" for SaaS) and industry-appropriate benchmarks
3. THE Vertical_Model selection SHALL include a "General" option (the default) that uses the existing multi-dimensional grading approach for ideas that do not fit a specific vertical
4. THE Vertical_Model SHALL include a brief description (1 to 3 sentences) of what makes this vertical unique and what the tailored grading emphasizes, displayed to the user before analysis begins
5. WHEN analysis results are returned using a Vertical_Model, THE Grade_Response SHALL include a "Vertical Insights" section containing 2 to 4 industry-specific observations not present in the general analysis (e.g., typical funding patterns, regulatory considerations, go-to-market norms for that vertical)
6. IF a user's idea spans multiple verticals (e.g., a SaaS marketplace), THEN THE Busilyze_Idea_Grader SHALL allow selection of up to 2 Vertical_Models and merge their grading dimensions, clearly labeling which insights originate from which model
7. THE Vertical_Model definitions SHALL be configurable via an admin interface, allowing addition of new verticals, modification of Dimension weights, and update of benchmarks without code deployment

### Requirement 22: Investor-Ready Deliverables

**User Story:** As a founder seeking funding, I want to generate professional investor materials (pitch deck, financial projections, one-pager) from my analysis results, so that I can approach investors with polished, data-backed collateral.

#### Acceptance Criteria

1. WHEN a user requests pitch deck generation for a graded idea, THE Pitch_Deck_Generator SHALL produce a 10-to-12-slide presentation containing: Title slide, Problem statement, Solution overview, Market opportunity (using Market_Analysis_Module data if available), Business model, Competitive advantage, Traction/validation (using grade and Dimension scores as proof points), Team (user-editable placeholder), Financial projections, and Ask slide
2. THE Pitch_Deck_Generator SHALL export the presentation in both PDF format and PPTX format, maintaining consistent branding (fonts, colors, layout) across both export types
3. WHEN a user requests financial projections, THE Busilyze_Idea_Grader SHALL generate a 3-year monthly revenue projection model using assumptions derived from the analysis (market size, growth rate, pricing tier), displayed as both a data table and a line chart
4. THE financial projections SHALL allow the user to adjust key assumptions (monthly growth rate between 1% and 50%, starting monthly revenue between $0 and $1,000,000, churn rate between 0% and 20%) with the projection recalculating in real-time upon adjustment
5. WHEN a user requests a one-pager export, THE Busilyze_Idea_Grader SHALL generate a single-page PDF containing the idea summary, overall grade badge, top 3 strengths, market size (if available), business model summary, and a brief competitive positioning statement
6. IF the idea has not been processed by the Market_Analysis_Module, THEN THE Pitch_Deck_Generator SHALL populate market-related slides with estimates derived solely from the Grade_Response data and clearly mark them as "preliminary estimates — run Advanced Market Analysis for refined data"
7. THE Pitch_Deck_Generator SHALL allow the user to select from at least 3 visual themes (e.g., Minimal, Corporate, Bold) that control the color palette, typography, and slide layout of the exported presentation

