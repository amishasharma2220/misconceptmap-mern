import mongoose from "mongoose";

// A named wrong belief. Wrong options in questions point at one of these.
const misconceptionSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  concept: { type: String, required: true, index: true }, // concept slug
  title: { type: String, required: true },
  explanation: { type: String, required: true },
  example: { type: String, default: "" },
});

export default mongoose.model("Misconception", misconceptionSchema);
