import { cn } from "@/lib/utils";

const gradeColors: Record<string, string> = {
  A: "bg-grade-a text-background",
  B: "bg-grade-b text-background",
  C: "bg-grade-c text-background",
  D: "bg-grade-d text-background",
  F: "bg-grade-f text-background",
};

interface GradeBadgeProps {
  grade: string;
  size?: "sm" | "lg";
}

export const GradeBadge = ({ grade, size = "sm" }: GradeBadgeProps) => {
  return (
    <span
      className={cn(
        "font-mono font-bold inline-flex items-center justify-center rounded-lg",
        gradeColors[grade] || "bg-muted text-muted-foreground",
        size === "lg" ? "text-5xl w-20 h-20" : "text-xl w-10 h-10"
      )}
    >
      {grade}
    </span>
  );
};
