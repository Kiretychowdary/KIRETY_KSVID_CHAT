const router = require("express").Router();
const Call = require("../model/callModel");

router.get("/", async (req, res, next) => {
  try {
    const now = new Date();
    await Call.updateMany(
      { status: "ringing", createdAt: { $lt: new Date(now.getTime() - 65000) } },
      { $set: { status: "missed", endedAt: now } },
    );
    const calls = await Call.find({
      $or: [{ caller: req.user._id }, { callee: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("caller callee", "username avatarImage isAvatarImageSet")
      .lean();
    res.json({ data: calls });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
