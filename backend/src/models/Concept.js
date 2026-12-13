import mongoose from "mongoose";

// One concept = something small enough to be wrong about in one specific way.
const conceptSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  subject: { type: String, required: true, index: true }, // subject code
  name: { type: String, required: true },
  difficulty: { type: Number, min: 1, max: 5, default: 1 },
  description: { type: String, default: "" },
  prereqs: { type: [String], default: [] }, // concept slugs
});

export default mongoose.model("Concept", conceptSchema);
