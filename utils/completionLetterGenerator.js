
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// ========================================
// TAiM LOGO PATH
// ========================================

const LOGO_PATH = path.join(
    __dirname,
    "../uploads/taim-logo.png"
);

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
// COMPLETION LETTER GENERATOR
// ========================================

const generateCompletionLetter = (student, options = {}) => {
    return new Promise((resolve, reject) => {
        try {
            if (!student) {
                return reject(
                    new Error("Student details are required.")
                );
            }

            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 50,
                    bottom: 55,
                    left: 55,
                    right: 55
                },
                bufferPages: true
            });

            const buffers = [];

            doc.on("data", (chunk) => {
                buffers.push(chunk);
            });

            doc.on("error", (error) => {
                reject(error);
            });

            doc.on("end", () => {
                resolve(Buffer.concat(buffers));
            });

            const pageWidth = doc.page.width;
            const pageHeight = doc.page.height;

            const left = 55;
            const right = pageWidth - 55;
            const contentWidth = right - left;

            // ========================================
            // STUDENT DETAILS
            // ========================================

            const studentName =
                student.name ||
                `${student.firstName || ""} ${student.lastName || ""}`.trim() ||
                "Student";

            const internshipDomain =
                student.internshipDomain ||
                "Internship Program";

            const internshipDuration =
                student.internshipDuration ||
                "Not specified";

            const letterNumber =
                options.letterNumber ||
                options.letterNo ||
                `TAIM-COMP-${Date.now()}`;

            const issueDate = formatDate(
                options.issueDate || new Date()
            );

            // Actual dates must be supplied by controller/schema.
            const startDate = formatDate(
                options.startDate || student.joiningDate
            );

            const endDate = formatDate(
                options.endDate || student.internshipEndDate
            );

            // ========================================
            // HEADER / LOGO
            // ========================================

            if (fs.existsSync(LOGO_PATH)) {
                doc.image(LOGO_PATH, left, 30, {
                    fit: [115, 65],
                    align: "left",
                    valign: "center"
                });
            } else {
                console.warn(
                    "TAiM logo not found:",
                    LOGO_PATH
                );
            }

            // ========================================
            // LETTER TITLE
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(18)
                .fillColor("#17365D")
                .text(
                    "INTERNSHIP COMPLETION LETTER",
                    left,
                    125,
                    {
                        width: contentWidth,
                        align: "center"
                    }
                );

            doc
                .moveTo(left, 158)
                .lineTo(right, 158)
                .lineWidth(1.5)
                .strokeColor("#D4AF37")
                .stroke();

            // ========================================
            // LETTER DETAILS
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#555555")
                .text(
                    `Letter Reference: ${letterNumber}`,
                    left,
                    178
                );

            doc.text(
                `Issue Date: ${issueDate}`,
                left,
                193
            );

            // ========================================
            // LETTER BODY
            // ========================================

            let y = 240;

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor("#222222")
                .text(
                    "TO WHOMSOEVER IT MAY CONCERN",
                    left,
                    y,
                    {
                        width: contentWidth,
                        align: "center",
                        characterSpacing: 0.5
                    }
                );

            y += 45;

            doc
                .font("Helvetica")
                .fontSize(11)
                .fillColor("#222222")
                .text(
                    `This is to certify that ${studentName} has successfully completed the internship program at TAiM Connect in the domain of ${internshipDomain}.`,
                    left,
                    y,
                    {
                        width: contentWidth,
                        align: "justify",
                        lineGap: 7
                    }
                );

            y = doc.y + 25;

            doc
                .font("Helvetica")
                .fontSize(11)
                .fillColor("#222222")
                .text(
                    `The internship was undertaken for a duration of ${internshipDuration}, from ${startDate} to ${endDate}. During this period, the student successfully completed the assigned internship activities and fulfilled the required completion criteria.`,
                    left,
                    y,
                    {
                        width: contentWidth,
                        align: "justify",
                        lineGap: 7
                    }
                );

            y = doc.y + 25;

            doc
                .font("Helvetica")
                .fontSize(11)
                .fillColor("#222222")
                .text(
                    "We appreciate the student's dedication, commitment, and contribution throughout the internship. We wish the student success in future academic and professional endeavors.",
                    left,
                    y,
                    {
                        width: contentWidth,
                        align: "justify",
                        lineGap: 7
                    }
                );

            // ========================================
            // SIGNATORY
            // ========================================

            y = doc.y + 55;

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor("#17365D")
                .text(
                    "Priyanka Kothapalli",
                    left,
                    y
                );

            doc
                .font("Helvetica")
                .fontSize(10)
                .fillColor("#333333")
                .text(
                    "AI Mentor",
                    left,
                    y + 18
                );

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#666666")
                .text(
                    "TAiM Connect",
                    left,
                    y + 34
                );

            // ========================================
            // FOOTER
            // ========================================

            const footerY = pageHeight - 45;

            doc
                .moveTo(left, footerY - 12)
                .lineTo(right, footerY - 12)
                .lineWidth(0.7)
                .strokeColor("#D4AF37")
                .stroke();

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor("#777777")
                .text(
                    "TAiM Connect | The AI Mentors",
                    left,
                    footerY,
                    {
                        width: contentWidth,
                        align: "center"
                    }
                );

            // ========================================
            // FINALIZE PDF
            // ========================================

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

// ========================================
// EXPORT
// ========================================

module.exports = generateCompletionLetter;
