
const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    // Course Name
    courseName: {
      type: String,
      required: true,
      trim: true
    },

    // Unique Course Code
    courseCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    // IT Course Category
    category: {
      type: String,
      required: true,
      trim: true
    },

    // Course Description
    description: {
      type: String,
      required: true
    },

    // Course Thumbnail
    thumbnail: {
      type: String,
      default: ""
    },

    // Course Duration
    duration: {
      type: String,
      required: true
    },

    // Course Learning Level
    level: {
      type: String,
      enum: [
        "Beginner",
        "Intermediate",
        "Advanced",
        "Expert",
        "All Levels"
      ],
      default: "Beginner"
    },

    // Course Prerequisites
    prerequisites: [
      {
        type: String,
        trim: true
      }
    ],

    // Skills Students Will Learn
    skills: [
      {
        type: String,
        trim: true
      }
    ],

    // Course Status
    status: {
      type: String,
      enum: ["Draft", "Published", "Archived"],
      default: "Draft"
    },

    // Admin Who Created the Course
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Course", courseSchema);
