 
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const path = require("path");
 
dotenv.config();
 
// =====================================
// DATABASE CONNECTION
// =====================================
 
const connectDB = require("./config/db");
 
// =====================================
// EXISTING ROUTES
// =====================================
 
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const studentActivityRoutes = require("./routes/studentActivityRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const certificateRoutes = require("./routes/certificateRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const contactMessageRoutes = require("./routes/contactMessageRoutes");
 
// =====================================
// COURSE AND CURRICULUM ROUTES
// =====================================
 
const courseRoutes = require("./routes/courseRoutes");
const curriculumRoutes = require("./routes/curriculumRoutes");
const courseAssignmentRoutes = require("./routes/courseAssignmentRoutes");
 
// =====================================
// QUIZ AND PRACTICAL ROUTES
// =====================================
 
const quizAttemptRoutes = require("./routes/quizAttemptRoutes");
const practicalExerciseRoutes = require("./routes/practicalExerciseRoutes");
const practicalSubmissionRoutes = require("./routes/practicalSubmissionRoutes");
const studentProgressRoutes = require("./routes/studentProgressRoutes");
 
// =====================================
// EXPRESS APP
// =====================================
 
const app = express();
 
app.disable("x-powered-by");
 
// =====================================
// TRUST PROXY
// =====================================
 
// Useful when deployed behind a hosting proxy.
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}
 
// =====================================
// CORS CONFIGURATION
// =====================================
 
const normalizeOrigin = (origin) => {
    return origin.trim().replace(/\/+$/, "");
};
 
const allowedOrigins = [
    "http://localhost:5173",
<<<<<<< HEAD
    "https://taimconnect.valavalathrimurthulu.workers.dev",
    process.env.FRONTEND_URL
].filter(Boolean);

// CORS Middleware
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
=======
    ...(process.env.FRONTEND_URL || "")
        .split(",")
        .filter(Boolean)
]
    .map(normalizeOrigin);
 
app.use(
    cors({
        origin: (origin, callback) => {
            // Allow server-to-server requests and tools like Postman.
            if (!origin) {
                return callback(null, true);
            }
 
            const normalizedOrigin = normalizeOrigin(origin);
 
            if (allowedOrigins.includes(normalizedOrigin)) {
                return callback(null, true);
            }
 
            console.warn("Blocked CORS origin:", origin);
 
            return callback(new Error("Not allowed by CORS"));
        },
 
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],
 
        allowedHeaders: [
            "Content-Type",
            "Authorization"
        ],
 
        credentials: true
    })
);
 
// =====================================
// SECURITY MIDDLEWARE
// =====================================
 
app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
>>>>>>> 25bc781022ec9318b7bb044566159e8349fc00fb
        }
    })
);
 
// =====================================
// BODY PARSERS
// =====================================
 
app.use(express.json({
    limit: "10mb"
}));
 
app.use(
    express.urlencoded({
        extended: true,
        limit: "10mb"
    })
);
 
// =====================================
// UPLOADED FILES STATIC ACCESS
// =====================================
 
const uploadsPath = path.join(__dirname, "uploads");
 
app.use(
    "/uploads",
    express.static(uploadsPath, {
        dotfiles: "deny",
        index: false,
        maxAge: "1d"
    })
);
 
// =====================================
// HOME ROUTE
// =====================================
 
app.get("/", (req, res) => {
    res.status(200).send(
        "TAiM The AI Mentors - TAiM Connect Backend is Running"
    );
});
 
// =====================================
// HEALTH CHECK ROUTE
// =====================================
 
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "TAiM Connect Backend is running",
        environment: process.env.NODE_ENV || "development",
        timestamp: new Date().toISOString()
    });
});
 
// =====================================
// AUTH ROUTES
// =====================================
 
app.use("/api/auth", authRoutes);
 
// =====================================
// STUDENT AND INTERNSHIP ROUTES
// =====================================
 
app.use("/api", studentRoutes);
 
// =====================================
// EXISTING LMS ROUTES
// =====================================
 
