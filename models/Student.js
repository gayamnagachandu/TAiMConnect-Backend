
const mongoose = require("mongoose");

// =====================================
// SUPPORTING DOCUMENT SCHEMA
// =====================================

const studentDocumentSchema = new mongoose.Schema(
    {
        documentType: {
            type: String,
            required: true,
            trim: true
        },
        fileName: {
            type: String,
            default: ""
        },
        fileUrl: {
            type: String,
            required: true
        },
        uploadedAt: {
            type: Date,
            default: Date.now
        },
        verificationStatus: {
            type: String,
            enum: ["Pending", "Verified", "Rejected"],
            default: "Pending"
        },
        remarks: {
            type: String,
            trim: true,
            default: ""
        }
    },
    { _id: true }
);

// =====================================
// OFFER SUBMISSION SCHEMA
// =====================================

const offerSubmissionSchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: [
                "Not Submitted",
                "Pending Verification",
                "Correction Required",
                "Resubmitted",
                "Verified",
                "Rejected"
            ],
            default: "Not Submitted"
        },
        submittedAt: {
            type: Date,
            default: null
        },
        lastUpdatedAt: {
            type: Date,
            default: null
        },
        additionalDetails: {
            currentAddress: {
                type: String,
                trim: true,
                default: ""
            },
            emergencyContactName: {
                type: String,
                trim: true,
                default: ""
            },
            emergencyContactNumber: {
                type: String,
                trim: true,
                default: ""
            },
            additionalInformation: {
                type: String,
                trim: true,
                default: ""
            }
        },
        documents: {
            type: [studentDocumentSchema],
            default: []
        },
        adminRemarks: {
            type: String,
            trim: true,
            default: ""
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        }
    },
    { _id: false }
);

// =====================================
// AUDIT HISTORY SCHEMA
// =====================================

