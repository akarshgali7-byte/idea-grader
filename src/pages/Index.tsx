import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AnalysisResults } from "@/components/AnalysisResults";
import { Loader2, Lightbulb, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const [idea, setIdea] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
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
      <div className="max-w-4xl mx-auto px-4 py-16 sm:py-24">
        {/* Header */}
        <div className="text-center mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            <Lightbulb className="w-4 h-4" />
            AI-Powered Analysis
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground">
            Business Idea
            <span className="text-primary"> Analyzer</span>
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Describe your business idea and get an instant AI-powered analysis with grades across key dimensions.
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
            <div className="flex justify-center pt-4">
              <Button variant="outline" onClick={handleReset} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                Analyze Another Idea
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
