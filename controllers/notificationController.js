
const Notification = require("../models/Notification");

// =====================================
// GET MY NOTIFICATIONS
// =====================================

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user.id
        })
            .populate("sender", "name email role")
            .sort({ createdAt: -1 });

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            isRead: false
        });

        return res.status(200).json({
            success: true,
            unreadCount,
            total: notifications.length,
            notifications
        });

    } catch (error) {
        console.error("Get Notifications Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch notifications"
        });
    }
};


// =====================================
// MARK NOTIFICATION AS READ
// =====================================

const markNotificationAsRead = async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.notificationId,
                recipient: req.user.id
            },
            {
                isRead: true
            },
            {
                new: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification
        });

    } catch (error) {
        console.error("Mark Notification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notification"
        });
    }
};


// =====================================
// MARK ALL NOTIFICATIONS AS READ
// =====================================

const markAllNotificationsAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user.id,
                isRead: false
            },
            {
                isRead: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read"
        });

    } catch (error) {
        console.error("Mark All Notifications Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notifications"
        });
    }
};


// =====================================
// DELETE NOTIFICATION
// =====================================

const deleteNotification = async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.notificationId,
            recipient: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully"
        });

    } catch (error) {
        console.error("Delete Notification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete notification"
        });
    }
};


// =====================================
// EXPORT
// =====================================

module.exports = {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
};
