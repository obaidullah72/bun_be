import { Router } from "express";
import {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
  receivePurchaseOrder,
  getPurchaseOrderPdf
} from "../controllers/purchaseOrder.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { purchaseOrderSchema, updatePurchaseOrderSchema } from "../validators/purchaseOrder.validator.js";

const router = Router();

router.use(authMiddleware, allowRoles("Admin", "Manager"));

router.get("/", getPurchaseOrders);
router.get("/:id/pdf", getPurchaseOrderPdf);
router.get("/:id", getPurchaseOrderById);
router.post("/", validate(purchaseOrderSchema), createPurchaseOrder);
router.put("/:id", validate(updatePurchaseOrderSchema), updatePurchaseOrder);
router.delete("/:id", deletePurchaseOrder);
router.put("/:id/receive", receivePurchaseOrder);

export default router;
