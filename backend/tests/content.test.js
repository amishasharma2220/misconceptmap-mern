import { loadContent } from "../src/utils/seedContent.js";

// Checks the real YAML content in /content is consistent
describe("question bank content", () => {
  const content = loadContent();

  test("loads all subjects, concepts and questions", () => {
    expect(content.subjects.map((s) => s.code).sort()).toEqual(["DBMS", "DSA", "OS"]);
    expect(content.concepts.length).toBeGreaterThan(50);
    expect(content.questions.length).toBeGreaterThan(50);
  });

  test("every question key is unique", () => {
    const keys = content.questions.map((q) => q.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test("every MCQ has exactly one correct option and every NAT has a range", () => {
    for (const q of content.questions) {
      if (q.type === "MCQ") expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      if (q.type === "NAT") expect(q.answerMin).toBeLessThanOrEqual(q.answerMax);
    }
  });
});
