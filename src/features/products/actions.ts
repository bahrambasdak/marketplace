"use server";

import "server-only";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { auth } from "@/src/auth";
import { prisma } from "@/src/lib/prisma";
import { createProductSchema } from "./schemas";

function readFormNumber(
  formData: FormData,
  field: "quantity" | "stock",
): number | undefined {
  const value = formData.get(field);
  if (typeof value !== "string" || value.trim() === "") {
    return undefined;
  }

  return Number(value);
}

export async function getProductFormChoices() {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false as const, error: "Authentication is required." };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true },
  });

  if (!user) {
    return { ok: false as const, error: "Authentication is required." };
  }

  const [stores, categories] = await Promise.all([
    prisma.store.findMany({
      where: { ownerId: user.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return { ok: true as const, stores, categories };
}

export async function createProduct(formData: FormData) {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false as const, error: "Authentication is required." };
  }

  const parsedInput = createProductSchema.safeParse({
    storeId: formData.get("storeId"),
    categoryId: formData.get("categoryId"),
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    variantTitle: formData.get("variantTitle"),
    sku: formData.get("sku"),
    imageUrl: formData.get("imageUrl"),
    imageAltText: formData.get("imageAltText"),
    price: formData.get("price"),
    quantity: readFormNumber(formData, "quantity"),
    stock: readFormNumber(formData, "stock"),
    isActive: formData.get("isActive"),
  });

  if (!parsedInput.success) {
    return {
      ok: false as const,
      error:
        parsedInput.error.issues[0]?.message ??
        "Enter valid product details.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true },
  });

  if (!user) {
    return { ok: false as const, error: "Authentication is required." };
  }

  try {
    const product = await prisma.$transaction(async (tx) => {
      const ownedStore = await tx.store.findFirst({
        where: {
          id: parsedInput.data.storeId,
          ownerId: user.id,
        },
        select: { id: true },
      });

      if (!ownedStore) {
        return null;
      }

      const category = await tx.category.findUnique({
        where: { id: parsedInput.data.categoryId },
        select: { id: true },
      });

      if (!category) {
        throw new Error("Selected category does not exist");
      }

      const createdProduct = await tx.product.create({
        data: {
          title: parsedInput.data.title,
          slug: parsedInput.data.slug,
          description: parsedInput.data.description,
          categoryId: parsedInput.data.categoryId,
          ...(parsedInput.data.imageUrl
            ? {
                images: {
                  create: {
                    url: parsedInput.data.imageUrl,
                    altText: parsedInput.data.imageAltText,
                  },
                },
              }
            : {}),
        },
        select: { id: true, slug: true },
      });

      const variant = await tx.productVariant.create({
        data: {
          title: parsedInput.data.variantTitle,
          sku: parsedInput.data.sku,
          productId: createdProduct.id,
        },
        select: { id: true },
      });

      await tx.listing.create({
        data: {
          price: parsedInput.data.price,
          quantity: parsedInput.data.quantity,
          stock: parsedInput.data.stock,
          isActive: parsedInput.data.isActive,
          storeId: parsedInput.data.storeId,
          variantId: variant.id,
        },
      });

      return createdProduct;
    });

    if (!product) {
      return {
        ok: false as const,
        error: "You do not have permission to use this store.",
      };
    }

    revalidatePath("/products");
    revalidatePath("/dashboard");

    return { ok: true as const, slug: product.slug };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false as const,
        error: "A product with this slug or SKU already exists.",
      };
    }

    console.error("Failed to create product", error);
    return {
      ok: false as const,
      error: "The product could not be created. Please try again.",
    };
  }
}
