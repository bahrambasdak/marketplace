# Feature Specification: Public Product Listing

- Status: Approved
- Risk: HIGH
- Owner: Product Mentor, Frontend, and Backend/Data
- Dependencies: `00-project-foundation.md`, ADR-0002, ADR-0004, PostgreSQL, Prisma

## Objective

Provide a public, server-rendered listing of active product listings from all
stores, with clear price and availability information.

## User Problem

Visitors need to discover products offered by the marketplace without signing
in. They need enough context to distinguish store-specific offers and understand
price and stock availability.

## Scope

- Public `/products` route using the existing PostgreSQL/Prisma data.
- One result card per active `Listing`, including product, variant, category,
  store, price, stock availability, and the earliest product image when present.
- Listings from all stores.
- First 24 newest listings in stable order; no pagination controls in this
  slice.
- Prices displayed in Rial (IRR).
- Responsive, accessible UI compatible with the existing RTL application shell.
- Explicit loading, success, empty, and recoverable error states.

## Out Of Scope

- Product details, purchase actions, cart, checkout, payments, and order flows.
- Search, filtering, category routes, price sorting, pagination controls, and
  seller/store pages.
- Product creation or management.
- Public REST API.
- Multi-currency price conversion or currency configuration.
- Changes to product, listing, or inventory schema.

## Actors And Permissions

- Visitor: may read the public listing without authentication.
- Store owner: existing ownership does not change public read behavior.
- Server: is authoritative for filtering active listings and shaping public
  product data.

## User Stories

- As a visitor, I can browse currently active listings from every store.
- As a visitor, I can see the offer's store, variant, category, price in Rial,
  and whether it is in stock.
- As a visitor, I can understand when there are no listings or the catalog
  cannot be loaded.

## Functional Requirements

1. `/products` is publicly accessible and does not require a session.
2. The query returns only `Listing` records with `isActive = true`.
3. An active listing is public; no separate product publication field exists
   in this slice.
4. An active listing with `stock <= 0` remains visible and is labeled sold
   out; a listing with `stock > 0` is labeled in stock.
5. Each result represents a store-specific listing. The same product may
   appear more than once for different stores or variants.
6. Results include only fields required by the UI; raw Prisma models and
   `Decimal` values do not cross into presentation.
7. The result is bounded to 24 records, ordered by listing creation time
   descending, then listing ID ascending for deterministic ties.
8. The route does not link to a product-detail destination until that route is
   approved and implemented.
9. A database failure is logged server-side and shown as a safe, actionable
   public error message.
10. The listing query runs at request time and is not frozen into a static
    build artifact.

## Non-Functional Requirements

- Use a server-rendered page and server-only data-access module; do not make an
  internal HTTP request to the same deployment.
- Keep the initial query and payload bounded.
- Preserve the existing application shell and avoid client-side JavaScript for
  static listing cards.
- Add indexes only in response to measured query needs.

## Domain Model

- A public offer is a `Listing` joined to its `ProductVariant`, `Product`,
  `Category`, `Store`, and optional `ProductImage`.
- `Listing.isActive` is the sole public visibility switch for this slice.
- `Listing.stock` determines only the displayed availability label; a
  zero-stock active listing remains visible.
- `Listing.quantity` is not used because its meaning is not defined by this
  specification.

## Data Model

No schema change or migration is required. Existing `Listing.price` is
displayed as Rial (IRR) by product decision for this slice; the schema does not
store a currency code. Multi-currency support requires a future specification
and data decision.

## API Contracts

No public API is introduced. The server-only feature query returns a typed,
presentation-oriented DTO with string/number/nullable primitive values only.

## Frontend Requirements

- Use a semantic section with a page heading and a responsive product grid.
- Display product title, variant title, category, store, Rial price, and stock
  status.
- Use the first available product image; use product title as its alternative
  text when no explicit image alternative exists.
- Provide an accessible visual fallback when no image is present.
- Do not make a card appear interactive when no product destination exists.

## Backend Requirements

- Keep the Prisma query in a server-only feature module.
- Select only card fields and related records needed for rendering.
- Filter visibility in the query, not in client code.
- Use no transaction for the read-only listing operation.

## Validation Rules

- The page accepts no user-supplied query or filter input in this slice.
- Only `isActive = true` listings are selected.
- Prices are formatted in Rial; do not infer a different currency from locale.
- Product image sources must be valid HTTPS URLs without embedded credentials.
  Invalid image values use the placeholder and are logged without exposing the
  URL.

