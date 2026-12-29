
const express = require("express");
const router = express.Router();

// ========================================
// MIDDLEWARE IMPORTS
// ========================================

const authMiddleware = require("../middleware/authMiddleware");
const internshipUpload = require("../middleware/internshipUploadMiddleware");
const profileUpload = require("../middleware/profileUploadMiddleware");

// ========================================
// ADMIN ROLE MIDDLEWARE
// ========================================

const adminMiddleware = (req, res, next) => {
    if (req.user?.role?.toLowerCase() !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only."
        });
    }

    next();
};

// ========================================
// CONTROLLER IMPORTS
// ========================================

const {
    addStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    sendStudentEmail,
    getMyProgram,
    getMyLetters,
    approveStudentRegistration,
    rejectStudentRegistration,
    sendInternshipOfferLetter,
    respondToOffer,
    submitOfferDetails,
    verifyStudentDetails,
    generateInternshipCompletionLetter,
    updateMyProfile
} = require("../controllers/studentController");

// ========================================
// CONTROLLER DEBUG
// ========================================

console.log("===== STUDENT ROUTES DEBUG =====");
console.log("Auth:", typeof authMiddleware);
console.log("Admin approval:", typeof approveStudentRegistration);
console.log("Admin rejection:", typeof rejectStudentRegistration);
console.log("Offer letter:", typeof sendInternshipOfferLetter);
console.log("Offer response:", typeof respondToOffer);
console.log("Profile update:", typeof updateMyProfile);
console.log("================================");

// ========================================
// ADMIN STUDENT MANAGEMENT
// ========================================

router.post(
    "/students",
    authMiddleware,
    adminMiddleware,
    addStudent
);

router.get(
    "/students",
    authMiddleware,
    adminMiddleware,
    getAllStudents
);

router.get(
    "/students/:id",
    authMiddleware,
    adminMiddleware,
    getStudentById
);

router.put(
    "/students/:id",
    authMiddleware,
    adminMiddleware,
    updateStudent
);

router.delete(
    "/students/:id",
    authMiddleware,
    adminMiddleware,
    deleteStudent
);

// ========================================
// STUDENT REGISTRATION APPROVAL
// ========================================

router.patch(
    "/students/:id/approve-registration",
    (req, res, next) => {
        console.log("APPROVAL ROUTE MATCHED");
        console.log("Student ID:", req.params.id);
        console.log("Method:", req.method);
        next();
    },
    authMiddleware,
    adminMiddleware,
    approveStudentRegistration
);

router.patch(
    "/students/:id/reject-registration",
    authMiddleware,
    adminMiddleware,
    rejectStudentRegistration
);

// ========================================
// INTERNSHIP OFFER LETTER
// ========================================

router.post(
    "/students/:id/send-offer-letter",
    authMiddleware,
    adminMiddleware,
    sendInternshipOfferLetter
);

router.post(
    "/my-program/offer-response",
    authMiddleware,
    respondToOffer
);

// ========================================
// STUDENT OFFER DETAILS SUBMISSION
// ========================================

router.post(
    "/my-program/submit-offer-details",
    authMiddleware,
    internshipUpload.array("documents", 5),
    submitOfferDetails
);

// ========================================
// MY PROGRAM
// ========================================

router.get(
    "/my-program",
    authMiddleware,
    getMyProgram
);

// ========================================
// STUDENT MY LETTERS
// ========================================

router.get(
    "/my-program/letters",
    authMiddleware,
    getMyLetters
);

// ========================================
// STUDENT PROFILE UPDATE
// ========================================

router.put(
    "/my-program/profile",
    authMiddleware,
    profileUpload.single("profileImage"),
    updateMyProfile
);

// ========================================
// STUDENT DETAILS VERIFICATION
// ========================================

router.patch(
    "/students/:id/verify-details",
    authMiddleware,
    adminMiddleware,
    verifyStudentDetails
);

// ========================================
// INTERNSHIP COMPLETION LETTER
// ========================================

router.post(
    "/students/:id/generate-completion-letter",
    authMiddleware,
    adminMiddleware,
    generateInternshipCompletionLetter
);

// ========================================
// ADMIN SEND STUDENT EMAIL
// ========================================

router.post(
    "/students/:id/send-email",
    authMiddleware,
    adminMiddleware,
    sendStudentEmail
);

// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;
