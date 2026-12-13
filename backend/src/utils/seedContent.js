import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { load as parseYaml } from "js-yaml";
import Subject from "../models/Subject.js";
import Concept from "../models/Concept.js";
import Misconception from "../models/Misconception.js";
import Question from "../models/Question.js";

const CONTENT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../content");

const readYamlDir = (dir) =>
  fs
    .readdirSync(path.join(CONTENT_DIR, dir))
    .filter((f) => f.endsWith(".yaml"))
    .sort()
    .map((f) => ({ file: `${dir}/${f}`, data: parseYaml(fs.readFileSync(path.join(CONTENT_DIR, dir, f), "utf8")) }));

// Reads the YAML content and checks it is consistent. Throws a list of problems if not.
// Kept separate from the database code so it can be tested on its own.
export function loadContent() {
  const subjects = [];
  const concepts = [];
  const misconceptions = [];
  const questions = [];
  const errors = [];

  for (const { data } of readYamlDir("concepts")) {
    subjects.push(data.subject);
    for (const c of data.concepts) concepts.push({ ...c, subject: data.subject.code, prereqs: c.prereqs || [] });
  }
  const conceptBySlug = new Map(concepts.map((c) => [c.slug, c]));

  for (const c of concepts) {
    for (const p of c.prereqs) if (!conceptBySlug.has(p)) errors.push(`Concept ${c.slug}: unknown prereq ${p}`);
  }
  // Prerequisites must not form a cycle, or some concepts could never unlock
  const visiting = new Set();
  const done = new Set();
  const visit = (slug, trail) => {
    if (done.has(slug)) return;
    if (visiting.has(slug)) {
      errors.push(`Prerequisite cycle: ${[...trail, slug].join(" -> ")}`);
      return;
    }
    visiting.add(slug);
    for (const p of conceptBySlug.get(slug)?.prereqs || []) visit(p, [...trail, slug]);
    visiting.delete(slug);
    done.add(slug);
  };
  concepts.forEach((c) => visit(c.slug, []));

  for (const { file, data } of readYamlDir("questions")) {
    for (const m of data.misconceptions || []) {
      if (!conceptBySlug.has(m.concept)) errors.push(`${file} misconception ${m.slug}: unknown concept ${m.concept}`);
      misconceptions.push({
        slug: m.slug,
        concept: m.concept,
        title: m.title,
        explanation: m.explanation.trim(),
        example: (m.example || "").trim(),
      });
    }
    for (const q of data.questions || []) {
      const concept = conceptBySlug.get(q.concept);
      if (!concept) {
        errors.push(`${file} ${q.key}: unknown concept ${q.concept}`);
        continue;
      }
      const type = (q.type || "MCQ").toUpperCase();
      const doc = {
        key: q.key,
        subject: concept.subject,
        concept: q.concept,
        also: q.also || [],
        type,
        difficulty: q.difficulty || 2,
        stem: q.stem.trim(),
        explanation: (q.explanation || "").trim(),
        options: [],
        answerMin: null,
        answerMax: null,
      };
      if (type === "NAT") {
        if (!Array.isArray(q.answer) || q.answer.length !== 2) errors.push(`${file} ${q.key}: NAT needs answer [min, max]`);
        else [doc.answerMin, doc.answerMax] = q.answer;
      } else {
        doc.options = (q.options || []).map((o) => ({
          text: String(o.text),
          correct: Boolean(o.correct),
          misconception: o.misconception || null,
        }));
        const nCorrect = doc.options.filter((o) => o.correct).length;
        if (type === "MCQ" && nCorrect !== 1) errors.push(`${file} ${q.key}: MCQ needs exactly one correct option`);
        if (type === "MSQ" && nCorrect < 1) errors.push(`${file} ${q.key}: MSQ needs at least one correct option`);
      }
      questions.push(doc);
    }
  }

  const misconceptionSlugs = new Set(misconceptions.map((m) => m.slug));
  for (const q of questions) {
    for (const o of q.options) {
      if (o.misconception && !misconceptionSlugs.has(o.misconception)) {
        errors.push(`${q.key}: unknown misconception ${o.misconception}`);
      }
      if (o.misconception && o.correct) errors.push(`${q.key}: a correct option cannot carry a misconception`);
    }
  }

  if (errors.length) {
    const err = new Error(`Content has ${errors.length} problem(s):\n  ${errors.join("\n  ")}`);
    err.problems = errors;
    throw err;
  }
  return { subjects, concepts, misconceptions, questions };
}

// Upserts everything by its slug or key, so it is safe to run on every start
// and picks up edits to the YAML files.
export async function seedContent() {
  const { subjects, concepts, misconceptions, questions } = loadContent();
  const upsert = (Model, rows, keyField) =>
    rows.length
      ? Model.bulkWrite(
          rows.map((r) => ({ replaceOne: { filter: { [keyField]: r[keyField] }, replacement: r, upsert: true } }))
        )
      : null;

  await upsert(Subject, subjects, "code");
  await upsert(Concept, concepts, "slug");
  await upsert(Misconception, misconceptions, "slug");
  await upsert(Question, questions, "key");
  return { subjects: subjects.length, concepts: concepts.length, misconceptions: misconceptions.length, questions: questions.length };
}

// "npm run seed"
if (process.argv[1] && process.argv[1].endsWith("seedContent.js")) {
  const { default: connectDB } = await import("../config/db.js");
  const mongoose = (await import("mongoose")).default;
  await connectDB();
  console.log("Seeded", await seedContent());
  await mongoose.disconnect();
}
