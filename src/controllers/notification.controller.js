import Notification from "../models/Notification.js";
import {
  buildUserNotificationFilter,
  createNotification,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteNotification,
  isReadForUser
} from "../services/notification.service.js";

function formatNotification(n, userId) {
  const obj = n.toObject();
  obj.isReadForUser = isReadForUser(n, userId);
  return obj;
}

export async function getNotifications(req, res, next) {
  try {
    const filter = buildUserNotificationFilter(req.user);
    const { unread, priority, limit = 50 } = req.query;
    const query = { ...filter };
    if (priority) query.priority = priority;

    let notifications = await Notification.find(query)
      .populate("createdBy", "name")
      .populate("targetUsers", "name")
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    if (unread === "true") {
      notifications = notifications.filter(function (n) {
        return !isReadForUser(n, req.user._id);
      });
    }

    res.json({
      success: true,
      data: notifications.map(function (n) {
        return formatNotification(n, req.user._id);
      })
    });
  } catch (error) {
    next(error);
  }
}

export async function getUnreadCountHandler(req, res, next) {
  try {
    const counts = await getUnreadCount(req.user);
    res.json({ success: true, data: counts });
  } catch (error) {
    next(error);
  }
}

export async function getNotificationById(req, res, next) {
  try {
    const filter = buildUserNotificationFilter(req.user);
    const notification = await Notification.findOne({ _id: req.params.id, ...filter })
      .populate("createdBy", "name email")
      .populate("targetUsers", "name")
      .populate("readBy", "name");
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    res.json({ success: true, data: formatNotification(notification, req.user._id) });
  } catch (error) {
    next(error);
  }
}

export async function createNotificationHandler(req, res, next) {
  try {
    if (req.user.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Only admin can create notifications" });
    }
    const notification = await createNotification({
      ...req.body,
      createdBy: req.user._id
    });
    res.status(201).json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await markAsRead(req.params.id, req.user._id);
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    res.json({ success: true, message: "Marked as read", data: formatNotification(notification, req.user._id) });
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    const count = await markAllAsRead(req.user);
    res.json({ success: true, message: "All notifications marked as read", data: { count } });
  } catch (error) {
    next(error);
  }
}

export async function deleteNotificationHandler(req, res, next) {
  try {
    const notification = await deleteNotification(req.params.id, req.user);
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    res.json({ success: true, message: "Notification deleted" });
  } catch (error) {
    next(error);
  }
}
