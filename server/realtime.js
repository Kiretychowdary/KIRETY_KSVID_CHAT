const { Server } = require("socket.io");
const { findSession } = require("./middleware/auth");
const Call = require("./model/callModel");
const User = require("./model/userModel");
const {
  room,
  conversation,
  receipt,
  validId,
} = require("./services/conversations");
function attachRealtime(server, origins) {
  const io = new Server(server, {
    cors: { origin: origins, credentials: true },
  });
  io.use(async (socket, next) => {
    try {
      const session = await findSession(socket.handshake.auth?.token);
      if (!session) return next(new Error("Authentication required"));
      socket.data.user = session.user;
      socket.data.expiresAt = session.expiresAt;
      socket.data.sessionHash = session.tokenHash;
      next();
    } catch {
      next(new Error("Authentication required"));
    }
  });
  io.on("connection", (socket) => {
    const user = socket.data.user;
    const id = String(user._id);
    socket.join(room(id));
    socket.join(`session:${socket.data.sessionHash}`);
    const expiryDelay = Math.max(0, new Date(socket.data.expiresAt).getTime() - Date.now());
    const expiryTimer = setTimeout(() => socket.disconnect(true), expiryDelay);
    socket.on("disconnect", () => clearTimeout(expiryTimer));
    socket.use((packet, next) => {
      if (new Date(socket.data.expiresAt).getTime() <= Date.now()) {
        socket.disconnect(true);
        return;
      }
      next();
    });
    socket.on("message-delivered", async (data) => {
      try {
        if (validId(data?.id)) await receipt(io, user._id, [data.id]);
      } catch {
        socket.emit("receipt-error");
      }
    });
    let lastTyping = 0;
    socket.on("typing", async (data) => {
      try {
        if (!data || typeof data.typing !== "boolean") return;
        if (data.typing && Date.now() - lastTyping < 700) return;
        lastTyping = Date.now();
        const thread = await conversation(user._id, data);
        for (const member of thread.members.filter((member) => member !== id))
          io.to(room(member)).emit("typing", {
            from: id,
            name: user.username,
            groupId: thread.group ? String(thread.group._id) : null,
            typing: data.typing,
          });
      } catch {
        /* Non-members cannot publish into a group. */
      }
    });
    for (const type of ["voice", "video"])
      socket.on(`${type}-call`, async (data) => {
        try {
          if (!validId(data?.to) || data.to === id || !data.signal ||
              !/^[a-f0-9-]{36}$/.test(data.callId)) return;
          if (!(await User.exists({ _id: data.to }))) return;
          await Call.create({ callId: data.callId, caller: id, callee: data.to, type });
          io.to(room(data.to)).emit(`incoming-${type}-call`, {
            callId: data.callId,
            from: user.username,
            fromUserId: id,
            signal: data.signal,
          });
          socket.emit("call-history-updated");
          io.to(room(data.to)).emit("call-history-updated");
        } catch {
          socket.emit("call-error", { message: "Could not start this call." });
        }
      });
    for (const [incoming, outgoing] of [
      ["accept-call", "call-accepted"],
      ["reject-call", "call-rejected"],
      ["end-call", "call-ended"],
    ])
      socket.on(incoming, async (data) => {
        try {
          if (!validId(data?.to) || !/^[a-f0-9-]{36}$/.test(data?.callId)) return;
          const call = await Call.findOne({ callId: data.callId });
          if (!call) return;
          const caller = String(call.caller);
          const callee = String(call.callee);
          if (!((caller === id && callee === data.to) ||
                (callee === id && caller === data.to))) return;
          if (incoming === "accept-call") {
            if (callee !== id || call.status !== "ringing" || !data.signal) return;
            call.status = "answered";
            call.answeredAt = new Date();
          } else if (incoming === "reject-call") {
            if (callee !== id || call.status !== "ringing") return;
            call.status = "declined";
            call.endedAt = new Date();
          } else {
            if (!["ringing", "answered"].includes(call.status)) return;
            call.status = call.status === "ringing" ? "missed" : "ended";
            call.endedAt = new Date();
          }
          await call.save();
          io.to(room(data.to)).emit(outgoing, { from: id, signal: data.signal, callId: data.callId });
          io.to(room(caller)).to(room(callee)).emit("call-history-updated");
        } catch {
          socket.emit("call-error", { message: "Could not update this call." });
        }
      });
  });
  return io;
}
module.exports = attachRealtime;
