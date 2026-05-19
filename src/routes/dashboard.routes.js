import { Router } from "express";
import {
  getStats,
  getRecentActivity,
  getSalesSummary,
  getStockSummary
} from "../controllers/dashboard.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/stats", allowRoles("Admin", "Manager", "Staff", "Cashier"), getStats);
router.get("/recent-activity", allowRoles("Admin", "Manager"), getRecentActivity);
router.get("/sales-summary", allowRoles("Admin", "Manager"), getSalesSummary);
router.get("/stock-summary", allowRoles("Admin", "Manager", "Staff"), getStockSummary);

export default router;
