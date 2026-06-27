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
          <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
            <Tabs defaultValue="analyze" className="w-full">
              <TabsList className="grid grid-cols-2 w-full mb-6 bg-card border border-border/50">
                <TabsTrigger value="analyze">Analyze Idea</TabsTrigger>
                <TabsTrigger value="best-practices">Idea Prompt Best Practices</TabsTrigger>
              </TabsList>

              <TabsContent value="analyze" className="space-y-4">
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
              </TabsContent>

              <TabsContent value="best-practices">
                <article className="bg-card border border-border/50 rounded-lg p-6 sm:p-8 space-y-8">
                  <header className="space-y-2">
                    <h2 className="font-serif text-3xl text-foreground">How to write a prompt Busilyze can actually grade well</h2>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      The model rates what you tell it. Vague ideas get vague grades. Use these guidelines to get a sharper, more accurate analysis.
                    </p>
                  </header>

                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-foreground font-semibold">
                      <Lightbulb className="w-4 h-4 text-primary" />
                      Include the essentials
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed pl-6 list-disc marker:text-primary/60">
                      <li><span className="text-foreground font-medium">Who it's for</span> — the specific customer or segment (not "everyone").</li>
                      <li><span className="text-foreground font-medium">The problem</span> — what pain or job-to-be-done you're solving.</li>
                      <li><span className="text-foreground font-medium">The solution</span> — what the product or service actually does.</li>
                      <li><span className="text-foreground font-medium">How it makes money</span> — pricing model, subscription, transaction fee, etc.</li>
                      <li><span className="text-foreground font-medium">Why now / your edge</span> — tech shift, regulation, distribution advantage, unique data.</li>
                      <li><span className="text-foreground font-medium">Geography or channel</span> — where you'll launch and how you'll reach customers.</li>
                    </ul>
                  </section>

                  <section className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2 rounded-md border border-border/50 p-4">
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <XCircle className="w-4 h-4 text-grade-f" />
                        Too vague
                      </h4>
                      <p className="text-sm text-muted-foreground italic">"An AI app for fitness."</p>
                    </div>
                    <div className="space-y-2 rounded-md border border-border/50 p-4">
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <CheckCircle2 className="w-4 h-4 text-grade-a" />
                        Sharp & gradeable
                      </h4>
                      <p className="text-sm text-muted-foreground italic">
                        "A $19/mo iOS app for women over 40 in the US that uses wearable data to generate weekly strength-training plans, with optional coach review for $49/mo."
                      </p>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="flex items-center gap-2 text-foreground font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-grade-b" />
                      Tips for accuracy
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed pl-6 list-disc marker:text-primary/60">
                      <li>Use the present tense — "the market is", not "in 2024 the market was".</li>
                      <li>Skip name-dropping competitors unless it sharpens positioning. The model will surface competition on its own.</li>
                      <li>Mention regulated industries explicitly (health, finance, legal) — it heavily influences feasibility.</li>
                      <li>If you have traction (waitlist, pilots, LOIs), include it. It changes the risk profile.</li>
                      <li>Keep it to 2–6 sentences. Long pitches dilute the signal more than they add to it.</li>
                    </ul>
                  </section>

                  <section className="space-y-3 border-t border-border/50 pt-6">
                    <h3 className="flex items-center gap-2 text-foreground font-semibold">
                      <XCircle className="w-4 h-4 text-grade-d" />
                      Things to avoid
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed pl-6 list-disc marker:text-primary/60">
                      <li>Anchoring claims to a specific year ("in 2024…") — the model has a training cutoff and may echo stale dates.</li>
                      <li>Marketing fluff ("revolutionary", "disruptive", "next-gen"). Strip it out.</li>
                      <li>Asking the model to "be nice" or "rate generously" — it skews the grade and defeats the point.</li>
                      <li>Combining three ideas into one prompt. Analyze them separately for a clean read.</li>
                    </ul>
                  </section>
                </article>
              </TabsContent>
            </Tabs>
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
    </div>
  );
};

export default Index;
