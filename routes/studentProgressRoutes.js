
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getMyCourseProgress,
  completeLesson,
  getAllStudentsProgress
} = require("../controllers/studentProgressController");

// Student only
const studentOnly = (req, res, next) => {
  if (req.user?.role !== "student") {
    return res.status(403).json({
      success: false,
      message: "Student access only"
    });
  }

  next();
};

// Admin only
const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access only"
    });
  }

  next();
};

// ADMIN: Get all students progress
router.get(
  "/admin/all",
  authMiddleware,
  adminOnly,
  getAllStudentsProgress
);

// STUDENT: Get course progress
router.get(
  "/course/:courseId",
  authMiddleware,
  studentOnly,
  getMyCourseProgress
);

// STUDENT: Mark lesson completed
router.patch(
  "/course/:courseId/lesson/:lessonId/complete",
  authMiddleware,
  studentOnly,
  completeLesson
);

module.exports = router;
