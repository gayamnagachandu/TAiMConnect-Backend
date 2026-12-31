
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
// GET STUDENT DETAILS
// ========================================

const getStudentName = (student) => {
    const fullName = (
        (student.firstName || "") +
        " " +
        (student.lastName || "")
    ).trim();

    return fullName || student.name || "Student";
};

// ========================================
// GET REGISTRATION ADDRESS
// ========================================

const getStudentAddress = (student) => {
    const details = student.addressDetails || {};

    const addressObject =
        student.address && typeof student.address === "object"
            ? student.address
            : {};

    const personalDetails = student.personalDetails || {};

    const street =
        details.address ||
        details.street ||
        addressObject.address ||
        addressObject.street ||
        personalDetails.address ||
        (typeof student.address === "string"
            ? student.address
            : "") ||
        student.location ||
        "";

    const city =
        details.city ||
        addressObject.city ||
        personalDetails.city ||
        student.city ||
        "";

    const state =
        details.state ||
        addressObject.state ||
        personalDetails.state ||
        student.state ||
        "";

    const pincode =
        details.pincode ||
        addressObject.pincode ||
        personalDetails.pincode ||
        student.pincode ||
        "";

    const parts = [
        street,
        city,
        state,
        pincode
    ]
        .map(value => String(value || "").trim())
        .filter(Boolean);

    return parts.join(", ") || "Not provided";
};

// ========================================
// OFFER LETTER PDF GENERATOR
// SINGLE A4 PAGE
// ========================================

