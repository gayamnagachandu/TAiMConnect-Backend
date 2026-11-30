
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    submitActivity,
    getMyActivities,
    getAllActivities
} = require("../controllers/studentActivityController");

// Student: Submit Activity with File Upload
router.post(
    "/",
    authMiddleware,
    upload.array("attachments", 5),
    submitActivity
);

// Student: Get Own Activities
router.get(
    "/my",
    authMiddleware,
    getMyActivities
);

// Admin: Get All Student Activities
router.get(
    "/",
    authMiddleware,
    getAllActivities
);

module.exports = router;
