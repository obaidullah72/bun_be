import { Router } from "express";
import { getActivityLogs } from "../controllers/activityLog.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware, allowRoles("Admin", "Manager"));
router.get("/", getActivityLogs);

export default router;
