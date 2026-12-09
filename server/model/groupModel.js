const mongoose = require("mongoose");
module.exports = mongoose.model(
  "Group",
  new mongoose.Schema(
    {
      name: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 60,
      },
      members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      avatarImage: { type: String, default: "" },
    },
    { timestamps: true },
  ),
);
