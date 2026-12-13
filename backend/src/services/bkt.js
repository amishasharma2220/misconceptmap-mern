// Bayesian Knowledge Tracing (Corbett and Anderson, 1994).
// pKnown = probability the student has learned the concept.
// After each answer we update it with Bayes' rule, then allow for learning.

export const BKT = {
  pInit: 0.2, // prior before any attempt
  pLearn: 0.15, // chance of learning the concept from one practice question
  pSlip: 0.1, // knows it but answers wrong
};

// Chance of guessing right without knowing, by question type
export const GUESS = { MCQ: 0.25, MSQ: 0.1, NAT: 0.05 };

export const MASTERED = 0.85; // treat as mastered at or above this
export const READY = 0.6; // prerequisites need at least this to unlock a concept

export function updateMastery(pKnown, correct, type = "MCQ", params = BKT) {
  const guess = GUESS[type] ?? GUESS.MCQ;
  const slip = params.pSlip;

  const posterior = correct
    ? (pKnown * (1 - slip)) / (pKnown * (1 - slip) + (1 - pKnown) * guess)
    : (pKnown * slip) / (pKnown * slip + (1 - pKnown) * (1 - guess));

  const next = posterior + (1 - posterior) * params.pLearn;
  return Math.min(0.999, Math.max(0.001, next));
}

export function masteryLevel(pKnown) {
  if (pKnown >= MASTERED) return "mastered";
  if (pKnown >= READY) return "ready";
  return "learning";
}
