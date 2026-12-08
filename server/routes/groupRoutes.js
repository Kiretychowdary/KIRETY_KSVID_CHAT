const router = require("express").Router();
const Group = require("../model/groupModel");
const User = require("../model/userModel");
const { validId, room } = require("../services/conversations");
const populate = (query) =>
  query
    .populate("members", "username avatarImage")
    .populate("admin", "username");
function view(group) {
  return {
    _id: String(group._id),
    username: group.name,
    name: group.name,
    isGroup: true,
    members: group.members,
    admin: group.admin,
  };
}
router.get("/", async (req, res) => {
  const groups = await populate(
    Group.find({ members: req.user._id }).sort({ createdAt: -1 }),
  );
  res.json({ data: groups.map(view) });
});
router.post("/", async (req, res) => {
  const { name, members } = req.body;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 60 ||
    !Array.isArray(members) ||
    members.length > 49 ||
    !members.every(validId)
  )
    return res
      .status(400)
      .json({ message: "Enter a group name and choose 1 to 49 people." });
  const unique = [...new Set([String(req.user._id), ...members])];
  if (
    unique.length < 2 ||
    (await User.countDocuments({ _id: { $in: unique } })) !== unique.length
  )
    return res.status(400).json({ message: "Choose existing members." });
  const group = await Group.create({
    name: name.trim(),
    members: unique,
    admin: req.user._id,
  });
  const data = view(await populate(Group.findById(group._id)));
  unique.forEach((id) =>
    req.app.get("io")?.to(room(id)).emit("group-created", data),
  );
  res.status(201).json({ data });
});
module.exports = router;
