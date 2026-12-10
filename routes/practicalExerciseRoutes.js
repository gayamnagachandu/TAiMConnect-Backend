
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createExercise,
  getAllExercises,
  getStudentExercises,
  getExerciseById,
  updateExercise,
  deleteExercise
} = require("../controllers/practicalExerciseController");

// Role middleware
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

// Admin APIs
router.post("/", authMiddleware, adminOnly, createExercise);
router.get("/admin/all", authMiddleware, adminOnly, getAllExercises);
router.put("/:id", authMiddleware, adminOnly, updateExercise);
router.delete("/:id", authMiddleware, adminOnly, deleteExercise);

// Student APIs
router.get("/student/my", authMiddleware, studentOnly, getStudentExercises);

// Shared access
router.get("/:id", authMiddleware, getExerciseById);

module.exports = router;
