import { z } from "zod";

export const createProductSchema = z.object({
  storeId: z.string().trim().min(1, "Select a store."),
  categoryId: z.string().trim().min(1, "Select a category."),
  title: z
    .string()
    .trim()
    .min(1, "Enter a product title.")
    .max(120, "Use 120 characters or fewer."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter a product slug.")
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
  variantTitle: z
    .string()
    .trim()
    .min(1, "Enter a variant title.")
    .max(120, "Use 120 characters or fewer."),
  sku: z
    .string()
    .trim()
    .min(1, "Enter a SKU.")
    .max(80, "Use 80 characters or fewer."),
  imageUrl: z
    .string()
    .trim()
    .max(2048, "Use 2048 characters or fewer.")
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const url = new URL(value);
          return (
            url.protocol === "https:" &&
            !url.username &&
            !url.password
          );
        } catch {
          return false;
        }
      },
      "Use an HTTPS image URL without embedded credentials.",
    )
    .transform((value) => value || undefined)
    .optional(),
  imageAltText: z
    .string()
    .trim()
    .max(160, "Use 160 characters or fewer.")
    .transform((value) => value || undefined)
    .optional(),
  price: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid price.")
    .refine((value) => Number(value) >= 0, "Price cannot be negative."),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(0, "Quantity cannot be negative."),
  stock: z
    .number()
    .int("Stock must be a whole number.")
    .min(0, "Stock cannot be negative."),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export type CreateProductInput = {
  storeId: string;
  categoryId: string;
  title: string;
  slug: string;
  description?: string;
  variantTitle: string;
  sku: string;
  imageUrl?: string;
  imageAltText?: string;
  price: string;
  quantity: number;
  stock: number;
  isActive: "true" | "false";
};
