
const mongoose = require("mongoose");

const PracticalSubmission = require("../models/PracticalSubmission");
const PracticalExercise = require("../models/PracticalExercise");
const Student = require("../models/Student");
const CourseAssignment = require("../models/CourseAssignment");

// ==========================================
// HELPER: GET STUDENT PROFILE
// ==========================================

const getLoggedInStudent = async (userId) => {
  return Student.findOne({ userId });
};

// ==========================================
// 1. SUBMIT PRACTICAL EXERCISE (STUDENT)
// ==========================================

exports.submitExercise = async (req, res) => {
  try {
    const { exerciseId } = req.params;
    const {
      submissionText,
      githubUrl,
      deployedUrl,
      attachments
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(exerciseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exercise ID"
      });
    }

    if (
      !submissionText &&
      !githubUrl &&
      !deployedUrl &&
      (!attachments || attachments.length === 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide your submission details"
      });
    }

    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const exercise = await PracticalExercise.findOne({
      _id: exerciseId,
      isPublished: true
    });

    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: "Practical exercise not found"
      });
    }

    const assignment = await CourseAssignment.findOne({
      studentId: student._id,
      courseId: exercise.courseId,
      status: "Active"
    });

    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this course"
      });
    }

    if (exercise.deadline && new Date() > exercise.deadline) {
      return res.status(400).json({
        success: false,
        message: "Exercise submission deadline has passed"
      });
    }

    const previousSubmission = await PracticalSubmission.findOne({
      exerciseId,
      studentId: student._id
    }).sort({ submissionNumber: -1 });

    if (
      previousSubmission &&
      !["Rejected"].includes(previousSubmission.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted this exercise and it is awaiting review or completed"
      });
    }

    const submissionNumber = previousSubmission
      ? previousSubmission.submissionNumber + 1
      : 1;

    const submission = await PracticalSubmission.create({
      exerciseId,
      studentId: student._id,
      courseId: exercise.courseId,
      submissionText: submissionText || "",
      githubUrl: githubUrl || "",
      deployedUrl: deployedUrl || "",
      attachments: attachments || [],
      submissionNumber,
      status: "Submitted"
    });

    return res.status(201).json({
      success: true,
      message: "Practical exercise submitted successfully",
      data: submission
    });

  } catch (error) {
    console.error("Submit Exercise Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit exercise",
      error: error.message
    });
  }
};

// ==========================================
// 2. GET MY SUBMISSIONS (STUDENT)
// ==========================================

exports.getMySubmissions = async (req, res) => {
  try {
    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const submissions = await PracticalSubmission.find({
      studentId: student._id
    })
      .populate("exerciseId", "title description totalMarks passingMarks")
      .populate("courseId", "courseName courseCode")
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });

  } catch (error) {
    console.error("My Submissions Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch submissions",
      error: error.message
    });
  }
};

// ==========================================
// 3. GET ALL SUBMISSIONS (ADMIN)
// ==========================================

exports.getAllSubmissions = async (req, res) => {
  try {
    const {
      studentId,
      courseId,
      exerciseId,
      status
    } = req.query;

    const filter = {};

    if (studentId) filter.studentId = studentId;
    if (courseId) filter.courseId = courseId;
    if (exerciseId) filter.exerciseId = exerciseId;
    if (status) filter.status = status;

    const submissions = await PracticalSubmission.find(filter)
      .populate(
        "studentId",
        "firstName lastName email batchName"
      )
      .populate(
        "courseId",
        "courseName courseCode"
      )
      .populate(
        "exerciseId",
        "title totalMarks passingMarks"
      )
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });

  } catch (error) {
    console.error("All Submissions Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch submissions",
      error: error.message
    });
  }
};

// ==========================================
// 4. REVIEW SUBMISSION (ADMIN)
// ==========================================

exports.reviewSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { status, marks, feedback } = req.body;

    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID"
      });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Approved or Rejected"
      });
    }

    const submission = await PracticalSubmission.findById(submissionId);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found"
      });
    }

    if (submission.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "This submission has already been reviewed"
      });
    }

    const exercise = await PracticalExercise.findById(
      submission.exerciseId
    );

    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: "Related exercise not found"
      });
    }

    if (
      marks !== undefined &&
      (
        !Number.isFinite(Number(marks)) ||
        Number(marks) < 0 ||
        Number(marks) > exercise.totalMarks
      )
    ) {
      return res.status(400).json({
        success: false,
        message: `Marks must be between 0 and ${exercise.totalMarks}`
      });
    }

    if (status === "Approved" && marks === undefined) {
      return res.status(400).json({
        success: false,
        message: "Please provide marks when approving"
      });
    }

    submission.status = status;
    submission.marks = marks !== undefined ? Number(marks) : null;
    submission.feedback = feedback || "";
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();

    await submission.save();

    return res.status(200).json({
      success: true,
      message: `Submission ${status.toLowerCase()} successfully`,
      data: submission
    });

  } catch (error) {
    console.error("Review Submission Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review submission",
      error: error.message
    });
  }
};

// ==========================================
// 5. GET SUBMISSION BY ID
// ==========================================

exports.getSubmissionById = async (req, res) => {
  try {
    const { submissionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID"
      });
    }

    const submission = await PracticalSubmission.findById(submissionId)
      .populate(
        "studentId",
        "firstName lastName email batchName"
      )
      .populate("courseId", "courseName courseCode")
      .populate(
        "exerciseId",
        "title description instructions totalMarks passingMarks"
      )
      .populate("reviewedBy", "name email");

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found"
      });
    }

    if (req.user.role === "student") {
      const student = await getLoggedInStudent(req.user._id);

      if (
        !student ||
        submission.studentId._id.toString() !== student._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot access this submission"
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: submission
    });

  } catch (error) {
    console.error("Get Submission Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch submission",
      error: error.message
    });
  }
};
