
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");

const generateCertificatePDF = async (certificate) => {
    const verificationUrl =
        `${process.env.BACKEND_URL || "http://localhost:5000"}/api/certificates/verify/${certificate.certificateId}`;

    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 160,
        margin: 1
    });

    const qrBuffer = Buffer.from(
        qrDataUrl.split(",")[1],
        "base64"
    );

    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            layout: "landscape",
            margin: 40
        });

        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));

        doc.on("end", () => {
            resolve(Buffer.concat(chunks));
        });

        doc.on("error", reject);

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;

        // Certificate Border
        doc.lineWidth(4)
            .strokeColor("#17365D")
            .rect(25, 25, pageWidth - 50, pageHeight - 50)
            .stroke();

        doc.lineWidth(1)
            .strokeColor("#C5A253")
            .rect(35, 35, pageWidth - 70, pageHeight - 70)
            .stroke();

        // Organization Name
        doc.fillColor("#17365D")
            .font("Times-Bold")
            .fontSize(25)
            .text("TAiM The AI Mentors", 60, 65, {
                align: "center",
                width: pageWidth - 120
            });

        doc.font("Times-Roman")
            .fontSize(12)
            .fillColor("#555555")
            .text("CERTIFICATE OF COMPLETION", 60, 115, {
                align: "center",
                width: pageWidth - 120
            });

        // Main Heading
        doc.font("Times-Bold")
            .fontSize(32)
            .fillColor("#C5A253")
            .text("Certificate of Achievement", 60, 155, {
                align: "center",
                width: pageWidth - 120
            });

        doc.font("Times-Roman")
            .fontSize(16)
            .fillColor("#333333")
            .text("This certificate is proudly presented to", 60, 220, {
                align: "center",
                width: pageWidth - 120
            });

        // Student Name
        doc.font("Times-Bold")
            .fontSize(30)
            .fillColor("#17365D")
            .text(certificate.studentName, 60, 255, {
                align: "center",
                width: pageWidth - 120
            });

        doc.moveTo(230, 295)
            .lineTo(pageWidth - 230, 295)
            .strokeColor("#C5A253")
            .stroke();

        // Course Details
        doc.font("Times-Roman")
            .fontSize(15)
            .fillColor("#333333")
            .text("For successfully completing the course", 60, 315, {
                align: "center",
                width: pageWidth - 120
            });

        doc.font("Times-Bold")
            .fontSize(21)
            .fillColor("#17365D")
            .text(certificate.courseName, 60, 345, {
                align: "center",
                width: pageWidth - 120
            });

        // Dates
        const completionDate = new Date(
            certificate.completionDate
        ).toLocaleDateString("en-IN");

        const issueDate = new Date(
            certificate.issueDate
        ).toLocaleDateString("en-IN");

        doc.font("Times-Roman")
            .fontSize(11)
            .fillColor("#333333")
            .text(`Completion Date: ${completionDate}`, 90, 405);

        doc.text(`Issue Date: ${issueDate}`, 90, 425);

        // Authorized Representatives
        doc.moveTo(100, 490)
            .lineTo(270, 490)
            .stroke();

        doc.font("Times-Bold")
            .fontSize(12)
            .text("Srikanth", 100, 495, {
                width: 170,
                align: "center"
            });

        doc.font("Times-Roman")
            .fontSize(10)
            .text("CEO", 100, 512, {
                width: 170,
                align: "center"
            });

        doc.moveTo(330, 490)
            .lineTo(500, 490)
            .stroke();

        doc.font("Times-Bold")
            .fontSize(12)
            .text("Akhil", 330, 495, {
                width: 170,
                align: "center"
            });

        doc.font("Times-Roman")
            .fontSize(10)
            .text("Director", 330, 512, {
                width: 170,
                align: "center"
            });

        // QR Code
        doc.image(qrBuffer, pageWidth - 175, 390, {
            width: 90,
            height: 90
        });

        doc.font("Times-Roman")
            .fontSize(8)
            .text("Scan to Verify", pageWidth - 180, 482, {
                width: 100,
                align: "center"
            });

        // Certificate ID
        doc.font("Times-Bold")
            .fontSize(9)
            .fillColor("#333333")
            .text(
                `Certificate ID: ${certificate.certificateId}`,
                60,
                pageHeight - 65
            );

        doc.end();
    });
};

module.exports = generateCertificatePDF;
