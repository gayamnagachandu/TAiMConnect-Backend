
const mongoose = require("mongoose");

const Student = require("../models/Student");
const Course = require("../models/Course");
const Curriculum = require("../models/Curriculum");
const CourseAssignment = require("../models/CourseAssignment");
const StudentProgress = require("../models/StudentProgress");
const QuizAttempt = require("../models/QuizAttempt");
const PracticalSubmission = require("../models/PracticalSubmission");

// ==========================================
// GET LOGGED-IN STUDENT
// ==========================================

const getLoggedInStudent = async (userId) => {
  return await Student.findOne({ userId });
};

// ==========================================
// CALCULATE QUIZ AND PRACTICAL PROGRESS
// ==========================================

const getAssessmentProgress = async (studentId, courseId) => {

  // QUIZ PROGRESS
  const quizAttempts = await QuizAttempt.find({
    studentId,
    courseId,
    status: { $in: ["Passed", "Failed"] }
  }).sort({ submittedAt: -1 });

  // Best attempt for each quiz
  const bestQuizAttempts = new Map();

  quizAttempts.forEach(attempt => {
    const quizId = attempt.quizId.toString();
    const existing = bestQuizAttempts.get(quizId);

    if (
      !existing ||
      attempt.percentage > existing.percentage
    ) {
      bestQuizAttempts.set(quizId, attempt);
    }
  });

  let quizObtainedMarks = 0;
  let quizTotalMarks = 0;

  bestQuizAttempts.forEach(attempt => {
    quizObtainedMarks += attempt.obtainedMarks || 0;
    quizTotalMarks += attempt.totalMarks || 0;
  });

  const quizPercentage = quizTotalMarks > 0
    ? Math.round(
        (quizObtainedMarks / quizTotalMarks) * 100
      )
    : 0;

  // PRACTICAL PROGRESS
  const practicalSubmissions = await PracticalSubmission.find({
    studentId,
    courseId,
    status: "Approved"
  })
    .populate("exerciseId")
    .sort({ submittedAt: -1 });

  // Latest approved submission per exercise
  const latestPracticalSubmissions = new Map();

  practicalSubmissions.forEach(submission => {
    if (!submission.exerciseId) return;

    const exerciseId = submission.exerciseId._id.toString();

    if (!latestPracticalSubmissions.has(exerciseId)) {
      latestPracticalSubmissions.set(exerciseId, submission);
    }
  });

  let practicalObtainedMarks = 0;
  let practicalTotalMarks = 0;

  latestPracticalSubmissions.forEach(submission => {
    practicalObtainedMarks += submission.marks || 0;
    practicalTotalMarks += submission.exerciseId.totalMarks || 0;
  });

  const practicalPercentage = practicalTotalMarks > 0
    ? Math.round(
        (practicalObtainedMarks / practicalTotalMarks) * 100
      )
    : 0;

  return {
    quiz: {
      totalQuizzes: bestQuizAttempts.size,
      obtainedMarks: quizObtainedMarks,
      totalMarks: quizTotalMarks,
      percentage: quizPercentage
    },
    practical: {
      totalExercises: latestPracticalSubmissions.size,
      obtainedMarks: practicalObtainedMarks,
      totalMarks: practicalTotalMarks,
      percentage: practicalPercentage
    }
  };
};

// ==========================================
// CALCULATE OVERALL PROGRESS
// ==========================================

const calculateOverallProgress = (
  lessonPercentage,
  totalLessons,
  assessments
) => {
  const percentages = [];

  if (totalLessons > 0) {
    percentages.push(lessonPercentage);
  }

  if (assessments.quiz.totalMarks > 0) {
    percentages.push(assessments.quiz.percentage);
  }

  if (assessments.practical.totalMarks > 0) {
    percentages.push(assessments.practical.percentage);
  }

  if (percentages.length === 0) return 0;

  return Math.round(
    percentages.reduce((sum, value) => sum + value, 0) /
    percentages.length
  );
};

// ==========================================
// STUDENT: GET MY COURSE PROGRESS
// ==========================================

