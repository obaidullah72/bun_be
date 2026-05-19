import { z } from "zod";

export const inventoryAdjustmentSchema = z.object({
  product: z.string().min(1),
  type: z.enum(["increase", "decrease", "correction", "damage", "lost", "expired", "return"]),
  quantity: z.number().min(0),
  reason: z.string().optional()
});
