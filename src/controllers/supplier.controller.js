import Supplier from "../models/Supplier.js";
import Product from "../models/Product.js";
import PurchaseOrder from "../models/PurchaseOrder.js";

export async function getSuppliers(req, res, next) {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });
    res.json({ success: true, data: suppliers });
  } catch (error) {
    next(error);
  }
}

export async function getSupplierById(req, res, next) {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: "Supplier not found" });
    res.json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
}

export async function createSupplier(req, res, next) {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({ success: true, message: "Supplier created", data: supplier });
  } catch (error) {
    next(error);
  }
}

export async function updateSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!supplier) return res.status(404).json({ success: false, message: "Supplier not found" });
    res.json({ success: true, message: "Supplier updated", data: supplier });
  } catch (error) {
    next(error);
  }
}

export async function getSupplierProducts(req, res, next) {
  try {
    const products = await Product.find({ supplier: req.params.id })
      .populate("category", "name")
      .sort({ name: 1 });
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function getSupplierPurchaseOrders(req, res, next) {
  try {
    const orders = await PurchaseOrder.find({ supplier: req.params.id })
      .populate("items.product", "name sku")
      .sort({ createdAt: -1 });
    const totalValue = orders.reduce(function (s, o) { return s + (o.total || 0); }, 0);
    res.json({ success: true, data: { orders, totalValue } });
  } catch (error) {
    next(error);
  }
}

export async function deleteSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: "Supplier not found" });
    res.json({ success: true, message: "Supplier deleted" });
  } catch (error) {
    next(error);
  }
}