exports.getMyCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const assignment = await CourseAssignment.findOne({
      studentId: student._id,
      courseId,
      status: "Active"
    });

    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this course"
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const curriculum = await Curriculum.findOne({
      courseId,
      status: "Published"
    });

    const progress = await StudentProgress.findOne({
      studentId: student._id,
      courseId
    });

    const assessmentProgress = await getAssessmentProgress(
      student._id,
      courseId
    );

    if (!curriculum) {
      const overallProgressPercentage = calculateOverallProgress(
        0,
        0,
        assessmentProgress
      );

      return res.status(200).json({
        success: true,
        message: "Curriculum not published yet",
        data: {
          course,
          totalLessons: 0,
          completedLessons: 0,
          remainingLessons: 0,
          progressPercentage: 0,
          assessmentProgress,
          overallProgressPercentage,
          completedModules: [],
          completedTopics: [],
          completedLessonsList: []
        }
      });
    }

    const completedLessonIds = new Set(
      (progress?.completedLessons || []).map(item =>
        item.lessonId.toString()
      )
    );

    const completedTopicIds = new Set(
      (progress?.completedTopics || []).map(item =>
        item.topicId.toString()
      )
    );

    const completedModuleIds = new Set(
      (progress?.completedModules || []).map(item =>
        item.moduleId.toString()
      )
    );

    let totalLessons = 0;
    let completedLessons = 0;

    const modules = curriculum.modules.map(module => {
      const topics = module.topics.map(topic => {
        const publishedLessons = topic.lessons.filter(
          lesson => lesson.isPublished
        );

        totalLessons += publishedLessons.length;

        const lessons = publishedLessons.map(lesson => {
          const isCompleted = completedLessonIds.has(
            lesson._id.toString()
          );

          if (isCompleted) completedLessons++;

          return {
            lessonId: lesson._id,
            title: lesson.title,
            isCompleted
          };
        });

        return {
          topicId: topic._id,
          title: topic.title,
          isCompleted: completedTopicIds.has(
            topic._id.toString()
          ),
          lessons
        };
      });

      return {
        moduleId: module._id,
        title: module.title,
        isCompleted: completedModuleIds.has(
          module._id.toString()
        ),
        topics
      };
    });

    const progressPercentage = totalLessons === 0
      ? 0
      : Math.round(
          (completedLessons / totalLessons) * 100
        );

    const overallProgressPercentage = calculateOverallProgress(
      progressPercentage,
      totalLessons,
      assessmentProgress
    );

    return res.status(200).json({
      success: true,
      data: {
        course: {
          _id: course._id,
          courseName: course.courseName,
          courseCode: course.courseCode
        },
        totalLessons,
        completedLessons,
        remainingLessons: totalLessons - completedLessons,
        progressPercentage,
        assessmentProgress,
        overallProgressPercentage,
        completedModules: Array.from(completedModuleIds),
        completedTopics: Array.from(completedTopicIds),
        completedLessonsList: Array.from(completedLessonIds),
        modules,
        lastAccessedAt: progress?.lastAccessedAt || null
      }
    });

  } catch (error) {
    console.error("Get Course Progress Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch course progress",
      error: error.message
    });
  }
};

// ==========================================
// STUDENT: COMPLETE LESSON
// AUTO COMPLETE TOPIC AND MODULE
// ==========================================

