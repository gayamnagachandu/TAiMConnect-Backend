
const mongoose = require("mongoose");

const quizAttemptSchema = new mongoose.Schema(
  {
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

    curriculumId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Curriculum",
      required: true
    },

    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    answers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true
        },

        selectedAnswer: {
          type: String,
          default: ""
        },

        isCorrect: {
          type: Boolean,
          default: false
        },

        marksAwarded: {
          type: Number,
          default: 0
        }
      }
    ],

    totalMarks: {
      type: Number,
      required: true,
      default: 0
    },

    obtainedMarks: {
      type: Number,
      default: 0
    },

    percentage: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["Passed", "Failed"],
      default: "Failed"
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    submittedAt: {
      type: Date
    },

    attemptNumber: {
      type: Number,
      required: true,
      default: 1
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("QuizAttempt", quizAttemptSchema);
