
const express = require("express");
const router = express.Router();

const rateLimit = require("express-rate-limit");

// Controllers
const {
    registerUser,
    loginUser,
    logoutUser
} = require("../controllers/authController");

const { getProfile } = require("../controllers/userController");

// Middleware
const authMiddleware = require("../middleware/authMiddleware");

// Login Rate Limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === "production" ? 5 : 20,
    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    },
    standardHeaders: true,
    legacyHeaders: false
});

// ==============================
// AUTH ROUTES
// ==============================

// Register User
router.post("/register", registerUser);

// Login User
router.post("/login", loginLimiter, loginUser);

// Logout User
router.post("/logout", authMiddleware, logoutUser);

// Get User Profile
router.get("/profile", authMiddleware, getProfile);

module.exports = router;
