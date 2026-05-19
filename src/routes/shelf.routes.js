import { Router } from "express";
import {
  getShelves,
  getShelfById,
  createShelf,
  updateShelf,
  deleteShelf,
  getShelfProducts
} from "../controllers/shelf.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { shelfSchema } from "../validators/shelf.validator.js";

const router = Router();

router.use(authMiddleware);

router.get("/", allowRoles("Admin", "Manager", "Staff"), getShelves);
router.get("/:id/products", allowRoles("Admin", "Manager", "Staff"), getShelfProducts);
router.get("/:id", allowRoles("Admin", "Manager", "Staff"), getShelfById);
router.post("/", allowRoles("Admin", "Manager"), validate(shelfSchema), createShelf);
router.put("/:id", allowRoles("Admin", "Manager"), validate(shelfSchema), updateShelf);
router.delete("/:id", allowRoles("Admin", "Manager"), deleteShelf);

export default router;
