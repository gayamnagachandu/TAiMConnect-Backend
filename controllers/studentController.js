
const mongoose = require("mongoose");
const Student = require("../models/Student");
const User = require("../models/User");
const Notification = require("../models/Notification");
const sendEmail = require("../utils/sendEmail");

// =====================================
// ALLOWED STUDENT FIELDS
// =====================================

const studentFields = [
    "firstName",
    "lastName",
    "gender",
    "dateOfBirth",
    "phoneNumber",
    "email",
    "location",
    "candidateType",
    "collegeName",
    "yearOfStudy",
    "branch",
    "passoutYear",
    "scoreType",
    "score",
    "internshipDuration",
    "internshipDomain",
    "joiningDate",
    "batchName",
    "internshipStatus",
    "presentSkills",
    "experienceType",
    "experienceYears",
    "employmentSector",
    "jobDescription",
    "careerGoalDescription"
];

// =====================================
// COMMON HELPERS
// =====================================

const getStudentData = (body) => {
    const data = {};

    studentFields.forEach((field) => {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    });

    return data;
};

const getAdminId = (req) => {
    return req.user?.id || req.user?._id;
};

const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

const isAdmin = (req, res) => {
    if (req.user?.role !== "admin") {
        res.status(403).json({
            success: false,
            message: "Only admins can access this resource"
        });

        return false;
    }

    return true;
};

// =====================================
// VALIDATE STUDENT LOGIN ACCOUNT
// =====================================

const validateStudentUser = async (
    userId,
    currentStudentId = null
) => {
    if (!userId) {
        return {
            valid: true,
            user: null
        };
    }

    if (!isValidId(userId)) {
        return {
            valid: false,
            message: "Invalid student user ID"
        };
    }

    const user = await User.findById(userId);

    if (!user || user.role !== "student") {
        return {
            valid: false,
            message: "Student login account not found"
        };
    }

    const existingLink = await Student.findOne({
        userId: user._id,
        ...(currentStudentId
            ? { _id: { $ne: currentStudentId } }
            : {})
    });

    if (existingLink) {
        return {
            valid: false,
            message: "This login account is already linked to another student"
        };
    }

    return {
        valid: true,
        user
    };
};

// =====================================
// HTML ESCAPE HELPER
// =====================================

const escapeHtml = (value) => {
    return String(value).replace(/[&<>"']/g, (char) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
};

// =====================================
// SEND WELCOME EMAIL
// =====================================

const sendWelcomeEmail = async (student) => {
    const studentName =
        `${student.firstName || ""} ${student.lastName || ""}`.trim()
        || "Student";

    const courseName =
        student.internshipDomain || "Your Selected Course";

    const duration =
        student.internshipDuration || "As per your program";

    const joiningDate = student.joiningDate
        ? new Date(student.joiningDate).toLocaleDateString("en-IN")
        : "To be announced";

    const subject =
        `Welcome to TAiM AI Mentors, ${studentName}!`;

    const text = `
Dear ${studentName},

Welcome to TAiM AI Mentors!

Your registration for the ${courseName} course has been successfully completed.

Internship Domain: ${courseName}
Joining Date: ${joiningDate}
Internship Duration: ${duration}

We are happy to have you with us. Best wishes for your learning journey!

Thank you,
TAiM AI Mentors Team
    `;

    const html = `
        <h2>Welcome, ${escapeHtml(studentName)}!</h2>

        <p>Welcome to TAiM AI Mentors!</p>

        <p>
            Your registration for the
            <b>${escapeHtml(courseName)}</b>
            course has been successfully completed.
        </p>

        <p>
            <b>Internship Domain:</b>
            ${escapeHtml(courseName)}
        </p>

        <p>
            <b>Joining Date:</b>
            ${escapeHtml(joiningDate)}
        </p>

        <p>
            <b>Internship Duration:</b>
            ${escapeHtml(duration)}
        </p>

        <p>
            We are happy to have you with us.
            Best wishes for your learning journey!
        </p>

        <p>
            Thank you,<br>
            <b>TAiM AI Mentors Team</b>
        </p>
    `;

    return await sendEmail(
        student.email,
        subject,
        text,
        html
    );
};

// =====================================
// 1. ADD STUDENT (ADMIN ONLY)
// AUTOMATIC USER ACCOUNT LINKING
// =====================================

const addStudent = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const adminId = getAdminId(req);

        if (!adminId || !isValidId(adminId)) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin authentication"
            });
        }

        const studentData = getStudentData(req.body);

        if (
            typeof studentData.email !== "string" ||
            !studentData.email.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Student email is required"
            });
        }

        const studentEmail = studentData.email
            .trim()
            .toLowerCase();

        studentData.email = studentEmail;

        const loginUser = await User.findOne({
            email: studentEmail,
            role: "student"
        });

        if (!loginUser) {
            return res.status(404).json({
                success: false,
                message: "Student login account not found. Please ask the student to register first."
            });
        }

        const existingStudent = await Student.findOne({
            email: studentEmail
        });

        if (existingStudent) {

            if (
                existingStudent.userId &&
                existingStudent.userId.toString() ===
                loginUser._id.toString()
            ) {
                return res.status(200).json({
                    success: true,
                    message: "Student record is already linked to this login account",
                    student: existingStudent
                });
            }

            if (existingStudent.userId) {
                return res.status(409).json({
                    success: false,
                    message: "This student record is already linked to another account"
                });
            }

            const validation = await validateStudentUser(
                loginUser._id,
                existingStudent._id
            );

            if (!validation.valid) {
                return res.status(409).json({
                    success: false,
                    message: validation.message
                });
            }

            existingStudent.userId = loginUser._id;
            existingStudent.createdBy = adminId;

            await existingStudent.save();

            return res.status(200).json({
                success: true,
                message: "Existing student record linked successfully",
                student: existingStudent
            });
        }

        const validation = await validateStudentUser(
            loginUser._id
        );

        if (!validation.valid) {
            return res.status(409).json({
                success: false,
                message: validation.message
            });
        }

        const student = await Student.create({
            ...studentData,
            userId: loginUser._id,
            createdBy: adminId
        });

        let welcomeEmailSent = false;

        try {
            await sendWelcomeEmail(student);
            welcomeEmailSent = true;
        } catch (emailError) {
            console.error(
                "Welcome Email Error:",
                emailError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Student added and login account linked successfully",
            welcomeEmailSent,
            emailMessage: welcomeEmailSent
                ? "Welcome email sent successfully"
                : "Student added, but welcome email could not be sent",
            student
        });

    } catch (error) {
        console.error("Add Student Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Student email already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to add student"
        });
    }
};

