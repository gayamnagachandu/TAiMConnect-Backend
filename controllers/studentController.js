const mongoose = require("mongoose");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs/promises");

const Student = require("../models/Student");
const User = require("../models/User");
const Notification = require("../models/Notification");

const sendEmail = require("../utils/sendEmail");

const generateOfferLetterPDF = require("../utils/offerLetterGenerator");
const generateCompletionLetterPDF = require("../utils/completionLetterGenerator");

const ORGANIZATION = "TAiM The AI Mentors";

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

    // Address Details
    "addressDetails",

    // Candidate Details
    "candidateType",

    // Education Details
    "collegeName",
    "degree",
    "yearOfStudy",
    "branch",
    "passoutYear",
    "classOrSection",
    "currentStudyStatus",
    "educationDescription",
    "scoreType",
    "score",

    // Internship Details
    "internshipDuration",
    "internshipDomain",
    "joiningDate",
    "internshipEndDate",
    "batchName",
    "internshipStatus",

    // Skills & Experience
    "presentSkills",
    "experienceType",
    "experienceYears",
    "employmentSector",
    "jobDescription",
    "careerGoalDescription",

    // CV Details
    "cvDetails"
];
// =====================================
// COMMON HELPERS
// =====================================

const getStudentData = (body = {}) => {
    const data = {};

    studentFields.forEach((field) => {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    });

    // Address Details Validation
    if (
        data.addressDetails !== undefined &&
        (
            !data.addressDetails ||
            typeof data.addressDetails !== "object" ||
            Array.isArray(data.addressDetails)
        )
    ) {
        delete data.addressDetails;
    }

    // CV Details Validation
    if (
        data.cvDetails !== undefined &&
        (
            !data.cvDetails ||
            typeof data.cvDetails !== "object" ||
            Array.isArray(data.cvDetails)
        )
    ) {
        delete data.cvDetails;
    }

    return data;
};
const getAdminId = (req) => req.user?.id || req.user?._id;

const getUserId = (req) => req.user?.id || req.user?._id;

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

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

const escapeHtml = (value) => {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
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

const getStudentName = (student) => {
    return `${student.firstName || ""} ${student.lastName || ""}`.trim()
        || "Student";
};

// PASTE YOUR CODE BELOW

const formatDateForEmail = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not specified";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
};


