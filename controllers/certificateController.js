
const mongoose = require("mongoose");
const Certificate = require("../models/Certificate");
const Student = require("../models/Student");
const StudentAssignment = require("../models/StudentAssignment");
const generateCertificatePDF = require("../utils/certificateGenerator");

// Admin: Issue Certificate
const issueCertificate = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can issue certificates"
            });
        }

        const { studentId, completionDate } = req.body;

        if (!studentId || !completionDate) {
            return res.status(400).json({
                success: false,
                message: "Student ID and completion date are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        // Find Student Details
        const student = await Student.findById(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // Automatically Get Domain Name
        const courseName = student.internshipDomain;

        if (!courseName) {
            return res.status(400).json({
                success: false,
                message: "Student domain is not available"
            });
        }

        // Check Approved Assignment
        const approvedAssignment = await StudentAssignment.findOne({
            studentId,
            status: "Approved"
        });

        if (!approvedAssignment) {
            return res.status(400).json({
                success: false,
                message: "Student must have at least one approved assignment"
            });
        }

        // Check Duplicate Certificate
        const existingCertificate = await Certificate.findOne({
            studentId,
            courseName
        });

        if (existingCertificate) {
            return res.status(409).json({
                success: false,
                message: "Certificate already issued for this domain"
            });
        }

        // Validate Completion Date
        const parsedCompletionDate = new Date(completionDate);

        if (Number.isNaN(parsedCompletionDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid completion date"
            });
        }

        // Generate Certificate ID
        const certificateId =
            "TAIM-" +
            new mongoose.Types.ObjectId().toString().toUpperCase();

        // Create Certificate
        const certificate = await Certificate.create({
            studentId,
            certificateId,
            studentName:
                `${student.firstName} ${student.lastName}`.trim(),
            courseName,
            completionDate: parsedCompletionDate,
            issuedBy: req.user.id
        });

        return res.status(201).json({
            success: true,
            message: "Certificate issued successfully",
            certificate
        });

    } catch (error) {
        console.error("Issue Certificate Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Student: View My Certificates
const getMyCertificates = async (req, res) => {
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

        const certificates = await Certificate.find({
            studentId: student._id
        }).sort({ issueDate: -1 });

        return res.status(200).json({
            success: true,
            count: certificates.length,
            certificates
        });

    } catch (error) {
        console.error("Get My Certificates Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Admin: View All Certificates
const getAllCertificates = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can access this API"
            });
        }

        const certificates = await Certificate.find()
            .populate(
                "studentId",
                "firstName lastName email batchName internshipDomain"
            )
            .populate("issuedBy", "name email")
            .sort({ issueDate: -1 });

        return res.status(200).json({
            success: true,
            count: certificates.length,
            certificates
        });

    } catch (error) {
        console.error("Get All Certificates Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Student: Download Certificate PDF
const downloadCertificate = async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can download certificates"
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

        const certificate = await Certificate.findOne({
            certificateId: req.params.certificateId,
            studentId: student._id
        });

        if (!certificate) {
            return res.status(404).json({
                success: false,
                message: "Certificate not found"
            });
        }

        const pdfBuffer = await generateCertificatePDF(certificate);

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${certificate.certificateId}.pdf"`
        );

        return res.status(200).send(pdfBuffer);

    } catch (error) {
        console.error("Download Certificate Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to download certificate"
        });
    }
};

// Public: Verify Certificate
const verifyCertificate = async (req, res) => {
    try {
        const { certificateId } = req.params;

        if (!certificateId) {
            return res.status(400).json({
                success: false,
                message: "Certificate ID is required"
            });
        }

        const certificate = await Certificate.findOne({
            certificateId: certificateId.trim()
        }).select(
            "certificateId studentName courseName completionDate issueDate"
        );

        if (!certificate) {
            return res.status(404).json({
                success: false,
                verificationStatus: "Invalid",
                message: "Certificate not found. This certificate is not valid."
            });
        }

        return res.status(200).json({
            success: true,
            verificationStatus: "Valid",
            message: "Certificate verified successfully",
            certificate: {
                certificateId: certificate.certificateId,
                studentName: certificate.studentName,
                courseName: certificate.courseName,
                completionDate: certificate.completionDate,
                issueDate: certificate.issueDate
            }
        });

    } catch (error) {
        console.error("Verify Certificate Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify certificate"
        });
    }
};

module.exports = {
    issueCertificate,
    getMyCertificates,
    getAllCertificates,
    downloadCertificate,
    verifyCertificate
};
