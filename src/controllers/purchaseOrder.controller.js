import PurchaseOrder from "../models/PurchaseOrder.js";
import Product from "../models/Product.js";
import { logActivity } from "../utils/activityLogger.js";

function calcTotals(items, tax = 0) {
  const subtotal = items.reduce(function (sum, i) {
    return sum + i.quantity * i.unitPrice;
  }, 0);
  return { subtotal, tax, total: subtotal + tax };
}

export async function getPurchaseOrders(req, res, next) {
  try {
    const orders = await PurchaseOrder.find()
      .populate("supplier", "name")
      .populate("items.product", "name sku")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

export async function getPurchaseOrderById(req, res, next) {
  try {
    const order = await PurchaseOrder.findById(req.params.id)
      .populate("supplier")
      .populate("items.product")
      .populate("createdBy", "name");
    if (!order) return res.status(404).json({ success: false, message: "Purchase order not found" });
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function createPurchaseOrder(req, res, next) {
  try {
    const items = req.body.items.map(function (item) {
      return {
        ...item,
        total: item.quantity * item.unitPrice
      };
    });
    const totals = calcTotals(items, req.body.tax || 0);
    const order = await PurchaseOrder.create({
      ...req.body,
      items,
      ...totals,
      createdBy: req.user._id
    });
    const populated = await PurchaseOrder.findById(order._id).populate("supplier", "name");
    res.status(201).json({ success: true, message: "Purchase order created", data: populated });
  } catch (error) {
    next(error);
  }
}

export async function updatePurchaseOrder(req, res, next) {
  try {
    const existing = await PurchaseOrder.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Purchase order not found" });
    if (existing.status === "received") {
      return res.status(400).json({ success: false, message: "Cannot update received order" });
    }
    let update = { ...req.body };
    if (req.body.items) {
      update.items = req.body.items.map(function (item) {
        return { ...item, total: item.quantity * item.unitPrice };
      });
      Object.assign(update, calcTotals(update.items, req.body.tax ?? existing.tax));
    }
    const order = await PurchaseOrder.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate("supplier", "name")
      .populate("items.product", "name sku");
    res.json({ success: true, message: "Purchase order updated", data: order });
  } catch (error) {
    next(error);
  }
}

export async function deletePurchaseOrder(req, res, next) {
  try {
    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Purchase order not found" });
    if (order.status === "received") {
      return res.status(400).json({ success: false, message: "Cannot delete received order" });
    }
    await order.deleteOne();
    res.json({ success: true, message: "Purchase order deleted" });
  } catch (error) {
    next(error);
  }
}

export async function receivePurchaseOrder(req, res, next) {
  try {
    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Purchase order not found" });
    if (order.status === "received") {
      return res.status(400).json({ success: false, message: "Order already received" });
    }
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stockQuantity: item.quantity }
      });
    }
    order.status = "received";
    order.receivedDate = new Date();
    await order.save();
    await logActivity({
      user: req.user,
      action: "receive",
      module: "purchase-orders",
      description: `Received purchase order ${order._id}`,
      ipAddress: req.ip
    });
    res.json({ success: true, message: "Purchase order received", data: order });
  } catch (error) {
    next(error);
  }
}
