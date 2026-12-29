const nodemailer = require("nodemailer");

// ========================================
// EMAIL TRANSPORTER
// ========================================

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// ========================================
// SEND EMAIL FUNCTION
// ========================================

const sendEmail = async (
    to,
    subject,
    text,
    html,
    attachments = []
) => {
    try {
        // Validate recipient
        if (!to || typeof to !== "string") {
            throw new Error("Valid recipient email is required");
        }

        // Validate email configuration
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            throw new Error("Email configuration is missing");
        }

        // Validate attachments
        if (!Array.isArray(attachments)) {
            throw new Error("Attachments must be an array");
        }

        // Prepare attachment data
        const formattedAttachments = attachments.map((attachment) => {
            if (!attachment || !attachment.filename) {
                throw new Error("Attachment filename is required");
            }

            const formatted = {
                filename: attachment.filename
            };

            if (attachment.path) {
                formatted.path = attachment.path;
            }

            if (attachment.content) {
                formatted.content = attachment.content;
            }

            if (attachment.contentType) {
                formatted.contentType = attachment.contentType;
            }

            return formatted;
        });

        // Email options
        const mailOptions = {
            from: `"TAiM The AI Mentors" <${process.env.EMAIL_USER}>`,
            to,
            replyTo: process.env.EMAIL_USER,
            subject: subject || "TAiM The AI Mentors",
            text: text || "",
            html: html || undefined,
            attachments: formattedAttachments
        };

        // Send email
        const info = await transporter.sendMail(mailOptions);

        console.log("=================================");
        console.log("EMAIL SENT SUCCESSFULLY");
        console.log("Message ID:", info.messageId);
        console.log("Recipient:", to);

        if (formattedAttachments.length > 0) {
            console.log(
                "Attachments:",
                formattedAttachments.map((file) => file.filename)
            );
        }

        console.log("=================================");

        return info;

    } catch (error) {
        console.error("EMAIL SENDING FAILED:", error.message);
        throw error;
    }
};

// ========================================
// EXPORT
// ========================================

module.exports = sendEmail;