
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    sendMessage,
    getMyMessages,
    replyToStudent,
    markMessagesAsRead
} = require("../controllers/messageController");

// Get messages
router.get("/", authMiddleware, getMyMessages);

// Student sends message to Admin
router.post("/send", authMiddleware, sendMessage);

// Admin replies to Student
router.post("/reply/:studentUserId", authMiddleware, replyToStudent);

// Mark received messages as read
router.put("/read", authMiddleware, markMessagesAsRead);

module.exports = router;

