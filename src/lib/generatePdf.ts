import { jsPDF } from "jspdf";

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

const GRADE_COLORS: Record<string, [number, number, number]> = {
  A: [34, 197, 94],
  B: [132, 204, 22],
  C: [234, 179, 8],
  D: [249, 115, 22],
  F: [239, 68, 68],
};

export function generateAnalysisPdf(analysis: Analysis, idea: string) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentW = pageW - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const text = (
    str: string,
    opts: { size?: number; style?: "normal" | "bold" | "italic"; color?: [number, number, number]; gap?: number } = {},
  ) => {
    const { size = 11, style = "normal", color = [30, 30, 30], gap = 4 } = opts;
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(str, contentW);
    ensureSpace(lines.length * size * 1.2);
    doc.text(lines, margin, y);
    y += lines.length * size * 1.2 + gap;
  };

  const sectionLabel = (label: string) => {
    ensureSpace(28);
    y += 8;
    text(label.toUpperCase(), { size: 9, style: "bold", color: [120, 120, 120], gap: 6 });
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, y - 2, pageW - margin, y - 2);
    y += 6;
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(245, 158, 11);
  doc.text("BUSILYZE", margin, y);
  doc.setTextColor(150, 150, 150);
  doc.setFont("helvetica", "normal");
  doc.text(new Date().toLocaleDateString(), pageW - margin, y, { align: "right" });
  y += 24;

  text("Business Idea Analysis", { size: 22, style: "bold", gap: 16 });

  // Idea
  sectionLabel("The Idea");
  text(idea, { size: 11, color: [60, 60, 60], gap: 12 });

  // Overall
  sectionLabel("Overall Rating");
  const gradeColor = GRADE_COLORS[analysis.overall_grade] || [100, 100, 100];
  doc.setFillColor(...gradeColor);
  doc.roundedRect(margin, y, 50, 50, 6, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(analysis.overall_grade, margin + 25, y + 34, { align: "center" });
  const savedY = y;
  y += 60;
  const summaryLines = doc.splitTextToSize(analysis.overall_summary, contentW - 70);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(40, 40, 40);
  doc.text(summaryLines, margin + 70, savedY + 14);
  y = Math.max(y, savedY + 60 + summaryLines.length * 13);
  y += 8;

  // Sections
  sectionLabel("Dimension Breakdown");
  analysis.sections.forEach((s) => {
    ensureSpace(60);
    const c = GRADE_COLORS[s.grade] || [100, 100, 100];
    doc.setFillColor(...c);
    doc.roundedRect(margin, y, 28, 22, 3, 3, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(s.grade, margin + 14, y + 16, { align: "center" });
    doc.setTextColor(20, 20, 20);
    doc.setFontSize(12);
    doc.text(s.name, margin + 38, y + 16);
    y += 30;
    text(s.analysis, { size: 10, color: [70, 70, 70], gap: 10 });
  });

  const bullets = (label: string, items: string[]) => {
    sectionLabel(label);
    items.forEach((i) => text(`•  ${i}`, { size: 10, color: [60, 60, 60], gap: 4 }));
  };

  bullets("Strengths", analysis.strengths);
  bullets("Risks", analysis.risks);
  bullets("Next Steps", analysis.next_steps);

  // Footer page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text(`Busilyze  ·  Page ${i} of ${pageCount}`, pageW / 2, pageH - 20, { align: "center" });
  }


  return {
    filename: `busilyze-analysis-${Date.now()}.pdf`,
    blob: doc.output("blob") as Blob,
    save: () => doc.save(`busilyze-analysis-${Date.now()}.pdf`),
  };
}

