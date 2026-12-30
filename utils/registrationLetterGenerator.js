
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const LOGO_PATH = path.join(__dirname, "../uploads/taim-logo.png");

// ========================================
// DATE FORMAT
// ========================================

const formatDate = (date) => {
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

// ========================================
// VALIDATE IMAGE FORMAT
// ========================================

const isValidImage = (filePath) => {
    try {
        if (!fs.existsSync(filePath)) {
            return false;
        }

        const buffer = fs.readFileSync(filePath);

        if (buffer.length < 8) {
            return false;
        }

        // PNG signature
        const isPNG =
            buffer[0] === 0x89 &&
            buffer[1] === 0x50 &&
            buffer[2] === 0x4E &&
            buffer[3] === 0x47 &&
            buffer[4] === 0x0D &&
            buffer[5] === 0x0A &&
            buffer[6] === 0x1A &&
            buffer[7] === 0x0A;

        // JPEG signature
        const isJPEG =
            buffer[0] === 0xFF &&
            buffer[1] === 0xD8 &&
            buffer[2] === 0xFF;

        return isPNG || isJPEG;

    } catch (error) {
        console.error("Logo validation error:", error.message);
        return false;
    }
};

// ========================================
// GENERATE REGISTRATION CONFIRMATION PDF
// ========================================

const generateRegistrationLetter = (student) => {
    return new Promise((resolve, reject) => {
        try {
            if (!student) {
                return reject(
                    new Error("Student details are required to generate registration letter.")
                );
            }

            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 55,
                    bottom: 55,
                    left: 55,
                    right: 55
                },
                bufferPages: true
            });

            const chunks = [];

            doc.on("data", (chunk) => {
                chunks.push(chunk);
            });

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", (error) => {
                reject(error);
            });

            // ========================================
            // STUDENT DETAILS
            // ========================================

            const studentName =
                `${student.firstName || ""} ${student.lastName || ""}`.trim()
                || student.name
                || "Student";

            const letterNumber =
                `TAIM-REG-${String(student._id || Date.now())
                    .slice(-8)
                    .toUpperCase()}`;

            const registrationDate = formatDate(
                student.createdAt || new Date()
            );

            // ========================================
            // HEADER / LOGO
            // ========================================

            if (isValidImage(LOGO_PATH)) {
                try {
                    doc.image(LOGO_PATH, 55, 35, {
                        fit: [120, 65]
                    });
                } catch (error) {
                    console.error(
                        "Unable to add TAiM logo to registration PDF:",
                        error.message
                    );
                }
            } else {
                console.warn(
                    "TAiM logo missing or invalid. Generating PDF without logo."
                );

                doc.font("Helvetica-Bold")
                    .fontSize(18)
                    .text("TAiM THE AI MENTORS", 55, 45, {
                        align: "center"
                    });
            }

            // ========================================
            // LETTER TITLE
            // ========================================

            doc.font("Helvetica-Bold")
                .fontSize(19)
                .text("REGISTRATION CONFIRMATION", 55, 125, {
                    align: "center"
                });

            doc.moveDown(1.5);

            // ========================================
            // LETTER INFORMATION
            // ========================================

            doc.font("Helvetica")
                .fontSize(10)
                .text(`Letter Number: ${letterNumber}`, {
                    align: "right"
                });

            doc.text(`Registration Date: ${registrationDate}`, {
                align: "right"
            });

            doc.moveDown(2);

            // ========================================
            // GREETING
            // ========================================

            doc.font("Helvetica-Bold")
                .fontSize(12)
                .text(`Dear ${studentName},`);

            doc.moveDown();

            doc.font("Helvetica")
                .fontSize(11)
                .text(
                    "Congratulations and a warm welcome to TAiM The AI Mentors!"
                );

            doc.moveDown();

            doc.text(
                "We are delighted that you have taken the first step towards your learning and professional development by registering with TAiM The AI Mentors."
            );

            doc.moveDown();

            doc.text(
                "Your internship registration has been successfully received. Thank you for choosing TAiM Connect as a part of your learning journey."
            );

            doc.moveDown();

            // ========================================
            // REGISTRATION DETAILS
            // ========================================

            doc.font("Helvetica-Bold")
                .text("Registration Details");

            doc.moveDown(0.7);

            doc.font("Helvetica")
                .text(`Student Name: ${studentName}`)
                .text(`Registration ID: ${student._id || "Not specified"}`)
                .text(`Email: ${student.email || "Not specified"}`)
                .text(
                    `Internship Domain: ${student.internshipDomain || "Not specified"}`
                )
                .text(
                    `Internship Duration: ${student.internshipDuration || "Not specified"}`
                )
                .text("Registration Status: Pending Admin Approval");

            doc.moveDown(1.5);

            // ========================================
            // NEXT STEPS
            // ========================================

            doc.font("Helvetica-Bold")
                .text("What happens next?");

            doc.moveDown(0.7);

            doc.font("Helvetica")
                .text(
                    "Our administrative team will review your registration. Once your application has been reviewed, you will receive an update through your registered email address."
                );

            doc.moveDown();

            doc.text(
                "Please keep an eye on your inbox for further updates and important communication from TAiM The AI Mentors."
            );

            doc.moveDown();

            doc.text(
                "We wish you a successful and rewarding learning journey. Once again, congratulations and welcome to the TAiM Connect community!"
            );

            doc.moveDown(2);

            // ========================================
            // SIGNATURE
            // ========================================

            doc.font("Helvetica-Bold")
                .text("Warm Regards,");

            doc.moveDown(0.5);

            doc.text("Priyanka Kothapalli");

            doc.font("Helvetica")
                .text("AI Mentor")
                .text("TAiM The AI Mentors");

            doc.moveDown(2);

            // ========================================
            // FOOTER
            // ========================================

            doc.fontSize(9)
                .text(
                    "This is a system-generated registration confirmation letter.",
                    {
                        align: "center"
                    }
                );

            // ========================================
            // FINISH PDF
            // ========================================

            doc.end();

        } catch (error) {
            console.error(
                "Registration PDF generation error:",
                error
            );

            reject(error);
        }
    });
};

// ========================================
// EXPORT
// ========================================

module.exports = generateRegistrationLetter;
