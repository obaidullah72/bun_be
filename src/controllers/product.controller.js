import Product from "../models/Product.js";
import Shelf from "../models/Shelf.js";
import { buildShelfSnapshot } from "../utils/shelfSnapshot.js";
import { logActivity } from "../utils/activityLogger.js";
import { buildProductCodeQuery } from "../utils/productLookup.js";

async function applyShelfSnapshot(data) {
  if (data.shelf) {
    const shelf = await Shelf.findById(data.shelf);
    if (shelf) Object.assign(data, buildShelfSnapshot(shelf));
  }
  if (!data.qrCodeValue && data.sku) data.qrCodeValue = data.sku;
  return data;
}

export async function getProducts(req, res, next) {
  try {
    const { search, category, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } }
      ];
    }
    if (category) filter.category = category;
    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name")
        .populate("supplier", "name")
        .populate("shelf", "shelfName rackNumber rowNumber pointName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(filter)
    ]);
    res.json({
      success: true,
      data: products,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
}

export async function getLowStockProducts(req, res, next) {
  try {
    const products = await Product.find({
      $expr: { $lte: ["$stockQuantity", "$minStockLevel"] },
      isActive: true
    })
      .populate("category", "name")
      .populate("shelf", "shelfName pointName");
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const data = await applyShelfSnapshot({ ...req.body });
    const product = await Product.create(data);
    await logActivity({
      user: req.user,
      action: "create",
      module: "products",
      description: `Created product ${product.name}`,
      ipAddress: req.ip
    });
    res.status(201).json({ success: true, message: "Product created", data: product });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(req, res, next) {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category")
      .populate("supplier")
      .populate("shelf");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const data = await applyShelfSnapshot({ ...req.body });
    const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true })
      .populate("category")
      .populate("supplier")
      .populate("shelf");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, message: "Product updated", data: product });
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    next(error);
  }
}

export async function scanProduct(req, res, next) {
  try {
    const code = decodeURIComponent(req.params.code).trim();
    const product = await Product.findOne(buildProductCodeQuery(code))
      .populate("category", "name")
      .populate("shelf", "shelfName rackNumber rowNumber pointName");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
}

export async function getByBarcode(req, res, next) {
  req.params.code = req.params.barcode;
  return scanProduct(req, res, next);
}

export async function getBySku(req, res, next) {
  req.params.code = req.params.sku;
  return scanProduct(req, res, next);
}
