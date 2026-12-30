
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Separate internship document upload folder
const uploadPath = path.join(__dirname, "../uploads/internship-documents");

if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() +
            "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName);
    }
});

const allowedTypes = [
    ".pdf",
    ".jpg",
    ".jpeg",
    ".png",
    ".doc",
    ".docx"
];

const fileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!allowedTypes.includes(extension)) {
        return cb(
            new Error("Only PDF, JPG, PNG, DOC and DOCX files are allowed")
        );
    }

    cb(null, true);
};

const internshipUpload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    }
});

module.exports = internshipUpload;
