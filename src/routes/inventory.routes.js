import { Router } from "express";
import {
  getStock,
  getLowStock,
  createAdjustment,
  getAdjustments,
  getMovements,
  getAdjustmentById
} from "../controllers/inventory.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { inventoryAdjustmentSchema } from "../validators/inventory.validator.js";

const router = Router();

router.use(authMiddleware);

router.get("/stock", allowRoles("Admin", "Manager", "Staff"), getStock);
router.get("/low-stock", allowRoles("Admin", "Manager", "Staff"), getLowStock);
router.post("/adjustments", allowRoles("Admin", "Manager", "Staff"), validate(inventoryAdjustmentSchema), createAdjustment);
router.get("/adjustments", allowRoles("Admin", "Manager", "Staff"), getAdjustments);
router.get("/adjustments/:id", allowRoles("Admin", "Manager", "Staff"), getAdjustmentById);
router.get("/movements/:productId", allowRoles("Admin", "Manager", "Staff"), getMovements);

export default router;
