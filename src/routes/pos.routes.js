import { Router } from "express";
import {
  createSale,
  getTodaySales,
  getSaleById,
  scanProduct,
  getReceipt,
  getReceiptPdf
} from "../controllers/pos.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { posSaleSchema } from "../validators/pos.validator.js";

const router = Router();

router.use(authMiddleware, allowRoles("Admin", "Manager", "Cashier"));

router.post("/sales", validate(posSaleSchema), createSale);
router.get("/sales/today", getTodaySales);
router.get("/sales/:id", getSaleById);
router.post("/scan", scanProduct);
router.get("/receipt/:id", getReceipt);
router.get("/receipt/:id/pdf", getReceiptPdf);

export default router;
