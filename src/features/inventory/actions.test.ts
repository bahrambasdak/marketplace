import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUser: vi.fn(),
  findListing: vi.fn(),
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
      update: mocks.updateListing,
      findMany: vi.fn(),
    },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

import { updateInventory } from "./actions";

function validInventoryForm(stock = "5", isActive = "true") {
  const formData = new FormData();
  formData.set("listingId", "listing-1");
  formData.set("stock", stock);
  if (isActive === "true") {
    formData.set("isActive", "true");
  }
  return formData;
}

describe("inventory update action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
});
