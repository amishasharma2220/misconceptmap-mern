import { updateMastery, masteryLevel, BKT, MASTERED } from "../src/services/bkt.js";

describe("Bayesian Knowledge Tracing", () => {
  test("a correct answer raises mastery, a wrong one lowers it", () => {
    const up = updateMastery(0.5, true, "MCQ");
    const down = updateMastery(0.5, false, "MCQ");
    expect(up).toBeGreaterThan(0.5);
    expect(down).toBeLessThan(0.5);
  });

  test("matches the hand calculated value", () => {
    // posterior = 0.2*0.9 / (0.2*0.9 + 0.8*0.25) = 0.18 / 0.38 = 0.4737
    // after learning = 0.4737 + 0.5263*0.15 = 0.5526
    expect(updateMastery(BKT.pInit, true, "MCQ")).toBeCloseTo(0.5526, 3);
  });

  test("a correct NAT answer counts for more than a correct MCQ (less guessing)", () => {
    expect(updateMastery(0.3, true, "NAT")).toBeGreaterThan(updateMastery(0.3, true, "MCQ"));
  });

  test("four correct MCQs in a row reach mastery from the start", () => {
    let p = BKT.pInit;
    for (let i = 0; i < 4; i++) p = updateMastery(p, true, "MCQ");
    expect(p).toBeGreaterThanOrEqual(MASTERED);
  });

  test("stays strictly between 0 and 1", () => {
    let p = 0.5;
    for (let i = 0; i < 50; i++) p = updateMastery(p, true, "NAT");
    expect(p).toBeLessThan(1);
    for (let i = 0; i < 50; i++) p = updateMastery(p, false, "MCQ");
    expect(p).toBeGreaterThan(0);
  });

  test("levels", () => {
    expect(masteryLevel(0.9)).toBe("mastered");
    expect(masteryLevel(0.7)).toBe("ready");
    expect(masteryLevel(0.2)).toBe("learning");
  });
});
