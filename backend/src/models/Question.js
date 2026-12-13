import mongoose from "mongoose";

export const QUESTION_TYPES = ["MCQ", "MSQ", "NAT"];

const optionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    correct: { type: Boolean, default: false },
    misconception: { type: String, default: null }, // misconception slug, only on wrong options
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, // e.g. dbms-fd-001
  subject: { type: String, required: true, index: true },
  concept: { type: String, required: true, index: true },
  also: { type: [String], default: [] }, // other concepts it touches
  type: { type: String, enum: QUESTION_TYPES, default: "MCQ" },
  difficulty: { type: Number, min: 1, max: 5, default: 2 },
  stem: { type: String, required: true }, // markdown with $math$
  options: { type: [optionSchema], default: [] }, // MCQ and MSQ
  answerMin: { type: Number, default: null }, // NAT accepted range
  answerMax: { type: Number, default: null },
  explanation: { type: String, default: "" },
});

export default mongoose.model("Question", questionSchema);
