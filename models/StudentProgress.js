
const mongoose = require("mongoose");

const studentProgressSchema = new mongoose.Schema(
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
    completedLessons: [
      {
        lessonId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true
        },
        completedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    completedTopics: [
      {
        topicId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true
        },
        completedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    completedModules: [
      {
        moduleId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true
        },
        completedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    totalLessons: {
      type: Number,
      default: 0
    },
    completedLessonsCount: {
      type: Number,
      default: 0
    },
    progressPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

studentProgressSchema.index(
  { studentId: 1, courseId: 1 },
  { unique: true }
);

module.exports = mongoose.model("StudentProgress", studentProgressSchema);
