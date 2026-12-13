import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true }, // e.g. DBMS
  name: { type: String, required: true },
});

export default mongoose.model("Subject", subjectSchema);
