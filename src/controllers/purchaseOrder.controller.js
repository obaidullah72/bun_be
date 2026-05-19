import PurchaseOrder from "../models/PurchaseOrder.js";
import Product from "../models/Product.js";
import { logActivity } from "../utils/activityLogger.js";
import {
  createRoleNotification,
  checkStockAndNotify
} from "../services/notification.service.js";
import { generatePurchaseOrderPdf } from "../utils/pdfGenerator.js";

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
    await createRoleNotification(["Admin", "Manager"], {
      title: "Purchase Order Created",
      message: `New purchase order from ${populated.supplier?.name || "supplier"}`,
      type: "info",
      module: "purchase",
      actionUrl: `/purchase-orders/${order._id}`,
      createdBy: req.user._id
    });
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
    await createRoleNotification(["Admin", "Manager"], {
      title: "Purchase Order Cancelled",
      message: "Purchase order was cancelled/deleted",
      type: "warning",
      module: "purchase",
      createdBy: req.user._id
    });
    res.json({ success: true, message: "Purchase order deleted" });
  } catch (error) {
    next(error);
  }
}

export async function getPurchaseOrderPdf(req, res, next) {
  try {
    const order = await PurchaseOrder.findById(req.params.id)
      .populate("supplier")
      .populate("items.product", "name sku");
    if (!order) return res.status(404).json({ success: false, message: "Purchase order not found" });
    generatePurchaseOrderPdf(res, order, req.user.name, `purchase-order-${req.params.id}.pdf`);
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
      const updated = await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stockQuantity: item.quantity } },
        { new: true }
      );
      if (updated) {
        await checkStockAndNotify(updated, req.user._id);
        await createRoleNotification(["Admin", "Manager", "Staff"], {
          title: "Product Restocked",
          message: `${updated.name} restocked +${item.quantity} from purchase order`,
          type: "success",
          module: "inventory",
          actionUrl: `/products/${updated._id}`,
          metadata: { productId: String(updated._id) },
          createdBy: req.user._id
        });
      }
    }
    order.status = "received";
    order.receivedDate = new Date();
    await order.save();
    await createRoleNotification(["Admin", "Manager"], {
      title: "Purchase Order Received",
      message: `Purchase order received - stock updated`,
      type: "success",
      module: "purchase",
      priority: "medium",
      actionUrl: `/purchase-orders/${order._id}`,
      createdBy: req.user._id
    });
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
