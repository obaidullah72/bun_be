import Product from "../models/Product.js";
import Shelf from "../models/Shelf.js";
import { buildShelfSnapshot } from "../utils/shelfSnapshot.js";
import { logActivity } from "../utils/activityLogger.js";
import { buildProductCodeQuery } from "../utils/productLookup.js";
import {
  createRoleNotification,
  checkStockAndNotify
} from "../services/notification.service.js";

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
    const { search, category, stockStatus, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } }
      ];
    }
    if (category) filter.category = category;
    if (stockStatus === "out") filter.stockQuantity = 0;
    if (stockStatus === "low") {
      filter.$expr = { $lte: ["$stockQuantity", "$minStockLevel"] };
      filter.stockQuantity = { $gt: 0 };
    }
    if (stockStatus === "in") {
      filter.$expr = { $gt: ["$stockQuantity", "$minStockLevel"] };
    }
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
    await createRoleNotification(["Admin", "Manager", "Staff"], {
      title: "Product Created",
      message: `New product "${product.name}" (${product.sku}) was created`,
      type: "success",
      module: "product",
      priority: "low",
      actionUrl: `/products/${product._id}`,
      metadata: { productId: String(product._id) },
      createdBy: req.user._id
    });
    await checkStockAndNotify(product, req.user._id);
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
    const existing = await Product.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Product not found" });

    const data = await applyShelfSnapshot({ ...req.body });
    const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true })
      .populate("category")
      .populate("supplier")
      .populate("shelf");
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    await createRoleNotification(["Admin", "Manager", "Staff"], {
      title: "Product Updated",
      message: `Product "${product.name}" was updated`,
      type: "info",
      module: "product",
      actionUrl: `/products/${product._id}`,
      metadata: { productId: String(product._id) },
      createdBy: req.user._id
    });

    if (req.body.shelf && String(req.body.shelf) !== String(existing.shelf)) {
      await createRoleNotification(["Admin", "Manager", "Staff"], {
        title: "Product Assigned to Shelf",
        message: `${product.name} assigned to shelf ${product.shelfNameSnapshot || ""}`,
        type: "info",
        module: "shelf",
        actionUrl: `/products/${product._id}`,
        createdBy: req.user._id
      });
    }
    if (req.body.image && req.body.image !== existing.image) {
      await createRoleNotification(["Admin", "Manager"], {
        title: "Product Image Updated",
        message: `Image updated for ${product.name}`,
        type: "info",
        module: "product",
        actionUrl: `/products/${product._id}`,
        createdBy: req.user._id
      });
    }
    if (req.body.sellingPrice !== undefined && req.body.sellingPrice !== existing.sellingPrice) {
      await createRoleNotification(["Admin", "Manager"], {
        title: "Product Price Changed",
        message: `${product.name} price changed to ${product.sellingPrice}`,
        type: "warning",
        module: "product",
        priority: "medium",
        actionUrl: `/products/${product._id}`,
        createdBy: req.user._id
      });
    }
    if (req.body.isActive !== undefined && req.body.isActive !== existing.isActive) {
      await createRoleNotification(["Admin", "Manager"], {
        title: "Product Status Changed",
        message: `${product.name} is now ${product.isActive ? "active" : "inactive"}`,
        type: product.isActive ? "success" : "warning",
        module: "product",
        actionUrl: `/products/${product._id}`,
        createdBy: req.user._id
      });
    }

    await checkStockAndNotify(product, req.user._id);
    res.json({ success: true, message: "Product updated", data: product });
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    product.isActive = false;
    await product.save();
    await createRoleNotification(["Admin", "Manager"], {
      title: "Product Deactivated",
      message: `Product "${product.name}" was deactivated`,
      type: "warning",
      module: "product",
      priority: "medium",
      createdBy: req.user._id
    });
    res.json({ success: true, message: "Product deactivated", data: product });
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
