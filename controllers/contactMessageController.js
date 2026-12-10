
const ContactMessage = require("../models/ContactMessage");

// @desc    Submit Contact Form Message
// @route   POST /api/contact-messages
// @access  Public
const createContactMessage = async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        // Validate required fields
        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address"
            });
        }

        // Save message in MongoDB
        const contactMessage = await ContactMessage.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            subject: subject.trim(),
            message: message.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Your message has been submitted successfully",
            data: contactMessage
        });

    } catch (error) {
        console.error("Contact Message Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit contact message"
        });
    }
};


// @desc    Get All Contact Messages
// @route   GET /api/contact-messages
// @access  Admin (authentication to be added)
const getAllContactMessages = async (req, res) => {
    try {
        const messages = await ContactMessage.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: messages.length,
            data: messages
        });

    } catch (error) {
        console.error("Get Contact Messages Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch contact messages"
        });
    }
};


// @desc    Update Contact Message Status
// @route   PUT /api/contact-messages/:id/status
// @access  Admin (authentication to be added)
const updateContactMessageStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        const allowedStatuses = ["New", "Read", "Replied"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message status"
            });
        }

        const contactMessage = await ContactMessage.findByIdAndUpdate(
            id,
            { status },
            { new: true, runValidators: true }
        );

        if (!contactMessage) {
            return res.status(404).json({
                success: false,
                message: "Contact message not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Contact message status updated successfully",
            data: contactMessage
        });

    } catch (error) {
        console.error("Update Contact Message Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update contact message status"
        });
    }
};


module.exports = {
    createContactMessage,
    getAllContactMessages,
    updateContactMessageStatus
};
