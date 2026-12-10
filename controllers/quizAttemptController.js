
const mongoose = require("mongoose");

const QuizAttempt = require("../models/QuizAttempt");
const Curriculum = require("../models/Curriculum");
const Student = require("../models/Student");
const CourseAssignment = require("../models/CourseAssignment");

// ==========================================
// HELPER: GET STUDENT
// ==========================================

const getLoggedInStudent = async (userId) => {
  return Student.findOne({ userId });
};

// ==========================================
// HELPER: GET PUBLISHED QUIZ
// ==========================================

const getPublishedQuiz = async (
  curriculumId,
  moduleId,
  topicId,
  quizId
) => {
  const curriculum = await Curriculum.findById(curriculumId);

  if (!curriculum || curriculum.status !== "Published") {
    return null;
  }

  const module = curriculum.modules.id(moduleId);
  if (!module) return null;

  const topic = module.topics.id(topicId);
  if (!topic) return null;

  const quiz = topic.quizzes.id(quizId);

  if (!quiz || !quiz.isPublished) {
    return null;
  }

  return { curriculum, module, topic, quiz };
};

// ==========================================
// 1. START QUIZ (STUDENT)
// ==========================================

exports.startQuiz = async (req, res) => {
  try {
    const { curriculumId, moduleId, topicId, quizId } = req.body;

    if (!curriculumId || !moduleId || !topicId || !quizId) {
      return res.status(400).json({
        success: false,
        message: "All quiz details are required"
      });
    }

    const ids = [curriculumId, moduleId, topicId, quizId];

    if (!ids.every(id => mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID provided"
      });
    }

    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const result = await getPublishedQuiz(
      curriculumId,
      moduleId,
      topicId,
      quizId
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Published quiz not found"
      });
    }

    const { curriculum, quiz } = result;

    const assignment = await CourseAssignment.findOne({
      courseId: curriculum.courseId,
      studentId: student._id,
      status: "Active"
    });

    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this course"
      });
    }

    const previousAttempts = await QuizAttempt.find({
      studentId: student._id,
      quizId
    }).sort({ attemptNumber: 1 });

    const unfinishedAttempt = previousAttempts.find(
      attempt => !attempt.submittedAt
    );

    if (unfinishedAttempt) {
      return res.status(409).json({
        success: false,
        message: "You already have an active quiz attempt",
        attemptId: unfinishedAttempt._id
      });
    }

    if (previousAttempts.length >= quiz.attemptsAllowed) {
      return res.status(400).json({
        success: false,
        message: "Maximum quiz attempts reached"
      });
    }

    const attempt = await QuizAttempt.create({
      studentId: student._id,
      courseId: curriculum.courseId,
      curriculumId,
      moduleId,
      topicId,
      quizId,
      totalMarks: quiz.totalMarks,
      attemptNumber: previousAttempts.length + 1,
      startedAt: new Date()
    });

    return res.status(201).json({
      success: true,
      message: "Quiz started successfully",
      data: {
        attemptId: attempt._id,
        quizTitle: quiz.quizTitle,
        totalMarks: quiz.totalMarks,
        passingMarks: quiz.passingMarks,
        duration: quiz.duration,
        attemptNumber: attempt.attemptNumber,
        questions: quiz.questions.map(question => ({
          questionId: question._id,
          question: question.question,
          options: question.options,
          marks: question.marks
        }))
      }
    });

  } catch (error) {
    console.error("Start Quiz Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to start quiz",
      error: error.message
    });
  }
};

// ==========================================
// 2. SUBMIT QUIZ (STUDENT)
// ==========================================

