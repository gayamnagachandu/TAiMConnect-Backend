
const express = require("express");
const router = express.Router();

const rateLimit = require("express-rate-limit");

const {
    registerUser,
    loginUser,
    logoutUser
} = require("../controllers/authController");

const {
    getProfile
} = require("../controllers/userController");

const authMiddleware = require("../middleware/authMiddleware");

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

router.post("/register", registerUser);

router.post("/login", loginLimiter, loginUser);

router.post("/logout", authMiddleware, logoutUser);

router.get("/profile", authMiddleware, getProfile);

module.exports = router;
