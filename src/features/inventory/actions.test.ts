import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUser: vi.fn(),
  findListing: vi.fn(),
  findMany: vi.fn(),
  updateListing: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/src/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/src/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mocks.findUser,
    },
    listing: {
      findFirst: mocks.findListing,
      findMany: mocks.findMany,
      update: mocks.updateListing,
    },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

import { getOwnedInventoryListings, updateInventory } from "./actions";

function validInventoryForm(stock = "5", isActive = "true") {
  const formData = new FormData();
  formData.set("listingId", "listing-1");
  formData.set("stock", stock);
  formData.set("isActive", "false");
  if (isActive === "true") {
    formData.append("isActive", "true");
  }
  return formData;
}

describe("inventory update action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a missing status before database access", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    const formData = validInventoryForm();
    formData.delete("isActive");

    await expect(updateInventory(formData)).resolves.toEqual({
      ok: false,
      error: expect.any(String),
    });
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.findListing).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated updates", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(updateInventory(validInventoryForm())).resolves.toEqual({
      ok: false,
      error: "Authentication is required.",
    });
  });

  it("rejects malformed stock before database access", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });

    await expect(updateInventory(validInventoryForm("-1"))).resolves.toEqual({
      ok: false,
      error: expect.any(String),
    });
    expect(mocks.findUser).not.toHaveBeenCalled();
  });

  it("rejects a listing that is not owned by the authenticated user", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findListing.mockResolvedValue(null);

    await expect(updateInventory(validInventoryForm())).resolves.toEqual({
      ok: false,
      error: "You do not have permission to update this listing.",
    });
    expect(mocks.updateListing).not.toHaveBeenCalled();
  });

  it("updates only stock and public status for an owned listing", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findListing.mockResolvedValue({ id: "listing-1" });
    mocks.updateListing.mockResolvedValue({ id: "listing-1" });

    await expect(updateInventory(validInventoryForm())).resolves.toEqual({
      ok: true,
    });
    expect(mocks.updateListing).toHaveBeenCalledWith({
      where: { id: "listing-1" },
      data: {
        stock: 5,
        isActive: true,
      },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard/inventory");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/products");
  });

  it("persists an explicit inactive status", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findListing.mockResolvedValue({ id: "listing-1" });
    mocks.updateListing.mockResolvedValue({ id: "listing-1" });

    await expect(updateInventory(validInventoryForm("0", "false"))).resolves.toEqual({
      ok: true,
    });
    expect(mocks.updateListing).toHaveBeenCalledWith({
      where: { id: "listing-1" },
      data: {
        stock: 0,
        isActive: false,
      },
    });
  });
});

describe("owned inventory query", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated reads before database access", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(getOwnedInventoryListings()).resolves.toEqual({
      ok: false,
      error: "Authentication is required.",
    });
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("loads only the current user's listings and maps presentation fields", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findMany.mockResolvedValue([
      {
        id: "listing-1",
        stock: 0,
        isActive: true,
        store: { name: "Example Store" },
        variant: {
          title: "Standard",
          product: { title: "Example Product" },
        },
      },
    ]);

    await expect(getOwnedInventoryListings()).resolves.toEqual({
      ok: true,
      listings: [
        {
          id: "listing-1",
          title: "Example Product",
          variantTitle: "Standard",
          storeName: "Example Store",
          stock: 0,
          isActive: true,
        },
      ],
    });
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { store: { ownerId: "user-1" } },
        orderBy: [{ store: { name: "asc" } }, { createAt: "desc" }],
      }),
    );
  });

  it("returns an empty owned-listing result without an error", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findMany.mockResolvedValue([]);

    await expect(getOwnedInventoryListings()).resolves.toEqual({
      ok: true,
      listings: [],
    });
  });

  it("returns a safe result when the owned-listing query fails", async () => {
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findMany.mockRejectedValue(new Error("database details"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(getOwnedInventoryListings()).resolves.toEqual({
      ok: false,
      error: "Inventory could not be loaded. Please try again.",
    });
  });
});
