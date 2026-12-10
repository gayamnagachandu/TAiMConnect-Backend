
const mongoose = require("mongoose");

const Course = require("../models/Course");
const Student = require("../models/Student");
const CourseAssignment = require("../models/CourseAssignment");

// ==========================================
// HELPER: GET LOGGED-IN STUDENT
// ==========================================

const getLoggedInStudent = async (userId) => {
  return Student.findOne({ userId });
};

// ==========================================
// ADMIN: ASSIGN COURSE DIRECTLY TO STUDENT
// ==========================================

const assignCourse = async (req, res) => {
  try {
    const { courseId, studentId } = req.body;

    if (!courseId || !studentId) {
      return res.status(400).json({
        success: false,
        message: "Course ID and Student ID are required"
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(studentId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Course ID or Student ID"
      });
    }

    const course = await Course.findById(courseId);

    if (!course || course.status !== "Published") {
      return res.status(400).json({
        success: false,
        message: "Please select a published course"
      });
    }

    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    let assignment = await CourseAssignment.findOne({
      courseId,
      studentId
    });

    if (assignment) {
      if (assignment.status === "Active") {
        return res.status(409).json({
          success: false,
          message: "This course is already assigned"
        });
      }

      if (assignment.status === "Pending") {
        return res.status(409).json({
          success: false,
          message: "Student course request is awaiting review"
        });
      }

      assignment.status = "Active";
      assignment.assignedBy = req.user._id;
      assignment.assignedAt = new Date();
      assignment.reviewedBy = req.user._id;
      assignment.reviewedAt = new Date();
      assignment.reviewFeedback = "";

      await assignment.save();

      return res.status(200).json({
        success: true,
        message: "Course assigned successfully",
        assignment
      });
    }

    assignment = await CourseAssignment.create({
      courseId,
      studentId,
      assignedBy: req.user._id,
      assignedAt: new Date(),
      status: "Active"
    });

    return res.status(201).json({
      success: true,
      message: "Course assigned successfully",
      assignment
    });

  } catch (error) {
    console.error("Assign Course Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Course is already assigned or requested"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to assign course",
      error: error.message
    });
  }
};

// ==========================================
// STUDENT: REQUEST COURSE ACCESS
// ==========================================

const requestCourse = async (req, res) => {
  try {
    const { courseId, requestMessage } = req.body;

    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Course ID is required"
      });
    }

    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found. Contact admin."
      });
    }

    const course = await Course.findById(courseId);

    if (!course || course.status !== "Published") {
      return res.status(404).json({
        success: false,
        message: "Published course not found"
      });
    }

    let assignment = await CourseAssignment.findOne({
      courseId,
      studentId: student._id
    });

    if (assignment) {
      if (assignment.status === "Active") {
        return res.status(409).json({
          success: false,
          message: "You already have access to this course"
        });
      }

      if (assignment.status === "Pending") {
        return res.status(409).json({
          success: false,
          message: "Your course request is already pending"
        });
      }

      // Allow resubmission after Rejected or Revoked
      assignment.status = "Pending";
      assignment.requestMessage = requestMessage || "";
      assignment.requestedAt = new Date();

      assignment.assignedBy = null;
      assignment.assignedAt = null;
      assignment.reviewedBy = null;
      assignment.reviewedAt = null;
      assignment.reviewFeedback = "";

      await assignment.save();

    } else {
      assignment = await CourseAssignment.create({
        courseId,
        studentId: student._id,
        status: "Pending",
        requestMessage: requestMessage || "",
        requestedAt: new Date(),
        assignedBy: null,
        assignedAt: null
      });
    }

    return res.status(201).json({
      success: true,
      message: "Course request submitted successfully. Waiting for admin approval.",
      assignment
    });

  } catch (error) {
    console.error("Request Course Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A request for this course already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to submit course request",
      error: error.message
    });
  }
};

// ==========================================
// STUDENT: VIEW MY COURSE REQUESTS
// ==========================================

