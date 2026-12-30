
const User = require("../models/User");
const Student = require("../models/Student");
const Notification = require("../models/Notification");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const sendEmail = require("../utils/sendEmail");
const generateRegistrationLetter = require("../utils/registrationLetterGenerator");
const blacklistedTokens = require("../middleware/tokenBlacklist");

// ========================================
// EMAIL VALIDATION
// ========================================

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ========================================
// HTML ESCAPE HELPER
// ========================================

const escapeHtml = (value) => {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

// ========================================
// STUDENT REGISTRATION
// ========================================

const registerUser = async (req, res) => {
    let createdUser = null;

    try {
        const {
            name,
            email,
            password,
            firstName,
            lastName,
            gender,
            dateOfBirth,
            phoneNumber,
            location,
            addressDetails,
            candidateType,
            collegeName,
            degree,
            yearOfStudy,
            branch,
            passoutYear,
            classOrSection,
            currentStudyStatus,
            educationDescription,
            cvDetails,
            scoreType,
            score,
            internshipDuration,
            internshipDomain,
            batchName,
            experienceType,
            experienceYears,
            employmentSector,
            presentSkills,
            jobDescription,
            careerGoalDescription
        } = req.body;

        // ========================================
        // CLEAN INPUTS
        // ========================================

        const cleanEmail =
            typeof email === "string"
                ? email.trim().toLowerCase()
                : "";

        const cleanFirstName =
            typeof firstName === "string"
                ? firstName.trim()
                : "";

        const cleanLastName =
            typeof lastName === "string"
                ? lastName.trim()
                : "";

        const cleanPhone =
            typeof phoneNumber === "string"
                ? phoneNumber.trim()
                : "";

        const cleanLocation =
            typeof location === "string"
                ? location.trim()
                : "";

        const cleanName =
            `${cleanFirstName} ${cleanLastName}`.trim() ||
            (typeof name === "string" ? name.trim() : "");

        // ========================================
        // REQUIRED FIELD VALIDATION
        // ========================================

        if (
            !cleanFirstName ||
            !cleanLastName ||
            !cleanEmail ||
            !password ||
            !gender ||
            !dateOfBirth ||
            !cleanPhone ||
            !cleanLocation ||
            !candidateType ||
            !experienceType ||
            !internshipDuration ||
            !internshipDomain
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required registration fields"
            });
        }

        // ========================================
        // NAME VALIDATION
        // ========================================

        if (cleanName.length < 3) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid full name"
            });
        }

        // ========================================
        // EMAIL VALIDATION
        // ========================================

        if (!emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address"
            });
        }

        // ========================================
        // PHONE VALIDATION
        // ========================================

        if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 10-digit Indian mobile number"
            });
        }

        // ========================================
        // PASSWORD VALIDATION
        // ========================================

        if (
            typeof password !== "string" ||
            password.length < 6
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters"
            });
        }

        // ========================================
        // DATE VALIDATION
        // ========================================

        const dob = new Date(dateOfBirth);

        if (Number.isNaN(dob.getTime()) || dob >= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid date of birth"
            });
        }

        // ========================================
        // ADDRESS VALIDATION
        // ========================================

        const cleanAddressDetails = {
            address:
                typeof addressDetails?.address === "string"
                    ? addressDetails.address.trim()
                    : "",

            city:
                typeof addressDetails?.city === "string"
                    ? addressDetails.city.trim()
                    : "",

            state:
                typeof addressDetails?.state === "string"
                    ? addressDetails.state.trim()
                    : "",

            pincode:
                typeof addressDetails?.pincode === "string"
                    ? addressDetails.pincode.trim()
                    : ""
        };

        if (
            cleanAddressDetails.pincode &&
            !/^\d{6}$/.test(cleanAddressDetails.pincode)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 6-digit pincode"
            });
        }

        // ========================================
        // EDUCATION VALIDATION
        // ========================================

        const allowedStudyStatuses = [
            "Currently Studying",
            "Graduated",
            "Completed",
            "Working",
            "Other",
            ""
        ];

        const cleanStudyStatus =
            typeof currentStudyStatus === "string"
                ? currentStudyStatus.trim()
                : "";

        if (!allowedStudyStatuses.includes(cleanStudyStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid current study status"
            });
        }

        const cleanPassoutYear =
            passoutYear !== undefined && passoutYear !== ""
                ? Number(passoutYear)
                : undefined;

        if (
            cleanPassoutYear !== undefined &&
            (
                !Number.isInteger(cleanPassoutYear) ||
                cleanPassoutYear < 1900 ||
                cleanPassoutYear > 2200
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid pass-out year"
            });
        }

        // ========================================
        // CV DETAILS
        // ========================================

        const cleanCVDetails = {
            fileName:
                typeof cvDetails?.fileName === "string"
                    ? cvDetails.fileName.trim()
                    : "",

            fileUrl:
                typeof cvDetails?.fileUrl === "string"
                    ? cvDetails.fileUrl.trim()
                    : "",

            uploadedAt: cvDetails?.uploadedAt || null
        };

        // ========================================
        // INTERNSHIP DOMAIN VALIDATION
        // ========================================

        const domainAliases = {
            MERN: "Full Stack MERN",
            MEAN: "Full Stack MEAN",
            Python: "Full Stack Python",
            Java: "Full Stack Java",
            "React JS": "React JS Development"
        };

        const cleanInternshipDomain =
            domainAliases[internshipDomain] || internshipDomain;

        const allowedDomains = [
            "React JS Development",
            "Full Stack Python",
            "Full Stack Java",
            "Full Stack MERN",
            "Full Stack MEAN"
        ];

        if (!allowedDomains.includes(cleanInternshipDomain)) {
            return res.status(400).json({
                success: false,
                message: "Invalid internship domain"
            });
        }

        // ========================================
        // DUPLICATE EMAIL CHECK
        // ========================================

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const existingStudent = await Student.findOne({
            email: cleanEmail
        });

        if (existingStudent) {
            return res.status(409).json({
                success: false,
                message: "Student registration already exists for this email"
            });
        }

        // ========================================
        // PASSWORD HASHING
        // ========================================

        const hashedPassword = await bcrypt.hash(password, 10);

        // ========================================
        // CREATE USER
        // ========================================

        createdUser = await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword,
            phone: cleanPhone,
            address: cleanLocation,
            role: "student",
            registrationStatus: "Pending"
        });

        // ========================================
        // CREATE STUDENT
        // ========================================

        const student = await Student.create({
            firstName: cleanFirstName,
            lastName: cleanLastName,
            gender,
            dateOfBirth: dob,

            phoneNumber: cleanPhone,
            email: cleanEmail,
            location: cleanLocation,

            addressDetails: cleanAddressDetails,

            candidateType,

            // Education
            collegeName: collegeName || "",
            degree: degree || "",
            yearOfStudy: yearOfStudy || "",
            branch: branch || "",
            passoutYear: cleanPassoutYear,
            classOrSection: classOrSection || "",
            currentStudyStatus: cleanStudyStatus,
            educationDescription: educationDescription || "",

            // CV metadata
            cvDetails: cleanCVDetails,

            // Academic details
            scoreType: scoreType || undefined,

            score:
                score !== undefined && score !== ""
                    ? Number(score)
                    : undefined,

            // Internship
            internshipDuration,
            internshipDomain: cleanInternshipDomain,
            batchName: batchName || "",
            internshipStatus: "Upcoming",

            // Experience
            experienceType,

            experienceYears:
                experienceYears !== undefined && experienceYears !== ""
                    ? Number(experienceYears)
                    : 0,

            employmentSector: employmentSector || undefined,

            presentSkills: Array.isArray(presentSkills)
                ? presentSkills
                : [],

            jobDescription: jobDescription || "",
            careerGoalDescription: careerGoalDescription || "",

            userId: createdUser._id,

            registrationStatus: "Pending",
            emailVerified: false,
            mobileVerified: false,

            createdBy: null,
            organizationName: "TAiM The AI Mentors"
        });

        // ========================================
        // GET ADMIN ACCOUNTS
        // ========================================

        const admins = await User.find({
            role: "admin"
        }).select("_id email name");

        // ========================================
        // ADMIN NOTIFICATIONS
        // ========================================

        if (admins.length > 0) {
            try {
                await Notification.insertMany(
                    admins.map((admin) => ({
                        recipient: admin._id,
                        sender: createdUser._id,
                        title: "New Student Registration",
                        message:
                            `${cleanName} submitted a new internship registration. ` +
                            "Please review the application.",
                        type: "registration",
                        relatedId: student._id
                    }))
                );
            } catch (notificationError) {
                console.error(
                    "Admin notification error:",
                    notificationError.message
                );
            }
        }

        // ========================================
        // REGISTRATION PDF + CONGRATULATIONS EMAIL
        // ========================================

        try {
            const registrationPDF =
                await generateRegistrationLetter(student);

            if (
                !Buffer.isBuffer(registrationPDF) ||
                registrationPDF.length === 0
            ) {
                throw new Error(
                    "Registration confirmation PDF generation failed"
                );
            }

            const emailSubject =
                "Congratulations! Welcome to TAiM Connect - Registration Confirmation";

            const emailText = `
Dear ${cleanName},

Congratulations and a warm welcome to TAiM The AI Mentors!

We are delighted to confirm that your internship registration has been received successfully.

REGISTRATION DETAILS

Student Name: ${cleanName}
Registration ID: ${student._id}
Email: ${cleanEmail}
Internship Domain: ${cleanInternshipDomain}
Internship Duration: ${internshipDuration}
Registration Status: Pending Admin Approval

WHAT HAPPENS NEXT?

Our administrative team will review your registration.
Once your application is approved, you will receive a separate approval notification through your registered email address.

Please keep checking your inbox for further updates from TAiM The AI Mentors.

We wish you a successful and rewarding learning journey.

Once again, congratulations and welcome to the TAiM Connect community!

Warm Regards,
Priyanka Kothapalli
AI Mentor
TAiM The AI Mentors
            `;

            const safeName = escapeHtml(cleanName);
            const safeEmail = escapeHtml(cleanEmail);
            const safeDomain = escapeHtml(cleanInternshipDomain);
            const safeDuration = escapeHtml(internshipDuration);
            const safeRegistrationId = escapeHtml(student._id);

            const emailHtml = `
<div style="
    font-family: Arial, sans-serif;
    line-height: 1.7;
    color: #333;
    max-width: 650px;
    margin: auto;
    padding: 20px;
">

    <h2 style="color: #222;">
        Congratulations &amp; Welcome to TAiM Connect!
    </h2>

    <p>Dear <strong>${safeName}</strong>,</p>

    <p>
        Congratulations and a warm welcome to
        <strong>TAiM The AI Mentors!</strong>
    </p>

    <p>
        We are delighted to confirm that your internship
        registration has been received successfully.
    </p>

    <h3>Registration Details</h3>

    <table style="
        width: 100%;
        border-collapse: collapse;
    ">
        <tr>
            <td style="padding: 9px; border: 1px solid #ddd;">
                <strong>Student Name</strong>
            </td>
            <td style="padding: 9px; border: 1px solid #ddd;">
                ${safeName}
            </td>
        </tr>

        <tr>
            <td style="padding: 9px; border: 1px solid #ddd;">
                <strong>Registration ID</strong>
            </td>
            <td style="padding: 9px; border: 1px solid #ddd;">
                ${safeRegistrationId}
            </td>
        </tr>

        <tr>
            <td style="padding: 9px; border: 1px solid #ddd;">
                <strong>Email</strong>
            </td>
            <td style="padding: 9px; border: 1px solid #ddd;">
                ${safeEmail}
            </td>
        </tr>

        <tr>
            <td style="padding: 9px; border: 1px solid #ddd;">
                <strong>Internship Domain</strong>
            </td>
            <td style="padding: 9px; border: 1px solid #ddd;">
                ${safeDomain}
            </td>
        </tr>

        <tr>
            <td style="padding: 9px; border: 1px solid #ddd;">
                <strong>Duration</strong>
            </td>
            <td style="padding: 9px; border: 1px solid #ddd;">
                ${safeDuration}
            </td>
        </tr>

        <tr>
            <td style="padding: 9px; border: 1px solid #ddd;">
                <strong>Registration Status</strong>
            </td>
            <td style="padding: 9px; border: 1px solid #ddd;">
                Pending Admin Approval
            </td>
        </tr>
    </table>

    <h3>What Happens Next?</h3>

    <p>
        Our administrative team will review your registration.
        Once your application is approved, you will receive
        a separate approval notification through your
        registered email address.
    </p>

    <p>
        Please keep checking your inbox for further updates
        from TAiM The AI Mentors.
    </p>

    <p>
        We wish you a successful and rewarding learning journey.
    </p>

    <p>
        Once again, congratulations and welcome to the
        <strong>TAiM Connect community!</strong>
    </p>

    <p>
        Warm Regards,<br/>
        <strong>Priyanka Kothapalli</strong><br/>
        AI Mentor<br/>
        TAiM The AI Mentors
    </p>

    <hr/>

    <p style="font-size: 12px; color: #777;">
        This is an automated registration confirmation email.
    </p>

</div>
            `;

            await sendEmail(
                cleanEmail,
                emailSubject,
                emailText,
                emailHtml,
                [
                    {
                        filename: "TAiM-Registration-Confirmation.pdf",
                        content: registrationPDF,
                        contentType: "application/pdf"
                    }
                ]
            );

            console.log(
                "Registration welcome email and PDF sent successfully:",
                cleanEmail
            );

        } catch (emailError) {
            console.error(
                "Registration welcome email/PDF error:",
                emailError
            );
        }

        // ========================================
        // ADMIN EMAIL NOTIFICATIONS
        // ========================================

        for (const admin of admins) {
            if (!admin.email) continue;

            try {
                await sendEmail(
                    admin.email,
                    "New Internship Registration - TAiM The AI Mentors",

                    `A new student has registered.

Name: ${cleanName}
Email: ${cleanEmail}
Phone: ${cleanPhone}
Internship: ${cleanInternshipDomain}
Duration: ${internshipDuration}

Please log in to TAiM Connect and review the application.`,

                    `<div style="font-family:Arial,sans-serif;line-height:1.6">
                        <h2>New Internship Registration</h2>
                        <p>A new student has submitted an application.</p>
                        <p><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
                        <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
                        <p><strong>Phone:</strong> ${escapeHtml(cleanPhone)}</p>
                        <p><strong>Internship:</strong> ${escapeHtml(cleanInternshipDomain)}</p>
                        <p><strong>Duration:</strong> ${escapeHtml(internshipDuration)}</p>
                        <p>Please log in to TAiM Connect to review the application.</p>
                        <strong>TAiM The AI Mentors</strong>
                    </div>`
                );

            } catch (emailError) {
                console.error(
                    `Admin email failed for ${admin.email}:`,
                    emailError.message
                );
            }
        }

        // ========================================
        // REGISTRATION SUCCESS RESPONSE
        // ========================================

        return res.status(201).json({
            success: true,
            message:
                "Registration submitted successfully. Please wait for admin approval.",

            user: {
                id: createdUser._id,
                name: createdUser.name,
                email: createdUser.email,
                role: createdUser.role,
                registrationStatus: createdUser.registrationStatus
            },

            student: {
                id: student._id,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.email,
                addressDetails: student.addressDetails,
                degree: student.degree,
                classOrSection: student.classOrSection,
                currentStudyStatus: student.currentStudyStatus,
                educationDescription: student.educationDescription,
                cvDetails: student.cvDetails,
                internshipDomain: student.internshipDomain,
                internshipDuration: student.internshipDuration,
                registrationStatus: student.registrationStatus
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        // ========================================
        // CLEANUP INCOMPLETE REGISTRATION
        // ========================================

        if (createdUser) {
            try {
                await Student.deleteOne({
                    userId: createdUser._id
                });

                await User.deleteOne({
                    _id: createdUser._id
                });

            } catch (cleanupError) {
                console.error(
                    "Registration cleanup error:",
                    cleanupError.message
                );
            }
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed. Please try again."
        });
    }
};

