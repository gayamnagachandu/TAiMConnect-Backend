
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

// ========================================
// LOGIN RATE LIMITER
// ========================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === "production" ? 5 : 20,

    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    },

    standardHeaders: true,
    legacyHeaders: false
});

// ========================================
// AUTH ROUTES
// ========================================

// Public Student Registration
router.post(
    "/register",
    registerUser
);

// User Login
router.post(
    "/login",
    loginLimiter,
    loginUser
);

// User Logout
router.post(
    "/logout",
    authMiddleware,
    logoutUser
);

// Get Logged-in User Profile
router.get(
    "/profile",
    authMiddleware,
    getProfile
);

module.exports = router;
