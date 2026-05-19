import { Router } from "express";
import {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierProducts,
  getSupplierPurchaseOrders
} from "../controllers/supplier.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { supplierSchema } from "../validators/supplier.validator.js";

const router = Router();

router.use(authMiddleware);

router.get("/", allowRoles("Admin", "Manager", "Staff"), getSuppliers);
router.get("/:id/products", allowRoles("Admin", "Manager", "Staff"), getSupplierProducts);
router.get("/:id/purchase-orders", allowRoles("Admin", "Manager", "Staff"), getSupplierPurchaseOrders);
router.get("/:id", allowRoles("Admin", "Manager", "Staff"), getSupplierById);
router.post("/", allowRoles("Admin", "Manager"), validate(supplierSchema), createSupplier);
router.put("/:id", allowRoles("Admin", "Manager"), validate(supplierSchema), updateSupplier);
router.delete("/:id", allowRoles("Admin", "Manager"), deleteSupplier);

export default router;
