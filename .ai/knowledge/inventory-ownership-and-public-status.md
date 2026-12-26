# Inventory Ownership And Public Status

- Date: 2026-12-13
- Related: [inventory management specification](../specs/06-inventory-management.md), [public listing scope](../decisions/0004-public-catalog-scope.md)

Inventory editing is only the update of `Listing.stock` and `Listing.isActive`.
The route and mutation must both derive the current owner from the
authenticated session. The route filters listings through `Store.ownerId`, and
the mutation rechecks that relationship before updating a listing.

`Listing.isActive` remains the public visibility switch. An inactive listing is
excluded from `/products`; an active listing remains visible even when
`stock` is zero and is presented as sold out.

**Practical takeaway:** inventory ownership is server-side authorization, while
stock and active status are separate data values with different UI meanings.

**Validation lesson:** server stock validation must parse a text field as
digits rather than using numeric coercion. Coercion can turn an empty string
into zero, which would silently accept a missing inventory value. The inventory
form also provides an accessible route loading state and safe handling for
unexpected action failures.

**Checkbox contract:** an unchecked HTML checkbox is omitted from `FormData`.
Submit a hidden `"false"` value with the checkbox, and validate that the server
receives either one explicit value or the expected hidden-false/checked-true
pair. Do not interpret every malformed or missing value as inactive.
