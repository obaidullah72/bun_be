import { z } from "zod";

const posItemSchema = z.object({
  product: z.string().min(1),
  quantity: z.number().min(1),
  unitPrice: z.number().min(0),
  discount: z.number().min(0).optional()
});

export const posSaleSchema = z.object({
  customerName: z.string().optional(),
  customerEmail: z.string().optional(),
  customerPhone: z.string().optional(),
  items: z.array(posItemSchema).min(1),
  tax: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  paymentMethod: z.enum(["Cash", "Card", "Bank Transfer", "Mobile Wallet"]),
  paidAmount: z.number().min(0),
  notes: z.string().optional()
});
