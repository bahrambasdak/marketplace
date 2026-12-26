# Owned-Store Product Creation

- Date: 2026-12-08
- Related: [seller product creation specification](../specs/04-seller-product-creation.md), [catalog runtime decision](../decisions/0002-catalog-runtime-and-data-access.md), [public listing scope](../decisions/0004-public-catalog-scope.md)

A product creation form should be a thin browser boundary, not the
authorization boundary. The server action loads choices only for the current
user and rechecks the selected store's `ownerId` inside the mutation. This
prevents a caller from submitting an owned-looking store ID manually.

Creating a `Product`, `ProductVariant`, `Listing`, and optional `ProductImage`
belongs in one Prisma transaction. Otherwise a partial catalog record could
remain after a later create fails. Zod validates the action input independently
of React Hook Form and HTML controls.

**Practical takeaway:** keep ownership and validation on the server, and keep
multi-model writes atomic even when the first implementation has only one UI.

## FormData validation lesson (2026-12-26)

`FormData.get()` returns `null` for missing fields. Converting that value with
`Number()` silently produces `0`, which can satisfy a non-negative inventory
rule; treating every value except `"true"` as `"false"` similarly turns a
missing or malformed active flag into valid input. Preserve missing values as
invalid and let the server schema validate enum inputs rather than assigning
defaults at the transport boundary.