const auditHistorySchema = new mongoose.Schema(
    {
        action: {
            type: String,
            required: true,
            trim: true
        },
        remarks: {
            type: String,
            default: ""
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        performedAt: {
            type: Date,
            default: Date.now
        }
    },
    { _id: true }
);

// =====================================
// STUDENT LETTER SCHEMA
// =====================================

const studentLetterSchema = new mongoose.Schema(
    {
        letterType: {
            type: String,
            required: true,
            enum: [
                "REGISTRATION_CONFIRMATION",
                "OFFER",
                "JOINING",
                "COMPLETION",
                "EXPERIENCE",
                "COMPLETION_CERTIFICATE"
            ]
        },
        letterNumber: {
            type: String,
            required: true,
            trim: true
        },
        generated: {
            type: Boolean,
            default: true
        },
        generatedAt: {
            type: Date,
            default: Date.now
        },
        generatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        documentUrl: {
            type: String,
            default: ""
        },
        fileName: {
            type: String,
            default: ""
        },
        emailStatus: {
            type: String,
            enum: ["Not Sent", "Sent", "Failed"],
            default: "Not Sent"
        },
        emailSentAt: {
            type: Date,
            default: null
        },
        emailMessageId: {
            type: String,
            default: ""
        },
        emailError: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

// =====================================
// MAIN STUDENT SCHEMA
// =====================================

const studentSchema = new mongoose.Schema(
    {
        // =====================================
        // 1. PERSONAL DETAILS
        // =====================================

        firstName: {
            type: String,
            required: [true, "First name is required"],
            trim: true
        },
        lastName: {
            type: String,
            required: [true, "Last name is required"],
            trim: true
        },
        gender: {
            type: String,
            required: [true, "Gender is required"],
            enum: ["Male", "Female", "Other"]
        },
        dateOfBirth: {
            type: Date,
            required: [true, "Date of birth is required"]
        },

        // =====================================
        // 2. CONTACT DETAILS
        // =====================================

        phoneNumber: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please enter a valid email"
            ]
        },

        // Existing location field preserved
        location: {
            type: String,
            required: [true, "Location is required"],
            trim: true
        },

        // Structured address details
        addressDetails: {
            address: {
                type: String,
                trim: true,
                default: ""
            },
            city: {
                type: String,
                trim: true,
                default: ""
            },
            state: {
                type: String,
                trim: true,
                default: ""
            },
            pincode: {
                type: String,
                trim: true,
                default: ""
            }
        },

        profileImage: {
            type: String,
            default: ""
        },

        // =====================================
        // 3. EMAIL AND MOBILE VERIFICATION
        // =====================================

        emailVerified: {
            type: Boolean,
            default: false
        },
        mobileVerified: {
            type: Boolean,
            default: false
        },

        emailOtpHash: {
            type: String,
            default: "",
            select: false
        },
        emailOtpExpiry: {
            type: Date,
            default: null,
            select: false
        },
        mobileOtpHash: {
            type: String,
            default: "",
            select: false
        },
        mobileOtpExpiry: {
            type: Date,
            default: null,
            select: false
        },

        // =====================================
        // 4. CANDIDATE DETAILS
        // =====================================

        candidateType: {
            type: String,
            required: [true, "Candidate type is required"],
            enum: ["College Student", "Job Seeker"]
        },

        // =====================================
        // 5. EDUCATION DETAILS
        // =====================================

        collegeName: {
            type: String,
            trim: true,
            default: ""
        },
        degree: {
            type: String,
            trim: true,
            default: ""
        },
        yearOfStudy: {
            type: String,
            trim: true,
            default: ""
        },
        branch: {
            type: String,
            trim: true,
            default: ""
        },
        classOrSection: {
            type: String,
            trim: true,
            default: ""
        },
        passoutYear: {
            type: Number,
            min: 1900,
            max: 2200
        },
        currentStudyStatus: {
            type: String,
            enum: [
                "Currently Studying",
                "Graduated",
                "Completed",
                "Working",
                "Other",
                ""
            ],
            default: ""
        },
        educationDescription: {
            type: String,
            trim: true,
            default: ""
        },

        // =====================================
        // 6. ACADEMIC DETAILS
        // =====================================

        scoreType: {
            type: String,
            enum: ["CGPA", "GPA", "Percentage"]
        },
        score: {
            type: Number,
            min: 0
        },

        // =====================================
        // 7. CV / RESUME DETAILS
        // =====================================

        cvDetails: {
            fileName: {
                type: String,
                default: ""
            },
            fileUrl: {
                type: String,
                default: ""
            },
            uploadedAt: {
                type: Date,
                default: null
            }
        },

        // =====================================
        // 8. INTERNSHIP DETAILS
        // =====================================

        internshipDuration: {
            type: String,
            required: [true, "Internship duration is required"],
            enum: ["3 Months", "6 Months"]
        },
        internshipDomain: {
            type: String,
            required: [true, "Internship domain is required"],
            enum: [
                "React JS Development",
                "Full Stack Python",
                "Full Stack Java",
                "Full Stack MERN",
                "Full Stack MEAN"
            ]
        },

        // =====================================
        // 9. MY PROGRAM DETAILS
        // =====================================

        joiningDate: {
            type: Date,
            default: null
        },
        internshipEndDate: {
            type: Date,
            default: null
        },
        batchName: {
            type: String,
            trim: true,
            default: ""
        },
        internshipStatus: {
            type: String,
            enum: [
                "Upcoming",
                "Active",
                "Completed",
                "On Hold"
            ],
            default: "Upcoming"
        },

        // =====================================
        // 10. SKILLS
        // =====================================

        presentSkills: {
            type: [String],
            default: []
        },

        // =====================================
        // 11. EXPERIENCE DETAILS
        // =====================================

        experienceType: {
            type: String,
            required: [true, "Experience type is required"],
            enum: ["Fresher", "Experienced"],
            default: "Fresher"
        },
        experienceYears: {
            type: Number,
            min: 0,
            default: 0
        },
        employmentSector: {
            type: String,
            enum: ["IT", "Non-IT"]
        },

        // =====================================
        // 12. JOB DETAILS
        // =====================================

        jobDescription: {
            type: String,
            trim: true,
            default: ""
        },

        // =====================================
        // 13. CAREER DETAILS
        // =====================================

        careerGoalDescription: {
            type: String,
            trim: true,
            default: ""
        },

        // =====================================
        // 14. STUDENT LOGIN ACCOUNT
        // =====================================

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // =====================================
        // 15. REGISTRATION AND ADMIN APPROVAL
        // =====================================

        registrationStatus: {
            type: String,
            enum: ["Pending", "Approved", "Rejected"],
            default: "Pending"
        },
        rejectionReason: {
            type: String,
            trim: true,
            default: ""
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },

        // =====================================
        // 16. INTERNSHIP OFFER LETTER
        // =====================================

        offerLetter: {
            letterNumber: {
                type: String,
                default: ""
            },
            sent: {
                type: Boolean,
                default: false
            },
            sentAt: {
                type: Date,
                default: null
            },
            emailStatus: {
                type: String,
                enum: ["Not Sent", "Sent", "Failed"],
                default: "Not Sent"
            },
            documentUrl: {
                type: String,
                default: ""
            },
            internshipType: {
                type: String,
                default: "Unpaid - No Stipend"
            },
            emailMessageId: {
                type: String,
                default: ""
            },
            emailError: {
                type: String,
                default: ""
            }
        },

        // =====================================
        // 17. STUDENT OFFER RESPONSE
        // =====================================

        studentResponse: {
            status: {
                type: String,
                enum: [
                    "Not Sent",
                    "Pending",
                    "Accepted",
                    "Declined",
                    "No Response"
                ],
                default: "Not Sent"
            },
            responseDeadline: {
                type: Date,
                default: null
            },
            respondedAt: {
                type: Date,
                default: null
            },
            noResponseMarkedAt: {
                type: Date,
                default: null
            }
        },

        // =====================================
        // 18. STUDENT DETAILS AND DOCUMENTS
        // =====================================

        offerSubmission: {
            type: offerSubmissionSchema,
            default: () => ({})
        },

        // =====================================
        // 19. FINAL ADMIN VERIFICATION
        // =====================================

        finalVerification: {
            status: {
                type: String,
                enum: [
                    "Not Started",
                    "Pending",
                    "Verified",
                    "Correction Required",
                    "Rejected"
                ],
                default: "Not Started"
            },
            remarks: {
                type: String,
                trim: true,
                default: ""
            },
            verifiedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                default: null
            },
            verifiedAt: {
                type: Date,
                default: null
            }
        },

        // =====================================
        // 20. INTERNSHIP COMPLETION LETTER
        // =====================================

        completionLetter: {
            letterNumber: {
                type: String,
                default: ""
            },
            generated: {
                type: Boolean,
                default: false
            },
            generatedAt: {
                type: Date,
                default: null
            },
            documentUrl: {
                type: String,
                default: ""
            },
            generatedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                default: null
            }
        },

        // =====================================
        // 21. ALL SIX STUDENT LETTERS
        // =====================================

        letters: {
            type: [studentLetterSchema],
            default: []
        },

        // =====================================
        // 22. AUDIT HISTORIES
        // =====================================

        registrationHistory: {
            type: [auditHistorySchema],
            default: []
        },
        offerHistory: {
            type: [auditHistorySchema],
            default: []
        },
        verificationHistory: {
            type: [auditHistorySchema],
            default: []
        },
        completionHistory: {
            type: [auditHistorySchema],
            default: []
        },

        // =====================================
        // 23. ORGANIZATION
        // =====================================

        organizationName: {
            type: String,
            default: "TAiM The AI Mentors"
        },

        // =====================================
        // 24. ADMIN WHO CREATED THIS RECORD
        // =====================================

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

// =====================================
// DATABASE INDEXES
// =====================================

studentSchema.index(
    { userId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            userId: { $type: "objectId" }
        },
        name: "unique_student_userId"
    }
);

studentSchema.index({
    registrationStatus: 1,
    createdAt: -1
});

studentSchema.index({
    "studentResponse.status": 1
});

studentSchema.index({
    "studentResponse.responseDeadline": 1
});

studentSchema.index({
    "offerSubmission.status": 1
});

studentSchema.index({
    "finalVerification.status": 1
});

studentSchema.index({
    internshipStatus: 1
});

studentSchema.index({
    "completionLetter.generated": 1
});

studentSchema.index({
    "letters.letterType": 1
});

studentSchema.index({
    "letters.letterNumber": 1
});

studentSchema.index({
    emailVerified: 1,
    mobileVerified: 1
});

// =====================================
// EXPORT MODEL
// =====================================

module.exports = mongoose.model("Student", studentSchema);
