// Grades one answer. Returns whether it is correct and which misconceptions it shows.

export function gradeAnswer(question, { selected = [], value = null }) {
  if (question.type === "NAT") {
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new Error("A numeric answer is required");
    }
    const correct = value >= question.answerMin && value <= question.answerMax;
    return { correct, misconceptions: [], correctOptions: [] };
  }

  const n = question.options.length;
  const picked = [...new Set(selected)].sort((a, b) => a - b);
  if (picked.length === 0) throw new Error("Select an option");
  if (picked.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) {
    throw new Error("Selected option does not exist");
  }
  if (question.type === "MCQ" && picked.length !== 1) {
    throw new Error("Select exactly one option");
  }

  const correctOptions = question.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0);
  // MSQ is only correct if exactly the right set is chosen, as in GATE (no partial marks)
  const correct = picked.length === correctOptions.length && picked.every((i, k) => i === correctOptions[k]);

  const misconceptions = picked
    .map((i) => question.options[i].misconception)
    .filter(Boolean);

  return { correct, misconceptions: [...new Set(misconceptions)], correctOptions };
}

// What the student is allowed to see before answering: no correct flags, no misconception tags
export function publicQuestion(q) {
  return {
    key: q.key,
    subject: q.subject,
    concept: q.concept,
    type: q.type,
    difficulty: q.difficulty,
    stem: q.stem,
    options: q.type === "NAT" ? [] : q.options.map((o) => ({ text: o.text })),
  };
}
