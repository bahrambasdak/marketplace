import { describe, expect, it } from "vitest";

import { credentialsSchema, signUpSchema } from "./schemas";

describe("authentication schemas", () => {
  it("accepts valid sign-up input and normalizes the email", () => {
    const result = signUpSchema.parse({
      name: "  Bahram  ",
      email: "  BAHRAM@Example.com ",
      password: "password123",
    });

    expect(result).toEqual({
      name: "Bahram",
      email: "bahram@example.com",
      password: "password123",
    });
  });

  it("rejects invalid sign-up input", () => {
    expect(
      signUpSchema.safeParse({
        name: "",
        email: "not-an-email",
        password: "short",
      }).success,
    ).toBe(false);
  });

  it("accepts credentials without the sign-up name field", () => {
    const result = credentialsSchema.parse({
      email: "seller@example.com",
      password: "password123",
    });

    expect(result.email).toBe("seller@example.com");
  });

  it("rejects malformed credentials", () => {
    expect(
      credentialsSchema.safeParse({
        email: "invalid",
        password: "",
      }).success,
    ).toBe(false);
  });
});
