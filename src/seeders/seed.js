import mongoose from "mongoose";
import { env } from "../config/env.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";
import Shelf from "../models/Shelf.js";
import Product from "../models/Product.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import SalesOrder from "../models/SalesOrder.js";
import InventoryAdjustment from "../models/InventoryAdjustment.js";
import ActivityLog from "../models/ActivityLog.js";
import Notification from "../models/Notification.js";
import { hashPassword } from "../utils/password.js";
import { buildShelfSnapshot } from "../utils/shelfSnapshot.js";

const categoriesData = [
  { name: "Groceries", description: "Daily grocery items" },
  { name: "Beverages", description: "Drinks and juices" },
  { name: "Snacks", description: "Packaged snacks" },
  { name: "Dairy", description: "Milk and dairy products" },
  { name: "Household", description: "Cleaning and household" }
];

const suppliersData = [
  { name: "Fresh Foods Ltd", contactPerson: "Ali Khan", email: "ali@freshfoods.com", phone: "03001111111" },
  { name: "Metro Wholesale", contactPerson: "Sara Ahmed", email: "sara@metro.com", phone: "03002222222" },
  { name: "City Distributors", contactPerson: "Omar", email: "omar@city.com", phone: "03003333333" },
  { name: "Quick Supply Co", contactPerson: "Fatima", email: "fatima@quick.com", phone: "03004444444" },
  { name: "Prime Traders", contactPerson: "Hassan", email: "hassan@prime.com", phone: "03005555555" }
];

const shelvesData = [
  { shelfName: "Shelf A", shelfCode: "A-001", zone: "Front", rackNumber: "Rack 1", rowNumber: "Row 1", columnNumber: "Col 1", pointName: "Point 1" },
  { shelfName: "Shelf B", shelfCode: "B-001", zone: "Front", rackNumber: "Rack 1", rowNumber: "Row 2", columnNumber: "Col 1", pointName: "Point 2" },
  { shelfName: "Shelf C", shelfCode: "C-001", zone: "Middle", rackNumber: "Rack 2", rowNumber: "Row 1", columnNumber: "Col 2", pointName: "Point 3" },
  { shelfName: "Cold Storage", shelfCode: "CS-001", zone: "Back", rackNumber: "Rack 3", rowNumber: "Row 1", columnNumber: "Col 1", pointName: "Point 1" },
  { shelfName: "Freezer Zone", shelfCode: "FZ-001", zone: "Back", rackNumber: "Rack 3", rowNumber: "Row 2", columnNumber: "Col 1", pointName: "Point 2" },
  { shelfName: "Bulk Storage", shelfCode: "BS-001", zone: "Warehouse", rackNumber: "Rack 4", rowNumber: "Row 1", columnNumber: "Col 1", pointName: "Point 1" },
  { shelfName: "Checkout Display", shelfCode: "CD-001", zone: "Front", rackNumber: "Rack 5", rowNumber: "Row 1", columnNumber: "Col 1", pointName: "Point 1" },
  { shelfName: "Seasonal Items", shelfCode: "SI-001", zone: "Top", rackNumber: "Rack 6", rowNumber: "Row 1", columnNumber: "Col 1", pointName: "Point 1" }
];

const productNames = [
  "Milk Pack 1L", "Rice Bag 5kg", "Cooking Oil 1L", "Sugar 1kg", "Salt 500g",
  "Tea Pack", "Coffee Jar", "Biscuits Pack", "Chips Bag", "Chocolate Bar",
  "Orange Juice", "Cola Bottle", "Mineral Water", "Yogurt Cup", "Cheese Block",
  "Bread Loaf", "Eggs Tray", "Butter Pack", "Tomato Ketchup", "Dish Soap",
  "Laundry Detergent", "Toilet Paper", "Shampoo Bottle", "Toothpaste", "Hand Sanitizer"
];

