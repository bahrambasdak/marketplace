import { z } from "zod";

export const updateInventorySchema = z.object({
  listingId: z.string().trim().min(1, "Select a valid listing."),
  stock: z.coerce
    .number()
    .int("Stock must be a whole number.")
    .min(0, "Stock cannot be negative."),
  isActive: z.enum(["true", "false"], {
    error: "Select a valid listing status.",
  }),
});

export type UpdateInventoryInput = z.output<typeof updateInventorySchema>;
