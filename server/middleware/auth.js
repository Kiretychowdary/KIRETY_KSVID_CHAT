const { randomBytes, createHash } = require("node:crypto");
const Session = require("../model/sessionModel");
const hashToken = (token) => createHash("sha256").update(token).digest("hex");
async function createSession(user) {
  const token = randomBytes(32).toString("hex");
  await Session.create({
    tokenHash: hashToken(token),
    user,
    expiresAt: new Date(Date.now() + 7 * 86400000),
  });
  return token;
}
async function findSession(token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).populate("user", "username");
  return session?.user ? session : null;
}
async function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : "";
    const session = await findSession(token);
    if (!session)
      return res.status(401).json({ message: "Please log in again." });
    req.user = session.user;
    req.session = session;
    next();
  } catch (error) {
    next(error);
  }
}
module.exports = { createSession, findSession, authenticate };
