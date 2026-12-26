import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/src/lib/prisma", () => ({
  prisma: {
    listing: {
      findMany: mocks.findMany,
    },
  },
}));

import { getPublicProductListings } from "./actions";

function makeListing(image: { url: string; altText: string | null } | null) {
  return {
    id: "listing-1",
    price: { toString: () => "1250.50" },
    stock: 0,
    store: { name: "Example Store" },
    variant: {
      title: "Standard",
      product: {
        title: "Example Product",
        category: { name: "Accessories" },
        images: image ? [image] : [],
      },
    },
  };
}

describe("public product listings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries active listings with bounded stable ordering and maps safe DTOs", async () => {
    mocks.findMany.mockResolvedValue([
      makeListing({
        url: "https://images.example.com/product.jpg",
        altText: null,
      }),
    ]);

    await expect(getPublicProductListings()).resolves.toEqual([
      {
        id: "listing-1",
        title: "Example Product",
        variantTitle: "Standard",
        categoryName: "Accessories",
        storeName: "Example Store",
        price: "1250.50",
        stock: 0,
        image: {
          url: "https://images.example.com/product.jpg",
          altText: null,
        },
      },
    ]);
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isActive: true },
        orderBy: [{ createAt: "desc" }, { id: "asc" }],
        take: 24,
        select: expect.objectContaining({
          id: true,
          price: true,
          stock: true,
          store: expect.any(Object),
          variant: expect.any(Object),
        }),
      }),
    );
  });

  it("keeps zero-stock active listings in the public result", async () => {
    mocks.findMany.mockResolvedValue([makeListing(null)]);

    const listings = await getPublicProductListings();

    expect(listings).toHaveLength(1);
    expect(listings[0]).toMatchObject({
      stock: 0,
      image: null,
    });
  });

  it("omits unsafe image URLs and logs only the listing identifier", async () => {
    mocks.findMany.mockResolvedValue([
      makeListing({
        url: "https://user:password@images.example.com/product.jpg",
        altText: "Example",
      }),
    ]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(getPublicProductListings()).resolves.toEqual([
      expect.objectContaining({ image: null }),
    ]);
    expect(warn).toHaveBeenCalledWith(
      "Skipping product listing image with an unsupported URL",
      { listingId: "listing-1" },
    );
    expect(warn.mock.calls.flat().join(" ")).not.toContain("password");
  });

  it("returns an empty result when no active listings exist", async () => {
    mocks.findMany.mockResolvedValue([]);

    await expect(getPublicProductListings()).resolves.toEqual([]);
  });

  it("propagates database failures to the page error boundary", async () => {
    const databaseError = new Error("database details");
    mocks.findMany.mockRejectedValue(databaseError);

    await expect(getPublicProductListings()).rejects.toBe(databaseError);
  });
});
