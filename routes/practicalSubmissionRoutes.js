
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  submitExercise,
  getMySubmissions,
  getAllSubmissions,
  reviewSubmission,
  getSubmissionById
} = require("../controllers/practicalSubmissionController");

// Role Middleware
const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access only"
    });
  }
  next();
};

const studentOnly = (req, res, next) => {
  if (req.user?.role !== "student") {
    return res.status(403).json({
      success: false,
      message: "Student access only"
    });
  }
  next();
};

// Student APIs
router.post(
  "/exercise/:exerciseId/submit",
  authMiddleware,
  studentOnly,
  submitExercise
);

router.get(
  "/my",
  authMiddleware,
  studentOnly,
  getMySubmissions
);

// Admin APIs
router.get(
  "/admin/all",
  authMiddleware,
  adminOnly,
  getAllSubmissions
);

router.patch(
  "/admin/:submissionId/review",
  authMiddleware,
  adminOnly,
  reviewSubmission
);

// Shared API
router.get(
  "/:submissionId",
  authMiddleware,
  getSubmissionById
);

module.exports = router;
