# Feature Specification: Inventory Management

- Status: Approved
- Risk: HIGH
- Owner: Product Mentor, Frontend, and Backend/Data
- Dependencies: `03-authentication-sign-up.md`, `04-seller-product-creation.md`, `05-store-onboarding.md`, ADR-0002, ADR-0004, PostgreSQL, Prisma

## Objective

Allow an authenticated store owner to view and update the stock and availability of listings owned by their stores.

## User Problem

After adding a product, store owners need to change inventory as stock is received or sold. They also need to stop or resume public availability without editing or recreating a listing.

## Scope

- Add a protected `/dashboard/inventory` route.
- List listings belonging only to stores owned by the authenticated user.
- Allow the owner to set a listing's:
  - `stock` to a non-negative integer
  - `isActive` to active or inactive
- Revalidate `/dashboard`, `/dashboard/inventory`, and `/products` after a successful update.
- Show clear validation, authorization, loading, empty, and persistence states.

## Out of Scope

- Orders or automatic stock reservations.
- Inventory history or audit events.
- Bulk imports or bulk edits.
- Editing price or listing quantity.
- Listing deletion or creation.
- Product or variant editing.
- Public inventory detail routes.
- Schema migrations or a separate inventory table.

## Actors and Permissions

- Visitor: cannot access the inventory route or invoke an update action.
- Authenticated user: may view and update only listings whose store `ownerId` matches the session user.
- Server: derives the user from the authenticated session and remains authoritative for ownership and validation.

## User Stories

- As a store owner, I can see the listings in my stores and their current stock and public status.
- As a store owner, I can set a listing stock level.
- As a store owner, I can activate or deactivate a listing.
- As a store owner, I receive clear feedback for invalid input or unauthorized updates.

## Functional Requirements

1. `/dashboard/inventory` requires a valid session and redirects unauthenticated users to `/sign-in`.
2. The route lists only listings belonging to stores owned by the authenticated user.
3. The update action derives the authenticated user from the session and never accepts an owner ID.
4. The update action verifies that the selected listing belongs to an owned store.
5. The update action validates `listingId`, `stock`, and `isActive` before database access.
6. A stock update persists only `stock` and `isActive` on the selected listing.
7. A zero-stock active listing remains active and public, but is displayed as sold out.
8. An inactive listing is not returned by `/products`.
9. A successful update revalidates the inventory, dashboard, and public catalog routes.
10. Unexpected persistence failures return a safe retry message and log the underlying server error.

## Non-Functional Requirements

- Keep reads and mutations in server-only feature modules.
- Use the existing Next.js App Router, Prisma, Zod, React Hook Form, and UI conventions.
- Keep one listing update bounded to one database write.
- Add no migration or dependency.
- Preserve keyboard operation, responsive layout, and RTL support.

## Domain Model

- `Listing` belongs to a `Store` and a `ProductVariant`.
- `Store.ownerId` determines inventory ownership.
- `Listing.stock` is the displayable availability quantity for this slice.
- `Listing.isActive` controls whether the listing is visible in `/products`.
- `Listing.quantity` is not treated as inventory in this slice because its existing meaning is not defined.

## Data Model

No schema change or migration is required. Existing `Listing.stock` and `Listing.isActive` fields are sufficient.

The existing `Listing.quantity` field is left unchanged. Future order or reservation behavior must define it separately.

## API Contracts

The server action accepts:

- `listingId`
- `stock`
- `isActive`

It returns a safe discriminated result:

- `{ ok: true }`
- `{ ok: false, error }`

The inventory page data is presentation-only and must not expose Prisma models or unrelated owner records.

## Frontend Requirements

- Use labeled stock input and an accessible active/inactive control.
- Associate field validation feedback with controls.
- Disable repeated submission and show a busy label.
- Provide a cancel action that returns to `/dashboard`.
- Provide an owned-listing empty state when the user has no listings.
- Show existing listing title, variant, store, stock, and active status.
- Do not expose listings owned by another user.

