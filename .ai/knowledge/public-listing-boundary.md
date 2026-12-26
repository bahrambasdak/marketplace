# Public Listing Boundary And Request-Time Rendering

- Date: 2026-12-06
- Related: [catalog specification](../specs/01-catalog.md), [ADR-0004](../decisions/0004-public-catalog-scope.md)

An async Prisma call by itself did not guarantee that the products page would
read the database per request: the first production build classified `/products`
as static. In this Next.js version, awaiting `connection()` before the query
keeps live database content out of the build artifact. Confirm the route table
after builds that add server-side data reads.

The public listing's visibility boundary is the server-side `Listing.isActive`
filter. Each listing is a store-specific offer; stock affects only its visible
availability label. This read-only query is bounded and needs no transaction.
Do not add an index without evidence from the actual query workload.

**Practical takeaway:** verify request-time routes in the production build
summary, and keep public visibility rules in the query rather than presentation
code.

## Public query regression coverage (2026-12-26)

The listing query can be tested independently from the page by mocking the
Prisma boundary and asserting its active filter, stable order, and result cap.
Keep the page-level error and responsive rendering checks separate; data-access
tests do not prove browser behavior or a live database's query semantics.
