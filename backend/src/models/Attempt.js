import mongoose from "mongoose";

// Every answer a student submits. This is the history that mastery and
// misconception tracking are built from.
const attemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    questionKey: { type: String, required: true },
    concept: { type: String, required: true },
    subject: { type: String, required: true },
    selected: { type: [Number], default: [] }, // option indexes (MCQ, MSQ)
    value: { type: Number, default: null }, // NAT answer
    correct: { type: Boolean, required: true },
    misconceptions: { type: [String], default: [] }, // slugs triggered by this answer
    masteryBefore: Number,
    masteryAfter: Number,
  },
  { timestamps: true }
);

attemptSchema.index({ user: 1, createdAt: -1 });
attemptSchema.index({ user: 1, concept: 1 });

export default mongoose.model("Attempt", attemptSchema);
