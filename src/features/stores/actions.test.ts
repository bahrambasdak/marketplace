import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUser: vi.fn(),
  createStore: vi.fn(),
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
    store: {
      create: mocks.createStore,
    },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@prisma/client", () => ({
  Prisma: {
    PrismaClientKnownRequestError: class PrismaClientKnownRequestError extends Error {
      code: string;
      meta: { target?: unknown };

      constructor(code: string, target?: unknown) {
        super(code);
        this.code = code;
        this.meta = { target };
      }
    },
  },
}));

import { Prisma } from "@prisma/client";
import { createStore } from "./actions";

function validStoreForm() {
  const formData = new FormData();
  formData.set("name", "  Example Store ");
  formData.set("slug", "Example-Store");
  formData.set("description", " Store description ");
  return formData;
}

describe("store creation action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({
      user: { email: "seller@example.com" },
    });
    mocks.findUser.mockResolvedValue({ id: "user-1" });
    mocks.createStore.mockResolvedValue({ slug: "example-store" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated requests before database access", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(createStore(validStoreForm())).resolves.toEqual({
      ok: false,
      error: "Authentication is required.",
    });
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.createStore).not.toHaveBeenCalled();
  });

  it("rejects invalid input before resolving or creating a store", async () => {
    const formData = validStoreForm();
    formData.set("slug", "not a valid slug");

    await expect(createStore(formData)).resolves.toEqual({
      ok: false,
      error: expect.any(String),
    });
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.createStore).not.toHaveBeenCalled();
  });

  it("derives ownership from the session and returns only a safe result", async () => {
    const formData = validStoreForm();
    formData.set("ownerId", "attacker-id");

    await expect(createStore(formData)).resolves.toEqual({
      ok: true,
      slug: "example-store",
    });
    expect(mocks.findUser).toHaveBeenCalledWith({
      where: { email: "seller@example.com" },
      select: { id: true },
    });
    expect(mocks.createStore).toHaveBeenCalledWith({
      data: {
        name: "Example Store",
        slug: "example-store",
        description: "Store description",
        ownerId: "user-1",
      },
      select: { slug: true },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      "/dashboard/products/new",
    );
  });

  it("returns an actionable error for a duplicate slug", async () => {
    const duplicateError = Object.assign(new Error("duplicate"), {
      code: "P2002",
      meta: { target: ["slug"] },
    });
    Object.setPrototypeOf(
      duplicateError,
      Prisma.PrismaClientKnownRequestError.prototype,
    );
    mocks.createStore.mockRejectedValue(duplicateError);

    await expect(createStore(validStoreForm())).resolves.toEqual({
      ok: false,
      error: "A store with this slug already exists. Choose another slug.",
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("returns a safe error for unexpected persistence failures", async () => {
    const persistenceError = new Error("database details");
    mocks.createStore.mockRejectedValue(persistenceError);
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(createStore(validStoreForm())).resolves.toEqual({
      ok: false,
      error: "The store could not be created. Please try again.",
    });
    expect(logError).toHaveBeenCalledWith(
      "Failed to create store",
      persistenceError,
    );
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
