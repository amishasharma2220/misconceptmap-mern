import mongoose from "mongoose";

// Current estimate that a user knows a concept (Bayesian Knowledge Tracing).
const masterySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    concept: { type: String, required: true },
    pKnown: { type: Number, required: true, min: 0, max: 1 },
    attempts: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
  },
  { timestamps: true }
);

masterySchema.index({ user: 1, concept: 1 }, { unique: true });

export default mongoose.model("Mastery", masterySchema);
