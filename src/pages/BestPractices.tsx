import { Helmet } from "react-helmet-async";
import { CheckCircle2, XCircle, Lightbulb } from "lucide-react";
import { Layout } from "@/components/Layout";

const BestPractices = () => {
  return (
    <Layout>
      <Helmet>
        <title>Idea Prompt Best Practices — Busilyze</title>
        <meta name="description" content="Learn how to write clear, gradeable business idea prompts so Busilyze can give you the most accurate A–F analysis." />
        <link rel="canonical" href="/best-practices" />
        <meta property="og:title" content="Idea Prompt Best Practices — Busilyze" />
        <meta property="og:description" content="Learn how to write clear, gradeable business idea prompts for Busilyze." />
        <meta property="og:url" content="/best-practices" />
      </Helmet>
      <div className="max-w-4xl mx-auto px-4 py-12 sm:py-20">
        <div className="text-center mb-12 space-y-4">
          <h1 className="font-serif text-4xl sm:text-5xl leading-tight tracking-tight text-foreground">
            Idea Prompt Best Practices
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg leading-relaxed">
            The model rates what you tell it. Vague ideas get vague grades. Use these guidelines to get a sharper, more accurate analysis.
          </p>
        </div>

        <article className="bg-card border border-border/50 rounded-lg p-6 sm:p-8 space-y-8">
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-foreground font-semibold text-xl">
              <Lightbulb className="w-5 h-5 text-primary" />
              Include the essentials
            </h2>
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
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <XCircle className="w-4 h-4 text-grade-f" />
                Too vague
              </h3>
              <p className="text-sm text-muted-foreground italic">"An AI app for fitness."</p>
            </div>
            <div className="space-y-2 rounded-md border border-border/50 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CheckCircle2 className="w-4 h-4 text-grade-a" />
                Sharp & gradeable
              </h3>
              <p className="text-sm text-muted-foreground italic">
                "A $19/mo iOS app for women over 40 in the US that uses wearable data to generate weekly strength-training plans, with optional coach review for $49/mo."
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-foreground font-semibold text-xl">
              <CheckCircle2 className="w-5 h-5 text-grade-b" />
              Tips for accuracy
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed pl-6 list-disc marker:text-primary/60">
              <li>Use the present tense — "the market is", not "in 2024 the market was".</li>
              <li>Skip name-dropping competitors unless it sharpens positioning. The model will surface competition on its own.</li>
              <li>Mention regulated industries explicitly (health, finance, legal) — it heavily influences feasibility.</li>
              <li>If you have traction (waitlist, pilots, LOIs), include it. It changes the risk profile.</li>
              <li>Keep it to 2–6 sentences. Long pitches dilute the signal more than they add to it.</li>
            </ul>
          </section>

          <section className="space-y-3 border-t border-border/50 pt-6">
            <h2 className="flex items-center gap-2 text-foreground font-semibold text-xl">
              <XCircle className="w-5 h-5 text-grade-d" />
              Things to avoid
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed pl-6 list-disc marker:text-primary/60">
              <li>Anchoring claims to a specific year ("in 2024…") — the model has a training cutoff and may echo stale dates.</li>
              <li>Marketing fluff ("revolutionary", "disruptive", "next-gen"). Strip it out.</li>
              <li>Asking the model to "be nice" or "rate generously" — it skews the grade and defeats the point.</li>
              <li>Combining three ideas into one prompt. Analyze them separately for a clean read.</li>
            </ul>
          </section>
        </article>
      </div>
    </Layout>
  );
};

export default BestPractices;
