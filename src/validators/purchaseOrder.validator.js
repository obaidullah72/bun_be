import { z } from "zod";

const itemSchema = z.object({
  product: z.string().min(1),
  quantity: z.number().min(1),
  unitPrice: z.number().min(0)
});

const baseSchema = z.object({
  supplier: z.string().min(1),
  items: z.array(itemSchema).min(1),
  tax: z.number().min(0).optional(),
  status: z.enum(["draft", "ordered", "received", "cancelled"]).optional(),
  orderDate: z.string().optional(),
  expectedDate: z.string().optional().nullable(),
  notes: z.string().optional()
});

export const purchaseOrderSchema = baseSchema;
export const updatePurchaseOrderSchema = baseSchema.partial();
