# Store Onboarding

- Date: 2026-12-09
- Related: [store onboarding specification](../specs/05-store-onboarding.md), [seller product creation specification](../specs/04-seller-product-creation.md)

Store creation is separate from publishing a listing. The authenticated user may create a store, but the server resolves the owner from the current session instead of accepting an owner ID from the form. The existing globally unique slug constraint handles concurrent slug collisions; the UI reports that conflict without exposing database errors.

The approved first slice allows any authenticated user to create multiple stores. It intentionally does not add a seller role, store-management page, public store profile, schema migration, or product/listing creation behavior.

**Practical takeaway:** establish who may create an owned resource before coding, then derive ownership at the trusted server boundary.