const createLetterNumber = (prefix) => {
    return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const addHistory = (student, historyField, entry) => {
    if (Array.isArray(student[historyField])) {
        student[historyField].push({
            ...entry,
            performedAt: new Date()
        });
    }
};

const createNotification = async ({
    recipient,
    sender = null,
    title,
    message,
    type = "general",
    relatedId = null
}) => {
    if (!recipient) return null;

    return Notification.create({
        recipient,
        sender,
        title,
        message,
        type,
        relatedId
    });
};

const sendStudentNotification = async (
    student,
    title,
    message,
    type = "general",
    sender = null
) => {
    if (!student.userId) return;

    try {
        await createNotification({
            recipient: student.userId,
            sender,
            title,
            message,
            type,
            relatedId: student._id
        });
    } catch (error) {
        console.error("Student Notification Error:", error.message);
    }
};

const sendAdminNotification = async (
    student,
    title,
    message,
    type = "general"
) => {
    try {
        const admins = await User.find({
            role: "admin"
        }).select("_id");

        if (!admins.length) return;

        await Notification.insertMany(
            admins.map((admin) => ({
                recipient: admin._id,
                sender: student.userId || null,
                title,
                message,
                type,
                relatedId: student._id
            }))
        );
    } catch (error) {
        console.error("Admin Notification Error:", error.message);
    }
};

const validateStudentUser = async (userId, currentStudentId = null) => {
    if (!userId) {
        return { valid: true, user: null };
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

    return { valid: true, user };
};

// =====================================
// EMAIL HELPERS
// =====================================

const sendWelcomeEmail = async (student) => {
    const studentName = getStudentName(student);

    const subject = `Welcome to ${ORGANIZATION}, ${studentName}`;

    const text = `
Dear ${studentName},

Welcome to ${ORGANIZATION}.

Your student account has been created successfully.

Internship Domain: ${student.internshipDomain || "To be confirmed"}
Internship Duration: ${student.internshipDuration || "To be confirmed"}

We look forward to supporting your learning journey.

Regards,
${ORGANIZATION}
`;

    const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.7">
            <h2>Welcome, ${escapeHtml(studentName)}!</h2>
            <p>Welcome to <strong>${ORGANIZATION}</strong>.</p>
            <p>Your student account has been created successfully.</p>
            <p><strong>Internship Domain:</strong>
                ${escapeHtml(student.internshipDomain || "To be confirmed")}
            </p>
            <p><strong>Duration:</strong>
                ${escapeHtml(student.internshipDuration || "To be confirmed")}
            </p>
            <p>Regards,<br/><strong>${ORGANIZATION}</strong></p>
        </div>
    `;

    return sendEmail(student.email, subject, text, html);
};

// =====================================
// 1. ADD STUDENT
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

        studentData.email = studentData.email.trim().toLowerCase();

        const loginUser = await User.findOne({
            email: studentData.email,
            role: "student"
        });

        if (!loginUser) {
            return res.status(404).json({
                success: false,
                message: "Student login account not found. Ask the student to register first."
            });
        }

        const existingStudent = await Student.findOne({
            email: studentData.email
        });

        if (existingStudent) {
            if (
                existingStudent.userId &&
                existingStudent.userId.toString() === loginUser._id.toString()
            ) {
                return res.status(200).json({
                    success: true,
                    message: "Student record is already linked",
                    student: existingStudent
                });
            }

            if (existingStudent.userId) {
                return res.status(409).json({
                    success: false,
                    message: "Student record is linked to another account"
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

        const validation = await validateStudentUser(loginUser._id);

        if (!validation.valid) {
            return res.status(409).json({
                success: false,
                message: validation.message
            });
        }

        const student = await Student.create({
            ...studentData,
            userId: loginUser._id,
            createdBy: adminId,
            registrationStatus: loginUser.registrationStatus || "Approved",
            organizationName: ORGANIZATION
        });

        let welcomeEmailSent = false;

        if ((loginUser.registrationStatus || "Approved") === "Approved") {
            try {
                await sendWelcomeEmail(student);
                welcomeEmailSent = true;
            } catch (error) {
                console.error("Welcome Email Error:", error.message);
            }
        }

        return res.status(201).json({
            success: true,
            message: "Student added and login account linked successfully",
            welcomeEmailSent,
            student
        });

    } catch (error) {
        console.error("Add Student Error:", error);

        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Student email already exists"
                : error.message || "Unable to add student"
        });
    }
};

// =====================================
// 2. GET ALL STUDENTS
// =====================================

const getAllStudents = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const students = await Student.find({})
            .populate("userId", "name email role registrationStatus")
            .populate("reviewedBy", "name email")
            .populate("finalVerification.verifiedBy", "name email")
            .populate("completionLetter.generatedBy", "name email")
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
// 3. GET STUDENT BY ID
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

        const student = await Student.findById(id)
            .populate("userId", "name email role registrationStatus")
            .populate("reviewedBy", "name email")
            .populate("finalVerification.verifiedBy", "name email")
            .populate("completionLetter.generatedBy", "name email");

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
// 4. UPDATE STUDENT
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

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const studentData = getStudentData(req.body);

        // Email Validation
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

            studentData.email =
                studentData.email.trim().toLowerCase();
        }

        // User ID Validation
        if (req.body.userId !== undefined) {
            if (
                req.body.userId === "" ||
                req.body.userId === null
            ) {
                student.userId = null;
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

                student.userId = validation.user._id;
            }
        }

        // Update Student Details
        Object.assign(student, studentData);

        await student.save();

        // Synchronize Linked User Details
        if (student.userId) {
            const linkedUser = await User.findById(student.userId);

            if (linkedUser) {
                linkedUser.name = getStudentName(student);

                linkedUser.email = student.email;

                linkedUser.phone =
                    student.phoneNumber || "";

                const addressDetails =
                    student.addressDetails || {};

                const structuredAddress = [
                    addressDetails.address,
                    addressDetails.city,
                    addressDetails.state,
                    addressDetails.pincode
                ]
                    .filter(Boolean)
                    .join(", ");

                linkedUser.address =
                    student.location ||
                    structuredAddress ||
                    "";

                // Keep registration status synchronized
                if (student.registrationStatus) {
                    linkedUser.registrationStatus =
                        student.registrationStatus;
                }

                await linkedUser.save();
            }

            // Student Notification
            await sendStudentNotification(
                student,
                "Profile Updated",
                "Your profile details have been updated by the Admin.",
                "general",
                getAdminId(req)
            );
        }

        return res.status(200).json({
            success: true,
            message: "Student updated successfully",
            student
        });

    } catch (error) {
        console.error("Update Student Error:", error);

        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Student email already exists"
                : error.message || "Unable to update student"
        });
    }
};

// =====================================
// 5. DELETE STUDENT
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
// 6. MANUAL SEND WELCOME EMAIL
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
            message: "Welcome email sent successfully",
            email: student.email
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
// 7. APPROVE STUDENT REGISTRATION
// =====================================


const approveStudentRegistration = async (req, res) => {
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

        if (student.registrationStatus === "Approved") {
            return res.status(409).json({
                success: false,
                message: "Student registration is already approved"
            });
        }

        if (student.registrationStatus === "Rejected") {
            return res.status(409).json({
                success: false,
                message: "Rejected registration cannot be approved directly"
            });
        }

        // Update Student Registration Status
        student.registrationStatus = "Approved";
        student.reviewedBy = getAdminId(req);
        student.reviewedAt = new Date();
        student.rejectionReason = "";

        addHistory(student, "registrationHistory", {
            action: "Registration Approved",
            remarks: "",
            performedBy: getAdminId(req)
        });

        await student.save();

        // Synchronize Linked User Account
        let linkedUser = null;

        if (student.userId) {
            linkedUser = await User.findById(student.userId);

            if (linkedUser) {
                linkedUser.name = getStudentName(student);
                linkedUser.email = student.email;
                linkedUser.phone = student.phoneNumber || "";

                const addressDetails =
                    student.addressDetails || {};

                const structuredAddress = [
                    addressDetails.address,
                    addressDetails.city,
                    addressDetails.state,
                    addressDetails.pincode
                ]
                    .filter(Boolean)
                    .join(", ");

                linkedUser.address =
                    student.location ||
                    structuredAddress ||
                    "";

                linkedUser.registrationStatus = "Approved";

                await linkedUser.save();
            }
        }

        // Student Notification
        await sendStudentNotification(
            student,
            "Internship Registration Approved",
            "Your internship registration has been approved by TAiM The AI Mentors. Please check your email for the next steps.",
            "approval",
            getAdminId(req)
        );

        // Send Approval Email
        let emailSent = false;

        try {
            await sendEmail(
                student.email,
                `Internship Registration Approved - ${ORGANIZATION}`,
                `Dear ${getStudentName(student)},

Your internship registration has been approved.

Internship Domain: ${student.internshipDomain || ""}
Duration: ${student.internshipDuration || ""}

The internship offer letter process will follow separately.

Regards,
${ORGANIZATION}`,
                `
                <div style="font-family:Arial,sans-serif;line-height:1.7">
                    <h2>Registration Approved</h2>
                    <p>Dear ${escapeHtml(getStudentName(student))},</p>
                    <p>Your internship registration has been approved.</p>
                    <p><strong>Domain:</strong> ${escapeHtml(student.internshipDomain || "")}</p>
                    <p><strong>Duration:</strong> ${escapeHtml(student.internshipDuration || "")}</p>
                    <p>The internship offer letter process will follow separately.</p>
                    <p>Regards,<br/><strong>${ORGANIZATION}</strong></p>
                </div>
                `
            );

            emailSent = true;
        } catch (emailError) {
            console.error(
                "Approval Email Error:",
                emailError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Student registration approved successfully",
            emailSent,
            userSynced: Boolean(linkedUser),
            student
        });

    } catch (error) {
        console.error("Approve Registration Error:", error);

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Unable to approve student registration"
        });
    }
};

// =====================================
// 8. REJECT STUDENT REGISTRATION
// =====================================



const rejectStudentRegistration = async (req, res) => {
    try {
        // ========================================
        // ADMIN AUTHORIZATION
        // ========================================

        if (!isAdmin(req, res)) return;

        const { id } = req.params;

        // ========================================
        // GET REJECTION REASON
        // Supports both frontend and backend fields
        // ========================================

        const reason =
            typeof req.body.rejectionReason === "string"
                ? req.body.rejectionReason.trim()
                : typeof req.body.reason === "string"
                    ? req.body.reason.trim()
                    : "";

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: "Please provide a rejection reason"
            });
        }

        // ========================================
        // FIND STUDENT
        // ========================================

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // ========================================
        // PREVENT DUPLICATE REJECTION
        // ========================================

        if (student.registrationStatus === "Rejected") {
            return res.status(409).json({
                success: false,
                message: "Student registration is already rejected"
            });
        }

        if (student.registrationStatus === "Approved") {
            return res.status(409).json({
                success: false,
                message: "Approved registration cannot be rejected"
            });
        }

        // ========================================
        // UPDATE STUDENT REGISTRATION
        // ========================================

        student.registrationStatus = "Rejected";
        student.rejectionReason = reason;
        student.reviewedBy = getAdminId(req);
        student.reviewedAt = new Date();

        // ========================================
        // REGISTRATION HISTORY
        // ========================================

        addHistory(student, "registrationHistory", {
            action: "Registration Rejected",
            remarks: reason,
            performedBy: getAdminId(req)
        });

        await student.save();

        // ========================================
        // SYNCHRONIZE LINKED USER ACCOUNT
        // ========================================

        let linkedUser = null;

        if (student.userId) {
            linkedUser = await User.findById(student.userId);

            if (linkedUser) {
                linkedUser.name = getStudentName(student);
                linkedUser.email = student.email;
                linkedUser.phone = student.phoneNumber || "";

                const addressDetails =
                    student.addressDetails || {};

                const structuredAddress = [
                    addressDetails.address,
                    addressDetails.city,
                    addressDetails.state,
                    addressDetails.pincode
                ]
                    .filter(Boolean)
                    .join(", ");

                linkedUser.address =
                    student.location ||
                    structuredAddress ||
                    "";

                linkedUser.registrationStatus = "Rejected";

                await linkedUser.save();
            }
        }

        // ========================================
        // STUDENT NOTIFICATION
        // ========================================

        let notificationSent = false;

        try {
            await sendStudentNotification(
                student,
                "Internship Registration Update",
                `Your registration was not approved. Reason: ${reason}`,
                "rejection",
                getAdminId(req)
            );

            notificationSent = true;

        } catch (notificationError) {
            console.error(
                "Rejection Notification Error:",
                notificationError.message
            );
        }

        // ========================================
        // SEND REJECTION EMAIL
        // ========================================

        let emailSent = false;

        try {
            await sendEmail(
                student.email,
                `Internship Registration Update - ${ORGANIZATION}`,

                `Dear ${getStudentName(student)},

Your internship registration was not approved.

Reason: ${reason}

Please contact ${ORGANIZATION} if you need clarification.

Regards,
${ORGANIZATION}`,

                `
                <div style="font-family:Arial,sans-serif;line-height:1.7">
                    <h2>Registration Update</h2>

                    <p>
                        Dear ${escapeHtml(getStudentName(student))},
                    </p>

                    <p>
                        Your internship registration was not approved.
                    </p>

                    <p>
                        <strong>Reason:</strong>
                        ${escapeHtml(reason)}
                    </p>

                    <p>
                        Please contact ${escapeHtml(ORGANIZATION)}
                        if you need clarification.
                    </p>

                    <p>
                        Regards,<br/>
                        <strong>${escapeHtml(ORGANIZATION)}</strong>
                    </p>
                </div>
                `
            );

            emailSent = true;

        } catch (emailError) {
            console.error(
                "Rejection Email Error:",
                emailError.message
            );
        }

        // ========================================
        // SUCCESS RESPONSE
        // ========================================

        return res.status(200).json({
            success: true,
            message: "Student registration rejected successfully",
            emailSent,
            notificationSent,
            userSynced: Boolean(linkedUser),
            student
        });

    } catch (error) {
        console.error(
            "Reject Registration Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Unable to reject student registration"
        });
    }
};

// =====================================
// 9. SEND INTERNSHIP OFFER LETTER
// =====================================


const sendInternshipOfferLetter = async (req, res) => {
    try {
        // ========================================
        // ADMIN AUTHENTICATION
        // ========================================

        if (!isAdmin(req, res)) return;

        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        // ========================================
        // FETCH STUDENT
        // ========================================

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        if (student.registrationStatus !== "Approved") {
            return res.status(400).json({
                success: false,
                message: "Approve registration before sending offer letter"
            });
        }

        if (student.offerLetter?.sent) {
            return res.status(409).json({
                success: false,
                message: "Offer letter has already been sent"
            });
        }

        if (!student.email) {
            return res.status(400).json({
                success: false,
                message: "Student email address is missing"
            });
        }

        // ========================================
        // OFFER LETTER DETAILS
        // ========================================

        const letterNumber = createLetterNumber("TAIM-OFFER");

        const sentAt = new Date();

        // Same deadline for PDF and database
        const responseDeadline = new Date(
            sentAt.getTime() + 48 * 60 * 60 * 1000
        );

        const internshipType =
            student.internshipType || "Unpaid - No Stipend";

        const stipend =
            student.stipend ||
            "No stipend or salary will be provided";

        // ========================================
        // GENERATE OFFER LETTER PDF
        // ========================================

        const studentData = {
            ...student.toObject(),
            internshipType,
            stipend
        };

        const pdfBuffer = await generateOfferLetterPDF(
            studentData,
            {
                letterNumber,
                issueDate: sentAt,
                responseDeadline
            }
        );

        if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
            throw new Error("Offer letter PDF generation failed");
        }

        // ========================================
        // EMAIL SUBJECT AND CONTENT
        // ========================================

        const studentName = getStudentName(student);

        const subject =
            "Internship Offer Letter - " + ORGANIZATION;

        const text = `
Dear ${studentName},

Congratulations!

Your internship registration with ${ORGANIZATION} has been approved.

Please find your official Internship Offer Letter attached.

Internship Domain: ${student.internshipDomain || "Not specified"}
Duration: ${student.internshipDuration || "Not specified"}
Internship Type: ${internshipType}
Stipend: ${stipend}

Offer Letter Number: ${letterNumber}

You must accept or decline this offer within 48 hours of receiving this email.

Response Deadline: ${responseDeadline.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata"
})}

Please log in to your TAiM Connect student portal and submit your response.

Regards,
${ORGANIZATION}
`;

        const html = `
        <div style="
            font-family: Arial, sans-serif;
            line-height: 1.7;
            color: #333;
            max-width: 600px;
            margin: auto;
        ">

            <h2>Internship Offer Letter</h2>

            <p>
                Dear ${escapeHtml(studentName)},
            </p>

            <p>
                Congratulations! Your internship registration with
                <strong>${escapeHtml(ORGANIZATION)}</strong>
                has been approved.
            </p>

            <p>
                Your official Internship Offer Letter is attached
                to this email as a PDF document.
            </p>

            <h3>Internship Details</h3>

            <p>
                <strong>Internship Domain:</strong>
                ${escapeHtml(student.internshipDomain || "Not specified")}
            </p>

            <p>
                <strong>Duration:</strong>
                ${escapeHtml(student.internshipDuration || "Not specified")}
            </p>

            <p>
                <strong>Internship Type:</strong>
                ${escapeHtml(internshipType)}
            </p>

            <p>
                <strong>Stipend:</strong>
                ${escapeHtml(stipend)}
            </p>

            <p>
                <strong>Offer Letter Number:</strong>
                ${escapeHtml(letterNumber)}
            </p>

            <hr />

            <p style="color: #b45309;">
                Please accept or decline this offer within
                48 hours of receiving this email.
            </p>

            <p>
                <strong>Response Deadline:</strong>
                ${escapeHtml(responseDeadline.toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata"
                }))}
            </p>

            <p>
                Log in to your TAiM Connect student portal
                to submit your response.
            </p>

            <p>
                Regards,<br />
                <strong>${escapeHtml(ORGANIZATION)}</strong>
            </p>

        </div>
        `;

        // ========================================
        // SEND EMAIL WITH PDF ATTACHMENT
        // ========================================

        const emailInfo = await sendEmail(
            student.email,
            subject,
            text,
            html,
            [
                {
                    filename: letterNumber + ".pdf",
                    content: pdfBuffer,
                    contentType: "application/pdf"
                }
            ]
        );

        // ========================================
        // SAVE OFFER LETTER DETAILS
        // ========================================

        student.offerLetter = {
            letterNumber,
            sent: true,
            sentAt,
            emailStatus: "Sent",
            documentUrl: "",
            internshipType,
            emailMessageId: emailInfo?.messageId || "",
            emailError: ""
        };

        student.studentResponse = {
            status: "Pending",
            responseDeadline,
            respondedAt: null
        };

        // ========================================
        // OFFER HISTORY
        // ========================================

        addHistory(student, "offerHistory", {
            action: "Offer Letter Sent",
            remarks:
                "Offer letter " +
                letterNumber +
                " emailed successfully.",
            performedBy: getAdminId(req)
        });

        await student.save();

        // ========================================
        // STUDENT NOTIFICATION
        // ========================================

        try {
            await sendStudentNotification(
                student,
                "Internship Offer Letter Received",
                "Your offer letter has been emailed. Please accept or decline within 48 hours.",
                "offer_letter",
                getAdminId(req)
            );
        } catch (notificationError) {
            console.error(
                "Offer Letter Notification Error:",
                notificationError
            );
        }

        // ========================================
        // SUCCESS RESPONSE
        // ========================================

        return res.status(200).json({
            success: true,
            message:
                "Internship offer letter generated and emailed successfully",
            letterNumber,
            email: student.email,
            sentAt,
            responseDeadline,
            emailStatus: "Sent",
            attachment: letterNumber + ".pdf"
        });

    } catch (error) {
        console.error(
            "Send Internship Offer Letter Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Unable to send internship offer letter"
        });
    }
};


// =====================================
// 10. STUDENT ACCEPT / DECLINE OFFER
// =====================================

const respondToOffer = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can respond to an offer"
            });
        }

        const userId = getUserId(req);
        const { response } = req.body;

        if (!userId || !isValidId(userId)) {
            return res.status(401).json({
                success: false,
                message: "Invalid user authentication"
            });
        }

        if (!["Accepted", "Declined"].includes(response)) {
            return res.status(400).json({
                success: false,
                message: "Response must be Accepted or Declined"
            });
        }

        const student = await Student.findOne({ userId });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student record not found"
            });
        }

        if (!student.offerLetter?.sent) {
            return res.status(400).json({
                success: false,
                message: "Offer letter has not been sent"
            });
        }

        if (student.studentResponse?.status !== "Pending") {
            return res.status(409).json({
                success: false,
                message: "You have already responded or the offer is no longer active"
            });
        }

        const deadline = student.studentResponse.responseDeadline;

        if (!deadline || Date.now() > new Date(deadline).getTime()) {
            student.studentResponse.status = "No Response";
            student.studentResponse.noResponseMarkedAt = new Date();

            await student.save();

            await sendAdminNotification(
                student,
                "Internship Offer Response Expired",
                `${getStudentName(student)} did not respond within the 48-hour offer deadline.`,
                "offer_response"
            );

            return res.status(410).json({
                success: false,
                message: "The 48-hour offer response deadline has expired"
            });
        }

        student.studentResponse.status = response;
        student.studentResponse.respondedAt = new Date();

        addHistory(student, "offerHistory", {
            action: `Offer ${response}`,
            remarks: `Student ${response.toLowerCase()} the internship offer.`,
            performedBy: userId
        });

        await student.save();

        await sendAdminNotification(
            student,
            `Student Offer ${response}`,
            `${getStudentName(student)} has ${response.toLowerCase()} the internship offer.`,
            "offer_response"
        );

        await sendStudentNotification(
            student,
            `Offer ${response}`,
            `Your offer response has been recorded as ${response}.`,
            "offer_response"
        );

        return res.status(200).json({
            success: true,
            message: `Offer ${response.toLowerCase()} successfully`,
            studentResponse: student.studentResponse
        });

    } catch (error) {
        console.error("Offer Response Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit offer response"
        });
    }
};

// =====================================
// 11. STUDENT SUBMIT DETAILS & DOCUMENTS
// =====================================

const submitOfferDetails = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can submit internship details"
            });
        }

        const userId = getUserId(req);

        if (!userId || !isValidId(userId)) {
            return res.status(401).json({
                success: false,
                message: "Invalid user authentication"
            });
        }

        const student = await Student.findOne({ userId });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student record not found"
            });
        }

        if (student.studentResponse?.status !== "Accepted") {
            return res.status(400).json({
                success: false,
                message: "Accept the internship offer before submitting details"
            });
        }

        const currentStatus = student.offerSubmission?.status;

        if (
            currentStatus === "Pending Verification" ||
            currentStatus === "Verified" ||
            currentStatus === "Rejected"
        ) {
            return res.status(409).json({
                success: false,
                message: "Your details cannot be submitted in the current status"
            });
        }

        const {
            currentAddress,
            emergencyContactName,
            emergencyContactNumber,
            additionalInformation
        } = req.body;

        const uploadedFiles = req.files || [];

        if (uploadedFiles.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please upload at least one required document"
            });
        }

        const allowedExtensions = [
            ".pdf",
            ".jpg",
            ".jpeg",
            ".png",
            ".doc",
            ".docx"
        ];

        for (const file of uploadedFiles) {
            const extension = path.extname(file.originalname).toLowerCase();

            if (!allowedExtensions.includes(extension)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid document format: ${file.originalname}`
                });
            }
        }

        const documents = uploadedFiles.map((file) => ({
            documentType: path.extname(file.originalname)
                .replace(".", "")
                .toUpperCase(),

            fileName: file.originalname,

            fileUrl: `/uploads/internship-documents/${file.filename}`,

            uploadedAt: new Date(),

            verificationStatus: "Pending",

            remarks: ""
        }));

        const isResubmission = currentStatus === "Correction Required";

        student.offerSubmission = {
            status: isResubmission ? "Resubmitted" : "Pending Verification",

            submittedAt: student.offerSubmission?.submittedAt || new Date(),

            lastUpdatedAt: new Date(),

            additionalDetails: {
                currentAddress: currentAddress || "",
                emergencyContactName: emergencyContactName || "",
                emergencyContactNumber: emergencyContactNumber || "",
                additionalInformation: additionalInformation || ""
            },

            documents,

            adminRemarks: "",
            reviewedBy: null,
            reviewedAt: null
        };

        student.finalVerification = {
            status: "Pending",
            remarks: "",
            verifiedBy: null,
            verifiedAt: null
        };

        addHistory(student, "verificationHistory", {
            action: isResubmission
                ? "Details Resubmitted"
                : "Details Submitted",
            remarks: "Student submitted internship details and documents.",
            performedBy: userId
        });

        await student.save();

        await sendAdminNotification(
            student,
            "Internship Details Submitted",
            `${getStudentName(student)} has submitted internship details and documents for verification.`,
            "verification"
        );

        await sendStudentNotification(
            student,
            "Details Submitted Successfully",
            "Your internship details and documents have been submitted successfully. They are waiting for Admin verification.",
            "verification"
        );

        return res.status(200).json({
            success: true,
            message: "Internship details and documents submitted successfully",
            submission: student.offerSubmission
        });

    } catch (error) {
        console.error("Submit Offer Details Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to submit internship details"
        });
    }
};

