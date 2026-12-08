const Message = require("../model/messageModel");
const {
  conversation,
  project,
  broadcast,
  receipt,
  problem,
  validId,
} = require("../services/conversations");
module.exports.addMessage = async (req, res, next) => {
  try {
    const { message, replyTo } = req.body;
    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 1000
    )
      throw problem(400, "Messages must contain 1 to 1000 characters.");
    const thread = await conversation(req.user._id, req.body);
    let reply = null;
    if (replyTo) {
      if (!validId(replyTo)) throw problem(400, "Invalid reply");
      const original = await Message.findOne({
        ...thread.filter,
        _id: replyTo,
      });
      if (!original)
        throw problem(400, "Reply must belong to this conversation");
      reply = {
        id: original._id,
        text: original.message.text.slice(0, 240),
        senderName: original.senderName || "Member",
      };
    }
    const saved = await Message.create({
      message: { text: message.trim() },
      users: thread.members,
      sender: req.user._id,
      senderName: req.user.username,
      group: thread.group?._id || null,
      reply,
    });
    broadcast(req.app.get("io"), saved);
    res
      .status(201)
      .json({
        success: true,
        data: {
          ...project(saved, req.user._id),
          _id: saved._id,
          createdAt: saved.createdAt,
        },
      });
  } catch (error) {
    next(error);
  }
};
module.exports.getAllMessage = async (req, res, next) => {
  try {
    const thread = await conversation(req.user._id, req.body);
    const messages = await Message.find(thread.filter).sort({
      createdAt: 1,
      _id: 1,
    });
    const ids = messages
      .filter((message) => String(message.sender) !== String(req.user._id))
      .map((message) => String(message._id));
    for (let offset = 0; offset < ids.length; offset += 200)
      await receipt(
        req.app.get("io"),
        req.user._id,
        ids.slice(offset, offset + 200),
      );
    res.json({
      success: true,
      data: messages.map((message) => project(message, req.user._id)),
    });
  } catch (error) {
    next(error);
  }
};
module.exports.markRead = async (req, res, next) => {
  try {
    if (
      !Array.isArray(req.body.ids) ||
      req.body.ids.length > 200 ||
      !req.body.ids.every(validId)
    )
      throw problem(400, "Provide up to 200 message IDs");
    await receipt(req.app.get("io"), req.user._id, req.body.ids, true);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
module.exports.unread = async (req, res, next) => {
  try {
    const rows = await Message.aggregate([
      {
        $match: {
          users: req.user._id,
          sender: { $ne: req.user._id },
          readBy: { $ne: req.user._id },
        },
      },
      {
        $group: { _id: { $ifNull: ["$group", "$sender"] }, count: { $sum: 1 } },
      },
    ]);
    res.json({
      data: Object.fromEntries(rows.map((row) => [String(row._id), row.count])),
    });
  } catch (error) {
    next(error);
  }
};
