
const mongoose = require("mongoose");

const practicalExerciseSchema = new mongoose.Schema(
  {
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

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    instructions: {
      type: String,
      default: ""
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Easy"
    },

    exerciseType: {
      type: String,
      enum: ["Coding", "Hands-on", "Case Study", "Other"],
      default: "Coding"
    },

    skills: [{
      type: String,
      trim: true
    }],

    resources: [{
      title: String,
      url: String
    }],

    totalMarks: {
      type: Number,
      default: 100,
      min: 0
    },

    passingMarks: {
      type: Number,
      default: 40,
      min: 0
    },

    deadline: {
      type: Date,
      default: null
    },

    isPublished: {
      type: Boolean,
      default: false
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "PracticalExercise",
  practicalExerciseSchema
);
