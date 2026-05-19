import Product from "../models/Product.js";
import SalesOrder from "../models/SalesOrder.js";
import { generateInvoiceNumber } from "../utils/invoice.js";
import { logActivity } from "../utils/activityLogger.js";

export async function createSale(req, res, next) {
  try {
    const { items, tax = 0, discount = 0, paymentMethod, paidAmount, customerName, customerEmail, customerPhone, notes } = req.body;
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.product}` });
      }
      if (product.stockQuantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${product.stockQuantity}`
        });
      }
      const itemDiscount = item.discount || 0;
      const lineTotal = item.quantity * item.unitPrice - itemDiscount;
      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: itemDiscount,
        total: lineTotal
      });
      subtotal += lineTotal;
    }

    const total = subtotal + tax - discount;
    const changeAmount = Math.max(0, paidAmount - total);
    if (paidAmount < total) {
      return res.status(400).json({ success: false, message: "Paid amount is less than total" });
    }

    const invoiceNumber = await generateInvoiceNumber();
    const sale = await SalesOrder.create({
      invoiceNumber,
      customerName: customerName || "",
      customerEmail: customerEmail || "",
      customerPhone: customerPhone || "",
      items: orderItems,
      subtotal,
      tax,
      discount,
      total,
      paymentMethod,
      paidAmount,
      changeAmount,
      paymentStatus: "paid",
      status: "completed",
      notes: notes || "",
      createdBy: req.user._id
    });

    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stockQuantity: -item.quantity }
      });
    }

    await logActivity({
      user: req.user,
      action: "create",
      module: "pos",
      description: `POS sale ${invoiceNumber} - ${total}`,
      metadata: { saleId: sale._id },
      ipAddress: req.ip
    });

    const populated = await SalesOrder.findById(sale._id)
      .populate("items.product", "name sku sellingPrice")
      .populate("createdBy", "name");

    res.status(201).json({ success: true, message: "Sale completed", data: populated });
  } catch (error) {
    next(error);
  }
}

export async function getTodaySales(req, res, next) {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const filter = { orderDate: { $gte: start, $lte: end }, status: "completed" };
    if (req.user.role === "Cashier") filter.createdBy = req.user._id;
    const sales = await SalesOrder.find(filter)
      .populate("items.product", "name sku")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
    const summary = {
      count: sales.length,
      totalRevenue: sales.reduce(function (sum, s) { return sum + s.total; }, 0)
    };
    res.json({ success: true, data: { sales, summary } });
  } catch (error) {
    next(error);
  }
}

export async function getSaleById(req, res, next) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === "Cashier") filter.createdBy = req.user._id;
    const sale = await SalesOrder.findOne(filter)
      .populate("items.product", "name sku sellingPrice unit")
      .populate("createdBy", "name email");
    if (!sale) return res.status(404).json({ success: false, message: "Sale not found" });
    res.json({ success: true, data: sale });
  } catch (error) {
    next(error);
  }
}

export async function scanProduct(req, res, next) {
  try {
    const { code } = req.body;
    const product = await Product.findOne({
      $or: [{ sku: code }, { barcode: code }, { qrCodeValue: code }],
      isActive: true
    }).populate("category", "name");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

export async function getReceipt(req, res, next) {
  return getSaleById(req, res, next);
}