exports.completeLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(lessonId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid course or lesson ID"
      });
    }

    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const assignment = await CourseAssignment.findOne({
      studentId: student._id,
      courseId,
      status: "Active"
    });

    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this course"
      });
    }

    const curriculum = await Curriculum.findOne({
      courseId,
      status: "Published"
    });

    if (!curriculum) {
      return res.status(404).json({
        success: false,
        message: "Published curriculum not found"
      });
    }

    let selectedTopic = null;
    let selectedModule = null;

    // Find published lesson
    for (const module of curriculum.modules) {
      for (const topic of module.topics) {
        const lesson = topic.lessons.id(lessonId);

        if (lesson && lesson.isPublished) {
          selectedTopic = topic;
          selectedModule = module;
          break;
        }
      }

      if (selectedTopic) break;
    }

    if (!selectedTopic || !selectedModule) {
      return res.status(404).json({
        success: false,
        message: "Published lesson not found"
      });
    }

    let progress = await StudentProgress.findOne({
      studentId: student._id,
      courseId
    });

    if (!progress) {
      progress = new StudentProgress({
        studentId: student._id,
        courseId
      });
    }

    // Mark lesson completed
    const alreadyCompleted = progress.completedLessons.some(
      item => item.lessonId.toString() === lessonId
    );

    if (!alreadyCompleted) {
      progress.completedLessons.push({
        lessonId,
        completedAt: new Date()
      });
    }

    const completedLessonIds = new Set(
      progress.completedLessons.map(item =>
        item.lessonId.toString()
      )
    );

    // Automatically complete topic
    const publishedTopicLessons = selectedTopic.lessons.filter(
      lesson => lesson.isPublished
    );

    const allTopicLessonsCompleted =
      publishedTopicLessons.length > 0 &&
      publishedTopicLessons.every(lesson =>
        completedLessonIds.has(lesson._id.toString())
      );

    if (allTopicLessonsCompleted) {
      const topicAlreadyCompleted = progress.completedTopics.some(
        item =>
          item.topicId.toString() === selectedTopic._id.toString()
      );

      if (!topicAlreadyCompleted) {
        progress.completedTopics.push({
          topicId: selectedTopic._id,
          completedAt: new Date()
        });
      }
    }

    // Automatically complete module
    const publishedModuleLessons = selectedModule.topics.flatMap(
      topic => topic.lessons.filter(lesson => lesson.isPublished)
    );

    const allModuleLessonsCompleted =
      publishedModuleLessons.length > 0 &&
      publishedModuleLessons.every(lesson =>
        completedLessonIds.has(lesson._id.toString())
      );

    if (allModuleLessonsCompleted) {
      const moduleAlreadyCompleted = progress.completedModules.some(
        item =>
          item.moduleId.toString() === selectedModule._id.toString()
      );

      if (!moduleAlreadyCompleted) {
        progress.completedModules.push({
          moduleId: selectedModule._id,
          completedAt: new Date()
        });
      }
    }

    // Recalculate course lesson progress
    let totalLessons = 0;

    curriculum.modules.forEach(module => {
      module.topics.forEach(topic => {
        totalLessons += topic.lessons.filter(
          lesson => lesson.isPublished
        ).length;
      });
    });

    progress.totalLessons = totalLessons;
    progress.completedLessonsCount = progress.completedLessons.length;

    progress.progressPercentage = totalLessons === 0
      ? 0
      : Math.round(
          (progress.completedLessonsCount / totalLessons) * 100
        );

    progress.lastAccessedAt = new Date();

    await progress.save();

    return res.status(200).json({
      success: true,
      message: alreadyCompleted
        ? "Progress updated successfully"
        : "Lesson marked as completed",
      data: progress
    });

  } catch (error) {
    console.error("Complete Lesson Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to complete lesson",
      error: error.message
    });
  }
};

// ==========================================
// ADMIN: GET ALL STUDENTS PROGRESS
// ==========================================

exports.getAllStudentsProgress = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.studentId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.studentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID"
        });
      }

      filter.studentId = req.query.studentId;
    }

    if (req.query.courseId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID"
        });
      }

      filter.courseId = req.query.courseId;
    }

    const [progress, total] = await Promise.all([
      StudentProgress.find(filter)
        .populate("studentId")
        .populate("courseId")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),

      StudentProgress.countDocuments(filter)
    ]);

    // Add quiz, practical and overall progress
    const updatedProgress = await Promise.all(
      progress.map(async item => {
        if (!item.studentId || !item.courseId) {
          return {
            ...item.toObject(),
            assessmentProgress: {
              quiz: {
                totalQuizzes: 0,
                obtainedMarks: 0,
                totalMarks: 0,
                percentage: 0
              },
              practical: {
                totalExercises: 0,
                obtainedMarks: 0,
                totalMarks: 0,
                percentage: 0
              }
            },
            overallProgressPercentage: item.progressPercentage || 0
          };
        }

        const assessments = await getAssessmentProgress(
          item.studentId._id,
          item.courseId._id
        );

        const overallProgressPercentage = calculateOverallProgress(
          item.progressPercentage || 0,
          item.totalLessons || 0,
          assessments
        );

        return {
          ...item.toObject(),
          assessmentProgress: assessments,
          overallProgressPercentage
        };
      })
    );

    return res.status(200).json({
      success: true,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      count: updatedProgress.length,
      data: updatedProgress
    });

  } catch (error) {
    console.error("Get All Students Progress Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch students progress",
      error: error.message
    });
  }
};
