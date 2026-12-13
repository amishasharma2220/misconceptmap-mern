import { conceptStates, pickConcept, pickQuestion, summarizeMisconceptions } from "../src/services/selector.js";

const concepts = [
  { slug: "keys", name: "Keys", difficulty: 1, prereqs: [] },
  { slug: "fd", name: "Functional dependencies", difficulty: 2, prereqs: ["keys"] },
  { slug: "nf", name: "Normal forms", difficulty: 3, prereqs: ["fd"] },
  { slug: "theory", name: "No questions yet", difficulty: 1, prereqs: [] },
  { slug: "er", name: "ER model", difficulty: 1, prereqs: ["theory"] },
];
const withQuestions = new Set(["keys", "fd", "nf", "er"]);

describe("conceptStates", () => {
  test("concepts unlock when prerequisites reach 60 percent", () => {
    const states = conceptStates(concepts, new Map([["keys", 0.7]]), withQuestions);
    const by = Object.fromEntries(states.map((s) => [s.slug, s]));
    expect(by.keys.state).toBe("unlocked");
    expect(by.fd.state).toBe("unlocked");
    expect(by.nf.state).toBe("locked");
    expect(by.nf.blockedBy).toEqual(["fd"]);
  });

  test("a prerequisite with no questions does not block", () => {
    const states = conceptStates(concepts, new Map(), withQuestions);
    expect(states.find((s) => s.slug === "er").state).toBe("unlocked");
  });

  test("85 percent or more is mastered", () => {
    const states = conceptStates(concepts, new Map([["keys", 0.9]]), withQuestions);
    expect(states.find((s) => s.slug === "keys").state).toBe("mastered");
  });
});

describe("pickConcept", () => {
  test("picks the weakest unlocked concept, easier first on ties", () => {
    const states = conceptStates(concepts, new Map(), withQuestions);
    const pick = pickConcept(states, withQuestions);
    expect(pick.reason).toBe("weakest");
    expect(["keys", "er"]).toContain(pick.concept.slug);
    expect(pick.concept.difficulty).toBe(1);
  });

  test("an active misconception takes priority", () => {
    const states = conceptStates(concepts, new Map([["keys", 0.7], ["er", 0.3]]), withQuestions);
    const pick = pickConcept(states, withQuestions, new Set(["fd"]));
    expect(pick).toMatchObject({ reason: "misconception", concept: { slug: "fd" } });
  });

  test("ignores a misconception on a locked concept", () => {
    const states = conceptStates(concepts, new Map(), withQuestions);
    expect(pickConcept(states, withQuestions, new Set(["nf"])).reason).toBe("weakest");
  });

  test("falls back to review when everything is mastered", () => {
    const all = new Map([["keys", 0.9], ["fd", 0.95], ["nf", 0.88], ["er", 0.99]]);
    const pick = pickConcept(conceptStates(concepts, all, withQuestions), withQuestions);
    expect(pick).toMatchObject({ reason: "review", concept: { slug: "nf" } });
  });

  test("never picks a concept without questions", () => {
    const pick = pickConcept(conceptStates(concepts, new Map([["er", 0.9], ["keys", 0.9]]), withQuestions), withQuestions);
    expect(pick.concept.slug).not.toBe("theory");
  });
});

describe("pickQuestion", () => {
  const qs = [
    { key: "a", concept: "fd", difficulty: 1 },
    { key: "b", concept: "fd", difficulty: 3 },
    { key: "c", concept: "fd", difficulty: 5 },
    { key: "x", concept: "nf", also: ["keys"], difficulty: 2 },
  ];

  test("prefers unseen questions, closest to the student's level", () => {
    expect(pickQuestion(qs, "fd", 0.5, new Map()).key).toBe("b"); // level 3
    expect(pickQuestion(qs, "fd", 0.1, new Map()).key).toBe("a"); // level 1
  });

  test("then questions answered wrong, before ones answered right", () => {
    const seen = new Map([
      ["a", { correct: true, at: new Date("2026-12-01") }],
      ["b", { correct: false, at: new Date("2026-12-02") }],
      ["c", { correct: true, at: new Date("2026-12-03") }],
    ]);
    expect(pickQuestion(qs, "fd", 0.5, seen).key).toBe("b");
  });

  test("skip avoids repeating the question just shown", () => {
    expect(pickQuestion(qs, "fd", 0.5, new Map(), "b").key).not.toBe("b");
  });

  test("uses 'also' questions when a concept has none of its own", () => {
    expect(pickQuestion(qs, "keys", 0.2, new Map()).key).toBe("x");
  });
});

describe("summarizeMisconceptions", () => {
  const t = (d) => new Date(`2026-12-${String(d).padStart(2, "0")}T10:00:00`);

  test("counts hits and clears after a later correct answer on the same concept", () => {
    const summary = summarizeMisconceptions([
      { concept: "fd", correct: false, misconceptions: ["one-key"], createdAt: t(1) },
      { concept: "fd", correct: false, misconceptions: ["one-key"], createdAt: t(2) },
      { concept: "nf", correct: false, misconceptions: ["3nf-myth"], createdAt: t(3) },
      { concept: "fd", correct: true, misconceptions: [], createdAt: t(4) },
    ]);
    expect(summary).toEqual([
      expect.objectContaining({ slug: "3nf-myth", hits: 1, active: true }),
      expect.objectContaining({ slug: "one-key", hits: 2, active: false }),
    ]);
  });

  test("a correct answer before the misconception does not clear it", () => {
    const [m] = summarizeMisconceptions([
      { concept: "fd", correct: true, misconceptions: [], createdAt: t(1) },
      { concept: "fd", correct: false, misconceptions: ["one-key"], createdAt: t(2) },
    ]);
    expect(m.active).toBe(true);
  });
});
