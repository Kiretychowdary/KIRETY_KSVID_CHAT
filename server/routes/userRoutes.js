const router = require("express").Router();
const {
  register,
  login,
  setAvatar,
  getAllUsers,
} = require("../controllers/userController");
const { authenticate } = require("../middleware/auth");
const Session = require("../model/sessionModel");
router.post("/register", register);
router.post("/login", login);
router.use(authenticate);
router.post("/logout", async (req, res) => {
  await Session.deleteOne({ _id: req.session._id });
  req.app
    .get("io")
    ?.in(`session:${req.session.tokenHash}`)
    .disconnectSockets(true);
  res.json({ success: true });
});
router.post(
  "/setAvatar/:id",
  (req, res, next) => {
    if (req.params.id !== String(req.user._id))
      return res
        .status(403)
        .json({ message: "You can only change your own avatar" });
    next();
  },
  setAvatar,
);
router.get("/allusers/:id", getAllUsers);
module.exports = router;
