require("dotenv").config();
const mongoose = require("mongoose");
const createServer = require("./app");
async function start() {
  await mongoose.connect(process.env.MONGODB_URL, {
    serverSelectionTimeoutMS: 15000,
  });
  console.log("MongoDB Connected Successfully");
  const { server } = createServer();
  const port = process.env.PORT || 5000;
  server.listen(port, () =>
    console.log(`KSVID Chat Server running on port ${port}`),
  );
}
start().catch(() => {
  console.error(
    "Unable to start: check MongoDB connection and network access.",
  );
  process.exitCode = 1;
});
