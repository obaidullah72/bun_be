import { Router } from "express";
import {
  getSalesOrders,
  getSalesOrderById,
  createSalesOrder,
  updateSalesOrder,
  deleteSalesOrder,
  getSalesOrderPdf
} from "../controllers/salesOrder.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", allowRoles("Admin", "Manager", "Cashier"), getSalesOrders);
router.get("/:id/pdf", allowRoles("Admin", "Manager", "Cashier"), getSalesOrderPdf);
router.get("/:id", allowRoles("Admin", "Manager", "Cashier"), getSalesOrderById);
router.post("/", allowRoles("Admin", "Manager"), createSalesOrder);
router.put("/:id", allowRoles("Admin", "Manager"), updateSalesOrder);
router.delete("/:id", allowRoles("Admin", "Manager"), deleteSalesOrder);

export default router;
