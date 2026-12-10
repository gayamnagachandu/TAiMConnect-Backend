
const Message = require("../models/Message");
const User = require("../models/User");
const Notification = require("../models/Notification");

// =====================================
// COMMON HELPER
// =====================================

const getUserId = (req) => {
    return req.user?.id || req.user?._id;
};

// =====================================
// 1. STUDENT SEND MESSAGE TO ADMIN
// =====================================

const sendMessage = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can use this endpoint"
            });
        }

        const senderId = getUserId(req);
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message cannot be empty"
            });
        }

        // Get the first available admin
        const admin = await User.findOne({
            role: "admin"
        }).sort({ createdAt: 1 });

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "No admin account found"
            });
        }

        const newMessage = await Message.create({
            sender: senderId,
            recipient: admin._id,
            message: message.trim()
        });

        // Notify admin
        try {
            await Notification.create({
                recipient: admin._id,
                sender: senderId,
                title: "New Student Message",
                message: "You have received a new message from a student.",
                type: "message",
                relatedId: newMessage._id
            });
        } catch (notificationError) {
            console.error(
                "Message Notification Error:",
                notificationError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: newMessage
        });

    } catch (error) {
        console.error("Send Message Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send message"
        });
    }
};

// =====================================
// 2. GET MESSAGES
// STUDENT: OWN CHAT
// ADMIN: ALL ADMIN CHATS
// =====================================

const getMyMessages = async (req, res) => {
    try {
        const userId = getUserId(req);

        let filter;

        if (req.user?.role === "student") {
            filter = {
                $or: [
                    { sender: userId },
                    { recipient: userId }
                ]
            };

        } else if (req.user?.role === "admin") {

            const admins = await User.find({
                role: "admin"
            }).select("_id");

            const adminIds = admins.map(admin => admin._id);

            filter = {
                $or: [
                    { sender: { $in: adminIds } },
                    { recipient: { $in: adminIds } }
                ]
            };

        } else {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        const messages = await Message.find(filter)
            .populate("sender", "name email role")
            .populate("recipient", "name email role")
            .sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            count: messages.length,
            messages
        });

    } catch (error) {
        console.error("Get Messages Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch messages"
        });
    }
};

// =====================================
// 3. ADMIN REPLY TO STUDENT
// =====================================

const replyToStudent = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admins can reply to students"
            });
        }

        const adminId = getUserId(req);
        const { studentUserId } = req.params;
        const { message } = req.body;

        if (!studentUserId) {
            return res.status(400).json({
                success: false,
                message: "Student user ID is required"
            });
        }

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message cannot be empty"
            });
        }

        const student = await User.findOne({
            _id: studentUserId,
            role: "student"
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student account not found"
            });
        }

        const newMessage = await Message.create({
            sender: adminId,
            recipient: student._id,
            message: message.trim()
        });

        // Notify student
        try {
            await Notification.create({
                recipient: student._id,
                sender: adminId,
                title: "New Admin Message",
                message: "You have received a new message from the Admin.",
                type: "message",
                relatedId: newMessage._id
            });
        } catch (notificationError) {
            console.error(
                "Message Notification Error:",
                notificationError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Reply sent successfully",
            data: newMessage
        });

    } catch (error) {
        console.error("Admin Reply Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send reply"
        });
    }
};

// =====================================
// 4. MARK RECEIVED MESSAGES AS READ
// =====================================

const markMessagesAsRead = async (req, res) => {
    try {
        const userId = getUserId(req);

        const result = await Message.updateMany(
            {
                recipient: userId,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        return res.status(200).json({
            success: true,
            message: "Messages marked as read",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark Messages Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update message status"
        });
    }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    sendMessage,
    getMyMessages,
    replyToStudent,
    markMessagesAsRead
};
