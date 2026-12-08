const router = require("express").Router();
const {
  addMessage,
  getAllMessage,
  markRead,
  unread,
} = require("../controllers/messagesController");
router.post("/addmsg", addMessage);
router.post("/getmsg", getAllMessage);
router.post("/read", markRead);
router.get("/unread", unread);
module.exports = router;
