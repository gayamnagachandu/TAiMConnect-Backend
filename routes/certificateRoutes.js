
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    issueCertificate,
    getMyCertificates,
    getAllCertificates,
    downloadCertificate,
    verifyCertificate
} = require("../controllers/certificateController");

// Public: Verify Certificate (No Login Required)
router.get("/verify/:certificateId", verifyCertificate);

// Admin: Issue Certificate
router.post("/", authMiddleware, issueCertificate);

// Student: View My Certificates
router.get("/my", authMiddleware, getMyCertificates);

// Student: Download Certificate PDF
router.get(
    "/download/:certificateId",
    authMiddleware,
    downloadCertificate
);

// Admin: View All Certificates
router.get("/", authMiddleware, getAllCertificates);

module.exports = router;
