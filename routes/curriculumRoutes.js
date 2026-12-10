
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createCurriculum,
  getCurriculumByCourse,
  addModule,
  addTopic,
  addLesson,
  addStudyMaterial,
  updateStudyMaterial,
  deleteStudyMaterial,
  createQuiz,
  addQuizQuestion,
  updateQuiz,
  deleteQuiz,
  updateCurriculumStatus
} = require("../controllers/curriculumController");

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

// ==========================================
// CURRICULUM
// ==========================================

// Admin: Create Curriculum
router.post("/", authMiddleware, adminOnly, createCurriculum);

// Admin & Student: View Curriculum by Course
router.get("/course/:courseId", authMiddleware, getCurriculumByCourse);

// Admin: Publish / Unpublish Curriculum
router.patch(
  "/:id/status",
  authMiddleware,
  adminOnly,
  updateCurriculumStatus
);

// ==========================================
// MODULES
// ==========================================

// Admin: Add Module
router.post("/:id/modules", authMiddleware, adminOnly, addModule);

// ==========================================
// TOPICS
// ==========================================

// Admin: Add Topic
router.post(
  "/:id/modules/:moduleId/topics",
  authMiddleware,
  adminOnly,
  addTopic
);

// ==========================================
// LESSONS
// ==========================================

// Admin: Add Lesson
router.post(
  "/:id/modules/:moduleId/topics/:topicId/lessons",
  authMiddleware,
  adminOnly,
  addLesson
);

// ==========================================
// STUDY MATERIALS
// ==========================================

// Admin: Add Study Material
router.post(
  "/:id/modules/:moduleId/topics/:topicId/materials",
  authMiddleware,
  adminOnly,
  addStudyMaterial
);

// Admin: Update Study Material
router.patch(
  "/:id/modules/:moduleId/topics/:topicId/materials/:materialId",
  authMiddleware,
  adminOnly,
  updateStudyMaterial
);

// Admin: Delete Study Material
router.delete(
  "/:id/modules/:moduleId/topics/:topicId/materials/:materialId",
  authMiddleware,
  adminOnly,
  deleteStudyMaterial
);

// ==========================================
// TOPIC-WISE QUIZZES
// ==========================================

// Admin: Create Quiz
router.post(
  "/:id/modules/:moduleId/topics/:topicId/quizzes",
  authMiddleware,
  adminOnly,
  createQuiz
);

// Admin: Add Question to Quiz
router.post(
  "/:id/modules/:moduleId/topics/:topicId/quizzes/:quizId/questions",
  authMiddleware,
  adminOnly,
  addQuizQuestion
);

// Admin: Update Quiz
router.patch(
  "/:id/modules/:moduleId/topics/:topicId/quizzes/:quizId",
  authMiddleware,
  adminOnly,
  updateQuiz
);

// Admin: Delete Quiz
router.delete(
  "/:id/modules/:moduleId/topics/:topicId/quizzes/:quizId",
  authMiddleware,
  adminOnly,
  deleteQuiz
);

module.exports = router;
