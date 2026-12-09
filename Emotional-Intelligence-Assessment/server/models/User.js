import mongoose from "mongoose";

const userSchema = new mongoose.Schema({

  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  lastReport: { type: String },
  lastScore: { type: Number },
  levelDetails: { type: Array },
  lastReportHash: { type: String },
  
});
export default mongoose.model("User", userSchema);
