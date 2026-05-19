import { Router } from "express";
import {
  inventoryReport,
  salesReport,
  purchasesReport,
  lowStockReport,
  shelfStockReport,
  posDailyReport,
  productMovementReport
} from "../controllers/report.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware, allowRoles("Admin", "Manager"));

router.get("/inventory", inventoryReport);
router.get("/sales", salesReport);
router.get("/purchases", purchasesReport);
router.get("/low-stock", lowStockReport);
router.get("/shelf-stock", shelfStockReport);
router.get("/pos-daily", posDailyReport);
router.get("/movements", productMovementReport);

export default router;
