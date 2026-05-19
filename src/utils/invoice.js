import SalesOrder from "../models/SalesOrder.js";

export async function generateInvoiceNumber() {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const prefix = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const count = await SalesOrder.countDocuments({ createdAt: { $gte: start, $lte: end } });
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}
