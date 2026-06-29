import { describe, it, expect } from "vitest";
import {
  validateGradeResponse,
  gradeToNumeric,
  getGradeColor,
  getGradeBgColor,
} from "./gradeUtils";

describe("gradeUtils", () => {
  describe("validateGradeResponse", () => {
    const validResponse = {
      overall_grade: "A",
      overall_summary: "This is a strong idea.",
      sections: [
        { name: "Market Potential", grade: "A", analysis: "Large TAM." },
        { name: "Feasibility", grade: "B", analysis: "Feasible with investment." },
      ],
      strengths: ["Strong market fit"],
      risks: ["High competition"],
      next_steps: ["Validate with customers"],
    };

    it("should return true for a valid GradeResponse", () => {
      expect(validateGradeResponse(validResponse)).toBe(true);
    });

    it("should return false for null", () => {
      expect(validateGradeResponse(null)).toBe(false);
    });

    it("should return false for undefined", () => {
      expect(validateGradeResponse(undefined)).toBe(false);
    });

    it("should return false for non-object types", () => {
      expect(validateGradeResponse("string")).toBe(false);
      expect(validateGradeResponse(42)).toBe(false);
      expect(validateGradeResponse(true)).toBe(false);
    });

    it("should return false for invalid overall_grade", () => {
      expect(
        validateGradeResponse({ ...validResponse, overall_grade: "E" })
      ).toBe(false);
      expect(
        validateGradeResponse({ ...validResponse, overall_grade: "" })
      ).toBe(false);
      expect(
        validateGradeResponse({ ...validResponse, overall_grade: 5 })
      ).toBe(false);
    });

    it("should return false for empty overall_summary", () => {
      expect(
        validateGradeResponse({ ...validResponse, overall_summary: "" })
      ).toBe(false);
      expect(
        validateGradeResponse({ ...validResponse, overall_summary: "   " })
      ).toBe(false);
    });

    it("should return false for empty sections array", () => {
      expect(
        validateGradeResponse({ ...validResponse, sections: [] })
      ).toBe(false);
    });

    it("should return false for sections with missing fields", () => {
      expect(
        validateGradeResponse({
          ...validResponse,
          sections: [{ name: "", grade: "A", analysis: "text" }],
        })
      ).toBe(false);
      expect(
        validateGradeResponse({
          ...validResponse,
          sections: [{ name: "Market", grade: "", analysis: "text" }],
        })
      ).toBe(false);
      expect(
        validateGradeResponse({
          ...validResponse,
          sections: [{ name: "Market", grade: "A", analysis: "" }],
        })
      ).toBe(false);
    });

    it("should return false if strengths is not an array", () => {
      expect(
        validateGradeResponse({ ...validResponse, strengths: "not array" })
      ).toBe(false);
    });

    it("should return false if strengths contains non-strings", () => {
      expect(
        validateGradeResponse({ ...validResponse, strengths: [123] })
      ).toBe(false);
    });

    it("should return false if risks is not an array", () => {
      expect(
        validateGradeResponse({ ...validResponse, risks: null })
      ).toBe(false);
    });

    it("should return false if next_steps is not an array", () => {
      expect(
        validateGradeResponse({ ...validResponse, next_steps: undefined })
      ).toBe(false);
    });

    it("should allow empty arrays for strengths, risks, and next_steps", () => {
      expect(
        validateGradeResponse({
          ...validResponse,
          strengths: [],
          risks: [],
          next_steps: [],
        })
      ).toBe(true);
    });

    it("should accept all valid grade letters (A, B, C, D, F)", () => {
      for (const grade of ["A", "B", "C", "D", "F"]) {
        expect(
          validateGradeResponse({ ...validResponse, overall_grade: grade })
        ).toBe(true);
      }
    });
  });

  describe("gradeToNumeric", () => {
    it("should return 4 for A", () => {
      expect(gradeToNumeric("A")).toBe(4);
    });

    it("should return 3 for B", () => {
      expect(gradeToNumeric("B")).toBe(3);
    });

    it("should return 2 for C", () => {
      expect(gradeToNumeric("C")).toBe(2);
    });

    it("should return 1 for D", () => {
      expect(gradeToNumeric("D")).toBe(1);
    });

    it("should return 0 for F", () => {
      expect(gradeToNumeric("F")).toBe(0);
    });

    it("should handle lowercase input", () => {
      expect(gradeToNumeric("a")).toBe(4);
      expect(gradeToNumeric("f")).toBe(0);
    });

    it("should return -1 for invalid grades", () => {
      expect(gradeToNumeric("E")).toBe(-1);
      expect(gradeToNumeric("Z")).toBe(-1);
      expect(gradeToNumeric("")).toBe(-1);
    });
  });

  describe("getGradeColor", () => {
    it("should return green for A", () => {
      expect(getGradeColor("A")).toBe("text-green-600");
    });

    it("should return lime for B", () => {
      expect(getGradeColor("B")).toBe("text-lime-600");
    });

    it("should return yellow for C", () => {
      expect(getGradeColor("C")).toBe("text-yellow-600");
    });

    it("should return orange for D", () => {
      expect(getGradeColor("D")).toBe("text-orange-600");
    });

    it("should return red for F", () => {
      expect(getGradeColor("F")).toBe("text-red-600");
    });

    it("should handle lowercase", () => {
      expect(getGradeColor("a")).toBe("text-green-600");
    });

    it("should return muted for unknown grades", () => {
      expect(getGradeColor("X")).toBe("text-muted-foreground");
    });
  });

  describe("getGradeBgColor", () => {
    it("should return green bg for A", () => {
      expect(getGradeBgColor("A")).toBe("bg-green-100");
    });

    it("should return red bg for F", () => {
      expect(getGradeBgColor("F")).toBe("bg-red-100");
    });

    it("should return muted bg for unknown grades", () => {
      expect(getGradeBgColor("X")).toBe("bg-muted");
    });
  });
});
