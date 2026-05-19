import mongoose from "mongoose";

const inventoryAdjustmentSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    type: {
      type: String,
      enum: ["increase", "decrease", "correction", "damage", "lost", "expired", "return"],
      required: true
    },
    quantity: { type: Number, required: true, min: 0 },
    reason: { type: String, default: "" },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    adjustedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

export default mongoose.model("InventoryAdjustment", inventoryAdjustmentSchema);
