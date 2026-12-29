
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        // Notification receiver
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // User who triggered the notification
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Notification heading
        title: {
            type: String,
            required: true,
            trim: true
        },

        // Notification description
        message: {
            type: String,
            required: true,
            trim: true
        },

        // Notification category
        type: {
            type: String,
            enum: [
                "registration",
                "assignment",
                "submission",
                "approval",
                "rejection",
                "offer_letter",
                "offer_response",
                "verification",
                "joining_letter",
                "certificate",
                "message",
                "general"
            ],
            default: "general",
            index: true
        },

        // Related Student / Assignment / Certificate ID
        relatedId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        // Read status
        isRead: {
            type: Boolean,
            default: false,
            index: true
        }
    },
    {
        timestamps: true
    }
);

// Notification retrieval optimization
notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "Notification",
    notificationSchema
);
