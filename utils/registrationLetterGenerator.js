
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const LOGO_PATH = path.join(__dirname, "../uploads/taim-logo.png");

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

const generateRegistrationLetter = (student) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 55,
                    bottom: 55,
                    left: 55,
                    right: 55
                }
            });

            const chunks = [];

            doc.on("data", (chunk) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            const studentName =
                `${student.firstName || ""} ${student.lastName || ""}`.trim();

            const letterNumber =
                `TAIM-REG-${String(student._id).slice(-8).toUpperCase()}`;

            if (fs.existsSync(LOGO_PATH)) {
                doc.image(LOGO_PATH, 55, 35, {
                    fit: [120, 65]
                });
            }

            doc.font("Helvetica-Bold")
                .fontSize(19)
                .text("REGISTRATION CONFIRMATION", 55, 125, {
                    align: "center"
                });

            doc.moveDown(1.5);

            doc.font("Helvetica")
                .fontSize(10)
                .text(`Letter Number: ${letterNumber}`, {
                    align: "right"
                });

            doc.text(`Registration Date: ${formatDate(student.createdAt)}`, {
                align: "right"
            });

            doc.moveDown(2);

            doc.fontSize(12)
                .text(`Dear ${studentName || "Student"},`);

            doc.moveDown();

            doc.text(
                "We are pleased to confirm that your internship registration with TAiM The AI Mentors has been received successfully."
            );

            doc.moveDown();

            doc.font("Helvetica-Bold")
                .text("Registration Details");

            doc.moveDown(0.7);

            doc.font("Helvetica")
                .text(`Student Name: ${studentName}`)
                .text(`Registration ID: ${student._id}`)
                .text(`Email: ${student.email || "Not specified"}`)
                .text(`Internship Domain: ${student.internshipDomain || "Not specified"}`)
                .text(`Internship Duration: ${student.internshipDuration || "Not specified"}`)
                .text("Registration Status: Pending Admin Approval");

            doc.moveDown(1.5);

            doc.text(
                "Your registration is currently awaiting administrative review. You will receive a separate notification once your application has been reviewed."
            );

            doc.moveDown();

            doc.text(
                "Thank you for choosing TAiM The AI Mentors. We look forward to supporting your learning and professional development."
            );

            doc.moveDown(3);

            doc.font("Helvetica-Bold")
                .text("Priyanka Kothapalli");

            doc.font("Helvetica")
                .text("AI Mentor")
                .text("TAiM The AI Mentors");

            doc.moveDown(3);

            doc.fontSize(9)
                .text(
                    "This is a system-generated registration confirmation letter.",
                    {
                        align: "center"
                    }
                );

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

module.exports = generateRegistrationLetter;