app.use("/api/activities", studentActivityRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/contact-messages", contactMessageRoutes);
 
// =====================================
// COURSE ROUTES
// =====================================
 
app.use("/api/courses", courseRoutes);
 
// =====================================
// CURRICULUM ROUTES
// =====================================
 
app.use("/api/curriculum", curriculumRoutes);
 
// =====================================
// COURSE ASSIGNMENT ROUTES
// =====================================
 
app.use("/api/course-assignments", courseAssignmentRoutes);
 
// =====================================
// QUIZ ROUTES
// =====================================
 
app.use("/api/quiz-attempts", quizAttemptRoutes);
 
// =====================================
// PRACTICAL EXERCISE ROUTES
// =====================================
 
app.use("/api/practical-exercises", practicalExerciseRoutes);
 
// =====================================
// PRACTICAL SUBMISSION ROUTES
// =====================================
 
app.use("/api/practical-submissions", practicalSubmissionRoutes);
 
// =====================================
// STUDENT PROGRESS ROUTES
// =====================================
 
app.use("/api/student-progress", studentProgressRoutes);
 
// =====================================
// 404 ROUTE
// =====================================
 
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "API route not found",
        path: req.originalUrl
    });
});
 
// =====================================
// GLOBAL ERROR HANDLING
// =====================================
 
app.use((error, req, res, next) => {
    console.error(
        "Server Error:",
        error.message || error
    );
 
    // Invalid JSON
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON format"
        });
    }
 
    // Request body too large
    if (error.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request body is too large"
        });
    }
 
    // CORS error
    if (error.message === "Not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "CORS policy: Origin not allowed"
        });
    }
 
    // Multer file size error
    if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            success: false,
            message: "File size must not exceed the allowed limit"
        });
    }
 
    // Multer file count error
    if (error.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({
            success: false,
            message: "Maximum 5 documents can be uploaded"
        });
    }
 
    // Multer unexpected field error
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
            success: false,
            message: "Unexpected file field. Check the upload field name."
        });
    }
 
    // File validation errors
    if (
        error.message &&
        (
            error.message.includes("Only PDF") ||
            error.message.includes("Invalid file")
        )
    ) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
 
    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});
 
// =====================================
// START SERVER AFTER DATABASE CONNECTION
// =====================================
 
const PORT = process.env.PORT || 5000;
 
const startServer = async () => {
    try {
        await connectDB();
 
        const server = app.listen(PORT, "0.0.0.0", () => {
            console.log("----------------------------------------");
            console.log("TAiM The AI Mentors");
            console.log("TAiM Connect Backend Started");
            console.log(`Server running on port ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
            console.log("MongoDB Connected Successfully");
            console.log("----------------------------------------");
 
            console.log("Auth Routes Registered");
            console.log("Student Routes Registered");
            console.log("Internship Registration Routes Registered");
            console.log("Activity Routes Registered");
            console.log("Assignment Routes Registered");
            console.log("Certificate Routes Registered");
            console.log("Notification Routes Registered");
            console.log("Message Routes Registered");
            console.log("Contact Message Routes Registered");
 
            console.log("Course Routes Registered");
            console.log("Curriculum Routes Registered");
            console.log("Course Assignment Routes Registered");
 
            console.log("Quiz Attempt Routes Registered");
            console.log("Practical Exercise Routes Registered");
            console.log("Practical Submission Routes Registered");
            console.log("Student Progress Routes Registered");
 
            console.log("File Upload Support Enabled");
            console.log("Static Upload Access Enabled");
 
            console.log("----------------------------------------");
        });
 
        server.on("error", (error) => {
            console.error("HTTP Server Error:", error.message);
        });
 
        return server;
 
    } catch (error) {
        console.error("----------------------------------------");
        console.error("Backend Startup Failed");
        console.error("Error:", error.message);
        console.error("----------------------------------------");
 
        process.exit(1);
    }
};
 
startServer();
 
module.exports = app;
 
 