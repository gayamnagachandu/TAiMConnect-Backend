
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    createAssignment,
    getMyAssignments,
    submitAssignment,
    getAllAssignments,
    reviewAssignment
} = require("../controllers/assignmentController");

const multer = require("multer");
const path = require("path");
const fs = require("fs");

// =====================================
// FILE UPLOAD CONFIGURATION
// =====================================

const uploadDir = path.join(__dirname, "../uploads/assignments");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname);

        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedExtensions = [
        ".pdf",
        ".doc",
        ".docx",
        ".zip",
        ".rar",
        ".jpg",
        ".jpeg",
        ".png"
    ];

    const extension = path.extname(file.originalname).toLowerCase();

    if (allowedExtensions.includes(extension)) {
        cb(null, true);
    } else {
        cb(new Error("Unsupported file format"));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

// =====================================
// ADMIN: CREATE ASSIGNMENT
// =====================================

router.post(
    "/",
    authMiddleware,
    createAssignment
);

// =====================================
// STUDENT: VIEW OWN ASSIGNMENTS
// =====================================

router.get(
    "/my",
    authMiddleware,
    getMyAssignments
);

// =====================================
// STUDENT: SUBMIT ASSIGNMENT
// =====================================

router.put(
    "/:assignmentId/submit",
    authMiddleware,
    upload.single("submissionFile"),
    submitAssignment
);

// =====================================
// ADMIN: VIEW ALL ASSIGNMENTS
// =====================================

router.get(
    "/",
    authMiddleware,
    getAllAssignments
);

// =====================================
// ADMIN: APPROVE / REJECT
// =====================================

router.put(
    "/:assignmentId/review",
    authMiddleware,
    reviewAssignment
);

module.exports = router;