// =====================================
// 2. GET ALL STUDENTS (ADMIN ONLY)
// =====================================

const getAllStudents = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const students = await Student.find({})
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: students.length,
            students
        });

    } catch (error) {
        console.error("Get Students Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch students"
        });
    }
};

// =====================================
// 3. GET STUDENT BY ID (ADMIN ONLY)
// =====================================

const getStudentById = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        return res.status(200).json({
            success: true,
            student
        });

    } catch (error) {
        console.error("Get Student Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student"
        });
    }
};

// =====================================
// 4. UPDATE STUDENT (ADMIN ONLY)
// WITH STUDENT NOTIFICATION
// =====================================

const updateStudent = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const existingStudent = await Student.findById(id);

        if (!existingStudent) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const studentData = getStudentData(req.body);

        if (studentData.email !== undefined) {
            if (
                typeof studentData.email !== "string" ||
                !studentData.email.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid student email is required"
                });
            }

            studentData.email = studentData.email
                .trim()
                .toLowerCase();
        }

        if (req.body.userId !== undefined) {

            if (
                req.body.userId === "" ||
                req.body.userId === null
            ) {
                studentData.userId = null;

            } else {
                const validation = await validateStudentUser(
                    req.body.userId,
                    id
                );

                if (!validation.valid) {
                    return res.status(400).json({
                        success: false,
                        message: validation.message
                    });
                }

                studentData.userId = validation.user._id;
            }
        }

        const student = await Student.findByIdAndUpdate(
            id,
            studentData,
            {
                new: true,
                runValidators: true
            }
        );

        // Notify Student about profile update
        if (
            student.userId &&
            Object.keys(studentData).length > 0
        ) {
            try {
                await Notification.create({
                    recipient: student.userId,
                    sender: getAdminId(req),
                    title: "Profile Updated",
                    message: "Your profile details have been updated by the Admin.",
                    type: "general",
                    relatedId: student._id
                });

                console.log(
                    "Student profile update notification created"
                );

            } catch (notificationError) {
                console.error(
                    "Profile Notification Error:",
                    notificationError.message
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Student updated successfully",
            student
        });

    } catch (error) {
        console.error("Update Student Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Student email already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update student"
        });
    }
};

// =====================================
// 5. DELETE STUDENT (ADMIN ONLY)
// =====================================

const deleteStudent = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findByIdAndDelete(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student deleted successfully"
        });

    } catch (error) {
        console.error("Delete Student Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete student"
        });
    }
};

// =====================================
// 6. MANUAL SEND WELCOME EMAIL (ADMIN)
// =====================================

const sendStudentEmail = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        await sendWelcomeEmail(student);

        return res.status(200).json({
            success: true,
            message: "Personalized welcome email sent successfully",
            email: student.email,
            studentName:
                `${student.firstName || ""} ${student.lastName || ""}`.trim(),
            course: student.internshipDomain,
            joiningDate: student.joiningDate,
            internshipDuration: student.internshipDuration
        });

    } catch (error) {
        console.error("Manual Email Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to send welcome email"
        });
    }
};

// =====================================
// 7. GET MY PROGRAM
// ADMIN: ALL STUDENTS
// STUDENT: OWN DETAILS ONLY
// =====================================

const getMyProgram = async (req, res) => {
    try {

        if (req.user?.role === "admin") {

            const students = await Student.find({})
                .sort({ createdAt: -1 });

            return res.status(200).json({
                success: true,
                role: "admin",
                count: students.length,
                students
            });
        }

        if (req.user?.role === "student") {

            const userId = req.user.id || req.user._id;

            if (!userId || !isValidId(userId)) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid user authentication"
                });
            }

            const student = await Student.findOne({
                userId: new mongoose.Types.ObjectId(userId)
            });

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: "Your program details are not available"
                });
            }

            return res.status(200).json({
                success: true,
                role: "student",
                student
            });
        }

        return res.status(403).json({
            success: false,
            message: "Access denied"
        });

    } catch (error) {
        console.error("Get My Program Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch program details"
        });
    }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    addStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    sendStudentEmail,
    getMyProgram
};
