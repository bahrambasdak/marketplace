import { describe, expect, it } from "vitest";

import { updateInventorySchema } from "./schemas";

describe("update inventory schema", () => {
  it("accepts and transforms a valid inventory update", () => {
    const result = updateInventorySchema.parse({
      listingId: " listing-1 ",
      stock: " 12 ",
      isActive: "true",
    });

    expect(result).toEqual({
      listingId: "listing-1",
      stock: 12,
      isActive: "true",
    });
  });

  it("rejects an empty listing id", () => {
    expect(
      updateInventorySchema.safeParse({
        listingId: " ",
        stock: "1",
        isActive: "true",
      }).success,
    ).toBe(false);
  });

  it.each(["", "-1", "1.5", "abc"])(
    "rejects invalid stock value %j",
    (stock) => {
      expect(
        updateInventorySchema.safeParse({
          listingId: "listing-1",
          stock,
          isActive: "false",
        }).success,
      ).toBe(false);
    },
  );

  it("rejects an oversized stock value", () => {
    expect(
      updateInventorySchema.safeParse({
        listingId: "listing-1",
        stock: "9007199254740992",
        isActive: "true",
      }).success,
    ).toBe(false);
  });

  it("rejects an omitted public status", () => {
    expect(
      updateInventorySchema.safeParse({
        listingId: "listing-1",
        stock: "0",
      }).success,
    ).toBe(false);
  });
});
