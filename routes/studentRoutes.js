
const express = require("express");
const router = express.Router();

const {
    addStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    sendStudentEmail,
    getMyProgram
} = require("../controllers/studentController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Admin Student Management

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

// Admin and Student My Program

router.get(
    "/my-program",
    authMiddleware,
    getMyProgram
);

// Admin Send Student Email

router.post(
    "/students/:id/send-email",
    authMiddleware,
    adminMiddleware,
    sendStudentEmail
);

module.exports = router;
