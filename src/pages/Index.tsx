import { useState, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnalysisResults } from "@/components/AnalysisResults";
import { Layout } from "@/components/Layout";
import { Loader2, RotateCcw, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PdfPreviewDialog } from "@/components/PdfPreviewDialog";
import { validateIdea } from "@/lib/validationUtils";
import { validateGradeResponse } from "@/lib/gradeUtils";

/** Maximum number of automatic retries for 503/504 errors */
const MAX_RETRIES = 2;

/** Base delay in milliseconds for exponential backoff (doubles each retry) */
const BASE_RETRY_DELAY_MS = 2000;

/** Client-side request timeout in milliseconds */
const REQUEST_TIMEOUT_MS = 60000;

/**
 * Sleeps for the given number of milliseconds.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Determines if an error/response status indicates a retryable condition (503 or 504).
 */
function isRetryableError(error: any): boolean {
  if (!error) return false;
  // Check for HTTP status code in various error shapes
  const status = error.status || error.statusCode || error.code;
  if (status === 503 || status === 504) return true;
  // Check for error message patterns indicating 503/504
  const msg = (error.message || "").toLowerCase();
  if (msg.includes("503") || msg.includes("504") || msg.includes("unavailable") || msg.includes("gateway timeout")) {
    return true;
  }
  return false;
}

const Index = () => {
  const [idea, setIdea] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { toast } = useToast();

  const handleAnalyze = async () => {
    // Run full client-side validation pipeline before calling the Edge Function
    const validation = validateIdea(idea);
    if (!validation.valid) {
      toast({
        title: "Validation Error",
        description: validation.error || "Please check your input.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setAnalysis(null);

    let lastError: any = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      // Wait with exponential backoff before retrying (skip on first attempt)
      if (attempt > 0) {
        const delay = BASE_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
        await sleep(delay);
      }

      // Create a new AbortController for this attempt
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // Set up timeout to abort the request after 60 seconds
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        const { data, error } = await supabase.functions.invoke("analyze-idea", {
          body: { idea: validation.sanitized },
          headers: {
            // Signal is not directly supported by supabase-js invoke,
            // but we handle the abort via the timeout mechanism
          },
        });

        clearTimeout(timeoutId);

        // Check if aborted
        if (controller.signal.aborted) {
          throw new DOMException("The operation was aborted.", "AbortError");
        }

        if (error) {
          // Check if this is a retryable error
          if (isRetryableError(error) && attempt < MAX_RETRIES) {
            lastError = error;
            continue;
          }
          throw error;
        }

        if (data?.error) {
          const dataError = { message: data.error, status: data.status || data.statusCode };
          if (isRetryableError(dataError) && attempt < MAX_RETRIES) {
            lastError = dataError;
            continue;
          }
          throw new Error(data.error);
        }

        // Validate the response conforms to Grade_Response schema
        if (!validateGradeResponse(data)) {
          // If the response is malformed and we can retry, do so
          if (attempt < MAX_RETRIES) {
            lastError = new Error("Malformed response from analysis service.");
            continue;
          }
          toast({
            title: "Invalid Response",
            description: "We received an unexpected response format. Please try again.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Success: set analysis and exit retry loop
        setAnalysis(data);
        setLoading(false);
        return;
      } catch (e: any) {
        clearTimeout(timeoutId);

        // Handle abort/timeout specifically
        if (e.name === "AbortError" || controller.signal.aborted) {
          toast({
            title: "Request Timeout",
            description: "Analysis is taking longer than expected. Please try again.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Check if retryable
        if (isRetryableError(e) && attempt < MAX_RETRIES) {
          lastError = e;
          continue;
        }

        // Non-retryable error or exhausted retries
        lastError = e;
        break;
      }
    }

    // All retries exhausted or non-retryable error encountered
    toast({
      title: "Analysis failed",
      description: lastError?.message || "Something went wrong. Please try again.",
      variant: "destructive",
    });
    setLoading(false);
  };

  const handleReset = () => {
    // Abort any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIdea("");
    setAnalysis(null);
    setLoading(false);
  };

  return (
    <Layout>
      <Helmet>
        <title>Busilyze — AI Business Idea Analyzer & Rating Tool</title>
        <meta name="description" content="Describe your business idea and get an instant A–F rating across market, feasibility, competition, and more. Free AI-powered analysis from Busilyze." />
        <link rel="canonical" href="/" />
        <meta property="og:title" content="Busilyze — AI Business Idea Analyzer & Rating Tool" />
        <meta property="og:description" content="Get an instant A–F rating and expert breakdown for any business idea with Busilyze." />
        <meta property="og:url" content="/" />
      </Helmet>
      <div className="max-w-4xl mx-auto px-4 py-12 sm:py-20">
        <div className="text-center mb-12 space-y-6">
          <h1 className="font-serif text-5xl sm:text-7xl leading-[1.05] tracking-tight text-foreground">
            Precision <span className="italic font-light text-muted-foreground">analysis</span><br />
            for ambitious ideas.
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-lg leading-relaxed">
            Describe your business idea and receive an instant editorial-grade rating from A to F across the dimensions that decide whether ventures succeed.
          </p>
        </div>

        {/* Input */}
        {!analysis && (
          <div className="max-w-2xl mx-auto animate-in fade-in duration-500 space-y-4">
            <Textarea
              placeholder="Describe your business idea here... e.g. 'A subscription service that delivers personalized vitamin packs based on DNA analysis and health goals.'"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              className="min-h-[160px] bg-card border-border/50 text-foreground placeholder:text-muted-foreground resize-none text-base"
              disabled={loading}
            />
            <Button
              onClick={handleAnalyze}
              disabled={loading || idea.trim().length < 10}
              className="w-full h-12 text-base font-semibold"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing your idea...
                </>
              ) : (
                "Analyze My Idea"
              )}
            </Button>
          </div>
        )}

        {analysis && (
          <div className="space-y-6">
            <AnalysisResults analysis={analysis} />
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <Button onClick={() => setPreviewOpen(true)} className="gap-2">
                <Download className="w-4 h-4" />
                Preview &amp; Download PDF
              </Button>
              <Button variant="outline" onClick={handleReset} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                Analyze Another Idea
              </Button>
            </div>
            <PdfPreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} analysis={analysis} idea={idea} />
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Index;
