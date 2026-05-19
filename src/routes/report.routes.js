import { Router } from "express";
import {
  inventoryReport,
  salesReport,
  purchasesReport,
  lowStockReport,
  outOfStockReport,
  shelfStockReport,
  shelfStockPdfById,
  posDailyReport,
  productMovementReport
} from "../controllers/report.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware, allowRoles("Admin", "Manager"));

router.get("/inventory/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return inventoryReport(req, res, next);
});
router.get("/sales/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return salesReport(req, res, next);
});
router.get("/purchases/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return purchasesReport(req, res, next);
});
router.get("/low-stock/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return lowStockReport(req, res, next);
});
router.get("/out-of-stock/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return outOfStockReport(req, res, next);
});
router.get("/shelf-stock/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return shelfStockReport(req, res, next);
});
router.get("/shelf-stock/:shelfId/pdf", shelfStockPdfById);
router.get("/pos-daily/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return posDailyReport(req, res, next);
});
router.get("/product-movement/:productId/pdf", function (req, res, next) {
  req.query.format = "pdf";
  return productMovementReport(req, res, next);
});

router.get("/inventory", inventoryReport);
router.get("/sales", salesReport);
router.get("/purchases", purchasesReport);
router.get("/low-stock", lowStockReport);
router.get("/out-of-stock", outOfStockReport);
router.get("/shelf-stock", shelfStockReport);
router.get("/pos-daily", posDailyReport);
router.get("/movements", productMovementReport);
router.get("/product-movement/:productId", productMovementReport);

export default router;
