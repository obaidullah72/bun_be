import express from "express";
import {
  createShelf,
  getShelfProducts,
  getShelves
} from "../controllers/shelf.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, getShelves);
router.get("/:id/products", authMiddleware, getShelfProducts);

router.post(
  "/",
  authMiddleware,
  allowRoles("Admin", "Manager"),
  createShelf
);

export default router;