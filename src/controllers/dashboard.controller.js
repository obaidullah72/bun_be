import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";
import SalesOrder from "../models/SalesOrder.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import ActivityLog from "../models/ActivityLog.js";
import Notification from "../models/Notification.js";
import { getAlertSummary } from "../services/alert.service.js";
import { buildUserNotificationFilter, isReadForUser } from "../services/notification.service.js";

export async function getStats(req, res, next) {
  try {
    const [totalProducts, totalCategories, totalSuppliers, lowStock, outOfStock, totalSales, todaySales] =
      await Promise.all([
        Product.countDocuments(),
        Category.countDocuments(),
        Supplier.countDocuments(),
        Product.countDocuments({ $expr: { $lte: ["$stockQuantity", "$minStockLevel"] }, stockQuantity: { $gt: 0 } }),
        Product.countDocuments({ stockQuantity: 0 }),
        SalesOrder.countDocuments({ status: "completed" }),
        SalesOrder.aggregate([
          {
            $match: {
              status: "completed",
              orderDate: {
                $gte: new Date(new Date().setHours(0, 0, 0, 0)),
                $lte: new Date(new Date().setHours(23, 59, 59, 999))
              }
            }
          },
          { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } }
        ])
      ]);

    const alertSummary = await getAlertSummary();
    const notifFilter = buildUserNotificationFilter(req.user);
    const recentNotifications = await Notification.find(notifFilter)
      .sort({ createdAt: -1 })
      .limit(8);
    const unreadNotifications = recentNotifications.filter(function (n) {
      return !isReadForUser(n, req.user._id);
    });

    res.json({
      success: true,
      data: {
        totalProducts,
        totalCategories,
        totalSuppliers,
        lowStock,
        outOfStock,
        totalSales,
        todayRevenue: todaySales[0]?.total || 0,
        todaySalesCount: todaySales[0]?.count || 0,
        totalPurchaseOrders: await PurchaseOrder.countDocuments(),
        alertSummary: {
          warningCount: alertSummary.warningCount,
          criticalCount: alertSummary.criticalCount,
          totalAlerts: alertSummary.totalAlerts
        },
        recentNotifications: recentNotifications.map(function (n) {
          const obj = n.toObject();
          obj.isReadForUser = isReadForUser(n, req.user._id);
          return obj;
        }),
        unreadNotificationCount: unreadNotifications.length
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getRecentActivity(req, res, next) {
  try {
    const logs = await ActivityLog.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
}

export async function getSalesSummary(req, res, next) {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const summary = await SalesOrder.aggregate([
      { $match: { status: "completed", orderDate: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } },
          total: { $sum: "$total" },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
}

export async function getStockSummary(req, res, next) {
  try {
    const summary = await Product.aggregate([
      {
        $group: {
          _id: null,
          totalStock: { $sum: "$stockQuantity" },
          totalValue: { $sum: { $multiply: ["$stockQuantity", "$purchasePrice"] } }
        }
      }
    ]);
    res.json({ success: true, data: summary[0] || { totalStock: 0, totalValue: 0 } });
  } catch (error) {
    next(error);
  }
}
