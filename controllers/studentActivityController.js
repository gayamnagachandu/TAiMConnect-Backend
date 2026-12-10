
const StudentActivity = require("../models/StudentActivity");
const Student = require("../models/Student");
const User = require("../models/User");
const Notification = require("../models/Notification");

// =====================================
// 1. STUDENT SUBMIT ACTIVITY
// =====================================

const submitActivity = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can submit activities"
            });
        }

        const {
            activityDate,
            description,
            githubLink
        } = req.body;

        if (!activityDate || !description) {
            return res.status(400).json({
                success: false,
                message: "Activity date and description are required"
            });
        }

        const parsedDate = new Date(activityDate);

        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid activity date"
            });
        }

        if (
            typeof description !== "string" ||
            description.trim().length < 5 ||
            description.trim().length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be between 5 and 2000 characters"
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

        const uploadedFiles = (req.files || []).map((file) => ({
            fileName: file.originalname,
            fileUrl: `/uploads/activities/${file.filename}`,
            fileType: file.mimetype
        }));

        const activity = await StudentActivity.create({
            studentId: student._id,
            activityDate: parsedDate,
            description: description.trim(),
            attachments: uploadedFiles,
            githubLink: githubLink || ""
        });

        // Notify all Admins about the new activity
        try {
            const admins = await User.find({
                role: "admin"
            }).select("_id");

            if (admins.length > 0) {
                const studentName =
                    `${student.firstName || ""} ${student.lastName || ""}`.trim()
                    || "A student";

                await Notification.insertMany(
                    admins.map((admin) => ({
                        recipient: admin._id,
                        sender: req.user.id,
                        title: "New Student Activity",
                        message: `${studentName} submitted a new activity.`,
                        type: "general",
                        relatedId: activity._id
                    }))
                );

                console.log("Admin activity notifications created");
            }
        } catch (notificationError) {
            console.error(
                "Activity Notification Error:",
                notificationError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Activity submitted successfully",
            activity
        });

    } catch (error) {
        console.error("Submit Activity Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit activity"
        });
    }
};


// =====================================
// 2. STUDENT VIEW OWN ACTIVITIES
// =====================================

const getMyActivities = async (req, res) => {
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

        const activities = await StudentActivity.find({
            studentId: student._id
        }).sort({
            activityDate: -1,
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: activities.length,
            activities
        });

    } catch (error) {
        console.error("Get My Activities Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch activities"
        });
    }
};


// =====================================
// 3. ADMIN VIEW ALL STUDENT ACTIVITIES
// =====================================

const getAllActivities = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can access all activities"
            });
        }

        const activities = await StudentActivity.find()
            .populate({
                path: "studentId",
                select: "firstName lastName email phoneNumber batchName internshipDomain"
            })
            .sort({
                activityDate: -1,
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: activities.length,
            activities
        });

    } catch (error) {
        console.error("Get All Activities Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch student activities"
        });
    }
};


// =====================================
// EXPORT CONTROLLER FUNCTIONS
// =====================================

module.exports = {
    submitActivity,
    getMyActivities,
    getAllActivities
};
