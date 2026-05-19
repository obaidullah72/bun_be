import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";

export async function getDashboardStats(req, res, next) {
  try {
    const totalProducts = await Product.countDocuments();
    const totalCategories = await Category.countDocuments();
    const totalSuppliers = await Supplier.countDocuments();
    const lowStockProducts = await Product.countDocuments({
      $expr: { $lte: ["$stockQuantity", "$minStockLevel"] }
    });
    const outOfStockProducts = await Product.countDocuments({
      stockQuantity: 0
    });

    res.json({
      success: true,
      data: {
        totalProducts,
        totalCategories,
        totalSuppliers,
        lowStockProducts,
        outOfStockProducts
      }
    });
  } catch (error) {
    next(error);
  }
}