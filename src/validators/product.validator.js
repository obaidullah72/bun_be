import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  barcode: z.string().optional(),
  qrCodeValue: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  supplier: z.string().optional(),
  shelf: z.string().optional(),
  purchasePrice: z.number().min(0).optional(),
  sellingPrice: z.number().min(0),
  stockQuantity: z.number().min(0).optional(),
  minStockLevel: z.number().min(0).optional(),
  unit: z.enum(["pcs", "kg", "liter", "box", "pack"]).optional(),
  image: z.string().optional(),
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional().nullable(),
  isActive: z.boolean().optional()
});

export const updateProductSchema = createProductSchema.partial();