exports.submitQuiz = async (req, res) => {
  try {
    const { answers } = req.body;
    const { attemptId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attempt ID"
      });
    }

    if (!Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: "Answers must be an array"
      });
    }

    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const attempt = await QuizAttempt.findOne({
      _id: attemptId,
      studentId: student._id
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Quiz attempt not found"
      });
    }

    if (attempt.submittedAt) {
      return res.status(400).json({
        success: false,
        message: "This quiz has already been submitted"
      });
    }

    const result = await getPublishedQuiz(
      attempt.curriculumId,
      attempt.moduleId,
      attempt.topicId,
      attempt.quizId
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Published quiz not found"
      });
    }

    const { curriculum, quiz } = result;

    const assignment = await CourseAssignment.findOne({
      courseId: curriculum.courseId,
      studentId: student._id,
      status: "Active"
    });

    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this course"
      });
    }

    // Check quiz duration
    const elapsedMinutes =
      (Date.now() - new Date(attempt.startedAt).getTime()) / 60000;

    if (elapsedMinutes > quiz.duration) {
      attempt.submittedAt = new Date();
      attempt.answers = [];
      attempt.totalMarks = quiz.totalMarks;
      attempt.obtainedMarks = 0;
      attempt.percentage = 0;
      attempt.status = "Failed";

      await attempt.save();

      return res.status(200).json({
        success: true,
        message: "Quiz time expired. Attempt submitted as Failed.",
        result: {
          attemptId: attempt._id,
          totalMarks: attempt.totalMarks,
          obtainedMarks: 0,
          percentage: 0,
          status: "Failed",
          submittedAt: attempt.submittedAt
        }
      });
    }

    // Validate and evaluate answers
    const evaluatedAnswers = [];
    const answeredQuestionIds = new Set();

    for (const answer of answers) {
      if (
        !answer.questionId ||
        !mongoose.Types.ObjectId.isValid(answer.questionId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid question ID"
        });
      }

      const questionId = answer.questionId.toString();

      if (answeredQuestionIds.has(questionId)) {
        return res.status(400).json({
          success: false,
          message: "Duplicate question answers are not allowed"
        });
      }

      answeredQuestionIds.add(questionId);

      const question = quiz.questions.id(questionId);

      if (!question) {
        return res.status(400).json({
          success: false,
          message: "Invalid question submitted"
        });
      }

      const selectedAnswer = answer.selectedAnswer || "";

      if (
        selectedAnswer &&
        !question.options.includes(selectedAnswer)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid answer option selected"
        });
      }

      const isCorrect =
        selectedAnswer === question.correctAnswer;

      evaluatedAnswers.push({
        questionId: question._id,
        selectedAnswer,
        isCorrect,
        marksAwarded: isCorrect ? question.marks : 0
      });
    }

    const obtainedMarks = evaluatedAnswers.reduce(
      (total, answer) => total + answer.marksAwarded,
      0
    );

    const totalMarks = quiz.totalMarks;

    const percentage =
      totalMarks > 0
        ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2))
        : 0;

    const status =
      obtainedMarks >= quiz.passingMarks ? "Passed" : "Failed";

    attempt.answers = evaluatedAnswers;
    attempt.totalMarks = totalMarks;
    attempt.obtainedMarks = obtainedMarks;
    attempt.percentage = percentage;
    attempt.status = status;
    attempt.submittedAt = new Date();

    await attempt.save();

    return res.status(200).json({
      success: true,
      message: "Quiz submitted successfully",
      result: {
        attemptId: attempt._id,
        attemptNumber: attempt.attemptNumber,
        totalMarks,
        obtainedMarks,
        percentage,
        passingMarks: quiz.passingMarks,
        status,
        submittedAt: attempt.submittedAt
      }
    });

  } catch (error) {
    console.error("Submit Quiz Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit quiz",
      error: error.message
    });
  }
};

// ==========================================
// 3. GET MY QUIZ ATTEMPTS (STUDENT)
// ==========================================

exports.getMyQuizAttempts = async (req, res) => {
  try {
    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const attempts = await QuizAttempt.find({
      studentId: student._id
    })
      .populate("courseId", "courseName courseCode")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: attempts.length,
      data: attempts
    });

  } catch (error) {
    console.error("Get Quiz Attempts Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch quiz attempts",
      error: error.message
    });
  }
};

// ==========================================
// 4. GET ALL QUIZ RESULTS (ADMIN)
// ==========================================

exports.getAllQuizAttempts = async (req, res) => {
  try {
    const {
      studentId,
      courseId,
      quizId,
      status,
      page = 1,
      limit = 20
    } = req.query;

    const filter = {};

    // Student filter
    if (studentId) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID"
        });
      }

      filter.studentId = studentId;
    }

    // Course filter
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID"
        });
      }

      filter.courseId = courseId;
    }

    // Quiz filter
    if (quizId) {
      if (!mongoose.Types.ObjectId.isValid(quizId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid quiz ID"
        });
      }

      filter.quizId = quizId;
    }

    // Status filter
    if (status) {
      if (!["Passed", "Failed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be Passed or Failed"
        });
      }

      filter.status = status;
    }

    // Pagination validation
    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageLimit = Math.min(
      Math.max(parseInt(limit, 10) || 20, 1),
      100
    );

    const skip = (currentPage - 1) * pageLimit;

    const [attempts, total] = await Promise.all([
      QuizAttempt.find(filter)
        .populate(
          "studentId",
          "firstName lastName email batchName"
        )
        .populate(
          "courseId",
          "courseName courseCode category"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      QuizAttempt.countDocuments(filter)
    ]);

    // Add quiz, module and topic names
    const detailedAttempts = await Promise.all(
      attempts.map(async (attempt) => {
        const curriculum = await Curriculum.findById(
          attempt.curriculumId
        ).select("modules").lean();

        let moduleName = "";
        let topicName = "";
        let quizTitle = "";

        if (curriculum) {
          const module = curriculum.modules.find(
            item => item._id.toString() === attempt.moduleId.toString()
          );

          if (module) {
            moduleName = module.title || module.moduleName || "";

            const topic = module.topics.find(
              item => item._id.toString() === attempt.topicId.toString()
            );

            if (topic) {
              topicName = topic.title || topic.topicName || "";

              const quiz = topic.quizzes.find(
                item => item._id.toString() === attempt.quizId.toString()
              );

              if (quiz) {
                quizTitle = quiz.quizTitle || "";
              }
            }
          }
        }

        return {
          ...attempt,
          moduleName,
          topicName,
          quizTitle
        };
      })
    );

    return res.status(200).json({
      success: true,
      message: "Quiz results fetched successfully",
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit)
      },
      count: detailedAttempts.length,
      data: detailedAttempts
    });

  } catch (error) {
    console.error("Admin Quiz Results Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch quiz results",
      error: error.message
    });
  }
};
