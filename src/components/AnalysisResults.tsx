import { GradeBadge } from "./GradeBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";

interface Section {
  name: string;
  grade: string;
  analysis: string;
}

interface Analysis {
  overall_grade: string;
  overall_summary: string;
  sections: Section[];
  strengths: string[];
  risks: string[];
  next_steps: string[];
}

export const AnalysisResults = ({ analysis }: { analysis: Analysis }) => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Overall Grade */}
      <section className="text-center space-y-4">
        <h2 className="text-sm font-medium tracking-widest uppercase text-muted-foreground">Overall Rating</h2>
        <GradeBadge grade={analysis.overall_grade} size="lg" />
        <p className="text-foreground/80 max-w-2xl mx-auto leading-relaxed">
          {analysis.overall_summary}
        </p>
      </section>

      {/* Section Grades */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium tracking-widest uppercase text-muted-foreground">Dimension Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.sections.map((section) => (
            <Card key={section.name} className="bg-card border-border/50">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold text-card-foreground">
                    <h3 className="m-0 text-base font-semibold">{section.name}</h3>
                  </CardTitle>
                  <GradeBadge grade={section.grade} />
                </div>

              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{section.analysis}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Strengths, Risks, Next Steps */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium tracking-widest uppercase text-muted-foreground">Insights &amp; Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <Card className="bg-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2 text-card-foreground">
              <CheckCircle className="w-4 h-4 text-grade-a" /> Strengths
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analysis.strengths.map((s, i) => (
              <p key={i} className="text-sm text-muted-foreground">• {s}</p>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2 text-card-foreground">
              <AlertTriangle className="w-4 h-4 text-grade-d" /> Risks
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analysis.risks.map((r, i) => (
              <p key={i} className="text-sm text-muted-foreground">• {r}</p>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2 text-card-foreground">
              <ArrowRight className="w-4 h-4 text-primary" /> Next Steps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analysis.next_steps.map((n, i) => (
              <p key={i} className="text-sm text-muted-foreground">• {n}</p>
            ))}
          </CardContent>
        </Card>
        </div>
      </section>
    </div>
  );
};
