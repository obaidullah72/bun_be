import { Router } from "express";
import {
  getNotifications,
  getUnreadCountHandler,
  getNotificationById,
  createNotificationHandler,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotificationHandler
} from "../controllers/notification.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getNotifications);
router.get("/unread-count", getUnreadCountHandler);
router.put("/mark-all-read", markAllNotificationsRead);
router.post("/", createNotificationHandler);
router.put("/:id/read", markNotificationRead);
router.get("/:id", getNotificationById);
router.delete("/:id", deleteNotificationHandler);

export default router;
