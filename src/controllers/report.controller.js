import Product from "../models/Product.js";
import SalesOrder from "../models/SalesOrder.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import InventoryAdjustment from "../models/InventoryAdjustment.js";
import { createRoleNotification } from "../services/notification.service.js";
import {
  generateInventoryPdf,
  generateSalesPdf,
  generatePurchasePdf,
  generateLowStockPdf,
  generateShelfStockPdf,
  generateDailyPosPdf,
  generateProductMovementPdf
} from "../utils/pdfGenerator.js";

function toCsv(rows, headers) {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map(function (h) { return `"${String(row[h] ?? "").replace(/"/g, '""')}"`; }).join(","));
  }
  return lines.join("\n");
}

function pdfFilename(prefix) {
  return `${prefix}-${new Date().toISOString().split("T")[0]}.pdf`;
}

async function notifyPdfReport(user, title, module) {
  await createRoleNotification(["Admin", "Manager"], {
    title,
    message: title,
    type: "success",
    module: "report",
    priority: "low",
    actionUrl: "/reports",
    createdBy: user._id
  });
}

export async function inventoryReport(req, res, next) {
  try {
    const products = await Product.find()
      .populate("category", "name")
      .populate("shelf", "shelfName")
      .sort({ name: 1 });

    if (req.query.format === "pdf") {
      generateInventoryPdf(res, products, req.user.name, pdfFilename("inventory-report"));
      await notifyPdfReport(req.user, "Inventory PDF report generated", "report");
      return;
    }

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
      await createRoleNotification(["Admin", "Manager"], {
        title: "CSV report exported",
        message: "Inventory CSV report exported",
        type: "info",
        module: "report",
        createdBy: req.user._id
      });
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

    if (req.query.format === "pdf") {
      generateSalesPdf(res, sales, req.user.name, pdfFilename("sales-report"));
      await notifyPdfReport(req.user, "Sales PDF report generated", "report");
      return;
    }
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

    if (req.query.format === "pdf") {
      generatePurchasePdf(res, orders, req.user.name, pdfFilename("purchase-report"));
      await notifyPdfReport(req.user, "Purchase PDF report generated", "report");
      return;
    }
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
}

export async function lowStockReport(req, res, next) {
  try {
    const products = await Product.find({
      $expr: { $lte: ["$stockQuantity", "$minStockLevel"] }
    })
      .populate("category", "name")
      .populate("shelf", "shelfName")
      .populate("supplier", "name");

    if (req.query.format === "pdf") {
      generateLowStockPdf(res, products, req.user.name, pdfFilename("low-stock-report"), "Low Stock Report");
      await notifyPdfReport(req.user, "Low stock PDF report generated", "report");
      return;
    }
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function outOfStockReport(req, res, next) {
  try {
    const products = await Product.find({ stockQuantity: 0, isActive: true })
      .populate("category", "name")
      .populate("shelf", "shelfName")
      .populate("supplier", "name");

    if (req.query.format === "pdf") {
      generateLowStockPdf(res, products, req.user.name, pdfFilename("out-of-stock-report"), "Out of Stock Report");
      await notifyPdfReport(req.user, "Out of stock PDF report generated", "report");
      return;
    }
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

    if (req.query.format === "pdf") {
      generateShelfStockPdf(res, report, req.user.name, pdfFilename("shelf-stock-report"));
      await notifyPdfReport(req.user, "Shelf-wise PDF report generated", "report");
      return;
    }
    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
}

export async function shelfStockPdfById(req, res, next) {
  try {
    const products = await Product.find({ shelf: req.params.shelfId })
      .populate("category", "name")
      .populate("supplier", "name");
    const shelfName = products[0]?.shelfNameSnapshot || "Shelf";
    generateLowStockPdf(
      res,
      products,
      req.user.name,
      pdfFilename(`shelf-${req.params.shelfId}-stock`),
      `Shelf Stock - ${shelfName}`
    );
    await notifyPdfReport(req.user, "Shelf stock PDF report generated", "report");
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
    const data = { sales, summary };

    if (req.query.format === "pdf") {
      generateDailyPosPdf(res, data, req.user.name, pdfFilename("pos-daily-report"));
      await notifyPdfReport(req.user, "Daily POS PDF report generated", "report");
      return;
    }
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function productMovementReport(req, res, next) {
  try {
    const productId = req.params.productId;
    const filter = productId ? { product: productId } : {};
    const adjustments = await InventoryAdjustment.find(filter)
      .populate("product", "name sku")
      .populate("adjustedBy", "name")
      .sort({ createdAt: -1 });

    if (req.query.format === "pdf" && productId) {
      const product = await Product.findById(productId);
      generateProductMovementPdf(
        res,
        adjustments,
        product,
        req.user.name,
        pdfFilename(`product-movement-${productId}`)
      );
      await notifyPdfReport(req.user, "Product movement PDF report generated", "report");
      return;
    }
    res.json({ success: true, data: adjustments });
  } catch (error) {
    next(error);
  }
}
