const mongoose = require("mongoose");
const schema = new mongoose.Schema(
  {
    message: {
      text: { type: String, required: true, trim: true, maxlength: 1000 },
    },
    users: {
      type: [mongoose.Schema.Types.ObjectId],
      required: true,
      validate: {
        validator: (users) => users.length >= 2 && users.length <= 50,
        message: "A conversation needs 2 to 50 members",
      },
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    senderName: { type: String, default: "" },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      default: null,
    },
    reply: {
      type: new mongoose.Schema(
        {
          id: mongoose.Schema.Types.ObjectId,
          text: String,
          senderName: String,
        },
        { _id: false },
      ),
      default: null,
    },
    deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);
schema.index({ users: 1, createdAt: 1 });
schema.index({ group: 1, createdAt: 1 });
module.exports = mongoose.model("Message", schema);
