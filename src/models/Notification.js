import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ["info", "success", "warning", "danger"],
      default: "info"
    },
    module: {
      type: String,
      enum: ["product", "inventory", "pos", "purchase", "sales", "user", "system", "report", "shelf"],
      default: "system"
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium"
    },
    isRead: { type: Boolean, default: false },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    targetRoles: [{ type: String }],
    targetUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    actionUrl: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

notificationSchema.index({ module: 1, createdAt: -1 });
notificationSchema.index({ "metadata.productId": 1, type: 1, readBy: 1 });
notificationSchema.index({ targetRoles: 1 });
notificationSchema.index({ targetUsers: 1 });

export default mongoose.model("Notification", notificationSchema);
