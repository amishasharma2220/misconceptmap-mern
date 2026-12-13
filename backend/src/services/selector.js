import { MASTERED, READY, BKT } from "./bkt.js";

// Works out, for every concept in a subject, whether it is locked, unlocked or mastered.
// A prerequisite that has no questions in the bank cannot be practised, so it never blocks.
export function conceptStates(concepts, masteryBySlug, conceptsWithQuestions) {
  const p = (slug) => masteryBySlug.get(slug) ?? BKT.pInit;
  return concepts.map((c) => {
    const blocking = c.prereqs.filter((pre) => conceptsWithQuestions.has(pre) && p(pre) < READY);
    const pKnown = p(c.slug);
    let state = "unlocked";
    if (pKnown >= MASTERED) state = "mastered";
    else if (blocking.length) state = "locked";
    return { ...c, pKnown, state, blockedBy: blocking };
  });
}

// Chooses which concept to practise next.
// 1. An unlocked, unmastered concept where the student recently showed a misconception
// 2. Otherwise the unlocked concept with the lowest mastery (easier concepts first on ties)
// 3. Otherwise, everything practisable is mastered or locked: review the weakest one
export function pickConcept(states, conceptsWithQuestions, activeMisconceptionConcepts = new Set()) {
  const practisable = states.filter((s) => conceptsWithQuestions.has(s.slug));
  if (practisable.length === 0) return null;

  const open = practisable.filter((s) => s.state === "unlocked");
  const byWeakest = (a, b) => a.pKnown - b.pKnown || a.difficulty - b.difficulty;

  const fixFirst = open.filter((s) => activeMisconceptionConcepts.has(s.slug)).sort(byWeakest);
  if (fixFirst.length) return { concept: fixFirst[0], reason: "misconception" };

  if (open.length) return { concept: [...open].sort(byWeakest)[0], reason: "weakest" };

  return { concept: [...practisable].sort(byWeakest)[0], reason: "review" };
}

// Chooses a question within the concept.
// Prefers questions never tried, then ones answered wrong, then the least recently seen.
// Among equals, picks the difficulty closest to the student's level.
// lastAttempt: Map questionKey -> { correct, at }
export function pickQuestion(questions, conceptSlug, pKnown, lastAttempt, skipKey = null) {
  let pool = questions.filter((q) => q.concept === conceptSlug);
  if (pool.length === 0) pool = questions.filter((q) => q.also?.includes(conceptSlug));
  if (pool.length > 1 && skipKey) pool = pool.filter((q) => q.key !== skipKey);
  if (pool.length === 0) return null;

  const target = 1 + Math.round(pKnown * 4); // difficulty 1 to 5
  const rank = (q) => {
    const a = lastAttempt.get(q.key);
    if (!a) return 0; // unseen
    if (!a.correct) return 1; // got it wrong before
    return 2;
  };
  const seenAt = (q) => lastAttempt.get(q.key)?.at?.getTime?.() ?? 0;

  return [...pool].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      seenAt(a) - seenAt(b) ||
      Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target) ||
      a.key.localeCompare(b.key)
  )[0];
}

// attempts sorted oldest first -> misconception summary.
// A misconception is "active" until the student answers a question on the same
// concept correctly after the last time it showed up.
export function summarizeMisconceptions(attempts) {
  const map = new Map();
  for (const a of attempts) {
    for (const slug of a.misconceptions || []) {
      const m = map.get(slug) || { slug, concept: a.concept, hits: 0, firstSeen: a.createdAt };
      m.hits += 1;
      m.lastSeen = a.createdAt;
      m.active = true;
      map.set(slug, m);
    }
    if (a.correct) {
      for (const m of map.values()) {
        if (m.concept === a.concept && new Date(a.createdAt) > new Date(m.lastSeen)) m.active = false;
      }
    }
  }
  return [...map.values()].sort((a, b) => Number(b.active) - Number(a.active) || b.hits - a.hits);
}
