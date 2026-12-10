
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  assignCourse,
  requestCourse,
  getMyCourseAssignments,
  getCourseRequests,
  reviewCourseRequest,
  getCourseAssignments,
  revokeCourseAssignment
} = require("../controllers/courseAssignmentController");

// ==========================================
// ROLE MIDDLEWARE
// ==========================================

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

// ==========================================
// STUDENT ROUTES
// ==========================================

// Request course access
router.post(
  "/request",
  authMiddleware,
  studentOnly,
  requestCourse
);

// View own course requests and assignments
router.get(
  "/my",
  authMiddleware,
  studentOnly,
  getMyCourseAssignments
);

// ==========================================
// ADMIN ROUTES
// ==========================================

// Directly assign course to student
router.post(
  "/",
  authMiddleware,
  adminOnly,
  assignCourse
);

// View course requests
router.get(
  "/requests",
  authMiddleware,
  adminOnly,
  getCourseRequests
);

// Approve or reject course request
router.put(
  "/:assignmentId/review",
  authMiddleware,
  adminOnly,
  reviewCourseRequest
);

// View students assigned to a course
router.get(
  "/course/:courseId",
  authMiddleware,
  adminOnly,
  getCourseAssignments
);

// Revoke course assignment
router.patch(
  "/:assignmentId/revoke",
  authMiddleware,
  adminOnly,
  revokeCourseAssignment
);

module.exports = router;
