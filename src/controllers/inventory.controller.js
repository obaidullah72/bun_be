import Product from "../models/Product.js";
import InventoryAdjustment from "../models/InventoryAdjustment.js";
import { logActivity } from "../utils/activityLogger.js";
import {
  createRoleNotification,
  checkStockAndNotify
} from "../services/notification.service.js";

const increaseTypes = ["increase", "return"];
const decreaseTypes = ["decrease", "damage", "lost", "expired"];

export async function getStock(req, res, next) {
  try {
    const products = await Product.find()
      .populate("category", "name")
      .populate("shelf", "shelfName pointName")
      .sort({ name: 1 });
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function getLowStock(req, res, next) {
  try {
    const products = await Product.find({
      $expr: { $lte: ["$stockQuantity", "$minStockLevel"] }
    }).populate("category", "name");
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function createAdjustment(req, res, next) {
  try {
    const { product: productId, type, quantity, reason } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const previousStock = product.stockQuantity;
    let newStock = previousStock;

    if (type === "correction") {
      newStock = quantity;
    } else if (increaseTypes.includes(type)) {
      newStock = previousStock + quantity;
    } else if (decreaseTypes.includes(type)) {
      newStock = Math.max(0, previousStock - quantity);
    }

    product.stockQuantity = newStock;
    await product.save();

    const notifTitles = {
      increase: "Stock Increased",
      decrease: "Stock Decreased",
      correction: "Stock Correction",
      damage: "Damaged Item Logged",
      lost: "Lost Item Logged",
      expired: "Expired Item Logged",
      return: "Stock Returned"
    };
    await createRoleNotification(["Admin", "Manager", "Staff"], {
      title: notifTitles[type] || "Stock Adjusted",
      message: `${product.name}: ${previousStock} → ${newStock} (${type})`,
      type: decreaseTypes.includes(type) || type === "damage" ? "warning" : "info",
      module: "inventory",
      priority: newStock === 0 ? "critical" : "medium",
      actionUrl: `/products/${product._id}`,
      metadata: { productId: String(product._id), adjustmentType: type },
      createdBy: req.user._id
    });
    await checkStockAndNotify(product, req.user._id);

    const adjustment = await InventoryAdjustment.create({
      product: productId,
      type,
      quantity,
      reason: reason || "",
      previousStock,
      newStock,
      adjustedBy: req.user._id
    });

    await logActivity({
      user: req.user,
      action: "adjust",
      module: "inventory",
      description: `${type} adjustment for ${product.name}: ${previousStock} -> ${newStock}`,
      ipAddress: req.ip
    });

    const populated = await InventoryAdjustment.findById(adjustment._id)
      .populate("product", "name sku")
      .populate("adjustedBy", "name");

    res.status(201).json({ success: true, message: "Stock adjusted", data: populated });
  } catch (error) {
    next(error);
  }
}

export async function getAdjustments(req, res, next) {
  try {
    const adjustments = await InventoryAdjustment.find()
      .populate("product", "name sku")
      .populate("adjustedBy", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: adjustments });
  } catch (error) {
    next(error);
  }
}

export async function getMovements(req, res, next) {
  try {
    const adjustments = await InventoryAdjustment.find({ product: req.params.productId })
      .populate("adjustedBy", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: adjustments });
  } catch (error) {
    next(error);
  }
}

export async function getAdjustmentById(req, res, next) {
  try {
    const adjustment = await InventoryAdjustment.findById(req.params.id)
      .populate("product")
      .populate("adjustedBy", "name email role");
    if (!adjustment) {
      return res.status(404).json({ success: false, message: "Adjustment not found" });
    }
    res.json({ success: true, data: adjustment });
  } catch (error) {
    next(error);
  }
}
