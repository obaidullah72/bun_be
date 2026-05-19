import Product from "../models/Product.js";

export async function getProducts(req, res, next) {
  try {
    const products = await Product.find()
      .populate("category")
      .populate("supplier")
      .populate("shelf")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const product = await Product.create(req.body);

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product
    });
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

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
}

export async function scanProduct(req, res, next) {
  try {
    const code = req.params.code;

    const product = await Product.findOne({
      $or: [{ sku: code }, { barcode: code }, { qrCodeValue: code }]
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
}