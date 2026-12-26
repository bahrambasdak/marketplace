# Feature Specification: Seller Product Creation

- Status: Approved
- Risk: HIGH
- Owner: Frontend, Backend/Data, and Quality/Security
- Dependencies: `01-catalog.md`, `03-authentication-sign-up.md`, ADR-0002, ADR-0003, ADR-0004, PostgreSQL, Prisma, NextAuth

## Objective

Allow an authenticated store owner to add a product, one variant, and one store listing through the protected dashboard.

## User Problem

Store owners need a single accessible workflow to publish a catalog offer without directly editing the database.

## Scope

- Provide a protected `/dashboard/products/new` route.
- Let the owner select one of their owned stores and one existing category.
- Create a product with optional description and optional HTTPS image.
- Create exactly one variant and exactly one listing.
- Set listing price, quantity, stock, and active status.
- Persist all records atomically and revalidate affected catalog routes.
- Redirect to `/products` after success.

## Out Of Scope

- Multiple variants per product.
- Image upload or storage.
- Store onboarding or store creation.
- Product editing or deletion.
- Listing management.
- Inventory reservations and orders.
- Public REST API.

## Actors And Permissions

- Visitor: may not access the create route or mutation.
- Authenticated user: may create only in a store where `Store.ownerId` equals their session user ID.
- Server: validates every field and remains authoritative for ownership and persistence.

## User Stories

- As a store owner, I can open the add-product page and choose an owned store.
- As a store owner, I can enter product, variant, listing, and optional image details.
- As a store owner, I receive clear validation or safe persistence errors.
- As a store owner, I am redirected to the public catalog after a successful creation.

## Functional Requirements

1. The route requires a valid session and redirects unauthenticated users to `/sign-in`.
2. The page lists only stores owned by the authenticated user and only existing categories.
3. The mutation rechecks store ownership before database access.
4. The mutation validates product, variant, listing, category, store, and image input.
5. Product, variant, listing, and optional image are created in one transaction.
6. Duplicate product slugs or variant SKUs return an actionable uniqueness error.
7. `isActive = true` makes the listing public immediately under ADR-0004.
8. Success revalidates `/products` and `/dashboard` and redirects to `/products`.

## Non-Functional Requirements

- Use a client form only for browser interaction; perform all validation and authorization on the server.
- Use existing Next.js App Router, Prisma, Zod, and React Hook Form patterns.
- Keep persistence behind a server-only feature module.
- Prevent partial writes by using a Prisma transaction.

## Domain Model

- `Store` owns a `Listing`.
- `Listing` connects a store to a `ProductVariant`.
- `ProductVariant` belongs to a `Product`.
- `Product` belongs to a `Category` and may have images.
- The creation slice creates one product, one variant, and one listing.

## Data Model

No schema migration is required. Existing models provide all required fields.

## API Contracts

The `createProduct` Server Action accepts `FormData` with:

- `storeId`
- `categoryId`
- `title`
- `slug`
- `description`
- `variantTitle`
- `sku`
- `imageUrl`
- `imageAltText`
- `price`
- `quantity`
- `stock`
- `isActive`

It returns `{ ok: true, slug }` or `{ ok: false, error }`.

## Frontend Requirements

- Use labeled fields, accessible validation messages, submit busy state, cancel action, and safe server error alert.
- Generate the product slug from title unless the user edits the slug.
- Preserve RTL layout and responsive behavior.
- Provide a clear owned-store empty state when the user has no store.
- Do not expose stores or categories owned by another user.

## Backend Requirements

- Authenticate before loading form choices.
- Load stores and categories through server-only actions or services.
- Validate `FormData` with Zod regardless of client validation.
- Recheck store ownership and category existence server-side.
- Use a Prisma transaction for all creates.

## Validation Rules

