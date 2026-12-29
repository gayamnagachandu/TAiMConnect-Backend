
const PDFDocument = require("pdfkit");

// ========================================
// DATE FORMAT
// ========================================

const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });
};

// ========================================
// JOINING LETTER PDF GENERATOR
// ========================================

const generateJoiningLetterPDF = (student, options = {}) => {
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
                joiningDate
            } = options;

            if (!letterNumber) {
                throw new Error("Joining letter number is required");
            }

            if (!joiningDate || Number.isNaN(new Date(joiningDate).getTime())) {
                throw new Error("A valid confirmed joining date is required");
            }

            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 50,
                    bottom: 50,
                    left: 55,
                    right: 55
                },
                bufferPages: true
            });

            const chunks = [];

            doc.on("data", (chunk) => chunks.push(chunk));

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", reject);

            const left = 55;
            const right = 540;

            // ========================================
            // ORGANIZATION HEADER
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(20)
                .fillColor("#17365D")
                .text("TAiM THE AI MENTORS", left, 48, {
                    align: "center"
                });

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#555555")
                .text(
                    "INTERNSHIP TRAINING & DEVELOPMENT",
                    left,
                    76,
                    { align: "center" }
                );

            doc
                .moveTo(left, 100)
                .lineTo(right, 100)
                .strokeColor("#17365D")
                .lineWidth(1.5)
                .stroke();

            // ========================================
            // LETTER TITLE
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(16)
                .fillColor("#17365D")
                .text("INTERNSHIP JOINING LETTER", left, 120, {
                    align: "center"
                });

            // ========================================
            // LETTER REFERENCE
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(10)
                .fillColor("#222222")
                .text(`Joining Reference: ${letterNumber}`, left, 160);

            doc.text(`Issue Date: ${formatDate(issueDate)}`, left, 177);

            // ========================================
            // STUDENT DETAILS
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .text("To,", left, 215);

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .text(studentName, left, 235);

            doc
                .font("Helvetica")
                .fontSize(10)
                .text(student.email, left, 252);

            if (student.phoneNumber) {
                doc.text(student.phoneNumber, left, 267);
            }

            // ========================================
            // SUBJECT
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor("#17365D")
                .text(
                    "Subject: Confirmation of Internship Joining",
                    left,
                    300
                );

            // ========================================
            // LETTER BODY
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(10)
                .fillColor("#222222")
                .text(`Dear ${studentName},`, left, 330);

            doc.moveDown(1);

            doc.text(
                `We are pleased to confirm your internship with ` +
                `TAiM The AI Mentors. Your submitted details have been ` +
                `reviewed and verified by the administration. ` +
                `You are hereby confirmed to join the internship program ` +
                `under the following details.`,
                {
                    align: "justify",
                    lineGap: 4
                }
            );

            // ========================================
            // CONFIRMED INTERNSHIP DETAILS
            // ========================================

            doc.moveDown(1);

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor("#17365D")
                .text("Internship Details");

            doc.moveDown(0.5);

            const details = [
                ["Organization", "TAiM The AI Mentors"],
                ["Intern Name", studentName],
                ["Email", student.email],
                ["Internship Domain", student.internshipDomain || "Not specified"],
                ["Duration", student.internshipDuration || "Not specified"],
                ["Confirmed Joining Date", formatDate(joiningDate)],
                ["Internship Type", "Unpaid Internship"],
                ["Stipend", "No stipend will be provided"],
                ["Joining Reference", letterNumber]
            ];

            details.forEach(([label, value]) => {
                doc
                    .font("Helvetica-Bold")
                    .fontSize(9.5)
                    .fillColor("#222222")
                    .text(`${label}:`, left, doc.y, {
                        continued: true
                    });

                doc
                    .font("Helvetica")
                    .text(` ${String(value)}`);

                doc.moveDown(0.35);
            });

            // ========================================
            // TERMS AND CONDITIONS
            // ========================================

            doc.moveDown(1);

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor("#17365D")
                .text("Terms and Conditions");

            doc.moveDown(0.5);

            const terms = [
                "1. The intern must report on the confirmed joining date communicated in this letter.",
                "2. The internship is provided for practical learning and professional development.",
                "3. This is an unpaid internship. No stipend, salary or monetary compensation will be provided.",
                "4. The intern must follow the organization's policies, training schedule and professional guidelines.",
                "5. All assigned learning activities, tasks and projects should be completed responsibly.",
                "6. Confidential information belonging to the organization must not be disclosed to unauthorized persons.",
                "7. Any changes to the internship schedule or joining arrangements must be communicated to the administration."
            ];

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#222222");

            terms.forEach((term) => {
                doc.text(term, {
                    align: "justify",
                    lineGap: 3
                });

                doc.moveDown(0.35);
            });

            // ========================================
            // CLOSING
            // ========================================

            doc.moveDown(1);

            doc.text(
                "We welcome you to TAiM The AI Mentors and wish you a productive and successful learning experience.",
                {
                    align: "justify",
                    lineGap: 3
                }
            );

            doc.moveDown(1);

            doc.text("Regards,");

            doc.moveDown(1);

            // ========================================
            // AUTHORIZED REPRESENTATIVES
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor("#17365D")
                .text("Srikanth");

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#222222")
                .text("Chief Executive Officer (CEO)");

            doc.moveDown(0.7);

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor("#17365D")
                .text("Akhil Kothapalli");

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#222222")
                .text("Director");

            doc.moveDown(0.7);

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor("#17365D")
                .text("TAiM The AI Mentors");

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor("#555555")
                .text("Authorized Representatives");

            // ========================================
            // FOOTER
            // ========================================

            const pages = doc.bufferedPageRange();

            for (
                let index = pages.start;
                index < pages.start + pages.count;
                index++
            ) {
                doc.switchToPage(index);

                doc
                    .font("Helvetica")
                    .fontSize(8)
                    .fillColor("#777777")
                    .text(
                        "TAiM The AI Mentors | Internship Joining Letter",
                        left,
                        790,
                        {
                            width: right - left,
                            align: "center",
                            lineBreak: false
                        }
                    );
            }

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

module.exports = generateJoiningLetterPDF;
