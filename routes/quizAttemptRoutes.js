
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  startQuiz,
  submitQuiz,
  getMyQuizAttempts,
  getAllQuizAttempts
} = require("../controllers/quizAttemptController");

// ==========================================
// ROLE MIDDLEWARE
// ==========================================

// Student Only
const studentOnly = (req, res, next) => {
  if (req.user?.role !== "student") {
    return res.status(403).json({
      success: false,
      message: "Student access only"
    });
  }

  next();
};

// Admin Only
const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access only"
    });
  }

  next();
};

// ==========================================
// STUDENT QUIZ ROUTES
// ==========================================

// Start Quiz
router.post(
  "/start",
  authMiddleware,
  studentOnly,
  startQuiz
);

// Submit Quiz
router.post(
  "/:attemptId/submit",
  authMiddleware,
  studentOnly,
  submitQuiz
);

// Get My Quiz Attempts
router.get(
  "/my",
  authMiddleware,
  studentOnly,
  getMyQuizAttempts
);

// ==========================================
// ADMIN QUIZ ROUTES
// ==========================================

// Get All Student Quiz Results
router.get(
  "/admin/results",
  authMiddleware,
  adminOnly,
  getAllQuizAttempts
);

module.exports = router;
