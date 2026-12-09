const express = require("express");
const http = require("node:http");
const cors = require("cors");
const mongoose = require("mongoose");
const { authenticate } = require("./middleware/auth");
const attachRealtime = require("./realtime");
const origins = [
  "https://nmkrspvlidata.netlify.app",
  /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
];
function createServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self)");
    next();
  });
  app.use(cors({ origin: origins, credentials: true }));
  app.use(express.json({ limit: "256kb" }));
  app.get("/", (req, res) =>
    res.json({
      message: "KSVID Chat Server",
      databaseReady: mongoose.connection.readyState === 1,
    }),
  );
  app.use("/api", (req, res, next) =>
    mongoose.connection.readyState === 1
      ? next()
      : res
          .status(503)
          .json({ message: "Database unavailable. Please try again shortly." }),
  );
  app.use("/api/auth", require("./routes/userRoutes"));
  app.use("/api/messages", authenticate, require("./routes/messagesRoutes"));
  app.use("/api/groups", authenticate, require("./routes/groupRoutes"));
  app.use("/api/files", authenticate, require("./routes/fileRoutes"));
  app.use("/api/calls", authenticate, require("./routes/callRoutes"));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status =
      error.status ||
      (error.code === "LIMIT_FILE_SIZE"
        ? 413
        : error.code === 11000
          ? 409
          : ["ValidationError", "CastError"].includes(error.name)
            ? 400
            : 500);
    res
      .status(status)
      .json({
        success: false,
        message: error.status
          ? error.message
          : status === 413
            ? "Files must be 10 MB or smaller"
            : status === 409
              ? "This username or email is already registered"
              : status === 400
                ? "Invalid request data"
                : "Request failed. Please try again.",
      });
  });
  const server = http.createServer(app);
  const io = attachRealtime(server, origins);
  app.set("io", io);
  return { app, server, io };
}
module.exports = createServer;