## Backend Requirements

- Authenticate before loading or mutating inventory.
- Resolve the current user by the authenticated session.
- Load only listings whose store owner matches the current user.
- Recheck listing ownership inside the mutation before writing.
- Validate integer stock and boolean active state on the server.
- Revalidate public and dashboard routes after success.

## Validation Rules

- `listingId`: required, non-empty string.
- `stock`: integer greater than or equal to zero.
- `isActive`: explicit boolean value; omitted values are invalid.

## Error, Loading, and Empty States

- Loading: disable repeated submission and show a busy label.
- Validation: show field-level and safe server feedback.
- Unauthorized: return a safe permission error without identifying private listings.
- Empty: explain that the owner has no listings to manage and link to product creation.
- Persistence: show generic retry feedback and log server-side details.
- Success: update the inventory row and public status feedback.

## Security Considerations

- Never trust a submitted owner ID or store ID for authorization.
- Recheck ownership immediately before updating.
- Use an owned-store listing query and mutation path.
- Do not expose database records or persistence errors to the browser.
- Deactivation must happen only in an authorized mutation.

## Performance Considerations

- Load only fields needed for the inventory page.
- Use one bounded update per listing.
- Add indexes only after a measured query need.

## Accessibility

- Use semantic labels and native form controls.
- Associate validation messages with controls.
- Provide visible focus, keyboard operation, and narrow-layout support.
- Announce submission success and error feedback safely.

## Testing Requirements

- Verify visitors cannot access or invoke inventory updates.
- Verify listings are filtered to the authenticated user's owned stores.
- Verify cross-owner listing updates are rejected.
- Verify negative stock and malformed values are rejected.
- Verify stock and active state update correctly and public catalog visibility follows `isActive`.
- Run lint, type-check, Prisma validation, and build.

Vitest action and schema tests cover session checks, owned-listing queries,
cross-owner update rejection, stock/status validation, and route revalidation.
Browser interaction and live database behavior still require dedicated
fixtures.

## Observability

Log inventory mutation failures with a safe listing/update context. Never log submitted sensitive data or expose database details.

## Risks and Mitigations

- Ownership spoofing: recheck the listing through `Listing.store.ownerId`.
- Public visibility mistake: retain ADR-0004's rule that `isActive` controls public visibility.
- Stock meaning drift: this slice defines `stock` as non-negative availability display data and leaves `quantity` unchanged.
- Duplicate writes: use a single row update for each mutation.
- Active stock zero: keep the listing public and display sold out.

## Acceptance Criteria

- [ ] Unauthenticated users cannot access or invoke inventory management.
- [ ] Owners see only listings belonging to their stores.
- [ ] Stock and active state are validated and updated atomically.
- [ ] Cross-owner updates are rejected.
- [ ] `/products` excludes inactive listings and includes active sold-out listings.
- [ ] Success revalidates dashboard, inventory, and catalog routes.
- [ ] Loading, empty, validation, authorization, and persistence states are accessible.
- [ ] No schema migration or dependency is introduced.

## Verification Evidence

- `pnpm exec tsc --noEmit`: passed.
- `pnpm exec eslint src/features/inventory src/app/dashboard/inventory src/app/dashboard/page.tsx`: passed.
- `pnpm exec eslint src/features/inventory src/app/dashboard/inventory`: passed after inventory UI hardening.
- `pnpm prisma:validate`: passed; no schema migration was needed.
- `pnpm build`: passed; `/dashboard/inventory` was generated as a dynamic route.
- Production route smoke test: unauthenticated `/dashboard/inventory` returned `307` and redirected to `/sign-in`.
- `pnpm test -- src/features/inventory/actions.test.ts src/features/inventory/schemas.test.ts`:
  passed; covers authentication, owned-listing filtering, cross-owner rejection,
  explicit status handling, validation, safe query failures, and revalidation.
- Live database update and browser interaction checks remain unavailable
  because no seeded inventory fixture is configured.
