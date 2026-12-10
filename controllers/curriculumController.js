
const mongoose = require("mongoose");

const Curriculum = require("../models/Curriculum");
const Course = require("../models/Course");
const Student = require("../models/Student");
const CourseAssignment = require("../models/CourseAssignment");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getTopic = async (curriculumId, moduleId, topicId) => {
  const curriculum = await Curriculum.findById(curriculumId);

  if (!curriculum) {
    return { error: "Curriculum not found", status: 404 };
  }

  const module = curriculum.modules.id(moduleId);

  if (!module) {
    return { error: "Module not found", status: 404 };
  }

  const topic = module.topics.id(topicId);

  if (!topic) {
    return { error: "Topic not found", status: 404 };
  }

  return { curriculum, module, topic };
};

// ==========================================
// 1. CREATE CURRICULUM (ADMIN)
// ==========================================

exports.createCurriculum = async (req, res) => {
  try {
    const { courseId } = req.body;

    if (!courseId || !isValidId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Course ID is required"
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const existing = await Curriculum.findOne({ courseId });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Curriculum already exists for this course"
      });
    }

    const curriculum = await Curriculum.create({
      courseId,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Curriculum created successfully",
      data: curriculum
    });

  } catch (error) {
    console.error("Create Curriculum Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 2. GET CURRICULUM BY COURSE ID
// ADMIN: ALL CONTENT
// STUDENT: PUBLISHED CONTENT ONLY
// ==========================================

exports.getCurriculumByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!isValidId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Course ID"
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    if (req.user.role === "student") {
      if (course.status !== "Published") {
        return res.status(403).json({
          success: false,
          message: "This course is not available"
        });
      }

      const student = await Student.findOne({
        userId: req.user._id
      });

      if (!student) {
        return res.status(403).json({
          success: false,
          message: "Student profile not found"
        });
      }

      const assignment = await CourseAssignment.findOne({
        courseId: course._id,
        studentId: student._id,
        status: "Active"
      });

      if (!assignment) {
        return res.status(403).json({
          success: false,
          message: "You are not assigned to this course"
        });
      }

    } else if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const query = {
      courseId: course._id
    };

    if (req.user.role === "student") {
      query.status = "Published";
    }

    const curriculum = await Curriculum.findOne(query)
      .populate("courseId");

    if (!curriculum) {
      return res.status(404).json({
        success: false,
        message: "Published curriculum not found"
      });
    }

    const curriculumData = curriculum.toObject();

    // Student content filtering
    if (req.user.role === "student") {
      curriculumData.modules = curriculumData.modules.map(module => ({
        ...module,

        topics: module.topics.map(topic => ({
          ...topic,

          lessons: topic.lessons.filter(
            lesson => lesson.isPublished === true
          ),

          studyMaterials: topic.studyMaterials
            .filter(material => material.isPublished === true),

          quizzes: topic.quizzes
            .filter(quiz => quiz.isPublished === true)
            .map(quiz => ({
              ...quiz,

              // Never expose correct answers to students
              questions: quiz.questions.map(question => {
                const {
                  correctAnswer,
                  explanation,
                  ...safeQuestion
                } = question;

                return safeQuestion;
              })
            }))
        }))
      }));
    }

    return res.status(200).json({
      success: true,
      data: curriculumData
    });

  } catch (error) {
    console.error("Get Curriculum Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 3. ADD MODULE (ADMIN)
// ==========================================

exports.addModule = async (req, res) => {
  try {
    const { moduleName, level, description, order } = req.body;

    if (!moduleName || !level) {
      return res.status(400).json({
        success: false,
        message: "Module name and level are required"
      });
    }

    if (!["Beginner", "Intermediate", "Advanced", "Expert"].includes(level)) {
      return res.status(400).json({
        success: false,
        message: "Invalid module level"
      });
    }

    const curriculum = await Curriculum.findById(req.params.id);

    if (!curriculum) {
      return res.status(404).json({
        success: false,
        message: "Curriculum not found"
      });
    }

    curriculum.modules.push({
      moduleName,
      level,
      description,
      order
    });

    await curriculum.save();

    return res.status(201).json({
      success: true,
      message: "Module added successfully",
      data: curriculum
    });

  } catch (error) {
    console.error("Add Module Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 4. ADD TOPIC (ADMIN)
// ==========================================

exports.addTopic = async (req, res) => {
  try {
    const { topicName, description, order } = req.body;

    if (!topicName) {
      return res.status(400).json({
        success: false,
        message: "Topic name is required"
      });
    }

    const curriculum = await Curriculum.findById(req.params.id);

    if (!curriculum) {
      return res.status(404).json({
        success: false,
        message: "Curriculum not found"
      });
    }

    const module = curriculum.modules.id(req.params.moduleId);

    if (!module) {
      return res.status(404).json({
        success: false,
        message: "Module not found"
      });
    }

    module.topics.push({
      topicName,
      description,
      order
    });

    await curriculum.save();

    return res.status(201).json({
      success: true,
      message: "Topic added successfully",
      data: curriculum
    });

  } catch (error) {
    console.error("Add Topic Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 5. ADD LESSON (ADMIN)
// ==========================================

exports.addLesson = async (req, res) => {
  try {
    const {
      lessonTitle,
      description,
      lessonType,
      videoUrl,
      content,
      resources,
      duration,
      order,
      isPublished = true
    } = req.body;

    if (!lessonTitle) {
      return res.status(400).json({
        success: false,
        message: "Lesson title is required"
      });
    }

    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    result.topic.lessons.push({
      lessonTitle,
      description,
      lessonType,
      videoUrl,
      content,
      resources,
      duration,
      order,
      isPublished
    });

    await result.curriculum.save();

    return res.status(201).json({
      success: true,
      message: "Lesson added successfully",
      data: result.curriculum
    });

  } catch (error) {
    console.error("Add Lesson Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 6. ADD STUDY MATERIAL (ADMIN)
// ==========================================

exports.addStudyMaterial = async (req, res) => {
  try {
    const {
      title,
      description,
      materialType,
      fileUrl,
      externalUrl,
      order,
      isPublished = false
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Study material title is required"
      });
    }

    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    result.topic.studyMaterials.push({
      title,
      description,
      materialType,
      fileUrl,
      externalUrl,
      order,
      isPublished
    });

    await result.curriculum.save();

    return res.status(201).json({
      success: true,
      message: "Study material added successfully",
      data: result.topic.studyMaterials
    });

  } catch (error) {
    console.error("Add Study Material Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 7. UPDATE STUDY MATERIAL (ADMIN)
// ==========================================

exports.updateStudyMaterial = async (req, res) => {
  try {
    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    const material = result.topic.studyMaterials.id(
      req.params.materialId
    );

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Study material not found"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "materialType",
      "fileUrl",
      "externalUrl",
      "order",
      "isPublished"
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        material[field] = req.body[field];
      }
    });

    await result.curriculum.save();

    return res.status(200).json({
      success: true,
      message: "Study material updated successfully",
      data: material
    });

  } catch (error) {
    console.error("Update Study Material Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 8. DELETE STUDY MATERIAL (ADMIN)
// ==========================================

exports.deleteStudyMaterial = async (req, res) => {
  try {
    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    const material = result.topic.studyMaterials.id(
      req.params.materialId
    );

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Study material not found"
      });
    }

    material.deleteOne();

    await result.curriculum.save();

    return res.status(200).json({
      success: true,
      message: "Study material deleted successfully"
    });

  } catch (error) {
    console.error("Delete Study Material Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 9. CREATE QUIZ (ADMIN)
// ==========================================

exports.createQuiz = async (req, res) => {
  try {
    const {
      quizTitle,
      description,
      duration,
      attemptsAllowed,
      passingMarks,
      isPublished = false
    } = req.body;

    if (!quizTitle) {
      return res.status(400).json({
        success: false,
        message: "Quiz title is required"
      });
    }

    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    result.topic.quizzes.push({
      quizTitle,
      description,
      duration,
      attemptsAllowed,
      passingMarks,
      isPublished
    });

    await result.curriculum.save();

    const quiz = result.topic.quizzes[
      result.topic.quizzes.length - 1
    ];

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      data: quiz
    });

  } catch (error) {
    console.error("Create Quiz Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 10. ADD QUIZ QUESTION (ADMIN)
// ==========================================

exports.addQuizQuestion = async (req, res) => {
  try {
    const {
      question,
      options,
      correctAnswer,
      explanation,
      marks,
      order
    } = req.body;

    if (
      !question ||
      !Array.isArray(options) ||
      options.length < 2 ||
      !correctAnswer
    ) {
      return res.status(400).json({
        success: false,
        message: "Question, at least two options and correct answer are required"
      });
    }

    if (!options.includes(correctAnswer)) {
      return res.status(400).json({
        success: false,
        message: "Correct answer must match one of the options"
      });
    }

    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    const quiz = result.topic.quizzes.id(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found"
      });
    }

    quiz.questions.push({
      question,
      options,
      correctAnswer,
      explanation,
      marks,
      order
    });

    quiz.totalMarks = quiz.questions.reduce(
      (total, item) => total + (Number(item.marks) || 1),
      0
    );

    await result.curriculum.save();

    return res.status(201).json({
      success: true,
      message: "Quiz question added successfully",
      data: quiz
    });

  } catch (error) {
    console.error("Add Quiz Question Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 11. UPDATE QUIZ (ADMIN)
// ==========================================

exports.updateQuiz = async (req, res) => {
  try {
    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    const quiz = result.topic.quizzes.id(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found"
      });
    }

    const allowedFields = [
      "quizTitle",
      "description",
      "duration",
      "attemptsAllowed",
      "passingMarks",
      "isPublished"
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        quiz[field] = req.body[field];
      }
    });

    await result.curriculum.save();

    return res.status(200).json({
      success: true,
      message: "Quiz updated successfully",
      data: quiz
    });

  } catch (error) {
    console.error("Update Quiz Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 12. DELETE QUIZ (ADMIN)
// ==========================================

exports.deleteQuiz = async (req, res) => {
  try {
    const result = await getTopic(
      req.params.id,
      req.params.moduleId,
      req.params.topicId
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error
      });
    }

    const quiz = result.topic.quizzes.id(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found"
      });
    }

    quiz.deleteOne();

    await result.curriculum.save();

    return res.status(200).json({
      success: true,
      message: "Quiz deleted successfully"
    });

  } catch (error) {
    console.error("Delete Quiz Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 13. UPDATE CURRICULUM STATUS (ADMIN)
// ==========================================

exports.updateCurriculumStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Draft", "Published"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid curriculum status"
      });
    }

    const curriculum = await Curriculum.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true
      }
    );

    if (!curriculum) {
      return res.status(404).json({
        success: false,
        message: "Curriculum not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: `Curriculum ${status.toLowerCase()} successfully`,
      data: curriculum
    });

  } catch (error) {
    console.error("Update Curriculum Status Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