// =====================================
// 12. ADMIN VERIFY STUDENT DETAILS
// =====================================

const verifyStudentDetails = async (req, res) => {
    try {
        if (!isAdmin(req, res)) return;

        const { id } = req.params;
        const { status, remarks } = req.body;

        const allowedStatuses = [
            "Verified",
            "Correction Required",
            "Rejected"
        ];

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid verification status"
            });
        }

        if (
            ["Correction Required", "Rejected"].includes(status) &&
            !String(remarks || "").trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Remarks are required for this verification status"
            });
        }

        const student = await Student.findById(id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        if (student.studentResponse?.status !== "Accepted") {
            return res.status(400).json({
                success: false,
                message: "Student must accept the offer before verification"
            });
        }

        if (
            !["Pending Verification", "Resubmitted"].includes(
                student.offerSubmission?.status
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Student must submit internship details before verification"
            });
        }

        student.finalVerification = {
            status,
            remarks: remarks || "",
            verifiedBy: getAdminId(req),
            verifiedAt: new Date()
        };

        student.offerSubmission.status =
            status === "Verified"
                ? "Verified"
                : status === "Correction Required"
                    ? "Correction Required"
                    : "Rejected";

        student.offerSubmission.adminRemarks = remarks || "";
        student.offerSubmission.reviewedBy = getAdminId(req);
        student.offerSubmission.reviewedAt = new Date();

        if (Array.isArray(student.offerSubmission.documents)) {
            student.offerSubmission.documents.forEach((document) => {
                document.verificationStatus =
                    status === "Verified"
                        ? "Verified"
                        : status === "Rejected"
                            ? "Rejected"
                            : "Pending";

                document.remarks = remarks || "";
            });
        }

        addHistory(student, "verificationHistory", {
            action: `Details ${status}`,
            remarks: remarks || "",
            performedBy: getAdminId(req)
        });

        await student.save();

        const notificationMessage =
            status === "Verified"
                ? "Your submitted details have been verified by the Admin."
                : status === "Correction Required"
                    ? `Please correct your submitted details. Admin remarks: ${remarks}`
                    : `Your internship application was rejected after verification. Reason: ${remarks}`;

        await sendStudentNotification(
            student,
            `Internship Details: ${status}`,
            notificationMessage,
            "verification",
            getAdminId(req)
        );

        return res.status(200).json({
            success: true,
            message: `Student details marked as ${status}`,
            student
        });

    } catch (error) {
        console.error("Student Verification Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to verify student details"
        });
    }
};

