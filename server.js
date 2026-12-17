
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

// Database Connection
const connectDB = require("./config/db");

// Existing Routes
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const studentActivityRoutes = require("./routes/studentActivityRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const certificateRoutes = require("./routes/certificateRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const contactMessageRoutes = require("./routes/contactMessageRoutes");

// Course and Curriculum Routes
const courseRoutes = require("./routes/courseRoutes");
const curriculumRoutes = require("./routes/curriculumRoutes");

// Course Assignment Routes
const courseAssignmentRoutes = require("./routes/courseAssignmentRoutes");

// Quiz Attempt Routes
const quizAttemptRoutes = require("./routes/quizAttemptRoutes");

// Practical Exercise Routes
const practicalExerciseRoutes = require("./routes/practicalExerciseRoutes");

// Practical Submission Routes
const practicalSubmissionRoutes = require("./routes/practicalSubmissionRoutes");

// Student Progress Routes
const studentProgressRoutes = require("./routes/studentProgressRoutes");

const app = express();

// Allowed Frontend URLs
const allowedOrigins = [
    "http://localhost:5173",
    "https://taimconnect.valavalathrimurthulu.workers.dev",
    process.env.FRONTEND_URL
].filter(Boolean);

// CORS Middleware
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    }
}));

// Security Middleware
app.use(helmet());

// Body Parser
app.use(express.json());

// Uploaded Files Static Access
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// Home Route
app.get("/", (req, res) => {
    res.status(200).send("TAiM Connect Backend is Running");
});

// Health Check Route
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend is running"
    });
});

// Existing API Routes
app.use("/api/auth", authRoutes);
app.use("/api", studentRoutes);
app.use("/api/activities", studentActivityRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/contact-messages", contactMessageRoutes);

// Course Routes
app.use("/api/courses", courseRoutes);

// Curriculum Routes
app.use("/api/curriculum", curriculumRoutes);

// Course Assignment Routes
app.use("/api/course-assignments", courseAssignmentRoutes);

// Quiz Attempt Routes
app.use("/api/quiz-attempts", quizAttemptRoutes);

// Practical Exercise Routes
app.use("/api/practical-exercises", practicalExerciseRoutes);

// Practical Submission Routes
app.use("/api/practical-submissions", practicalSubmissionRoutes);

// Student Progress Routes
app.use("/api/student-progress", studentProgressRoutes);

// 404 Route
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Global Error Handling Middleware
app.use((error, req, res, next) => {
    console.error("Server Error:", error.message);

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON format"
        });
    }

    if (error.message === "Not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "CORS policy: Origin not allowed"
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// Start Server After Database Connection
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, "0.0.0.0", () => {
            console.log("--------------------------------");
            console.log("TAiM Connect Backend Started");
            console.log(`Server running on port ${PORT}`);
            console.log("MongoDB Connected Successfully");
            console.log("Auth Routes Registered");
            console.log("Student Routes Registered");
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
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Database Connection Failed:", error.message);
        process.exit(1);
    }
};

startServer();
