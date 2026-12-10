require("dotenv").config();
const mongoose = require("mongoose");
const createServer = require("./app");
async function start() {
  const uri = process.env.MONGODB_URL?.trim();
  if (!uri) {
    throw new Error("MONGODB_URL is missing. Set it in the Render service's Environment settings.");
  }
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri)) {
    throw new Error("MONGODB_URL must start with mongodb:// or mongodb+srv://.");
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
  });
  console.log("MongoDB Connected Successfully");
  const { server } = createServer();
  const port = process.env.PORT || 5000;
  server.listen(port, () =>
    console.log(`KSVID Chat Server running on port ${port}`),
  );
}
function safeError(error) {
  let message = `${error.name || "Error"}: ${error.message || "Startup failed"}`;
  // Never dump the error object: driver errors can contain connection options.
  message = message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[MongoDB URI redacted]");
  const credentials = process.env.MONGODB_URL?.match(/\/\/([^@/]+)@/)?.[1];
  for (const value of credentials?.split(":") || []) {
    const secrets = [value];
    try { secrets.push(decodeURIComponent(value)); } catch {}
    for (const secret of secrets) {
      if (secret) message = message.split(secret).join("[redacted]");
    }
  }
  return message;
}
start().catch((error) => {
  console.error(`Unable to start: ${safeError(error)}`);
  console.error("Check MONGODB_URL, Atlas database credentials, and Atlas Network Access for Render's outbound IP ranges.");
  process.exitCode = 1;
});