const generateOfferLetterPDF = (student, options = {}) => {
    return new Promise((resolve, reject) => {
        try {
            if (!student) {
                throw new Error("Student details are required");
            }

            // Convert Mongoose document if required
            if (typeof student.toObject === "function") {
                student = student.toObject();
            }

            const studentName = getStudentName(student);
            const studentEmail = student.email || "";

            const studentPhone =
                student.phoneNumber ||
                student.phone ||
                "Not provided";

            const studentAddress = getStudentAddress(student);

            if (!studentEmail) {
                throw new Error("Student email is required");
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

            const internshipType =
                student.internshipType || "Unpaid - No Stipend";

            const stipend =
                student.stipend ||
                "No stipend or salary will be provided";

            const internshipDomain =
                student.internshipDomain || "Not specified";

            const internshipDuration =
                student.internshipDuration || "Not specified";

            // ========================================
            // PDF DOCUMENT SETTINGS
            // ========================================

            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 30,
                    bottom: 10,
                    left: 48,
                    right: 48
                },
                bufferPages: true,
                autoFirstPage: true
            });

            const chunks = [];

            doc.on("data", chunk => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            const left = 48;
            const contentWidth = 499;
            const right = left + contentWidth;

            const BLACK = "#111111";
            const GREY = "#666666";
            const LIGHT_GREY = "#EEEEEE";
            const BORDER = "#C8C8C8";
            const STAMP_BLUE = "#24549A";

            let y = 30;

            // ========================================
            // HEADER
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(20)
                .fillColor(BLACK)
                .text("THE AI MENTORS", left, y, {
                    width: contentWidth,
                    align: "center",
                    lineBreak: false
                });

            y += 27;

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor(GREY)
                .text(
                    "INTERNSHIP TRAINING & DEVELOPMENT",
                    left,
                    y,
                    {
                        width: contentWidth,
                        align: "center",
                        lineBreak: false
                    }
                );

            y += 20;

            doc
                .moveTo(left, y)
                .lineTo(right, y)
                .lineWidth(1.2)
                .strokeColor(BLACK)
                .stroke();

            y += 17;

            // ========================================
            // TITLE
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(16)
                .fillColor(BLACK)
                .text("INTERNSHIP OFFER LETTER", left, y, {
                    width: contentWidth,
                    align: "center",
                    lineBreak: false
                });

            y += 31;

            // ========================================
            // REFERENCE AND ISSUE DATE
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor(BLACK)
                .text(
                    "Offer Reference: " + letterNumber,
                    left,
                    y,
                    {
                        width: 300,
                        lineBreak: false
                    }
                );

            doc.text(
                "Issue Date: " + formatDate(issueDate),
                left + 290,
                y,
                {
                    width: contentWidth - 290,
                    align: "right",
                    lineBreak: false
                }
            );

            y += 28;

            // ========================================
            // STUDENT DETAILS
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(BLACK)
                .text("To,", left, y);

            y += 13;

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(BLACK)
                .text(studentName, left, y, {
                    width: contentWidth
                });

            y += 13;

            doc
                .font("Helvetica")
                .fontSize(8.3)
                .fillColor(BLACK);

            const contactLine =
                studentEmail + " | " + studentPhone;

            const contactHeight = doc.heightOfString(contactLine, {
                width: contentWidth
            });

            doc.text(contactLine, left, y, {
                width: contentWidth
            });

            y += contactHeight + 3;

            // Registration address without label
            const addressHeight = doc.heightOfString(studentAddress, {
                width: contentWidth,
                lineGap: 1
            });

            doc.text(studentAddress, left, y, {
                width: contentWidth,
                lineGap: 1
            });

            y += addressHeight + 12;

            // ========================================
            // SUBJECT
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(9.5)
                .fillColor(BLACK)
                .text(
                    "Subject: Offer of Internship Opportunity",
                    left,
                    y,
                    {
                        width: contentWidth
                    }
                );

            y += 25;

            // ========================================
            // INTRODUCTION
            // ========================================

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor(BLACK);

            const greeting = "Dear " + studentName + ",";

            doc.text(greeting, left, y, {
                width: contentWidth
            });

            y += 17;

            const introduction =
                "We are pleased to offer you an internship with The AI Mentors. This internship is intended to provide practical learning experience and exposure to relevant technologies.";

            const introHeight = doc.heightOfString(introduction, {
                width: contentWidth,
                lineGap: 2
            });

            doc.text(introduction, left, y, {
                width: contentWidth,
                align: "justify",
                lineGap: 2
            });

            y += introHeight + 13;

            // ========================================
            // INTERNSHIP DETAILS HEADING
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor(BLACK)
                .text("Internship Details", left, y);

            y += 19;

            // ========================================
            // INTERNSHIP DETAILS TABLE
            // ========================================

            const details = [
                ["Intern Name", studentName],
                ["Internship Domain", internshipDomain],
                ["Duration", internshipDuration],
                ["Internship Type", internshipType],
                ["Stipend", stipend],
                ["Offer Reference", letterNumber]
            ];

            const labelWidth = 145;
            const rowHeight = 21;

            details.forEach(([label, value]) => {
                doc
                    .rect(left, y, contentWidth, rowHeight)
                    .fillAndStroke(LIGHT_GREY, BORDER);

                doc
                    .moveTo(left + labelWidth, y)
                    .lineTo(left + labelWidth, y + rowHeight)
                    .strokeColor(BORDER)
                    .lineWidth(0.5)
                    .stroke();

                doc
                    .font("Helvetica-Bold")
                    .fontSize(8.2)
                    .fillColor(BLACK)
                    .text(label, left + 8, y + 6, {
                        width: labelWidth - 15,
                        lineBreak: false
                    });

                doc
                    .font("Helvetica")
                    .fontSize(8.2)
                    .fillColor(BLACK)
                    .text(String(value), left + labelWidth + 9, y + 6, {
                        width: contentWidth - labelWidth - 16,
                        lineBreak: false
                    });

                y += rowHeight;
            });

            y += 15;

            // ========================================
            // TERMS AND CONDITIONS
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor(BLACK)
                .text("Terms and Conditions", left, y);

            y += 19;

            const isUnpaid =
                /unpaid|no stipend|without stipend/i.test(
                    internshipType + " " + stipend
                );

            const stipendTerm = isUnpaid
                ? "2. This is an unpaid internship; no stipend or salary will be provided."
                : "2. The stipend, if applicable, will be governed by the internship details stated in this offer.";

            const terms = [
                "1. This internship is offered for educational and practical learning purposes.",
                stipendTerm,
                "3. The intern must follow the organization's guidelines and maintain professional conduct.",
                "4. Assigned internship activities and tasks must be completed as communicated by the mentor.",
                "5. The intern must maintain the confidentiality of organization-related information.",
                "6. The internship is subject to verification of submitted information and documents."
            ];

            terms.forEach(term => {
                doc
                    .font("Helvetica")
                    .fontSize(7.9)
                    .fillColor(BLACK);

                const termHeight = doc.heightOfString(term, {
                    width: contentWidth,
                    lineGap: 1
                });

                doc.text(term, left, y, {
                    width: contentWidth,
                    lineGap: 1
                });

                y += termHeight + 4;
            });

            y += 8;

            // ========================================
            // ACCEPTANCE DEADLINE
            // ========================================

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor(BLACK)
                .text("Offer Acceptance Deadline", left, y);

            y += 19;

            const deadlineText =
                "Please accept or decline this offer within 48 hours of receiving it. " +
                "The response deadline is " +
                formatDate(responseDeadline) +
                ".";

            doc
                .font("Helvetica")
                .fontSize(8.2)
                .fillColor(BLACK);

            const deadlineHeight = doc.heightOfString(deadlineText, {
                width: contentWidth,
                lineGap: 1
            });

            doc.text(deadlineText, left, y, {
                width: contentWidth,
                lineGap: 1
            });

            y += deadlineHeight + 5;

            const portalText =
                "To accept this offer, log in to your TAiM Connect student portal and submit your response along with the required details.";

            const portalHeight = doc.heightOfString(portalText, {
                width: contentWidth,
                lineGap: 1
            });

            doc.text(portalText, left, y, {
                width: contentWidth,
                lineGap: 1
            });

            y += portalHeight + 12;

            // ========================================
            // CLOSING
            // ========================================

            const closingText =
                "We look forward to your participation and wish you success.";

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor(BLACK)
                .text(closingText, left, y, {
                    width: contentWidth
                });

            y += 19;

            doc
                .font("Helvetica")
                .fontSize(8.5)
                .fillColor(BLACK)
                .text("Regards,", left, y);

            y += 14;

            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(BLACK)
                .text("The AI Mentors", left, y);

            y += 17;

            // ========================================
            // OFFICIAL TAiM BLUE CIRCULAR STAMP
            // ========================================

            const stampX = right - 65;
            const stampY = y + 5;
            const radius = 48;

            if (stampY + radius > 795) {
                throw new Error(
                    "Offer letter content exceeds the available A4 page space. Please check student details and address."
                );
            }

            doc.save();

            // Outer circle
            doc
                .circle(stampX, stampY, radius)
                .lineWidth(2)
                .strokeColor(STAMP_BLUE)
                .stroke();

            // Inner circle
            doc
                .circle(stampX, stampY, radius - 5)
                .lineWidth(1)
                .strokeColor(STAMP_BLUE)
                .stroke();

            // Top text
            doc
                .font("Helvetica-Bold")
                .fontSize(5.5)
                .fillColor(STAMP_BLUE)
                .text(
                    "TAiM - THE AI MENTORS",
                    stampX - 38,
                    stampY - 27,
                    {
                        width: 76,
                        align: "center",
                        lineBreak: false
                    }
                );

            // Left star
            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(STAMP_BLUE)
                .text("*", stampX - 34, stampY - 3, {
                    lineBreak: false
                });

            // Right star
            doc
                .font("Helvetica-Bold")
                .fontSize(9)
                .fillColor(STAMP_BLUE)
                .text("*", stampX + 29, stampY - 3, {
                    lineBreak: false
                });

            // Centre TAiM
            doc
                .font("Helvetica-Bold")
                .fontSize(17)
                .fillColor(STAMP_BLUE)
                .text(
                    "TAiM",
                    stampX - 32,
                    stampY - 12,
                    {
                        width: 64,
                        align: "center",
                        lineBreak: false
                    }
                );

            // Yellow/orange dot REMOVED

            // Bottom text
            doc
                .font("Helvetica-Bold")
                .fontSize(5.5)
                .fillColor(STAMP_BLUE)
                .text(
                    "LEARN BUILD GROW",
                    stampX - 38,
                    stampY + 20,
                    {
                        width: 76,
                        align: "center",
                        lineBreak: false
                    }
                );

            doc.restore();

            // ========================================
            // FOOTER
            // ========================================

            doc
                .moveTo(left, 805)
                .lineTo(right, 805)
                .lineWidth(0.6)
                .strokeColor(BORDER)
                .stroke();

            doc
                .font("Helvetica")
                .fontSize(7.5)
                .fillColor(GREY)
                .text(
                    "The AI Mentors | Learn - Build - Grow",
                    left,
                    814,
                    {
                        width: contentWidth,
                        align: "center",
                        lineBreak: false
                    }
                );

            // ========================================
            // SINGLE A4 PAGE VALIDATION
            // ========================================

            const pageRange = doc.bufferedPageRange();

            if (pageRange.count !== 1) {
                throw new Error(
                    "Offer letter must contain exactly one A4 page."
                );
            }

            // ========================================
            // FINISH PDF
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

module.exports = generateOfferLetterPDF;
