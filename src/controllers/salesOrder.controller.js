import SalesOrder from "../models/SalesOrder.js";
import { generateSalesOrderPdf } from "../utils/pdfGenerator.js";

export async function getSalesOrders(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === "Cashier") filter.createdBy = req.user._id;
    const orders = await SalesOrder.find(filter)
      .populate("items.product", "name sku")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

export async function getSalesOrderById(req, res, next) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === "Cashier") filter.createdBy = req.user._id;
    const order = await SalesOrder.findOne(filter)
      .populate("items.product", "name sku barcode")
      .populate("createdBy", "name email");
    if (!order) return res.status(404).json({ success: false, message: "Sales order not found" });
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function createSalesOrder(req, res, next) {
  try {
    const { generateInvoiceNumber } = await import("../utils/invoice.js");
    const items = req.body.items.map(function (item) {
      const lineTotal = item.quantity * item.unitPrice - (item.discount || 0);
      return { ...item, total: lineTotal };
    });
    const subtotal = items.reduce(function (s, i) { return s + i.total; }, 0);
    const tax = req.body.tax || 0;
    const discount = req.body.discount || 0;
    const total = subtotal + tax - discount;
    const order = await SalesOrder.create({
      ...req.body,
      invoiceNumber: await generateInvoiceNumber(),
      items,
      subtotal,
      tax,
      discount,
      total,
      createdBy: req.user._id
    });
    res.status(201).json({ success: true, message: "Sales order created", data: order });
  } catch (error) {
    next(error);
  }
}

export async function updateSalesOrder(req, res, next) {
  try {
    const order = await SalesOrder.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!order) return res.status(404).json({ success: false, message: "Sales order not found" });
    res.json({ success: true, message: "Sales order updated", data: order });
  } catch (error) {
    next(error);
  }
}

export async function deleteSalesOrder(req, res, next) {
  try {
    const order = await SalesOrder.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Sales order not found" });
    res.json({ success: true, message: "Sales order deleted" });
  } catch (error) {
    next(error);
  }
}

export async function getSalesOrderPdf(req, res, next) {
  try {
    const order = await SalesOrder.findById(req.params.id)
      .populate("items.product", "name sku")
      .populate("createdBy", "name");
    if (!order) return res.status(404).json({ success: false, message: "Sales order not found" });
    generateSalesOrderPdf(res, order, req.user.name, `sales-order-${order.invoiceNumber}.pdf`);
  } catch (error) {
    next(error);
  }
}
