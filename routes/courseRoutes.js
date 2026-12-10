
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createCourse,
  getAllCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  updateCourseStatus
} = require("../controllers/courseController");

// Admin access middleware
const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access only"
    });
  }

  next();
};

// Admin: Create Course
router.post("/", authMiddleware, adminOnly, createCourse);

// Admin & Student: View Courses
router.get("/", authMiddleware, getAllCourses);

// Admin & Student: View Single Course
router.get("/:id", authMiddleware, getCourseById);

// Admin: Update Course
router.put("/:id", authMiddleware, adminOnly, updateCourse);

// Admin: Delete Course
router.delete("/:id", authMiddleware, adminOnly, deleteCourse);

// Admin: Publish / Unpublish Course
router.patch("/:id/status", authMiddleware, adminOnly, updateCourseStatus);

module.exports = router;
