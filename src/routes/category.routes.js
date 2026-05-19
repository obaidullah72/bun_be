import { Router } from "express";
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryProducts
} from "../controllers/category.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { categorySchema } from "../validators/category.validator.js";

const router = Router();

router.use(authMiddleware);

router.get("/", allowRoles("Admin", "Manager", "Staff"), getCategories);
router.get("/:id/products", allowRoles("Admin", "Manager", "Staff"), getCategoryProducts);
router.get("/:id", allowRoles("Admin", "Manager", "Staff"), getCategoryById);
router.post("/", allowRoles("Admin", "Manager"), validate(categorySchema), createCategory);
router.put("/:id", allowRoles("Admin", "Manager"), validate(categorySchema), updateCategory);
router.delete("/:id", allowRoles("Admin", "Manager"), deleteCategory);

export default router;