async function seed() {
  try {
    await mongoose.connect(env.MONGO_URI);
    console.log("Connected to MongoDB");

    await Promise.all([
      User.deleteMany(),
      Category.deleteMany(),
      Supplier.deleteMany(),
      Shelf.deleteMany(),
      Product.deleteMany(),
      PurchaseOrder.deleteMany(),
      SalesOrder.deleteMany(),
      InventoryAdjustment.deleteMany(),
      ActivityLog.deleteMany(),
      Notification.deleteMany()
    ]);

    const users = await User.insertMany([
      { name: "Admin User", email: "admin@gmail.com", password: await hashPassword("1234567a-"), role: "Admin" },
      { name: "Manager User", email: "manager@gmail.com", password: await hashPassword("1234567a-"), role: "Manager" },
      { name: "Staff User", email: "staff@gmail.com", password: await hashPassword("1234567a-"), role: "Staff" },
      { name: "Cashier User", email: "cashier@gmail.com", password: await hashPassword("1234567a-"), role: "Cashier" }
    ]);

    const categories = await Category.insertMany(categoriesData);
    const suppliers = await Supplier.insertMany(suppliersData);
    const shelves = await Shelf.insertMany(shelvesData);

    const products = [];
    for (let i = 0; i < 25; i++) {
      const shelf = shelves[i % shelves.length];
      const snap = buildShelfSnapshot(shelf);
      const sku = `SKU-${String(i + 1).padStart(3, "0")}`;
      products.push({
        name: productNames[i],
        sku,
        barcode: `${1000000000 + i}`,
        qrCodeValue: sku,
        description: `${productNames[i]} description`,
        category: categories[i % categories.length]._id,
        supplier: suppliers[i % suppliers.length]._id,
        shelf: shelf._id,
        ...snap,
        purchasePrice: 50 + i * 10,
        sellingPrice: 80 + i * 15,
        stockQuantity: i < 3 ? 0 : i < 8 ? 2 : 5 + (i % 20),
        minStockLevel: i < 8 ? 5 : 3 + (i % 5),
        unit: ["pcs", "kg", "liter", "box", "pack"][i % 5],
        batchNumber: `BATCH-${i + 1}`,
        isActive: true
      });
    }
    const createdProducts = await Product.insertMany(products);

    const poItems = createdProducts.slice(0, 5).map(function (p, idx) {
      return { product: p._id, quantity: 10, unitPrice: p.purchasePrice, total: 10 * p.purchasePrice };
    });
    const poSubtotal = poItems.reduce(function (s, i) { return s + i.total; }, 0);
    await PurchaseOrder.insertMany([
      {
        supplier: suppliers[0]._id,
        items: poItems,
        subtotal: poSubtotal,
        tax: 0,
        total: poSubtotal,
        status: "received",
        receivedDate: new Date(),
        createdBy: users[1]._id
      },
      {
        supplier: suppliers[1]._id,
        items: poItems.slice(0, 3),
        subtotal: poItems.slice(0, 3).reduce(function (s, i) { return s + i.total; }, 0),
        tax: 0,
        total: poItems.slice(0, 3).reduce(function (s, i) { return s + i.total; }, 0),
        status: "ordered",
        createdBy: users[1]._id
      }
    ]);

    const saleItems = createdProducts.slice(0, 3).map(function (p) {
      return {
        product: p._id,
        quantity: 2,
        unitPrice: p.sellingPrice,
        discount: 0,
        total: 2 * p.sellingPrice
      };
    });
    const saleSubtotal = saleItems.reduce(function (s, i) { return s + i.total; }, 0);
    await SalesOrder.create({
      invoiceNumber: "INV-SEED-0001",
      customerName: "Walk-in Customer",
      items: saleItems,
      subtotal: saleSubtotal,
      tax: 0,
      discount: 0,
      total: saleSubtotal,
      paymentMethod: "Cash",
      paidAmount: saleSubtotal,
      changeAmount: 0,
      paymentStatus: "paid",
      status: "completed",
      createdBy: users[3]._id
    });

    await InventoryAdjustment.insertMany([
      {
        product: createdProducts[0]._id,
        type: "increase",
        quantity: 5,
        reason: "Initial stock correction",
        previousStock: createdProducts[0].stockQuantity,
        newStock: createdProducts[0].stockQuantity + 5,
        adjustedBy: users[2]._id
      },
      {
        product: createdProducts[1]._id,
        type: "damage",
        quantity: 1,
        reason: "Damaged packaging",
        previousStock: createdProducts[1].stockQuantity,
        newStock: Math.max(0, createdProducts[1].stockQuantity - 1),
        adjustedBy: users[2]._id
      }
    ]);

    await ActivityLog.insertMany([
      { user: users[0]._id, action: "seed", module: "system", description: "Database seeded" },
      { user: users[1]._id, action: "create", module: "products", description: "Products batch created" },
      { user: users[3]._id, action: "create", module: "pos", description: "Sample POS sale created" }
    ]);

    const lowStockProducts = createdProducts.filter(function (p) {
      return p.stockQuantity > 0 && p.stockQuantity <= p.minStockLevel;
    });
    const outOfStockProducts = createdProducts.filter(function (p) {
      return p.stockQuantity === 0;
    });

    const notifications = [
      {
        title: "Out of Stock",
        message: `${outOfStockProducts[0]?.name || "Product"} is out of stock`,
        type: "danger",
        module: "inventory",
        priority: "critical",
        targetRoles: ["Admin", "Manager", "Staff"],
        actionUrl: `/products/${outOfStockProducts[0]?._id}`,
        metadata: { productId: String(outOfStockProducts[0]?._id), alertType: "out_of_stock" },
        createdBy: users[0]._id
      },
      {
        title: "Low Stock Warning",
        message: `${lowStockProducts[0]?.name || "Product"} is running low`,
        type: "warning",
        module: "inventory",
        priority: "high",
        targetRoles: ["Admin", "Manager", "Staff"],
        actionUrl: `/products/${lowStockProducts[0]?._id}`,
        metadata: { productId: String(lowStockProducts[0]?._id), alertType: "low_stock" },
        createdBy: users[1]._id
      },
      {
        title: "Sale Completed",
        message: "Sample POS sale INV-SEED-0001 completed",
        type: "success",
        module: "pos",
        targetRoles: ["Admin", "Manager", "Cashier"],
        actionUrl: "/sales-orders",
        createdBy: users[3]._id
      },
      {
        title: "Purchase Order Received",
        message: "Purchase order received and stock updated",
        type: "success",
        module: "purchase",
        targetRoles: ["Admin", "Manager"],
        createdBy: users[1]._id
      },
      {
        title: "Inventory PDF report generated",
        message: "Low stock PDF report generated",
        type: "info",
        module: "report",
        targetRoles: ["Admin", "Manager"],
        createdBy: users[0]._id
      }
    ];
    await Notification.insertMany(notifications);

    console.log("\nSeed completed successfully!");
    console.log("Users:");
    console.log("  admin@gmail.com / Admin123!");
    console.log("  manager@gmail.com / Manager123!");
    console.log("  staff@gmail.com / Staff123!");
    console.log("  cashier@gmail.com / Cashier123!");
    console.log(`\nCreated: ${categories.length} categories, ${suppliers.length} suppliers, ${shelves.length} shelves, ${createdProducts.length} products`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seed();