- Title: 1–120 characters.
- Slug: lowercase letters, numbers, and hyphens.
- Description: optional, 1–1000 characters if present.
- Variant title: 1–120 characters.
- SKU: 1–80 characters.
- Category and store IDs: non-empty strings.
- Price: decimal greater than or equal to zero.
- Quantity and stock: integers greater than or equal to zero.
- Image URL: optional HTTPS URL without embedded credentials.
- Image alt text: optional, 1–160 characters.

## Error, Loading, And Empty States

- Loading: disable repeated submission and show a busy label.
- Validation: show field-level and safe server validation feedback.
- Empty: explain that no owned store or category exists.
- Persistence: show generic retry feedback and log the underlying error server-side.
- Success: redirect to `/products`.

## Security Considerations

- Every mutation verifies authentication and store ownership.
- Server-side ownership checks are required even if the form only provides owned choices.
- Image URLs are restricted to HTTPS without credentials.
- No persistence records or database details cross to the browser.
- Active listings are public only after creation; no unauthenticated route may activate or edit listings.

## Performance Considerations

- Load only owned stores and category ID/name choices.
- Create records in one bounded transaction.
- Do not add indexes or migrations without measured need.

## Accessibility

- Use semantic labels and native form controls.
- Associate field errors with controls.
- Preserve keyboard operation and visible focus.
- Keep the form usable in narrow RTL layouts.

## Testing Requirements

- Verify session protection and owned-store authorization.
- Verify validation and uniqueness errors.
- Verify transaction creates all expected records together.
- Verify no store or category choice from another owner is exposed.
- Run lint, type-check, Prisma validation, and build.
- Vitest action tests cover invalid FormData, owned-store enforcement, creation
  orchestration, and route revalidation. Database-backed transaction rollback
  and choice-query behavior still require an integration fixture.

## Observability

Log mutation failures with a safe server-side context and never expose database details to the form.

## Verification Evidence

- `pnpm exec tsc --noEmit`: passed.
- `pnpm exec eslint src`: passed.
- `pnpm prisma:validate`: passed.
- `pnpm build`: passed; `/dashboard/products/new` generated as a dynamic route.
- `pnpm lint`: failed on generated `.next/build` JavaScript under the existing repository-wide lint configuration. No application-source lint errors were reported.
- Database-backed creation and browser smoke tests remain unavailable because
  no seed/store fixture is configured.
- `pnpm test -- src/features/products/actions.test.ts`: passed; covers
  malformed required fields, foreign-store rejection, creation orchestration,
  and catalog/dashboard revalidation. It does not verify database rollback.

## Risks And Mitigations

- A caller may submit another user's store ID: recheck `Store.ownerId`.
- Partial writes: use one Prisma transaction.
- Public listing activation: require an explicit approval choice and document that active means public.
- Invalid remote images: accept only HTTPS URLs without credentials.

## Open Questions

- Store onboarding and listing edits are separate future slices.

## Acceptance Criteria

- [x] An unauthenticated user cannot access or invoke the create flow.
- [x] Only owned stores and existing categories are offered.
- [x] Server-side validation and ownership checks are enforced.
- [x] Product, variant, listing, and optional image persist atomically.
- [x] Uniqueness and generic persistence failures are handled safely.
- [ ] Active listings appear in `/products`; inactive listings do not. (Database-backed smoke test unavailable.)
- [x] The form is responsive, keyboard accessible, and has explicit states.
- [x] Source lint, type-check, Prisma validation, and build pass.

## Quality Gates

- [x] Requirement
- [x] Architecture
- [x] Data model reviewed; no migration
- [x] API contract
- [x] Frontend
- [x] Testing — action validation, ownership, transaction orchestration, and
      revalidation covered; database rollback remains unverified
- [x] Security
- [x] Performance
- [x] Code review
- [x] Learning and knowledge capture
- [ ] Final acceptance

## Learning Objectives

- Understand why store ownership belongs in server-side authorization.
- Understand why multiple related writes should share a transaction.
- Understand that `Listing.isActive` is a public visibility switch.
