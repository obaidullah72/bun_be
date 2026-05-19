import Product from "../models/Product.js";
import SalesOrder from "../models/SalesOrder.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import InventoryAdjustment from "../models/InventoryAdjustment.js";

function toCsv(rows, headers) {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map(function (h) { return `"${String(row[h] ?? "").replace(/"/g, '""')}"`; }).join(","));
  }
  return lines.join("\n");
}

export async function inventoryReport(req, res, next) {
  try {
    const products = await Product.find()
      .populate("category", "name")
      .populate("shelf", "shelfName")
      .sort({ name: 1 });
    if (req.query.format === "csv") {
      const csv = toCsv(
        products.map(function (p) {
          return {
            name: p.name,
            sku: p.sku,
            category: p.category?.name,
            stock: p.stockQuantity,
            minStock: p.minStockLevel,
            value: p.stockQuantity * p.purchasePrice
          };
        }),
        ["name", "sku", "category", "stock", "minStock", "value"]
      );
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=inventory-report.csv");
      return res.send(csv);
    }
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function salesReport(req, res, next) {
  try {
    const { from, to } = req.query;
    const filter = { status: "completed" };
    if (from || to) {
      filter.orderDate = {};
      if (from) filter.orderDate.$gte = new Date(from);
      if (to) filter.orderDate.$lte = new Date(to);
    }
    const sales = await SalesOrder.find(filter)
      .populate("createdBy", "name")
      .sort({ orderDate: -1 });
    res.json({ success: true, data: sales });
  } catch (error) {
    next(error);
  }
}

export async function purchasesReport(req, res, next) {
  try {
    const orders = await PurchaseOrder.find()
      .populate("supplier", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

export async function lowStockReport(req, res, next) {
  try {
    const products = await Product.find({
      $expr: { $lte: ["$stockQuantity", "$minStockLevel"] }
    }).populate("category", "name").populate("shelf", "shelfName");
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function shelfStockReport(req, res, next) {
  try {
    const report = await Product.aggregate([
      { $match: { shelf: { $ne: null } } },
      {
        $group: {
          _id: "$shelf",
          shelfName: { $first: "$shelfNameSnapshot" },
          totalProducts: { $sum: 1 },
          totalStock: { $sum: "$stockQuantity" }
        }
      },
      { $sort: { shelfName: 1 } }
    ]);
    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
}

export async function posDailyReport(req, res, next) {
  try {
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    const sales = await SalesOrder.find({
      orderDate: { $gte: start, $lte: end },
      status: "completed"
    }).populate("createdBy", "name");
    const summary = {
      date: start.toISOString().split("T")[0],
      count: sales.length,
      revenue: sales.reduce(function (s, sale) { return s + sale.total; }, 0)
    };
    res.json({ success: true, data: { sales, summary } });
  } catch (error) {
    next(error);
  }
}

export async function productMovementReport(req, res, next) {
  try {
    const adjustments = await InventoryAdjustment.find()
      .populate("product", "name sku")
      .populate("adjustedBy", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: adjustments });
  } catch (error) {
    next(error);
  }
}
