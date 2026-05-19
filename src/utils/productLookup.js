import mongoose from "mongoose";

export function buildProductCodeQuery(code) {
  const conditions = [
    { sku: code },
    { barcode: code },
    { qrCodeValue: code }
  ];

  if (mongoose.Types.ObjectId.isValid(code) && /^[a-fA-F0-9]{24}$/.test(code)) {
    conditions.push({ _id: code });
  }

  return { $or: conditions };
}
