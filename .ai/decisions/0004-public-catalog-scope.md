# ADR-0004: Public Catalog Scope

- Status: Accepted
- Date: 2026-12-06
- Review trigger: Before adding product publication state, multi-currency pricing, pagination, or changing which listings are public.

## Context

ADR-0002 established the initial catalog runtime: a single Next.js deployment,
PostgreSQL, Prisma, and unauthenticated server-rendered catalog reads. It also
described the first product surface as a single-vendor catalog. The current
schema has `Store` and store-specific `Listing` records but no product
publication field or currency code. The developer approved a public listing
across all stores using existing fields.

## Problem

The initial catalog scope must define whether records from multiple stores are
public, what determines visibility and stock availability, and how the
currency-less decimal price is presented. These are product and architecture
contracts, not display-only assumptions.

## Options Considered

### Option A: Single configured store

Restrict public catalog reads to one store. This matches the former scope but
requires an approved and reliable store-selection configuration.

### Option B: Active listings across all stores

Treat every active listing as a public offer. Use existing store ownership only
to label the offer, not to filter reads. This matches the developer-approved
scope and avoids introducing a new store-configuration boundary.

## Decision

- Supersede ADR-0002's single-vendor catalog scope for the public listing only.
  ADR-0002's deployment, server-boundary, PostgreSQL, and Prisma decisions
  remain in force.
- A `Listing` with `isActive = true` is public, regardless of store. No product
  publication field is added for this slice.
- Active listings with `stock <= 0` remain visible and are labeled sold out.
- The public products page shows at most 24 newest listings, ordered by
  `createAt desc`, then `id asc`. Pagination controls are deferred.
- Database reads run at request time; product data must not be captured in a
  static build artifact.
- Existing `Listing.price` is displayed in Rial (IRR); multi-currency support
  is deferred.
- No migration or additional index is required. The query is read-only,
  bounded, and needs no transaction. Add an index only after measuring query
  performance and confirming the target access pattern.

## Consequences

- Product listings from every store are visible to unauthenticated visitors.
- Because `isActive` defaults to true, a newly created active listing is
  immediately public. Future write flows must make that consequence explicit.
- Product listings are offer-specific; the same product can appear more than
  once for different variants or stores.
- The first page is intentionally bounded; records beyond the newest 24 are
  not reachable until pagination is approved.
- Currency is not persisted. Showing IRR is valid only for this approved
  product slice and cannot safely represent mixed-currency listings.

## Alternatives Rejected

- Restricting the route to a configured store was rejected because no canonical
  public-store configuration exists and the developer selected all stores.
- Adding a product publication field was rejected for this slice because the
  developer approved `Listing.isActive` as the visibility switch.
- Hiding zero-stock listings was rejected; they remain discoverable as sold
  out.
- Adding pagination, migrations, indexes, or currency infrastructure now was
  rejected as outside this bounded read slice.

## Related Specifications And Decisions

- `specs/01-catalog.md`
- `decisions/0001-adr-process.md`
- `decisions/0002-catalog-runtime-and-data-access.md`
