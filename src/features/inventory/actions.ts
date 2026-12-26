"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import { auth } from "@/src/auth";
import { prisma } from "@/src/lib/prisma";
import { updateInventorySchema } from "./schemas";

function readActiveStatus(formData: FormData): FormDataEntryValue | undefined {
  const values = formData.getAll("isActive");
  if (values.length === 1) {
    return values[0];
  }
  if (
    values.length === 2 &&
    values.includes("false") &&
    values.includes("true")
  ) {
    return "true";
  }
  return undefined;
}

export type InventoryListing = {
  id: string;
  title: string;
  variantTitle: string;
  storeName: string;
  stock: number;
  isActive: boolean;
};

export async function getOwnedInventoryListings(): Promise<
  | { ok: true; listings: InventoryListing[] }
  | { ok: false; error: string }
> {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false, error: "Authentication is required." };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true },
  });

  if (!user) {
    return { ok: false, error: "Authentication is required." };
  }

  try {
    const listings = await prisma.listing.findMany({
      where: { store: { ownerId: user.id } },
      orderBy: [{ store: { name: "asc" } }, { createAt: "desc" }],
      select: {
        id: true,
        stock: true,
        isActive: true,
        store: {
          select: { name: true },
        },
        variant: {
          select: {
            title: true,
            product: {
              select: { title: true },
            },
          },
        },
      },
    });

    return {
      ok: true,
      listings: listings.map((listing) => ({
        id: listing.id,
        title: listing.variant.product.title,
        variantTitle: listing.variant.title,
        storeName: listing.store.name,
        stock: listing.stock,
        isActive: listing.isActive,
      })),
    };
  } catch (error) {
    console.error("Failed to load owned inventory", error);
    return {
      ok: false,
      error: "Inventory could not be loaded. Please try again.",
    };
  }
}

export async function updateInventory(formData: FormData): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false, error: "Authentication is required." };
  }

  const parsedInput = updateInventorySchema.safeParse({
    listingId: formData.get("listingId"),
    stock: formData.get("stock"),
    isActive: readActiveStatus(formData),
  });

  if (!parsedInput.success) {
    return {
      ok: false,
      error:
        parsedInput.error.issues[0]?.message ?? "Enter valid inventory details.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true },
  });

  if (!user) {
    return { ok: false, error: "Authentication is required." };
  }

  try {
    const listing = await prisma.listing.findFirst({
      where: {
        id: parsedInput.data.listingId,
        store: { ownerId: user.id },
      },
      select: { id: true },
    });

    if (!listing) {
      return {
        ok: false,
        error: "You do not have permission to update this listing.",
      };
    }

    await prisma.listing.update({
      where: { id: listing.id },
      data: {
        stock: parsedInput.data.stock,
        isActive: parsedInput.data.isActive === "true",
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/inventory");
    revalidatePath("/products");

    return { ok: true };
  } catch (error) {
    console.error("Failed to update inventory", error);
    return {
      ok: false,
      error: "Inventory could not be updated. Please try again.",
    };
  }
}
