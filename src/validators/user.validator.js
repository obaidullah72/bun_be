import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["Admin", "Manager", "Staff", "Cashier"]),
  phone: z.string().optional(),
  isActive: z.boolean().optional()
});

export const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(["Admin", "Manager", "Staff", "Cashier"]).optional(),
  phone: z.string().optional(),
  isActive: z.boolean().optional()
});