// ========================================
// USER LOGIN
// ========================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // ========================================
        // REGISTRATION STATUS CHECK
        // ========================================

        const status = user.registrationStatus || "Approved";

        if (status === "Pending") {
            return res.status(403).json({
                success: false,
                status: "Pending",
                message: "Your registration is awaiting admin approval."
            });
        }

        if (status === "Rejected") {
            return res.status(403).json({
                success: false,
                status: "Rejected",
                message:
                    "Your registration has been rejected. Please contact the administrator."
            });
        }

        // ========================================
        // JWT TOKEN
        // ========================================

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                registrationStatus: status
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });
    }
};

// ========================================
// USER LOGOUT
// ========================================

const logoutUser = async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required"
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
        }

        // Verify the blacklist module supports Set.add()
        if (
            !blacklistedTokens ||
            typeof blacklistedTokens.add !== "function"
        ) {
            throw new Error(
                "Token blacklist module does not support add()"
            );
        }

        blacklistedTokens.add(token);

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });

    } catch (error) {
        console.error("Logout Error:", error);

        return res.status(500).json({
            success: false,
            message: "Logout failed"
        });
    }
};

// ========================================
// EXPORT AUTH CONTROLLERS
// ========================================

module.exports = {
    registerUser,
    loginUser,
    logoutUser
};
