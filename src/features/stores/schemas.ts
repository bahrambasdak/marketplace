import { z } from "zod";

export const createStoreSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a store name.")
    .max(120, "Use 120 characters or fewer."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter a store slug.")
    .max(120, "Use 120 characters or fewer.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers, and hyphens only.",
    ),
  description: z
    .string()
    .trim()
    .max(1000, "Use 1000 characters or fewer.")
    .transform((value) => value || undefined)
    .optional(),
});

export type CreateStoreInput = z.input<typeof createStoreSchema>;
