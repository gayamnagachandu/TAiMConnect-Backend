
const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
            index: true
        },

        certificateId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        studentName: {
            type: String,
            required: true,
            trim: true
        },

        courseName: {
            type: String,
            required: true,
            trim: true
        },

        completionDate: {
            type: Date,
            required: true
        },

        issueDate: {
            type: Date,
            default: Date.now
        },

        verificationUrl: {
            type: String,
            default: ""
        },

        issuedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Certificate", certificateSchema);
