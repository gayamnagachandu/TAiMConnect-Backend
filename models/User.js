
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        // Student Full Name
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [3, "Name must contain at least 3 characters"]
        },

        // Email Address
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please enter a valid email"
            ]
        },

        // Password
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [6, "Password must contain at least 6 characters"],
            select: false
        },

        // Phone Number
        phone: {
            type: String,
            trim: true,
            default: ""
        },

        // Location / Address
        address: {
            type: String,
            trim: true,
            default: ""
        },

        // Student Profile Photo
        profileImage: {
            type: String,
            default: ""
        },

        // User Role
        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student"
        },

        // Registration Approval Status
        registrationStatus: {
            type: String,
            enum: ["Pending", "Approved", "Rejected"],
            default: "Approved"
        }
    },
    {
        timestamps: true
    }
);

// Export User Model
module.exports = mongoose.model("User", userSchema);
