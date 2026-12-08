const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const createServer = require("../app");
const Message = require("../model/messageModel");
const Session = require("../model/sessionModel");
const integration = process.env.TEST_MONGODB_URL ? test : test.skip;
let runtime, base, alice, bob, carol;
async function api(user, route, body, method = body ? "POST" : "GET") {
  const response = await fetch(`${base}/api${route}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(user ? { Authorization: `Bearer ${user.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, ...(await response.json()) };
}
before(async () => {
  if (!process.env.TEST_MONGODB_URL) return;
  if (
    !/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/ksvid_test/.test(
      process.env.TEST_MONGODB_URL,
    )
  )
    throw new Error(
      "Integration tests require a disposable local ksvid_test database.",
    );
  await mongoose.connect(process.env.TEST_MONGODB_URL);
  runtime = createServer();
  await new Promise((resolve) =>
    runtime.server.listen(0, "127.0.0.1", resolve),
  );
  base = `http://127.0.0.1:${runtime.server.address().port}`;
  for (const name of ["alice", "bob", "carol"]) {
    const result = await api(null, "/auth/register", {
      username: name,
      email: `${name}@example.com`,
      password: "testing-123",
    });
    assert.equal(result.status, 201);
    if (name === "alice") alice = result.user;
    if (name === "bob") bob = result.user;
    if (name === "carol") carol = result.user;
  }
});
after(async () => {
  if (!runtime) return;
  await new Promise((resolve) => runtime.io.close(resolve));
  await mongoose.disconnect();
});
integration(
  "protected routes require a real session and never trust the from field",
  async () => {
    assert.equal(
      (await api(null, "/messages/getmsg", { from: alice._id, to: bob._id }))
        .status,
      401,
    );
    const result = await api(alice, "/messages/addmsg", {
      from: carol._id,
      to: bob._id,
      message: "A real sender",
    });
    assert.equal(result.status, 201);
    assert.equal(result.data.from, alice._id);
    assert.equal(
      (await api(carol, "/messages/getmsg", { from: alice._id, to: bob._id }))
        .data.length,
      0,
    );
    const session = await Session.findOne({ user: alice._id }).lean();
    assert.notEqual(session.tokenHash, alice.token);
  },
);
integration(
  "group creation validates members and blocks outsiders from history and sending",
  async () => {
    const invalid = await api(alice, "/groups", {
      name: "Invalid",
      members: ["000000000000000000000000"],
    });
    assert.equal(invalid.status, 400);
    const created = await api(alice, "/groups", {
      name: "Weekend plans",
      members: [bob._id, bob._id],
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.members.length, 2);
    const groupId = created.data._id;
    assert.equal(
      (await api(bob, "/groups")).data.some((group) => group._id === groupId),
      true,
    );
    assert.equal((await api(carol, "/groups")).data.length, 0);
    assert.equal(
      (await api(carol, "/messages/getmsg", { groupId })).status,
      403,
    );
    assert.equal(
      (
        await api(carol, "/messages/addmsg", {
          groupId,
          message: "Not allowed",
        })
      ).status,
      403,
    );
    const first = await api(alice, "/messages/addmsg", {
      groupId,
      message: "See you Saturday",
    });
    const reply = await api(bob, "/messages/addmsg", {
      groupId,
      message: "Sounds good",
      replyTo: first.data.id,
    });
    assert.equal(reply.data.reply.text, "See you Saturday");
    assert.equal(reply.data.reply.senderName, "alice");
    assert.equal(reply.data.groupId, groupId);
    assert.equal(
      (
        await api(alice, "/messages/addmsg", {
          to: bob._id,
          message: "Wrong thread",
          replyTo: first.data.id,
        })
      ).status,
      400,
    );
  },
);
integration(
  "unread counts and receipt updates are persistent, idempotent, and recipient-only",
  async () => {
    const sent = await api(alice, "/messages/addmsg", {
      to: bob._id,
      message: "Receipt check",
    });
    assert.equal(sent.data.status, "sent");
    assert.ok((await api(bob, "/messages/unread")).data[alice._id] >= 1);
    await api(carol, "/messages/read", { ids: [sent.data.id] });
    assert.equal((await Message.findById(sent.data.id)).readBy.length, 0);
    const received = await api(bob, "/messages/getmsg", { to: alice._id });
    await api(bob, "/messages/read", {
      ids: received.data.map((message) => message.id),
    });
    await api(bob, "/messages/read", {
      ids: received.data.map((message) => message.id),
    });
    const refreshed = await api(alice, "/messages/getmsg", { to: bob._id });
    assert.equal(
      refreshed.data.find((message) => message.id === sent.data.id).status,
      "read",
    );
    assert.equal((await Message.findById(sent.data.id)).readBy.length, 1);
    assert.equal(
      (await api(bob, "/messages/unread")).data[alice._id],
      undefined,
    );
  },
);
integration(
  "group receipt reaches read only after every recipient reads",
  async () => {
    const group = await api(alice, "/groups", {
      name: "Three people",
      members: [bob._id, carol._id],
    });
    const sent = await api(alice, "/messages/addmsg", {
      groupId: group.data._id,
      message: "For everyone",
    });
    await api(bob, "/messages/read", { ids: [sent.data.id] });
    let data = (
      await api(alice, "/messages/getmsg", { groupId: group.data._id })
    ).data[0];
    assert.notEqual(data.status, "read");
    assert.equal(data.readCount, 1);
    await api(carol, "/messages/read", { ids: [sent.data.id] });
    data = (await api(alice, "/messages/getmsg", { groupId: group.data._id }))
      .data[0];
    assert.equal(data.status, "read");
    assert.equal(data.readCount, 2);
  },
);
integration(
  "logout revokes the session and avatar updates enforce ownership",
  async () => {
    assert.equal(
      (await api(carol, `/auth/setAvatar/${alice._id}`, { image: "anything" }))
        .status,
      403,
    );
    assert.equal((await api(carol, "/auth/logout", {})).status, 200);
    assert.equal((await api(carol, "/groups")).status, 401);
  },
);
