import {
  getLowStockProducts,
  getOutOfStockProducts,
  getAlertSummary
} from "../services/alert.service.js";

export async function getLowStockAlerts(req, res, next) {
  try {
    const products = await getLowStockProducts();
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function getOutOfStockAlerts(req, res, next) {
  try {
    const products = await getOutOfStockProducts();
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
}

export async function getAlertsSummary(req, res, next) {
  try {
    const summary = await getAlertSummary();
    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
}
