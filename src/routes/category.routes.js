import express from "express";
import {
  createCategory,
  getCategories
} from "../controllers/category.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, getCategories);
router.post(
  "/",
  authMiddleware,
  allowRoles("Admin", "Manager"),
  createCategory
);

export default router;