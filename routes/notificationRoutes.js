
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification
} = require("../controllers/notificationController");

// Get logged-in user's notifications
router.get("/", authMiddleware, getMyNotifications);

// Mark all notifications as read
router.put("/read-all", authMiddleware, markAllNotificationsAsRead);

// Mark single notification as read
router.put("/:notificationId/read", authMiddleware, markNotificationAsRead);

// Delete notification
router.delete("/:notificationId", authMiddleware, deleteNotification);

module.exports = router;
