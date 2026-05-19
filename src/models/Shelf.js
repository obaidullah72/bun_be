import mongoose from "mongoose";

const shelfSchema = new mongoose.Schema(
  {
    shelfName: {
      type: String,
      required: true,
      trim: true
    },
    shelfCode: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    description: String,
    zone: String,
    rackNumber: String,
    rowNumber: String,
    columnNumber: String,
    pointName: String,
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export default mongoose.model("Shelf", shelfSchema);