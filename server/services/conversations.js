const Group = require("../model/groupModel");
const User = require("../model/userModel");
const Message = require("../model/messageModel");
const room = (id) => `user:${id}`;
const validId = (value) =>
  typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
function problem(status, message) {
  return Object.assign(new Error(message), { status });
}
async function conversation(userId, { to, groupId } = {}) {
  const from = String(userId);
  if (groupId) {
    if (!validId(groupId)) throw problem(400, "Invalid group");
    const group = await Group.findOne({ _id: groupId, members: userId });
    if (!group) throw problem(403, "You are not a member of this group");
    return {
      group,
      members: group.members.map(String),
      filter: { group: group._id },
    };
  }
  if (!validId(to) || to === from)
    throw problem(400, "Choose a valid recipient");
  if (!(await User.exists({ _id: to })))
    throw problem(404, "Recipient not found");
  return {
    group: null,
    members: [from, to],
    filter: { group: null, users: { $all: [userId, to] } },
  };
}
function project(message, viewerId) {
  const sender = String(message.sender);
  const recipients = message.users.map(String).filter((id) => id !== sender);
  const readBy = (message.readBy || []).map(String);
  const deliveredTo = (message.deliveredTo || []).map(String);
  return {
    id: String(message._id),
    from: sender,
    senderName: message.senderName || "",
    fromSelf: sender === String(viewerId),
    groupId: message.group ? String(message.group) : null,
    conversationId: message.group
      ? String(message.group)
      : message.users.map(String).find((id) => id !== String(viewerId)),
    message: message.message.text,
    timestamp: message.createdAt,
    reply: message.reply || null,
    status: recipients.every((id) => readBy.includes(id))
      ? "read"
      : recipients.every((id) => deliveredTo.includes(id))
        ? "delivered"
        : "sent",
    readCount: recipients.filter((id) => readBy.includes(id)).length,
    recipientCount: recipients.length,
    readBy,
    deliveredTo,
  };
}
function broadcast(io, message, event = "msg-receive") {
  if (!io) return;
  for (const member of message.users)
    io.to(room(member)).emit(event, project(message, member));
}
async function receipt(io, userId, ids, read = false) {
  const valid = [...new Set(ids)].filter(validId).slice(0, 200);
  if (!valid.length) return;
  const filter = {
    _id: { $in: valid },
    users: userId,
    sender: { $ne: userId },
    [read ? "readBy" : "deliveredTo"]: { $ne: userId },
  };
  const messages = await Message.find(filter).select("_id");
  if (!messages.length) return;
  const update = { deliveredTo: userId };
  if (read) update.readBy = userId;
  await Message.updateMany(
    { _id: { $in: messages.map((m) => m._id) } },
    { $addToSet: update },
  );
  const changed = await Message.find({
    _id: { $in: messages.map((m) => m._id) },
  });
  changed.forEach((message) => broadcast(io, message, "message-status"));
}
module.exports = {
  room,
  validId,
  problem,
  conversation,
  project,
  broadcast,
  receipt,
};
