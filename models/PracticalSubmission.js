
const mongoose = require("mongoose");

const practicalSubmissionSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PracticalExercise",
      required: true
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },

    submissionText: {
      type: String,
      default: ""
    },

    githubUrl: {
      type: String,
      default: ""
    },

    deployedUrl: {
      type: String,
      default: ""
    },

    attachments: [{
      fileName: {
        type: String,
        default: ""
      },
      fileUrl: {
        type: String,
        default: ""
      }
    }],

    submissionNumber: {
      type: Number,
      default: 1,
      min: 1
    },

    status: {
      type: String,
      enum: [
        "Submitted",
        "Reviewed",
        "Approved",
        "Rejected"
      ],
      default: "Submitted"
    },

    marks: {
      type: Number,
      default: null,
      min: 0
    },

    feedback: {
      type: String,
      default: ""
    },

    submittedAt: {
      type: Date,
      default: Date.now
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "PracticalSubmission",
  practicalSubmissionSchema
);
