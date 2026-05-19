import express from "express";
import {
  createProduct,
  getProductById,
  getProducts,
  scanProduct
} from "../controllers/product.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, getProducts);
router.get("/scan/:code", authMiddleware, scanProduct);
router.get("/:id", authMiddleware, getProductById);

router.post(
  "/",
  authMiddleware,
  allowRoles("Admin", "Manager"),
  createProduct
);

export default router;