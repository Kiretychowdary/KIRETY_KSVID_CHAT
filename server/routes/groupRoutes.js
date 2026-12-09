const router = require("express").Router();
const Group = require("../model/groupModel");
const User = require("../model/userModel");
const { validId, room } = require("../services/conversations");
const validIcon = (value) =>
  typeof value === "string" &&
  value.length <= 500 &&
  /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/image\/upload\//i.test(value);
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
    avatarImage: group.avatarImage || "",
  };
}
router.get("/", async (req, res) => {
  const groups = await populate(
    Group.find({ members: req.user._id }).sort({ createdAt: -1 }),
  );
  res.json({ data: groups.map(view) });
});
router.post("/", async (req, res) => {
  const { name, members, avatarImage } = req.body;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 60 ||
    !Array.isArray(members) ||
    members.length > 49 ||
    !members.every(validId) ||
    (avatarImage !== undefined && !validIcon(avatarImage))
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
    avatarImage: avatarImage || "",
  });
  const data = view(await populate(Group.findById(group._id)));
  unique.forEach((id) =>
    req.app.get("io")?.to(room(id)).emit("group-created", data),
  );
  res.status(201).json({ data });
});
router.patch("/:id/icon", async (req, res) => {
  if (!validId(req.params.id) || !validIcon(req.body.avatarImage))
    return res.status(400).json({ message: "Choose a valid group image." });
  const group = await Group.findOneAndUpdate(
    { _id: req.params.id, admin: req.user._id },
    { avatarImage: req.body.avatarImage },
    { new: true },
  );
  if (!group) return res.status(403).json({ message: "Only the group creator can change its icon." });
  const data = view(await populate(Group.findById(group._id)));
  for (const member of group.members)
    req.app.get("io")?.to(room(member)).emit("group-updated", data);
  res.json({ data });
});
module.exports = router;
