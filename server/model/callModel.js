const mongoose = require("mongoose");

const callSchema = new mongoose.Schema(
  {
    callId: { type: String, required: true, unique: true, index: true },
    caller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    callee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["voice", "video"], required: true },
    status: { type: String, enum: ["ringing", "answered", "missed", "declined", "ended"], default: "ringing" },
    answeredAt: Date,
    endedAt: Date,
  },
  { timestamps: true },
);
callSchema.index({ caller: 1, createdAt: -1 });
callSchema.index({ callee: 1, createdAt: -1 });

module.exports = mongoose.model("calls", callSchema);
