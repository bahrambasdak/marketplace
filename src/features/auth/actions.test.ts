import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  createUser: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/src/auth", () => ({
  signIn: mocks.signIn,
  signOut: vi.fn(),
}));

vi.mock("@/src/features/users/service", () => ({
  createUser: mocks.createUser,
}));

vi.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {
    type: string;

    constructor(type = "") {
      super(type);
      this.type = type;
    }
  },
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

vi.mock("@prisma/client", () => ({
  Prisma: {
    PrismaClientKnownRequestError: class PrismaClientKnownRequestError extends Error {
      code: string;

      constructor(message: string, code: string) {
        super(message);
        this.code = code;
      }
    },
  },
}));

import { signInAction, signUpAction } from "./actions";
import { AuthError } from "next-auth";
import { Prisma } from "@prisma/client";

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
    mocks.signIn.mockResolvedValue("/dashboard");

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
      redirect: false,
      redirectTo: "/dashboard",
    });
    expect(mocks.redirect).toHaveBeenCalledWith("/dashboard");
  });

  it("returns invalid credentials for an Auth.js credentials failure", async () => {
    mocks.signIn.mockRejectedValue(new AuthError("CredentialsSignin"));

    const formData = new FormData();
    formData.set("email", "seller@example.com");
    formData.set("password", "wrong-password");

    await expect(signInAction({} as never, formData)).resolves.toBe(
      "Invalid credentials.",
    );
  });

  it("returns a generic duplicate-account error", async () => {
    const duplicateError = Object.assign(new Error("duplicate"), {
      code: "P2002",
    });
    Object.setPrototypeOf(
      duplicateError,
      Prisma.PrismaClientKnownRequestError.prototype,
    );
    mocks.createUser.mockRejectedValue(
      duplicateError,
    );

    const formData = new FormData();
    formData.set("name", "Seller");
    formData.set("email", "seller@example.com");
    formData.set("password", "password123");

    await expect(signUpAction(formData)).resolves.toEqual({
      error:
        "We could not create an account with those details. If you already have an account, sign in.",
    });
  });

  it("reports partial sign-in failure after account creation", async () => {
    mocks.createUser.mockResolvedValue({ id: "user-1" });
    mocks.signIn.mockResolvedValue(
      "/sign-in?error=CredentialsSignin&callbackUrl=%2Fdashboard",
    );

    const formData = new FormData();
    formData.set("name", "Seller");
    formData.set("email", "seller@example.com");
    formData.set("password", "password123");

    await expect(signUpAction(formData)).resolves.toEqual({
      error:
        "Your account was created, but we could not sign you in automatically. Please sign in.",
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
