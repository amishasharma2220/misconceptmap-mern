import Subject from "../models/Subject.js";
import Concept from "../models/Concept.js";
import Misconception from "../models/Misconception.js";
import Question from "../models/Question.js";
import Attempt from "../models/Attempt.js";
import Mastery from "../models/Mastery.js";
import ApiError from "../utils/ApiError.js";
import { BKT, MASTERED, updateMastery } from "../services/bkt.js";
import { gradeAnswer, publicQuestion } from "../services/grading.js";
import { conceptStates, pickConcept, pickQuestion, summarizeMisconceptions } from "../services/selector.js";

async function masteryMap(userId) {
  const rows = await Mastery.find({ user: userId }).lean();
  return new Map(rows.map((m) => [m.concept, m.pKnown]));
}

async function subjectOrThrow(code) {
  const subject = await Subject.findOne({ code }).lean();
  if (!subject) throw new ApiError(404, `Subject ${code} not found`);
  return subject;
}

// Concepts of one subject with this user's state on each
async function subjectStates(userId, code) {
  const [concepts, questionConcepts, mastery] = await Promise.all([
    Concept.find({ subject: code }).lean(),
    Question.distinct("concept", { subject: code }),
    masteryMap(userId),
  ]);
  const withQuestions = new Set(questionConcepts);
  return { states: conceptStates(concepts, mastery, withQuestions), withQuestions };
}

// GET /api/subjects
export async function listSubjects(req, res) {
  const [subjects, concepts, counts, mastery] = await Promise.all([
    Subject.find().sort({ name: 1 }).lean(),
    Concept.find().select("slug subject").lean(),
    Question.aggregate([{ $group: { _id: "$subject", n: { $sum: 1 } } }]),
    masteryMap(req.user._id),
  ]);
  const questionCount = new Map(counts.map((c) => [c._id, c.n]));

  res.json({
    subjects: subjects.map((s) => {
      const mine = concepts.filter((c) => c.subject === s.code);
      const ps = mine.map((c) => mastery.get(c.slug) ?? BKT.pInit);
      return {
        code: s.code,
        name: s.name,
        concepts: mine.length,
        questions: questionCount.get(s.code) || 0,
        mastered: ps.filter((p) => p >= MASTERED).length,
        averageMastery: ps.length ? Math.round((ps.reduce((a, b) => a + b, 0) / ps.length) * 100) : 0,
      };
    }),
  });
}

// GET /api/subjects/:code/concepts
export async function subjectConcepts(req, res) {
  const subject = await subjectOrThrow(req.params.code);
  const { states, withQuestions } = await subjectStates(req.user._id, subject.code);
  res.json({
    subject,
    concepts: states
      .sort((a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name))
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        difficulty: c.difficulty,
        prereqs: c.prereqs,
        blockedBy: c.blockedBy,
        state: c.state,
        mastery: Math.round(c.pKnown * 100),
        hasQuestions: withQuestions.has(c.slug),
      })),
  });
}

// GET /api/practice/next?subject=DBMS&skip=<questionKey>
export async function nextQuestion(req, res) {
  const { subject: code, skip } = req.query;
  await subjectOrThrow(code);
  const userId = req.user._id;

  const [{ states, withQuestions }, questions, attempts] = await Promise.all([
    subjectStates(userId, code),
    Question.find({ subject: code }).lean(),
    Attempt.find({ user: userId, subject: code }).sort({ createdAt: 1 }).lean(),
  ]);

  const active = summarizeMisconceptions(attempts).filter((m) => m.active);
  const pick = pickConcept(states, withQuestions, new Set(active.map((m) => m.concept)));
  if (!pick) throw new ApiError(404, "No questions available for this subject yet");

  const lastAttempt = new Map();
  for (const a of attempts) lastAttempt.set(a.questionKey, { correct: a.correct, at: new Date(a.createdAt) });

  const question = pickQuestion(questions, pick.concept.slug, pick.concept.pKnown, lastAttempt, skip);

  res.json({
    question: publicQuestion(question),
    concept: { slug: pick.concept.slug, name: pick.concept.name, mastery: Math.round(pick.concept.pKnown * 100) },
    reason: pick.reason,
  });
}

