
const mongoose = require("mongoose");

// ==========================================
// STUDY MATERIAL SCHEMA
// ==========================================

const studyMaterialSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  materialType: {
    type: String,
    enum: ["PDF", "Document", "Video", "Link", "Code", "Other"],
    default: "PDF"
  },

  fileUrl: {
    type: String,
    default: ""
  },

  externalUrl: {
    type: String,
    default: ""
  },

  isPublished: {
    type: Boolean,
    default: false
  },

  order: {
    type: Number,
    default: 1
  }
});

// ==========================================
// QUIZ QUESTION SCHEMA
// ==========================================

const quizQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },

  options: [{
    type: String,
    required: true
  }],

  correctAnswer: {
    type: String,
    required: true
  },

  explanation: {
    type: String,
    default: ""
  },

  marks: {
    type: Number,
    default: 1
  },

  order: {
    type: Number,
    default: 1
  }
});

// ==========================================
// TOPIC QUIZ SCHEMA
// ==========================================

const quizSchema = new mongoose.Schema({
  quizTitle: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  questions: [quizQuestionSchema],

  totalMarks: {
    type: Number,
    default: 0
  },

  passingMarks: {
    type: Number,
    default: 0
  },

  duration: {
    type: Number,
    default: 30
  },

  attemptsAllowed: {
    type: Number,
    default: 1
  },

  isPublished: {
    type: Boolean,
    default: false
  }
});

// ==========================================
// LESSON SCHEMA
// ==========================================

const lessonSchema = new mongoose.Schema({
  lessonTitle: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  lessonType: {
    type: String,
    enum: ["Video", "Article", "Practical", "Live Class"],
    default: "Video"
  },

  videoUrl: {
    type: String,
    default: ""
  },

  content: {
    type: String,
    default: ""
  },

  resources: [{
    title: String,
    fileUrl: String,
    resourceType: {
      type: String,
      enum: ["PDF", "Document", "Link", "Code", "Other"],
      default: "Other"
    }
  }],

  duration: {
    type: String,
    default: ""
  },

  order: {
    type: Number,
    default: 1
  },

  isPublished: {
    type: Boolean,
    default: false
  }
});

// ==========================================
// TOPIC SCHEMA
// ==========================================

const topicSchema = new mongoose.Schema({
  topicName: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  lessons: [lessonSchema],

  studyMaterials: [studyMaterialSchema],

  quizzes: [quizSchema],

  order: {
    type: Number,
    default: 1
  }
});

// ==========================================
// MODULE SCHEMA
// ==========================================

const moduleSchema = new mongoose.Schema({
  moduleName: {
    type: String,
    required: true,
    trim: true
  },

  level: {
    type: String,
    enum: ["Beginner", "Intermediate", "Advanced", "Expert"],
    required: true
  },

  description: {
    type: String,
    default: ""
  },

  topics: [topicSchema],

  order: {
    type: Number,
    default: 1
  }
});

// ==========================================
// CURRICULUM SCHEMA
// ==========================================

const curriculumSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },

    modules: [moduleSchema],

    status: {
      type: String,
      enum: ["Draft", "Published"],
      default: "Draft"
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Curriculum", curriculumSchema);
