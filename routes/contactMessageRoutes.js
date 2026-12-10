
const express = require("express");

const router = express.Router();

const {
    createContactMessage,
    getAllContactMessages,
    updateContactMessageStatus
} = require("../controllers/contactMessageController");

// Submit Contact Form Message
router.post("/", createContactMessage);

// Get All Contact Messages
router.get("/", getAllContactMessages);

// Update Contact Message Status
router.put("/:id/status", updateContactMessageStatus);

module.exports = router;
