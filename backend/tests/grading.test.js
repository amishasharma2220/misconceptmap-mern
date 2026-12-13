import { gradeAnswer, publicQuestion } from "../src/services/grading.js";

const mcq = {
  key: "q1", type: "MCQ",
  options: [
    { text: "1", correct: false, misconception: "one-candidate-key" },
    { text: "2", correct: false, misconception: null },
    { text: "3", correct: true, misconception: null },
  ],
};
const msq = {
  key: "q2", type: "MSQ",
  options: [
    { text: "A", correct: true },
    { text: "B", correct: false, misconception: "two-pl-prevents-deadlock" },
    { text: "C", correct: true },
  ],
};
const nat = { key: "q3", type: "NAT", answerMin: 9.5, answerMax: 10.5, options: [] };

describe("MCQ", () => {
  test("correct option", () => {
    expect(gradeAnswer(mcq, { selected: [2] })).toEqual({ correct: true, misconceptions: [], correctOptions: [2] });
  });
  test("wrong option reports its misconception", () => {
    expect(gradeAnswer(mcq, { selected: [0] }).misconceptions).toEqual(["one-candidate-key"]);
  });
  test("wrong option without a tag reports none", () => {
    const r = gradeAnswer(mcq, { selected: [1] });
    expect(r.correct).toBe(false);
    expect(r.misconceptions).toEqual([]);
  });
  test("rejects two options, no option, or an index out of range", () => {
    expect(() => gradeAnswer(mcq, { selected: [0, 2] })).toThrow("exactly one");
    expect(() => gradeAnswer(mcq, { selected: [] })).toThrow("Select an option");
    expect(() => gradeAnswer(mcq, { selected: [7] })).toThrow("does not exist");
  });
});

describe("MSQ", () => {
  test("needs exactly the correct set, in any order", () => {
    expect(gradeAnswer(msq, { selected: [2, 0] }).correct).toBe(true);
    expect(gradeAnswer(msq, { selected: [0] }).correct).toBe(false);
  });
  test("an extra wrong option makes it wrong and reports the misconception", () => {
    const r = gradeAnswer(msq, { selected: [0, 1, 2] });
    expect(r.correct).toBe(false);
    expect(r.misconceptions).toEqual(["two-pl-prevents-deadlock"]);
  });
});

describe("NAT", () => {
  test("accepts anything inside the range, inclusive", () => {
    expect(gradeAnswer(nat, { value: 10 }).correct).toBe(true);
    expect(gradeAnswer(nat, { value: 10.5 }).correct).toBe(true);
    expect(gradeAnswer(nat, { value: 11 }).correct).toBe(false);
  });
  test("needs a number", () => {
    expect(() => gradeAnswer(nat, {})).toThrow("numeric");
  });
});

test("publicQuestion hides answers and misconception tags", () => {
  const pub = publicQuestion({ ...mcq, subject: "DBMS", concept: "c", difficulty: 2, stem: "s" });
  expect(pub.options).toEqual([{ text: "1" }, { text: "2" }, { text: "3" }]);
  expect(JSON.stringify(pub)).not.toMatch(/correct|misconception/);
});