const getMyCourseAssignments = async (req, res) => {
  try {
    const student = await getLoggedInStudent(req.user._id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found"
      });
    }

    const assignments = await CourseAssignment.find({
      studentId: student._id
    })
      .populate("courseId")
      .populate("reviewedBy", "name email")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error("Get My Course Assignments Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your course assignments",
      error: error.message
    });
  }
};

// ==========================================
// ADMIN: VIEW COURSE REQUESTS
// ==========================================

const getCourseRequests = async (req, res) => {
  try {
    const { status, courseId } = req.query;

    const filter = {};

    if (status) {
      const allowedStatuses = [
        "Pending",
        "Active",
        "Rejected",
        "Revoked"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignment status"
        });
      }

      filter.status = status;
    } else {
      // Default: show pending requests
      filter.status = "Pending";
    }

    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Course ID"
        });
      }

      filter.courseId = courseId;
    }

    const assignments = await CourseAssignment.find(filter)
      .populate("courseId", "courseName courseCode category")
      .populate(
        "studentId",
        "firstName lastName email phoneNumber collegeName branch"
      )
      .populate("reviewedBy", "name email")
      .populate("assignedBy", "name email")
      .sort({ requestedAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error("Get Course Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch course requests",
      error: error.message
    });
  }
};

// ==========================================
// ADMIN: APPROVE OR REJECT COURSE REQUEST
// ==========================================

const reviewCourseRequest = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { status, reviewFeedback } = req.body;

    if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Assignment ID"
      });
    }

    if (!["Active", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Rejected"
      });
    }

    // Atomic update prevents two admins reviewing the same request
    const assignment = await CourseAssignment.findOne({
      _id: assignmentId,
      status: "Pending"
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Pending course request not found or already reviewed"
      });
    }

    const course = await Course.findById(assignment.courseId);

    if (!course || course.status !== "Published") {
      return res.status(400).json({
        success: false,
        message: "This course is not available for assignment"
      });
    }

    const updatedAssignment = await CourseAssignment.findOneAndUpdate(
      {
        _id: assignmentId,
        status: "Pending"
      },
      {
        $set: {
          status,
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
          reviewFeedback: reviewFeedback || "",
          ...(status === "Active"
            ? {
                assignedBy: req.user._id,
                assignedAt: new Date()
              }
            : {})
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedAssignment) {
      return res.status(409).json({
        success: false,
        message: "This request has already been reviewed"
      });
    }

    return res.status(200).json({
      success: true,
      message:
        status === "Active"
          ? "Course request approved successfully"
          : "Course request rejected successfully",
      assignment: updatedAssignment
    });

  } catch (error) {
    console.error("Review Course Request Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review course request",
      error: error.message
    });
  }
};

// ==========================================
// ADMIN: GET STUDENTS ASSIGNED TO A COURSE
// ==========================================

const getCourseAssignments = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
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

    const assignments = await CourseAssignment.find({
      courseId
    })
      .populate(
        "studentId",
        "firstName lastName email phoneNumber collegeName branch"
      )
      .populate("assignedBy", "name email")
      .populate("reviewedBy", "name email")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error("Get Course Assignments Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch course assignments",
      error: error.message
    });
  }
};

// ==========================================
// ADMIN: REVOKE COURSE ASSIGNMENT
// ==========================================

const revokeCourseAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Assignment ID"
      });
    }

    const assignment = await CourseAssignment.findOne({
      _id: assignmentId,
      status: "Active"
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Active course assignment not found"
      });
    }

    assignment.status = "Revoked";
    await assignment.save();

    return res.status(200).json({
      success: true,
      message: "Course assignment revoked successfully",
      assignment
    });

  } catch (error) {
    console.error("Revoke Course Assignment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to revoke course assignment",
      error: error.message
    });
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  assignCourse,
  requestCourse,
  getMyCourseAssignments,
  getCourseRequests,
  reviewCourseRequest,
  getCourseAssignments,
  revokeCourseAssignment
};
