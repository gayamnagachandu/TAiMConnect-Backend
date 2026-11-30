
const StudentAssignment = require("../models/StudentAssignment");
const Student = require("../models/Student");
const mongoose = require("mongoose");

// =====================================
// 1. ADMIN CREATE ASSIGNMENT
// =====================================

const createAssignment = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can create assignments"
            });
        }

        const {
            studentId,
            title,
            description,
            deadline
        } = req.body;

        if (!studentId || !title || !description || !deadline) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (!mongoose.isValidObjectId(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findById(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const parsedDeadline = new Date(deadline);

        if (isNaN(parsedDeadline.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid deadline"
            });
        }

        const assignment = await StudentAssignment.create({
            studentId,
            title: title.trim(),
            description: description.trim(),
            deadline: parsedDeadline,
            assignedBy: req.user.id,
            status: "Assigned"
        });

        return res.status(201).json({
            success: true,
            message: "Assignment created successfully",
            assignment
        });

    } catch (error) {
        console.error("Create Assignment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create assignment"
        });
    }
};


// =====================================
// 2. STUDENT VIEW OWN ASSIGNMENTS
// =====================================

const getMyAssignments = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can access this API"
            });
        }

        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found"
            });
        }

        const assignments = await StudentAssignment.find({
            studentId: student._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: assignments.length,
            assignments
        });

    } catch (error) {
        console.error("Get My Assignments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assignments"
        });
    }
};


// =====================================
// 3. STUDENT SUBMIT ASSIGNMENT
// =====================================

const submitAssignment = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can submit assignments"
            });
        }

        const { assignmentId } = req.params;

        const { githubLink } = req.body;

        // Support JSON file metadata or a file uploaded by Multer
        const uploadedFile = req.file
            ? {
                fileName: req.file.originalname,
                fileUrl: req.file.path || req.file.location || ""
            }
            : req.body.submissionFile;

        if (!mongoose.isValidObjectId(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found"
            });
        }

        const assignment = await StudentAssignment.findOne({
            _id: assignmentId,
            studentId: student._id
        });

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        if (!["Assigned", "Rejected"].includes(assignment.status)) {
            return res.status(400).json({
                success: false,
                message: "This assignment cannot be submitted again"
            });
        }

        // Deadline validation
        const now = new Date();

        if (now > new Date(assignment.deadline)) {
            return res.status(400).json({
                success: false,
                message: "Assignment deadline has expired"
            });
        }

        if (!uploadedFile?.fileUrl && !githubLink) {
            return res.status(400).json({
                success: false,
                message: "Please upload a file or provide a GitHub link"
            });
        }

        if (githubLink) {
            try {
                const parsedUrl = new URL(githubLink);

                if (
                    parsedUrl.protocol !== "https:" ||
                    !["github.com", "www.github.com"].includes(
                        parsedUrl.hostname
                    )
                ) {
                    throw new Error("Invalid GitHub URL");
                }
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid GitHub repository URL"
                });
            }
        }

        assignment.submissionFile = uploadedFile || {
            fileName: "",
            fileUrl: ""
        };

        assignment.githubLink = githubLink || "";
        assignment.submittedAt = new Date();
        assignment.status = "Submitted";
        assignment.adminFeedback = "";

        await assignment.save();

        return res.status(200).json({
            success: true,
            message: "Assignment submitted successfully",
            assignment
        });

    } catch (error) {
        console.error("Submit Assignment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit assignment"
        });
    }
};


// =====================================
// 4. ADMIN VIEW ALL ASSIGNMENTS
// =====================================

const getAllAssignments = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can access all assignments"
            });
        }

        const assignments = await StudentAssignment.find()
            .populate({
                path: "studentId",
                select: "firstName lastName email phoneNumber batchName internshipDomain"
            })
            .populate({
                path: "assignedBy",
                select: "name email"
            })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: assignments.length,
            assignments
        });

    } catch (error) {
        console.error("Get All Assignments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assignments"
        });
    }
};


// =====================================
// 5. ADMIN REVIEW ASSIGNMENT
// =====================================

const reviewAssignment = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can review assignments"
            });
        }

        const { assignmentId } = req.params;
        const { status, adminFeedback } = req.body;

        if (!mongoose.isValidObjectId(assignmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Approved or Rejected"
            });
        }

        const assignment = await StudentAssignment.findById(
            assignmentId
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        if (assignment.status !== "Submitted") {
            return res.status(400).json({
                success: false,
                message: "Only submitted assignments can be reviewed"
            });
        }

        assignment.status = status;
        assignment.adminFeedback = adminFeedback || "";

        await assignment.save();

        return res.status(200).json({
            success: true,
            message: `Assignment ${status.toLowerCase()} successfully`,
            assignment
        });

    } catch (error) {
        console.error("Review Assignment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to review assignment"
        });
    }
};


// =====================================
// EXPORT CONTROLLER FUNCTIONS
// =====================================

module.exports = {
    createAssignment,
    getMyAssignments,
    submitAssignment,
    getAllAssignments,
    reviewAssignment
};