## Error, Loading, And Empty States

- Loading: show an accessible route loading state while the server page loads.
- Empty: explain that there are currently no active listings.
- Error: log the underlying exception on the server and show a generic retry
  message without database details.
- Success: render the bounded list and label out-of-stock listings as sold out.

## Security Considerations

- The route is intentionally unauthenticated; `isActive` is the server-side
  public visibility rule approved for this slice.
- Return only card fields. Never expose user credentials, ownership internals,
  or full persistence records.
- Product image hosts receive the visitor's image request; use HTTPS and a
  `no-referrer` policy, and consider an origin allowlist if image ownership
  expands beyond the current data controls.
- Listing activation is not a substitute for authorization on future write
  routes.

## Performance Considerations

- Bound the result to 24 listings and select only required related fields.
- Order deterministically by `createAt desc`, then `id asc`.
- Do not add a new index without evidence that this bounded query needs one.
- Revisit pagination, indexing, caching, and image optimization when catalog
  volume or measured latency warrants it.

## Accessibility

- Maintain heading hierarchy, meaningful image alternatives, visible stock
  status, and readable prices.
- Keep all content usable with keyboard and assistive technology; cards have
  no fake link or button behavior.
- Preserve RTL layout and the existing small-screen one-column grid behavior.

## SEO

- Render listing content in the server response.
- Set page title and description for the public products route.

## Testing Requirements

- Verify only active listings are returned and stock zero remains visible as
  sold out.
- Verify each card maps the correct store and variant to its listing.
- Verify empty and database-failure states do not expose internal errors.
- Verify RTL responsive layout, image fallback, and readable IRR price output.
- Vitest data-access tests cover active filtering, result bounds and ordering,
  DTO mapping, zero-stock listings, image URL safety, empty results, and
  database-error propagation. Rendered-page, RTL, and live-database behavior
  still require browser and integration fixtures.

## Observability

Log catalog read failures server-side without exposing database errors to
visitors. No new telemetry is required.

## Dependencies

- Existing Prisma `Listing`, `ProductVariant`, `Product`, `Category`, `Store`,
  and `ProductImage` models.
- Existing Next.js App Router, Prisma client, and RTL app shell.

## Risks And Mitigations

- All active listings across stores are public. This is an explicit scope
  choice recorded in ADR-0004; keep selection server-side and return a narrow
  DTO.
- `isActive` defaults to true in the schema. Future listing creation flows must
  understand that newly created active listings become public immediately.
- Currency is not stored per listing. Rial is fixed for this slice; do not
  support mixed currencies until the schema and product requirements are
  revised.
- Result cap means older listings are not reachable in this slice. Add
  pagination when approved rather than silently making the query unbounded.

## Acceptance Criteria

- [x] Visitors can access `/products` without signing in.
- [x] Only active listings from all stores appear, with no more than 24 results.
- [x] Each offer displays product, variant, category, store, price in Rial, and
  availability.
- [x] Zero-stock active listings appear as sold out.
- [x] Empty, loading, and failure states are accessible and understandable.
- [x] No detail links, write behavior, API, or schema migration are introduced.
- [x] Feature-source lint, TypeScript checking, and production build pass.
  Repository-wide `pnpm lint` currently includes generated `.next` files and
  fails there; this pre-existing lint configuration issue is documented.

## Quality Gates

- [x] Requirement — product choices confirmed by the developer.
- [x] Architecture — all-store public scope recorded in ADR-0004.
- [x] Data — existing schema is sufficient; no migration.
- [x] API contract — not applicable.
- [x] Frontend — accessible empty/loading states and responsive layout implemented.
- [x] Testing — data-access tests cover query and DTO boundaries; prior browser
      checks covered the empty state and mobile overflow. Live database and
      automated rendered-page checks remain outstanding.
- [x] Security — public DTO is limited to listing card fields; server query filters active listings.
- [x] Performance — bounded query; no unmeasured index.
- [x] Code review — implementation and public visibility boundary reviewed.
- [x] Learning and knowledge capture.
- [x] Final acceptance — implemented scope and verification limits documented.

## Learning Objectives

- Understand why public visibility belongs in the server-side query boundary.
- Understand why each store-specific listing, rather than each product, is a
  distinct offer.
- Understand why a bounded read query needs no transaction and why indexes
  should follow measured access patterns.
