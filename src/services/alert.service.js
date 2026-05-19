import Product from "../models/Product.js";

export async function getLowStockProducts() {
  return Product.find({
    isActive: true,
    $expr: { $lte: ["$stockQuantity", "$minStockLevel"] },
    stockQuantity: { $gt: 0 }
  })
    .populate("category", "name")
    .populate("supplier", "name")
    .populate("shelf", "shelfName shelfCode pointName")
    .sort({ stockQuantity: 1 });
}

export async function getOutOfStockProducts() {
  return Product.find({ isActive: true, stockQuantity: 0 })
    .populate("category", "name")
    .populate("supplier", "name")
    .populate("shelf", "shelfName shelfCode pointName")
    .sort({ name: 1 });
}

export async function getAlertSummary() {
  const [lowStockProducts, outOfStockProducts] = await Promise.all([
    getLowStockProducts(),
    getOutOfStockProducts()
  ]);
  return {
    lowStockProducts,
    outOfStockProducts,
    warningCount: lowStockProducts.length,
    criticalCount: outOfStockProducts.length,
    totalAlerts: lowStockProducts.length + outOfStockProducts.length
  };
}
