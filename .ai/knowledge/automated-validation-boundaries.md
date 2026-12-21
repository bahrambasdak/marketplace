# Automated Validation Boundaries

- Date: 2026-12-21
- Related: [testing guidance](../docs/testing.md), [authentication specification](../specs/03-authentication-sign-up.md), [inventory specification](../specs/06-inventory-management.md)

Vitest now provides a repeatable unit/action-boundary test suite for
authentication and inventory behavior. Schema tests cover normalization and
invalid input; action tests verify that unauthenticated or invalid requests stop
before provider/database calls and that inventory ownership is rechecked before
updates.

Mocked auth and Prisma adapters are useful for validation and authorization
control flow. They do not replace database-backed tests for uniqueness,
transactions, or cross-owner persistence behavior.

**Practical takeaway:** use Vitest for fast boundary feedback, and add
database-backed integration coverage when a PostgreSQL fixture is available.
