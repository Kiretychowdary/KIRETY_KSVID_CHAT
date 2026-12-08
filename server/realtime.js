const { Server } = require("socket.io");
const { findSession } = require("./middleware/auth");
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
      socket.on(`${type}-call`, (data) => {
        if (!validId(data?.to) || !data.signal) return;
        io.to(room(data.to)).emit(`incoming-${type}-call`, {
          from: user.username,
          fromUserId: id,
          signal: data.signal,
          roomId: data.roomId,
          callerId: socket.id,
        });
      });
    for (const [incoming, outgoing] of [
      ["accept-call", "call-accepted"],
      ["reject-call", "call-rejected"],
      ["end-call", "call-ended"],
      ["signal", "signal"],
    ])
      socket.on(incoming, (data) => {
        if (!validId(data?.to)) return;
        io.to(room(data.to)).emit(outgoing, { from: id, signal: data.signal });
      });
  });
  return io;
}
module.exports = attachRealtime;
