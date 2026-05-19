import express from "express";
import {
  createSupplier,
  getSuppliers
} from "../controllers/supplier.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, getSuppliers);
router.post(
  "/",
  authMiddleware,
  allowRoles("Admin", "Manager"),
  createSupplier
);

export default router;