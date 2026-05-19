import { z } from "zod";

export const shelfSchema = z.object({
  shelfName: z.string().min(1),
  shelfCode: z.string().min(1),
  description: z.string().optional(),
  zone: z.string().optional(),
  rackNumber: z.string().optional(),
  rowNumber: z.string().optional(),
  columnNumber: z.string().optional(),
  pointName: z.string().optional(),
  isActive: z.boolean().optional()
});
