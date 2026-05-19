import mongoose from "mongoose";
import { env } from "../config/env.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";
import Shelf from "../models/Shelf.js";
import Product from "../models/Product.js";
import { hashPassword } from "../utils/password.js";

async function seed() {
  try {
    await mongoose.connect(env.MONGO_URI);

    await User.deleteMany();
    await Category.deleteMany();
    await Supplier.deleteMany();
    await Shelf.deleteMany();
    await Product.deleteMany();

    const users = await User.insertMany([
      {
        name: "Admin User",
        email: "admin@example.com",
        password: await hashPassword("Admin123!"),
        role: "Admin"
      },
      {
        name: "Manager User",
        email: "manager@example.com",
        password: await hashPassword("Manager123!"),
        role: "Manager"
      },
      {
        name: "Staff User",
        email: "staff@example.com",
        password: await hashPassword("Staff123!"),
        role: "Staff"
      },
      {
        name: "Cashier User",
        email: "cashier@example.com",
        password: await hashPassword("Cashier123!"),
        role: "Cashier"
      }
    ]);

    const categories = await Category.insertMany([
      { name: "Groceries" },
      { name: "Beverages" },
      { name: "Snacks" }
    ]);

    const suppliers = await Supplier.insertMany([
      { name: "Local Supplier", phone: "03000000000" },
      { name: "Wholesale Market", phone: "03111111111" }
    ]);

    const shelves = await Shelf.insertMany([
      {
        shelfName: "Shelf A",
        shelfCode: "A-001",
        zone: "Front",
        rackNumber: "Rack 1",
        rowNumber: "Row 1",
        pointName: "Point 1"
      },
      {
        shelfName: "Cold Storage",
        shelfCode: "CS-001",
        zone: "Back",
        rackNumber: "Rack 2",
        rowNumber: "Row 1",
        pointName: "Point 2"
      }
    ]);

    await Product.insertMany([
      {
        name: "Milk Pack",
        sku: "SKU-001",
        barcode: "111222333",
        qrCodeValue: "SKU-001",
        category: categories[1]._id,
        supplier: suppliers[0]._id,
        shelf: shelves[1]._id,
        shelfNameSnapshot: "Cold Storage",
        shelfPointSnapshot: "Rack 2 - Row 1 - Point 2",
        purchasePrice: 180,
        sellingPrice: 220,
        stockQuantity: 20,
        minStockLevel: 5,
        unit: "pcs"
      },
      {
        name: "Rice Bag",
        sku: "SKU-002",
        barcode: "444555666",
        qrCodeValue: "SKU-002",
        category: categories[0]._id,
        supplier: suppliers[1]._id,
        shelf: shelves[0]._id,
        shelfNameSnapshot: "Shelf A",
        shelfPointSnapshot: "Rack 1 - Row 1 - Point 1",
        purchasePrice: 1200,
        sellingPrice: 1500,
        stockQuantity: 8,
        minStockLevel: 3,
        unit: "pack"
      }
    ]);

    console.log("Seed completed");
    console.log("Admin: admin@example.com / Admin123!");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seed();