import "server-only";

import { prisma } from "@/src/lib/prisma";

const PUBLIC_LISTING_LIMIT = 24;

export type PublicProductListing = {
  id: string;
  title: string;
  variantTitle: string;
  categoryName: string;
  storeName: string;
  price: string;
  stock: number;
  image: {
    url: string;
    altText: string | null;
  } | null;
};

function getPublicImage(
  image: PublicProductListing["image"],
  listingId: string,
): PublicProductListing["image"] {
  if (!image) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(image.url);
  } catch {
    console.warn("Skipping product listing image with an invalid URL", {
      listingId,
    });
    return null;
  }

  if (url.protocol !== "https:" || url.username || url.password) {
    console.warn(
      "Skipping product listing image with an unsupported URL",
      { listingId },
    );
    return null;
  }

  return image;
}

export async function getPublicProductListings(): Promise<
  PublicProductListing[]
> {
  const listings = await prisma.listing.findMany({
    where: { isActive: true },
    select: {
      id: true,
      price: true,
      stock: true,
      store: {
        select: { name: true },
      },
      variant: {
        select: {
          title: true,
          product: {
            select: {
              title: true,
              category: {
                select: { name: true },
              },
              images: {
                take: 1,
                orderBy: { createAt: "asc" },
                select: {
                  url: true,
                  altText: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: [{ createAt: "desc" }, { id: "asc" }],
    take: PUBLIC_LISTING_LIMIT,
  });

  return listings.map((listing) => ({
    id: listing.id,
    title: listing.variant.product.title,
    variantTitle: listing.variant.title,
    categoryName: listing.variant.product.category.name,
    storeName: listing.store.name,
    price: listing.price.toString(),
    stock: listing.stock,
    image: getPublicImage(
      listing.variant.product.images[0] ?? null,
      listing.id,
    ),
  }));
}