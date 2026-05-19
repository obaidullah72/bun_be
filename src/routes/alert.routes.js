import { Router } from "express";
import {
  getLowStockAlerts,
  getOutOfStockAlerts,
  getAlertsSummary
} from "../controllers/alert.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware, allowRoles("Admin", "Manager", "Staff", "Cashier"));

router.get("/low-stock", getLowStockAlerts);
router.get("/out-of-stock", getOutOfStockAlerts);
router.get("/summary", getAlertsSummary);

export default router;
