/**
 * Grade_Response parsing, validation, and utility functions.
 *
 * This module provides schema validation for the Grade_Response payload
 * returned by the Analysis Engine, grade-to-numeric conversions for delta
 * calculations, and UI color mapping for grade badges.
 */

/** Valid grade letters */
const VALID_GRADES = ["A", "B", "C", "D", "F"] as const;
type GradeLetter = (typeof VALID_GRADES)[number];

/** A single dimension section within the Grade_Response */
export interface DimensionSection {
  name: string;
  grade: string;
  analysis: string;
  weight?: number;
}

/** The structured JSON payload returned by the Analysis Engine */
export interface GradeResponse {
  overall_grade: GradeLetter;
  overall_summary: string;
  sections: DimensionSection[];
  strengths: string[];
  risks: string[];
  next_steps: string[];
  vertical_insights?: string[];
}

/**
 * Validates that a parsed object conforms to the GradeResponse schema.
 *
 * Checks:
 * - overall_grade is one of A, B, C, D, F
 * - overall_summary is a non-empty string
 * - sections is a non-empty array with valid structure
 * - strengths, risks, next_steps are arrays of strings
 */
export function validateGradeResponse(data: unknown): data is GradeResponse {
  if (data === null || data === undefined || typeof data !== "object") {
    return false;
  }

  const obj = data as Record<string, unknown>;

  // Validate overall_grade
  if (
    typeof obj.overall_grade !== "string" ||
    !VALID_GRADES.includes(obj.overall_grade as GradeLetter)
  ) {
    return false;
  }

  // Validate overall_summary
  if (typeof obj.overall_summary !== "string" || obj.overall_summary.trim().length === 0) {
    return false;
  }

  // Validate sections array
  if (!Array.isArray(obj.sections) || obj.sections.length === 0) {
    return false;
  }

  for (const section of obj.sections) {
    if (section === null || typeof section !== "object") {
      return false;
    }
    const s = section as Record<string, unknown>;
    if (typeof s.name !== "string" || s.name.trim().length === 0) {
      return false;
    }
    if (typeof s.grade !== "string" || s.grade.trim().length === 0) {
      return false;
    }
    if (typeof s.analysis !== "string" || s.analysis.trim().length === 0) {
      return false;
    }
  }

  // Validate strengths array
  if (!Array.isArray(obj.strengths)) {
    return false;
  }
  for (const item of obj.strengths) {
    if (typeof item !== "string") {
      return false;
    }
  }

  // Validate risks array
  if (!Array.isArray(obj.risks)) {
    return false;
  }
  for (const item of obj.risks) {
    if (typeof item !== "string") {
      return false;
    }
  }

  // Validate next_steps array
  if (!Array.isArray(obj.next_steps)) {
    return false;
  }
  for (const item of obj.next_steps) {
    if (typeof item !== "string") {
      return false;
    }
  }

  return true;
}

/**
 * Converts a grade letter to its numeric value.
 * A=4, B=3, C=2, D=1, F=0.
 * Returns -1 for invalid grades.
 */
export function gradeToNumeric(grade: string): number {
  switch (grade.toUpperCase()) {
    case "A":
      return 4;
    case "B":
      return 3;
    case "C":
      return 2;
    case "D":
      return 1;
    case "F":
      return 0;
    default:
      return -1;
  }
}

/**
 * Returns a Tailwind-compatible color class for the given grade letter.
 * Used for UI badge rendering.
 *
 * - A → green
 * - B → yellow-green (lime)
 * - C → yellow
 * - D → orange
 * - F → red
 */
export function getGradeColor(grade: string): string {
  switch (grade.toUpperCase()) {
    case "A":
      return "text-green-600";
    case "B":
      return "text-lime-600";
    case "C":
      return "text-yellow-600";
    case "D":
      return "text-orange-600";
    case "F":
      return "text-red-600";
    default:
      return "text-muted-foreground";
  }
}

/**
 * Returns a background color class for grade badges.
 */
export function getGradeBgColor(grade: string): string {
  switch (grade.toUpperCase()) {
    case "A":
      return "bg-green-100";
    case "B":
      return "bg-lime-100";
    case "C":
      return "bg-yellow-100";
    case "D":
      return "bg-orange-100";
    case "F":
      return "bg-red-100";
    default:
      return "bg-muted";
  }
}
