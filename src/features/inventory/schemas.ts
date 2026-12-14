import { z } from "zod";

export const updateInventorySchema = z.object({
  listingId: z.string().trim().min(1, "Select a valid listing."),
  stock: z
    .string()
    .trim()
    .regex(/^\d+$/, "Stock must be a whole number.")
    .refine((value) => Number.isSafeInteger(Number(value)), {
      message: "Stock is too large.",
    })
    .transform(Number)
    .refine((value) => value >= 0, {
      message: "Stock cannot be negative.",
    }),
  isActive: z.enum(["true", "false"], {
    error: "Select a valid listing status.",
  }),
});

export type UpdateInventoryInput = z.output<typeof updateInventorySchema>;
