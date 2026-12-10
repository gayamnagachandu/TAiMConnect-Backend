
const mongoose = require("mongoose");

const courseAssignmentSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },

    // Admin who assigned or approved the course
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // Pending, Active, Rejected or Revoked
    status: {
      type: String,
      enum: ["Pending", "Active", "Rejected", "Revoked"],
      default: "Active"
    },

    // Student request details
    requestMessage: {
      type: String,
      trim: true,
      default: ""
    },

    requestedAt: {
      type: Date,
      default: Date.now
    },

    // Admin review details
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    },

    reviewFeedback: {
      type: String,
      trim: true,
      default: ""
    },

    // Set only when course is approved or directly assigned
    assignedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate course requests/assignments
courseAssignmentSchema.index(
  { courseId: 1, studentId: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "CourseAssignment",
  courseAssignmentSchema
);
