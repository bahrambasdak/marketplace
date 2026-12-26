import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUser: vi.fn(),
  findOwnedStore: vi.fn(),
  findCategory: vi.fn(),
  createProduct: vi.fn(),
  createVariant: vi.fn(),
  createListing: vi.fn(),
  transaction: vi.fn(),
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
    $transaction: mocks.transaction,
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

import { createProduct } from "./actions";

function validProductForm() {
  const formData = new FormData();
  formData.set("storeId", "store-1");
  formData.set("categoryId", "category-1");
  formData.set("title", "Test product");
  formData.set("slug", "test-product");
  formData.set("description", "Product description");
  formData.set("variantTitle", "Standard");
  formData.set("sku", "TEST-001");
  formData.set("imageUrl", "https://example.com/product.jpg");
  formData.set("imageAltText", "Test product");
  formData.set("price", "12.50");
  formData.set("quantity", "4");
  formData.set("stock", "3");
  formData.set("isActive", "true");
  return formData;
}

describe("product creation action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.findOwnedStore.mockResolvedValue({ id: "store-1" });
    mocks.findCategory.mockResolvedValue({ id: "category-1" });
    mocks.createProduct.mockResolvedValue({
      id: "product-1",
      slug: "test-product",
    });
    mocks.createVariant.mockResolvedValue({ id: "variant-1" });
    mocks.createListing.mockResolvedValue({ id: "listing-1" });
    mocks.transaction.mockImplementation((callback) =>
      callback({
        store: { findFirst: mocks.findOwnedStore },
        category: { findUnique: mocks.findCategory },
        product: { create: mocks.createProduct },
        productVariant: { create: mocks.createVariant },
        listing: { create: mocks.createListing },
      }),
    );
  });

  it.each([
    { field: "quantity", value: null },
    { field: "stock", value: "" },
    { field: "isActive", value: null },
    { field: "isActive", value: "unexpected" },
  ])("rejects invalid $field before database access", async ({ field, value }) => {
    const formData = validProductForm();
    if (value === null) {
      formData.delete(field);
    } else {
      formData.set(field, value);
    }

    await expect(createProduct(formData)).resolves.toEqual({
      ok: false,
      error: expect.any(String),
    });
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects a store not owned by the authenticated user", async () => {
    mocks.findOwnedStore.mockResolvedValue(null);

    await expect(createProduct(validProductForm())).resolves.toEqual({
      ok: false,
      error: "You do not have permission to use this store.",
    });
    expect(mocks.findOwnedStore).toHaveBeenCalledWith({
      where: { id: "store-1", ownerId: "user-1" },
      select: { id: true },
    });
    expect(mocks.findCategory).not.toHaveBeenCalled();
    expect(mocks.createProduct).not.toHaveBeenCalled();
    expect(mocks.createVariant).not.toHaveBeenCalled();
    expect(mocks.createListing).not.toHaveBeenCalled();
  });

  it("creates the product, optional image, variant, and listing in one transaction", async () => {
    await expect(createProduct(validProductForm())).resolves.toEqual({
      ok: true,
      slug: "test-product",
    });

    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.createProduct).toHaveBeenCalledWith({
      data: {
        title: "Test product",
        slug: "test-product",
        description: "Product description",
        categoryId: "category-1",
        images: {
          create: {
            url: "https://example.com/product.jpg",
            altText: "Test product",
          },
        },
      },
      select: { id: true, slug: true },
    });
    expect(mocks.createVariant).toHaveBeenCalledWith({
      data: {
        title: "Standard",
        sku: "TEST-001",
        productId: "product-1",
      },
      select: { id: true },
    });
    expect(mocks.createListing).toHaveBeenCalledWith({
      data: {
        price: "12.50",
        quantity: 4,
        stock: 3,
        isActive: true,
        storeId: "store-1",
        variantId: "variant-1",
      },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/products");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
  });
});
