import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnalysisResults } from "@/components/AnalysisResults";
import { Logo } from "@/components/Logo";
import { Loader2, RotateCcw, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PdfPreviewDialog } from "@/components/PdfPreviewDialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CheckCircle2, XCircle, Lightbulb } from "lucide-react";


const Index = () => {
  const [idea, setIdea] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const { toast } = useToast();

  const handleAnalyze = async () => {
    if (idea.trim().length < 10) {
      toast({ title: "Too short", description: "Please describe your idea in more detail.", variant: "destructive" });
      return;
    }

    setLoading(true);
    setAnalysis(null);

    try {
      const { data, error } = await supabase.functions.invoke("analyze-idea", {
        body: { idea: idea.trim() },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setAnalysis(data);
    } catch (e: any) {
      toast({
        title: "Analysis failed",
        description: e.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setIdea("");
    setAnalysis(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Busilyze — AI Business Idea Analyzer & Rating Tool</title>
        <meta name="description" content="Describe your business idea and get an instant A–F rating across market, feasibility, competition, and more. Free AI-powered analysis from Busilyze." />
        <link rel="canonical" href="/" />
        <meta property="og:title" content="Busilyze — AI Business Idea Analyzer & Rating Tool" />
        <meta property="og:description" content="Get an instant A–F rating and expert breakdown for any business idea with Busilyze." />
        <meta property="og:url" content="/" />
      </Helmet>
      <header className="max-w-4xl mx-auto px-4 pt-8">

        <Logo />
      </header>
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
          <div className="max-w-2xl mx-auto space-y-4 animate-in fade-in duration-500">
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

        {/* Results */}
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
    </div>
  );
};

export default Index;