// POST /api/practice/answer  { questionKey, selected?: number[], value?: number }
export async function submitAnswer(req, res) {
  const { questionKey, selected, value } = req.body;
  const question = await Question.findOne({ key: questionKey }).lean();
  if (!question) throw new ApiError(404, "Question not found");

  let result;
  try {
    result = gradeAnswer(question, { selected, value });
  } catch (err) {
    throw new ApiError(400, err.message);
  }

  const userId = req.user._id;
  const existing = await Mastery.findOne({ user: userId, concept: question.concept });
  const before = existing?.pKnown ?? BKT.pInit;
  const after = updateMastery(before, result.correct, question.type);

  await Mastery.updateOne(
    { user: userId, concept: question.concept },
    { $set: { pKnown: after }, $inc: { attempts: 1, correct: result.correct ? 1 : 0 } },
    { upsert: true }
  );

  await Attempt.create({
    user: userId,
    questionKey: question.key,
    concept: question.concept,
    subject: question.subject,
    selected: selected || [],
    value: value ?? null,
    correct: result.correct,
    misconceptions: result.misconceptions,
    masteryBefore: before,
    masteryAfter: after,
  });

  const misconceptions = await Misconception.find({ slug: { $in: result.misconceptions } }).lean();

  res.json({
    correct: result.correct,
    correctOptions: result.correctOptions,
    answerRange: question.type === "NAT" ? [question.answerMin, question.answerMax] : null,
    explanation: question.explanation,
    misconceptions: misconceptions.map((m) => ({ slug: m.slug, title: m.title, explanation: m.explanation })),
    mastery: { concept: question.concept, before: Math.round(before * 100), after: Math.round(after * 100) },
  });
}

// GET /api/misconceptions   misconceptions this user has shown
export async function myMisconceptions(req, res) {
  const attempts = await Attempt.find({ user: req.user._id }).sort({ createdAt: 1 }).lean();
  const summary = summarizeMisconceptions(attempts);
  const [details, concepts] = await Promise.all([
    Misconception.find({ slug: { $in: summary.map((s) => s.slug) } }).lean(),
    Concept.find({ slug: { $in: summary.map((s) => s.concept) } }).lean(),
  ]);
  const bySlug = new Map(details.map((d) => [d.slug, d]));
  const conceptBySlug = new Map(concepts.map((c) => [c.slug, c]));

  res.json({
    misconceptions: summary.map((s) => ({
      ...s,
      title: bySlug.get(s.slug)?.title,
      explanation: bySlug.get(s.slug)?.explanation,
      conceptName: conceptBySlug.get(s.concept)?.name,
      subject: conceptBySlug.get(s.concept)?.subject,
    })),
  });
}

// GET /api/dashboard
export async function dashboard(req, res) {
  const userId = req.user._id;
  const [attempts, mastery, concepts] = await Promise.all([
    Attempt.find({ user: userId }).sort({ createdAt: 1 }).lean(),
    Mastery.find({ user: userId }).sort({ pKnown: 1 }).lean(),
    Concept.find().select("slug name subject").lean(),
  ]);
  const conceptBySlug = new Map(concepts.map((c) => [c.slug, c]));
  const correct = attempts.filter((a) => a.correct).length;
  const misconceptions = summarizeMisconceptions(attempts);
  const titles = new Map(
    (await Misconception.find({ slug: { $in: misconceptions.map((m) => m.slug) } }).lean()).map((m) => [m.slug, m.title])
  );

  res.json({
    attempts: attempts.length,
    accuracy: attempts.length ? Math.round((correct / attempts.length) * 100) : 0,
    conceptsMastered: mastery.filter((m) => m.pKnown >= MASTERED).length,
    totalConcepts: concepts.length,
    activeMisconceptions: misconceptions.filter((m) => m.active).length,
    topMisconceptions: misconceptions
      .filter((m) => m.active)
      .slice(0, 5)
      .map((m) => ({ slug: m.slug, title: titles.get(m.slug), hits: m.hits })),
    weakestConcepts: mastery
      .filter((m) => m.pKnown < MASTERED)
      .slice(0, 5)
      .map((m) => ({
        slug: m.concept,
        name: conceptBySlug.get(m.concept)?.name,
        subject: conceptBySlug.get(m.concept)?.subject,
        mastery: Math.round(m.pKnown * 100),
      })),
    recent: attempts
      .slice(-8)
      .reverse()
      .map((a) => ({ questionKey: a.questionKey, concept: conceptBySlug.get(a.concept)?.name, correct: a.correct, at: a.createdAt })),
  });
}
