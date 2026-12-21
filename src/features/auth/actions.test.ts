import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  createUser: vi.fn(),
}));

vi.mock("@/src/auth", () => ({
  signIn: mocks.signIn,
  signOut: vi.fn(),
}));

vi.mock("@/src/features/users/service", () => ({
  createUser: mocks.createUser,
}));

vi.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {},
}));

import { signInAction, signUpAction } from "./actions";

describe("authentication actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects an invalid sign-in without contacting the provider", async () => {
    const formData = new FormData();
    formData.set("email", "invalid");
    formData.set("password", "");

    await expect(signInAction({} as never, formData)).resolves.toBe(
      "Enter valid sign-in details.",
    );
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("rejects invalid sign-up input without creating a user", async () => {
    const formData = new FormData();
    formData.set("name", "");
    formData.set("email", "invalid");
    formData.set("password", "short");

    await expect(signUpAction(formData)).resolves.toEqual({
      error: expect.any(String),
    });
    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("creates a valid user before attempting automatic sign-in", async () => {
    mocks.createUser.mockResolvedValue({ id: "user-1" });
    mocks.signIn.mockResolvedValue(undefined);

    const formData = new FormData();
    formData.set("name", "Seller");
    formData.set("email", "SELLER@example.com");
    formData.set("password", "password123");

    await signUpAction(formData);

    expect(mocks.createUser).toHaveBeenCalledWith({
      name: "Seller",
      email: "seller@example.com",
      password: "password123",
    });
    expect(mocks.signIn).toHaveBeenCalledWith("credentials", {
      email: "seller@example.com",
      password: "password123",
      redirectTo: "/dashboard",
    });
  });
});
