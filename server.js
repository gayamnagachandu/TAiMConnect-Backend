
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

// Database Connection
const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const studentActivityRoutes = require("./routes/studentActivityRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const certificateRoutes = require("./routes/certificateRoutes");

const app = express();

// Allowed Frontend URLs
const allowedOrigins = [
    "http://localhost:5173",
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

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api", studentRoutes);
app.use("/api/activities", studentActivityRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/certificates", certificateRoutes);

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
            console.log("Activity Routes Registered");
            console.log("Assignment Routes Registered");
            console.log("Certificate Routes Registered");
            console.log("File Upload Support Enabled");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Database Connection Failed:", error.message);
        process.exit(1);
    }
};

startServer();
