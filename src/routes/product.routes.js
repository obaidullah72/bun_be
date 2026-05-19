import { Router } from "express";
import {
  getProducts,
  getLowStockProducts,
  createProduct,
  getProductById,
  updateProduct,
  deleteProduct,
  scanProduct,
  getByBarcode,
  getBySku
} from "../controllers/product.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createProductSchema, updateProductSchema } from "../validators/product.validator.js";

const router = Router();

router.use(authMiddleware);

router.get("/", allowRoles("Admin", "Manager", "Staff", "Cashier"), getProducts);
router.get("/alerts/low-stock", allowRoles("Admin", "Manager", "Staff"), getLowStockProducts);
router.get("/scan/:code", allowRoles("Admin", "Manager", "Staff", "Cashier"), scanProduct);
router.get("/barcode/:barcode", allowRoles("Admin", "Manager", "Staff", "Cashier"), getByBarcode);
router.get("/sku/:sku", allowRoles("Admin", "Manager", "Staff", "Cashier"), getBySku);
router.get("/:id", allowRoles("Admin", "Manager", "Staff", "Cashier"), getProductById);
router.post("/", allowRoles("Admin", "Manager"), validate(createProductSchema), createProduct);
router.put("/:id", allowRoles("Admin", "Manager"), validate(updateProductSchema), updateProduct);
router.delete("/:id", allowRoles("Admin", "Manager"), deleteProduct);

export default router;
