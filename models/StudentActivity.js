
const mongoose = require("mongoose");

const studentActivitySchema = new mongoose.Schema(
    {
        // Student Reference
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
            index: true
        },

        // Activity Date
        activityDate: {
            type: Date,
            required: [true, "Activity date is required"]
        },

        // Activity Description
        description: {
            type: String,
            required: [true, "Activity description is required"],
            trim: true,
            minlength: [5, "Description must be at least 5 characters"],
            maxlength: [2000, "Description cannot exceed 2000 characters"]
        },

        // Attachments
        attachments: [
            {
                fileName: {
                    type: String,
                    trim: true
                },

                fileUrl: {
                    type: String,
                    required: true
                },

                fileType: {
                    type: String,
                    trim: true
                }
            }
        ],

        // GitHub Repository Link
        githubLink: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Student Activity History Index
studentActivitySchema.index({
    studentId: 1,
    activityDate: -1
});

// Export Student Activity Model
module.exports = mongoose.model(
    "StudentActivity",
    studentActivitySchema
);