// =====================================

// =====================================
// 13. ADMIN GENERATE INTERNSHIP
// COMPLETION LETTER (MANUAL ONLY)
// =====================================

const generateInternshipCompletionLetter = async (req, res) => {
    let generatedFilePath = null;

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

        // 1. Offer must be accepted.
        if (student.studentResponse?.status !== "Accepted") {
            return res.status(400).json({
                success: false,
                message: "Student must accept the internship offer before completion letter generation"
            });
        }

        // 2. Admin verification must be completed.
        if (student.finalVerification?.status !== "Verified") {
            return res.status(400).json({
                success: false,
                message: "Student details must be verified before completion letter generation"
            });
        }

        // 3. Internship must be completed.
        if (student.internshipStatus !== "Completed") {
            return res.status(400).json({
                success: false,
                message: "Mark the student's internship status as Completed before generating the completion letter"
            });
        }

        // 4. Prevent duplicate letters.
        if (student.completionLetter?.generated) {
            return res.status(409).json({
                success: false,
                message: "Internship Completion Letter has already been generated"
            });
        }

        // 5. Validate email.
        if (!student.email) {
            return res.status(400).json({
                success: false,
                message: "Student email address is missing"
            });
        }

        // 6. Validate actual internship dates.
        const startDate = student.joiningDate;
        const endDate = student.internshipEndDate;

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: "Internship joining date and actual end date are required before generating the completion letter"
            });
        }

        if (new Date(endDate) < new Date(startDate)) {
            return res.status(400).json({
                success: false,
                message: "Internship end date cannot be earlier than joining date"
            });
        }

        const letterNumber = createLetterNumber("TAIM-COMP");
        const issueDate = new Date();

        // 7. Generate PDF with actual internship dates.
        const pdfBuffer = await generateCompletionLetterPDF(student, {
            letterNumber,
            issueDate,
            startDate,
            endDate
        });

        if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length === 0) {
            throw new Error("Completion letter PDF generation failed");
        }

        // 8. Create PDF directory.
        const uploadDirectory = path.join(
            __dirname,
            "../uploads/completion-letters"
        );

        await fs.mkdir(uploadDirectory, {
            recursive: true
        });

        const fileName = `${letterNumber}.pdf`;

        generatedFilePath = path.join(
            uploadDirectory,
            fileName
        );

        // 9. Save PDF.
        await fs.writeFile(generatedFilePath, pdfBuffer);

        const documentUrl = `/uploads/completion-letters/${fileName}`;

        // 10. Email PDF to student.
        const studentName = getStudentName(student);

        const subject =
            `Internship Completion Letter - ${ORGANIZATION}`;

        const text = `
Dear ${studentName},

Congratulations!

You have successfully completed your internship with ${ORGANIZATION}.

Please find your official Internship Completion Letter attached.

Internship Domain: ${student.internshipDomain || ""}
Internship Duration: ${student.internshipDuration || ""}
Start Date: ${formatDateForEmail(startDate)}
End Date: ${formatDateForEmail(endDate)}

Letter Reference: ${letterNumber}

We appreciate your dedication and contribution.

Regards,
Priyanka Kothapalli
AI Mentor
${ORGANIZATION}
`;

        const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.7;color:#333">
            <h2>Internship Completion Letter</h2>

            <p>Dear ${escapeHtml(studentName)},</p>

            <p>Congratulations! You have successfully completed your internship with
            <strong>${ORGANIZATION}</strong>.</p>

            <p>Your official Internship Completion Letter is attached to this email.</p>

            <p><strong>Internship Domain:</strong>
            ${escapeHtml(student.internshipDomain || "")}</p>

            <p><strong>Duration:</strong>
            ${escapeHtml(student.internshipDuration || "")}</p>

            <p><strong>Start Date:</strong>
            ${escapeHtml(formatDateForEmail(startDate))}</p>

            <p><strong>End Date:</strong>
            ${escapeHtml(formatDateForEmail(endDate))}</p>

            <p><strong>Letter Reference:</strong>
            ${escapeHtml(letterNumber)}</p>

            <p>We appreciate your dedication and contribution.</p>

            <p>
                Regards,<br/>
                <strong>Priyanka Kothapalli</strong><br/>
                AI Mentor<br/>
                ${ORGANIZATION}
            </p>
        </div>
        `;

        await sendEmail(
            student.email,
            subject,
            text,
            html,
            [{
                filename: `${letterNumber}.pdf`,
                content: pdfBuffer,
                contentType: "application/pdf"
            }]
        );

        // 11. Save completion letter details after email succeeds.
        student.completionLetter = {
            letterNumber,
            generated: true,
            generatedAt: issueDate,
            documentUrl,
            generatedBy: getAdminId(req)
        };

        addHistory(student, "completionHistory", {
            action: "Internship Completion Letter Generated",
            remarks: `Completion letter ${letterNumber} generated and emailed successfully.`,
            performedBy: getAdminId(req)
        });

        await student.save();

        // 12. Notify student.
        await sendStudentNotification(
            student,
            "Internship Completion Letter Generated",
            "Your Internship Completion Letter has been generated and sent to your registered email address.",
            "completion_letter",
            getAdminId(req)
        );

        return res.status(200).json({
            success: true,
            message: "Internship Completion Letter generated and emailed successfully",
            letterNumber,
            email: student.email,
            completionLetter: student.completionLetter,
            downloadUrl: documentUrl
        });

    } catch (error) {
        console.error(
            "Generate Internship Completion Letter Error:",
            error
        );

        // Remove generated PDF if the operation fails.
        if (generatedFilePath) {
            try {
                await fs.unlink(generatedFilePath);
            } catch (fileError) {
                console.error(
                    "Completion Letter Cleanup Error:",
                    fileError.message
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: error.message ||
                "Unable to generate internship completion letter"
        });
    }
};


// =====================================
// =====================================
// 15. GET MY LETTERS
// STUDENT CAN VIEW OWN LETTERS ONLY
// =====================================

const getMyLetters = async (req, res) => {
    try {
        if (req.user?.role?.toLowerCase() !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can access their letters"
            });
        }

        const userId = getUserId(req);

        if (!userId || !isValidId(userId)) {
            return res.status(401).json({
                success: false,
                message: "Invalid user authentication"
            });
        }

        const student = await Student.findOne({ userId });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student record not found"
            });
        }

        const savedLetters = Array.isArray(student.letters)
            ? student.letters
            : [];

        const getSavedLetter = (type) =>
            savedLetters.find(
                (letter) => letter.letterType === type && letter.generated
            );

        const registrationLetter = getSavedLetter(
            "REGISTRATION_CONFIRMATION"
        );

        const offerRecord = getSavedLetter("OFFER");

        const joiningLetter = getSavedLetter("JOINING");

        const completionRecord = getSavedLetter("COMPLETION");

        const experienceLetter = getSavedLetter("EXPERIENCE");

        const certificateLetter = getSavedLetter(
            "COMPLETION_CERTIFICATE"
        );

        const offerAvailable =
            Boolean(offerRecord?.documentUrl) ||
            Boolean(student.offerLetter?.documentUrl);

        const completionAvailable =
            Boolean(completionRecord?.documentUrl) ||
            Boolean(
                student.completionLetter?.generated &&
                student.completionLetter?.documentUrl
            );

        const letters = [
            {
                id: "registration",
                letterType: "REGISTRATION_CONFIRMATION",
                title: "Registration Confirmation Letter",
                description: "Your internship registration confirmation.",
                stage: "Registration",
                icon: "📄",
                status: registrationLetter?.documentUrl
                    ? "Available"
                    : "Pending",
                letterNumber: registrationLetter?.letterNumber || "",
                documentUrl: registrationLetter?.documentUrl || ""
            },
            {
                id: "offer",
                letterType: "OFFER",
                title: "Internship Offer Letter",
                description: "Your official internship offer letter.",
                stage: "Offer",
                icon: "📋",
                status: offerAvailable
                    ? "Available"
                    : student.offerLetter?.sent
                        ? "Generated"
                        : "Pending",
                letterNumber:
                    offerRecord?.letterNumber ||
                    student.offerLetter?.letterNumber ||
                    "",
                documentUrl:
                    offerRecord?.documentUrl ||
                    student.offerLetter?.documentUrl ||
                    ""
            },
            {
                id: "joining",
                letterType: "JOINING",
                title: "Internship Joining Letter",
                description: "Your internship joining confirmation.",
                stage: "Joining",
                icon: "📝",
                status: joiningLetter?.documentUrl
                    ? "Available"
                    : "Pending",
                letterNumber: joiningLetter?.letterNumber || "",
                documentUrl: joiningLetter?.documentUrl || ""
            },
            {
                id: "completion",
                letterType: "COMPLETION",
                title: "Internship Completion Letter",
                description: "Your internship completion confirmation.",
                stage: "Completion",
                icon: "🎓",
                status: completionAvailable
                    ? "Available"
                    : student.completionLetter?.generated
                        ? "Generated"
                        : "Pending",
                letterNumber:
                    completionRecord?.letterNumber ||
                    student.completionLetter?.letterNumber ||
                    "",
                documentUrl:
                    completionRecord?.documentUrl ||
                    student.completionLetter?.documentUrl ||
                    ""
            },
            {
                id: "experience",
                letterType: "EXPERIENCE",
                title: "Experience Letter",
                description: "Your internship experience details.",
                stage: "Experience",
                icon: "🏅",
                status: experienceLetter?.documentUrl
                    ? "Available"
                    : "Pending",
                letterNumber: experienceLetter?.letterNumber || "",
                documentUrl: experienceLetter?.documentUrl || ""
            },
            {
                id: "certificate",
                letterType: "COMPLETION_CERTIFICATE",
                title: "Completion Certificate",
                description: "Your official internship completion certificate.",
                stage: "Certificate",
                icon: "📜",
                status: certificateLetter?.documentUrl
                    ? "Available"
                    : "Pending",
                letterNumber: certificateLetter?.letterNumber || "",
                documentUrl: certificateLetter?.documentUrl || ""
            }
        ];

        return res.status(200).json({
            success: true,
            message: "Student letters fetched successfully",
            count: letters.length,
            letters
        });

    } catch (error) {
        console.error("Get My Letters Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student letters"
        });
    }
};
// =====================================
// EXPORT CONTROLLERS
// =====================================

// =====================================
// STUDENT PROFILE UPDATE
// =====================================


const updateMyProfile = async (req, res) => {
    let uploadedFilePath = null;
    let profileUpdated = false;

    // Remove newly uploaded file if request fails
    const removeUploadedFile = async () => {
        if (uploadedFilePath && !profileUpdated) {
            try {
                await fs.unlink(uploadedFilePath);
            } catch (error) {
                if (error.code !== "ENOENT") {
                    console.error(
                        "Uploaded file cleanup error:",
                        error.message
                    );
                }
            }
        }
    };

    try {
        // Capture uploaded file immediately
        if (req.file) {
            uploadedFilePath = req.file.path;
        }

        // Authentication validation
        const userId = req.user?.id || req.user?._id;

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            await removeUploadedFile();

            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        // Student role validation
        if (
            req.user?.role &&
            req.user.role.toLowerCase() !== "student"
        ) {
            await removeUploadedFile();

            return res.status(403).json({
                success: false,
                message: "Only students can update their profile."
            });
        }

        // Read request fields
        const phoneNumber =
            typeof req.body.phoneNumber === "string"
                ? req.body.phoneNumber.trim()
                : undefined;

        const location =
            typeof req.body.location === "string"
                ? req.body.location.trim()
                : typeof req.body.address === "string"
                    ? req.body.address.trim()
                    : undefined;

        // Check whether any field was submitted
        if (
            phoneNumber === undefined &&
            location === undefined &&
            !req.file
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide profile details to update."
            });
        }

        // Phone validation
        if (phoneNumber !== undefined) {
            if (!phoneNumber) {
                await removeUploadedFile();

                return res.status(400).json({
                    success: false,
                    message: "Phone number cannot be empty."
                });
            }

            if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
                await removeUploadedFile();

                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid 10-digit mobile number."
                });
            }
        }

        // Address validation
        if (location !== undefined && !location) {
            await removeUploadedFile();

            return res.status(400).json({
                success: false,
                message: "Address cannot be empty."
            });
        }

        // Find user account
        const user = await User.findById(userId);

        if (!user) {
            await removeUploadedFile();

            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        if (user.role !== "student") {
            await removeUploadedFile();

            return res.status(403).json({
                success: false,
                message: "Only student accounts can update this profile."
            });
        }

        // Find student record
        const student = await Student.findOne({
            userId: user._id
        });

        if (!student) {
            await removeUploadedFile();

            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        // Update phone number in both records
        if (phoneNumber !== undefined) {
            student.phoneNumber = phoneNumber;
            user.phone = phoneNumber;
        }

        // Update address in both records
        if (location !== undefined) {
            student.location = location;
            user.address = location;

            // Synchronize structured address
            if (!student.addressDetails) {
                student.addressDetails = {};
            }

            student.addressDetails.address = location;
        }

        // Update profile photo
        if (req.file) {
            if (!req.file.mimetype?.startsWith("image/")) {
                await removeUploadedFile();

                return res.status(400).json({
                    success: false,
                    message: "Please upload a valid image file."
                });
            }

            const profileImage =
                `/uploads/profile-images/${req.file.filename}`;

            student.profileImage = profileImage;
            user.profileImage = profileImage;
        }

        // Save student and user records
        await student.save();
        await user.save();

        profileUpdated = true;

        console.log(
            "Student profile updated successfully:",
            userId
        );

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",

            student: {
                _id: student._id,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.email,
                phoneNumber: student.phoneNumber,
                location: student.location,
                addressDetails: student.addressDetails,
                profileImage: student.profileImage
            },

            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                address: user.address,
                profileImage: user.profileImage,
                role: user.role
            }
        });

    } catch (error) {
        console.error(
            "Student Profile Update Error:",
            error
        );

        await removeUploadedFile();

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Unable to update student profile."
        });
    }
};

// =====================================
// GET MY PROGRAM - STUDENT
// =====================================
const getMyProgram = async (req, res) => {
    try {
        const userId = getUserId(req);

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({
                success: false,
                message: "Invalid user authentication"
            });
        }

        const student = await Student.findOne({ userId })
            .populate("userId", "name email phone address profileImage")
            .lean();

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student record not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student program fetched successfully",
            student,
            program: {
                courseName: student.courseName || student.internshipDomain || "",
                internshipDomain: student.internshipDomain || "",
                internshipDuration: student.internshipDuration || "",
                internshipStatus: student.internshipStatus || "",
                registrationStatus: student.registrationStatus || "",
                offerLetter: student.offerLetter || null,
                studentResponse: student.studentResponse || null,
                finalVerification: student.finalVerification || null
            }
        });

    } catch (error) {
        console.error("Get My Program Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student program",
            error: error.message
        });
    }
};

module.exports = {
    // Admin Student Management
    addStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    sendStudentEmail,

    // My Program
    getMyProgram,
    getMyLetters,

    // Registration Workflow
    approveStudentRegistration,
    rejectStudentRegistration,

    // Internship Offer Workflow
    sendInternshipOfferLetter,
    respondToOffer,
    submitOfferDetails,

    // Student Verification
    verifyStudentDetails,

    // Internship Completion Letter
    generateInternshipCompletionLetter,

    // Student Profile
    updateMyProfile
    
};