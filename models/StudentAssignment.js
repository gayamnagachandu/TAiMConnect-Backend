
const mongoose = require("mongoose");

const studentAssignmentSchema = new mongoose.Schema(
    {
        // Student Reference
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
            index: true
        },

        // Assignment Details
        title: {
            type: String,
            required: [true, "Assignment title is required"],
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            required: [true, "Assignment description is required"],
            trim: true,
            maxlength: 3000
        },

        // Assignment Deadline
        deadline: {
            type: Date,
            required: [true, "Assignment deadline is required"]
        },

        // Student Submission File
        submissionFile: {
            fileName: {
                type: String,
                trim: true,
                default: ""
            },
            fileUrl: {
                type: String,
                trim: true,
                default: ""
            }
        },

        // GitHub Repository Link
        githubLink: {
            type: String,
            trim: true,
            default: ""
        },

        // Submission Date
        submittedAt: {
            type: Date,
            default: null
        },

        // Assignment Status
        status: {
            type: String,
            enum: [
                "Assigned",
                "Submitted",
                "Approved",
                "Rejected"
            ],
            default: "Assigned",
            index: true
        },

        // Admin Feedback
        adminFeedback: {
            type: String,
            trim: true,
            default: ""
        },

        // Admin Reference
        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Student Assignment History Index
studentAssignmentSchema.index({
    studentId: 1,
    createdAt: -1
});

// Export Student Assignment Model
module.exports = mongoose.model(
    "StudentAssignment",
    studentAssignmentSchema
);
