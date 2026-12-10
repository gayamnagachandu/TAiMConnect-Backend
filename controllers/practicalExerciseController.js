
const mongoose = require("mongoose");

const PracticalExercise = require("../models/PracticalExercise");
const Student = require("../models/Student");
const CourseAssignment = require("../models/CourseAssignment");

// ==========================================
// HELPER: GET LOGGED-IN STUDENT
// ==========================================

const getLoggedInStudent = async (userId) => {
  return Student.findOne({ userId });
};

// ==========================================
// 1. CREATE EXERCISE (ADMIN)
// ==========================================

exports.createExercise = async (req, res) => {
  try {
    const {
      courseId,
      curriculumId,
      moduleId,
      topicId,
      title,
      description,
      instructions,
      difficulty,
      exerciseType,
      skills,
      resources,
      totalMarks,
      passingMarks,
      deadline,
      isPublished
    } = req.body;

    if (
      !courseId ||
      !curriculumId ||
      !moduleId ||
      !topicId ||
      !title ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message: "Required exercise details are missing"
      });
    }

    const ids = [courseId, curriculumId, moduleId, topicId];

    if (!ids.every(id => mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID provided"
      });
    }

    if (
      totalMarks !== undefined &&
      passingMarks !== undefined &&
      Number(passingMarks) > Number(totalMarks)
    ) {
      return res.status(400).json({
        success: false,
        message: "Passing marks cannot exceed total marks"
      });
    }

    const exercise = await PracticalExercise.create({
      courseId,
      curriculumId,
      moduleId,
      topicId,
      title,
      description,
      instructions,
      difficulty,
      exerciseType,
      skills,
      resources,
      totalMarks,
      passingMarks,
      deadline,
      isPublished,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Practical exercise created successfully",
      data: exercise
    });

  } catch (error) {
    console.error("Create Exercise Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create exercise",
      error: error.message
    });
  }
};

// ==========================================
// 2. GET ALL EXERCISES (ADMIN)
// ==========================================

exports.getAllExercises = async (req, res) => {
  try {
    const { courseId, moduleId, topicId, isPublished } = req.query;

    const filter = {};

    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID"
        });
      }
      filter.courseId = courseId;
    }

    if (moduleId) filter.moduleId = moduleId;
    if (topicId) filter.topicId = topicId;

    if (isPublished !== undefined) {
      if (!["true", "false"].includes(isPublished)) {
        return res.status(400).json({
          success: false,
          message: "isPublished must be true or false"
        });
      }

      filter.isPublished = isPublished === "true";
    }

    const exercises = await PracticalExercise.find(filter)
      .populate("courseId", "courseName courseCode")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: exercises.length,
      data: exercises
    });

  } catch (error) {
    console.error("Get Exercises Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch exercises",
      error: error.message
    });
  }
};

// ==========================================
// 3. GET STUDENT EXERCISES
// ==========================================

exports.getStudentExercises = async (req, res) => {
  try {
    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const assignments = await CourseAssignment.find({
      studentId: student._id,
      status: "Active"
    }).select("courseId");

    const courseIds = assignments.map(item => item.courseId);

    const exercises = await PracticalExercise.find({
      courseId: { $in: courseIds },
      isPublished: true
    })
      .populate("courseId", "courseName courseCode")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: exercises.length,
      data: exercises
    });

  } catch (error) {
    console.error("Student Exercises Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch student exercises",
      error: error.message
    });
  }
};

// ==========================================
// 4. GET EXERCISE BY ID
// ==========================================

exports.getExerciseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exercise ID"
      });
    }

    const exercise = await PracticalExercise.findById(id)
      .populate("courseId", "courseName courseCode")
      .populate("createdBy", "name email");

    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: "Exercise not found"
      });
    }

    if (req.user.role === "student") {
      const student = await getLoggedInStudent(req.user._id);

      if (!student || !exercise.isPublished) {
        return res.status(404).json({
          success: false,
          message: "Exercise not found"
        });
      }

      const assignment = await CourseAssignment.findOne({
        studentId: student._id,
        courseId: exercise.courseId._id,
        status: "Active"
      });

      if (!assignment) {
        return res.status(403).json({
          success: false,
          message: "You are not assigned to this course"
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: exercise
    });

  } catch (error) {
    console.error("Get Exercise Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch exercise",
      error: error.message
    });
  }
};

// ==========================================
// 5. UPDATE EXERCISE (ADMIN)
// ==========================================

exports.updateExercise = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exercise ID"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "instructions",
      "difficulty",
      "exerciseType",
      "skills",
      "resources",
      "totalMarks",
      "passingMarks",
      "deadline",
      "isPublished"
    ];

    const updates = {};

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const existing = await PracticalExercise.findById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Exercise not found"
      });
    }

    const totalMarks = updates.totalMarks ?? existing.totalMarks;
    const passingMarks = updates.passingMarks ?? existing.passingMarks;

    if (passingMarks > totalMarks) {
      return res.status(400).json({
        success: false,
        message: "Passing marks cannot exceed total marks"
      });
    }

    const exercise = await PracticalExercise.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Exercise updated successfully",
      data: exercise
    });

  } catch (error) {
    console.error("Update Exercise Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update exercise",
      error: error.message
    });
  }
};

// ==========================================
// 6. DELETE EXERCISE (ADMIN)
// ==========================================

exports.deleteExercise = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exercise ID"
      });
    }

    const exercise = await PracticalExercise.findByIdAndDelete(id);

    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: "Exercise not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Practical exercise deleted successfully"
    });

  } catch (error) {
    console.error("Delete Exercise Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete exercise",
      error: error.message
    });
  }
};
