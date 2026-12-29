
const PDFDocument = require("pdfkit");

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
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });
};

// ========================================
// OFFER LETTER PDF GENERATOR
// SINGLE PAGE A4
// ========================================

const generateOfferLetterPDF = (student, options = {}) => {
    return new Promise((resolve, reject) => {
        try {
            if (!student) {
                throw new Error("Student details are required");
            }

            const studentName =
                `${student.firstName || ""} ${student.lastName || ""}`.trim();

            if (!studentName || !student.email) {
                throw new Error("Student name and email are required");
            }

            const {
                letterNumber,
                issueDate = new Date(),
                responseDeadline
            } = options;

            if (!letterNumber) {
                throw new Error("Offer letter number is required");
            }

            if (!responseDeadline) {
                throw new Error("Offer response deadline is required");
            }

            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 30,
                    bottom: 35,
                    left: 48,
                    right: 48
                },
                bufferPages: true
            });

            const chunks = [];

            doc.on("data", chunk => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            const left = 48;
            const contentWidth = 499;

            // ========================================
            // HEADER
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(19)
                .fillColor("#17365D")
                .text("TAiM THE AI MENTORS", left, 32, {
                    width: contentWidth,
                    align: "center",
                    lineBreak: false
                });

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor("#555555")
                .text(
                    "INTERNSHIP TRAINING & DEVELOPMENT",
                    left,
                    57,
                    {
                        width: contentWidth,
                        align: "center",
                        lineBreak: false
                    }
                );

            doc
                .moveTo(left, 76)
                .lineTo(left + contentWidth, 76)
                .strokeColor("#17365D")
                .lineWidth(1.3)
                .stroke();

            // ========================================
            // TITLE
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(14)
                .fillColor("#17365D")
                .text("INTERNSHIP OFFER LETTER", left, 88, {
                    width: contentWidth,
                    align: "center",
                    lineBreak: false
                });

            // ========================================
            // LETTER DETAILS
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor("#222222");

            doc.text(
                `Offer Reference: ${letterNumber}`,
                left,
                115,
                {
                    lineBreak: false
                }
            );

            doc.text(
                `Issue Date: ${formatDate(issueDate)}`,
                left + 290,
                115,
                {
                    width: 209,
                    align: "right",
                    lineBreak: false
                }
            );

            // ========================================
            // STUDENT DETAILS
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor("#222222")
                .text("To,", left, 139);

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .text(studentName, left, 152);

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .text(
                    `${student.email}${student.phoneNumber ? ` | ${student.phoneNumber}` : ""}`,
                    left,
                    165
                );

            // ========================================
            // SUBJECT
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor("#17365D")
                .text(
                    "Subject: Offer of Internship Opportunity",
                    left,
                    187
                );

            // ========================================
            // INTRODUCTION
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor("#222222")
                .text(`Dear ${studentName},`, left, 207);

            doc.moveDown(0.5);

            doc.text(
                "We are pleased to offer you an internship opportunity with TAiM The AI Mentors. This opportunity is intended to provide practical learning experience and exposure to relevant technologies.",
                {
                    width: contentWidth,
                    align: "justify",
                    lineGap: 2
                }
            );

            // ========================================
            // INTERNSHIP DETAILS
            // ========================================

            doc.moveDown(0.7);

            doc
                .font("Helvetica-Bold")
                .fontSize(9.5)
                .fillColor("#17365D")
                .text("Internship Details", {
                    lineBreak: false
                });

            doc.moveDown(0.35);

            const details = [
                ["Organization", "TAiM The AI Mentors"],
                ["Intern Name", studentName],
                ["Internship Domain", student.internshipDomain || "Not specified"],
                ["Duration", student.internshipDuration || "Not specified"],
                ["Internship Type", "Unpaid Internship"],
                ["Stipend", "No stipend will be provided"],
                ["Offer Reference", letterNumber]
            ];

            details.forEach(([label, value]) => {
                const currentY = doc.y;

                doc
                    .font("Helvetica-Bold")
                    .fontSize(8)
                    .fillColor("#222222")
                    .text(`${label}:`, left + 5, currentY, {
                        width: 115,
                        lineBreak: false
                    });

                doc
                    .font("Helvetica")
                    .fontSize(8)
                    .fillColor("#222222")
                    .text(String(value), left + 125, currentY, {
                        width: contentWidth - 135,
                        lineBreak: false
                    });

                doc.y = currentY + 12;
            });

            // ========================================
            // TERMS AND CONDITIONS
            // ========================================

            doc.moveDown(0.5);

            doc
                .font("Helvetica-Bold")
                .fontSize(9.5)
                .fillColor("#17365D")
                .text("Terms and Conditions");

            doc.moveDown(0.35);

            const terms = [
                "1. This internship is offered for educational and practical learning purposes.",
                "2. This is an unpaid internship. No stipend or salary will be provided.",
                "3. The intern must follow the organization's training guidelines and professional conduct.",
                "4. Assigned internship activities and tasks must be completed as communicated.",
                "5. The intern must maintain confidentiality of organization-related information.",
                "6. The internship is subject to verification of submitted information and documents."
            ];

            terms.forEach(term => {
                doc
                    .font("Helvetica")
                    .fontSize(7.8)
                    .fillColor("#222222")
                    .text(term, {
                        width: contentWidth,
                        lineGap: 1
                    });
            });

            // ========================================
            // ACCEPTANCE DEADLINE
            // ========================================

            doc.moveDown(0.6);

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor("#17365D")
                .text("Offer Acceptance Deadline");

            doc.moveDown(0.3);

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor("#222222")
                .text(
                    `Please accept or decline this offer within 48 hours of receiving this email. Response deadline: ${formatDate(responseDeadline)}.`,
                    {
                        width: contentWidth,
                        align: "justify",
                        lineGap: 1
                    }
                );

            doc.moveDown(0.4);

            doc.text(
                "To accept this offer, log in to your TAiM Connect student portal and submit your response along with the required details.",
                {
                    width: contentWidth,
                    align: "justify",
                    lineGap: 1
                }
            );

            // ========================================
            // CLOSING
            // ========================================

            doc.moveDown(0.6);

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor("#222222")
                .text(
                    "We look forward to your participation and wish you success."
                );

            doc.moveDown(0.5);
            doc.text("Regards,");

            doc.moveDown(0.6);

            // ========================================
            // AUTHORIZED REPRESENTATIVES
            // ========================================

            const signatoryY = doc.y;

            doc
                .font("Helvetica-Bold")
                .fontSize(8.5)
                .fillColor("#17365D")
                .text("Srikanth", left, signatoryY);

            doc
                .font("Helvetica")
                .fontSize(7.8)
                .fillColor("#222222")
                .text("Chief Executive Officer (CEO)", left, signatoryY + 12);

            doc
                .font("Helvetica-Bold")
                .fontSize(8.5)
                .fillColor("#17365D")
                .text("Akhil Kothapalli", left + 255, signatoryY);

            doc
                .font("Helvetica")
                .fontSize(7.8)
                .fillColor("#222222")
                .text("Director", left + 255, signatoryY + 12);

            doc
                .font("Helvetica-Bold")
                .fontSize(8)
                .fillColor("#17365D")
                .text(
                    "TAiM The AI Mentors",
                    left,
                    signatoryY + 28
                );

            doc
                .font("Helvetica")
                .fontSize(7.5)
                .fillColor("#555555")
                .text(
                    "Authorized Representatives",
                    left,
                    signatoryY + 39
                );

            // ========================================
            // SINGLE PAGE VALIDATION
            // ========================================

            const pageRange = doc.bufferedPageRange();

            if (pageRange.count > 1) {
                throw new Error(
                    "Offer Letter exceeded one page. Please reduce the content or spacing."
                );
            }

            // ========================================
            // FOOTER
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(7.5)
                .fillColor("#777777")
                .text(
                    "TAiM The AI Mentors | Internship Offer Letter",
                    left,
                    805,
                    {
                        width: contentWidth,
                        align: "center",
                        lineBreak: false
                    }
                );

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

module.exports = generateOfferLetterPDF;
