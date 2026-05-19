import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true },
    barcode: { type: String, default: "", trim: true },
    qrCodeValue: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier" },
    shelf: { type: mongoose.Schema.Types.ObjectId, ref: "Shelf" },
    shelfNameSnapshot: { type: String, default: "" },
    shelfPointSnapshot: { type: String, default: "" },
    purchasePrice: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    stockQuantity: { type: Number, default: 0, min: 0 },
    minStockLevel: { type: Number, default: 5, min: 0 },
    unit: {
      type: String,
      enum: ["pcs", "kg", "liter", "box", "pack"],
      default: "pcs"
    },
    image: { type: String, default: "" },
    batchNumber: { type: String, default: "" },
    expiryDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

productSchema.index({ name: "text", sku: "text", barcode: "text" });

export default mongoose.model("Product", productSchema);
