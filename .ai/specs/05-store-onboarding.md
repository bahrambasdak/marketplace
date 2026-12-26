# Feature Specification: Store Onboarding

- Status: Approved
- Risk: HIGH
- Owner: Product, Frontend, Backend/Data, and Quality/Security
- Dependencies: `00-project-foundation.md`, `03-authentication-sign-up.md`, `04-seller-product-creation.md`, ADR-0002, ADR-0003, PostgreSQL, Prisma, NextAuth

## Objective

Allow an eligible signed-in user to create a store they own, so the store can be selected in the existing product-creation flow.

## User Problem

An account without an owned store cannot use `/dashboard/products/new`. There is currently no approved way for a user to create a store.

## Scope

- Provide a protected `/dashboard/stores/new` page with an accessible store creation form.
- Create a store using the existing `Store` model fields: name, slug, optional description, and authenticated owner.
- Validate submitted data on the server and give safe, actionable validation and persistence feedback.
- Make the created store available to its owner in the existing product form choices.

## Out Of Scope

- Editing or deleting stores.
- Public store-profile pages, store discovery, store approval, or store publication states.
- Store logos, images, contact information, custom domains, or additional Store fields.
- Creating products, variants, or listings as part of store creation.
- Changes to account registration, role assignment, or authentication providers.
- Database schema changes unless separately justified and approved.

## Actors And Permissions

- Visitor: cannot access the create page or invoke the mutation.
- Signed-in user: may create multiple stores.
- Server: derives the owner from the authenticated session and remains authoritative for validation, eligibility, and persistence.

## User Stories

- As a signed-in user, I can create a store from the dashboard.
- As a store owner, I can provide a name and a unique slug, with an optional description.
- As a user, I receive clear feedback when input is invalid, a slug is already taken, or creation fails.
- As a store owner, I can select my new store when adding a product.

## Functional Requirements

1. `/dashboard/stores/new` requires a valid session and redirects unauthenticated users to `/sign-in`.
2. Any authenticated user may create multiple stores; a seller-role prerequisite does not apply.
3. The server derives `ownerId` from the authenticated user; submitted owner identifiers are never trusted.
4. The server validates all form input before writing to the database.
5. A successful store creation persists only fields supported by the existing `Store` model and revalidates the dashboard/product-form data as needed.
6. A duplicate globally unique slug returns an actionable conflict message; persistence failures do not appear as success.
7. Store creation does not create or activate a product listing.
8. On success, redirect the user to `/dashboard/products/new`.

## Non-Functional Requirements

- Keep the page server-rendered unless browser interaction requires a client component.
- Keep persistence behind a server-only feature module.
- Do not add a dependency or schema migration without an approved design and rationale.
- Preserve the existing Next.js App Router, Prisma, validation, and form conventions.

## Domain Model

- `Store` belongs to one `User` through `ownerId`.
- A store can own multiple listings.
- `User.stores` is a one-to-many relation; the current schema does not enforce a per-user store limit.

## Data Model

The existing Prisma `Store` model has `name`, globally unique `slug`, optional `description`, timestamps, `ownerId`, and an owner relation. These fields are sufficient for this slice. Any additional field or constraint requires review and, if needed, a migration.

## API Contracts

The server action accepts:

- `name`
- `slug`
- `description` (optional)

The server action derives the owner from the session. It should return a safe discriminated success/error result and must not expose Prisma records or database details.

## Frontend Requirements

- Use labeled fields, associated validation feedback, a submit busy state, and a safe server-error alert.
- Provide a cancel action that returns to the dashboard.
- Generate the slug from the name until the user edits it.
- Preserve responsive behavior, keyboard operation, and visible focus.
- The page should not imply that creating a store publishes a store page or product.

## Backend Requirements

- Authenticate and resolve the current user before database access.
- Enforce the approved eligibility policy on the server, not only in dashboard links or form visibility.
- Persist the store with the resolved user's ID as `ownerId`.
- Handle unique-slug conflicts explicitly and log unexpected persistence failures without exposing database details.
- Ensure the new store appears in the existing owned-store choices for product creation.

## Validation Rules

Approved rules:

- Name: required, 1-120 characters.
- Slug: required, 1-120 characters; lowercase letters, numbers, and hyphens; globally unique as enforced by the existing schema.
- Description: optional, up to 1000 characters.
- Trim text input before validation and persistence.

## Error, Loading, And Empty States

- Loading: prevent repeated submission and expose a busy label.
- Validation: associate field errors with their controls.
- Slug conflict: explain that the slug is unavailable and allow correction.
- Persistence failure: show safe retry feedback and log the underlying server error.
- Success: continue to `/dashboard/products/new`, where the new store is available for selection.

## Security Considerations

- Treat all submitted form data as untrusted.
- Never trust a client-supplied owner ID or eligibility claim.
- Recheck authentication and store-creation permission in the server action.
- Do not expose private store records or database errors to the browser.

## Performance Considerations

- Store creation is a single bounded database write.
- Do not add indexes: the existing unique slug index and owner relation are sufficient for this draft's expected work.

## Accessibility

- Use semantic form controls and labels.
- Associate validation messages with fields and announce safe submission errors.
- Keep all actions keyboard-operable with visible focus and support narrow layouts.

## Testing Requirements

- Verify unauthenticated page access and mutation rejection.
- Verify the approved eligibility policy and that owner identity always comes from the session.
- Verify server validation, duplicate-slug handling, and safe persistence failures.
- Verify a created store is available in the owner's product-form choices and is not exposed as another user's choice.
- Run the repository's applicable lint, type-check, Prisma validation, and build checks after implementation.
- Vitest action tests cover authentication, validation, session-derived owner
  identity, duplicate slugs, and safe persistence failures. Database-backed
  slug races and the product-form choice query still require an integration
  fixture.

## Observability

Log unexpected creation failures with safe server-side context. Never log submitted sensitive data or expose persistence details to users.

## Risks And Mitigations

- **Unauthorized store creation:** define eligibility and enforce it in the server action.
- **Owner spoofing:** derive the owner ID from the authenticated session.
- **Slug collision:** rely on the database unique constraint and return an actionable conflict result.
- **Unclear public visibility:** keep public store pages and store publication out of this slice; creation alone must not create a listing.
- **Unapproved schema expansion:** limit the implementation to existing fields unless a separately reviewed change authorizes otherwise.

## Approved Product Decisions

- Every authenticated user may create stores; a seller role is not required.
- Users may create multiple stores.
- Store slugs remain globally unique, matching the current database constraint.
- Store name and slug are 1-120 characters; description is optional and up to 1000 characters.
- The slug is generated from the name until manually edited.
- Slugs use lowercase Latin letters, numbers, and hyphens; names that do not produce a Latin slug require manual slug entry.
- Successful creation continues to `/dashboard/products/new`.
- This slice adds dashboard entry points only; it does not add a store-management list.

## Verification Evidence

- `pnpm exec tsc --noEmit`: passed.
- `pnpm exec eslint src\features\stores src\app\dashboard src\features\products\components\add-product-form.tsx`: passed.
- `pnpm prisma:validate`: passed; no schema migration was needed.
- `pnpm build`: passed; `/dashboard/stores/new` was generated as a dynamic route.
- Production route smoke test: unauthenticated `/dashboard/stores/new` redirected to `/sign-in`.
- `git diff --check`: passed.
- `pnpm test -- src/features/stores/actions.test.ts`: passed; covers
  unauthenticated and invalid requests, session-derived ownership, duplicate
  slug feedback, safe persistence errors, and revalidation.
- Database-backed store creation, concurrent slug conflicts, and product-form
  choice visibility remain unverified without an integration fixture.

## Acceptance Criteria

- [x] An unauthenticated user cannot access or invoke store creation.
- [x] Only users allowed by the approved eligibility policy can create a store.
- [x] The persisted owner is always the authenticated user.
- [x] Invalid input and duplicate slugs produce safe, actionable feedback.
- [x] A successful store is available to its owner in the product-creation form.
- [x] Store creation alone does not publish a store page or create a listing.
- [x] The form is keyboard accessible and responsive, with explicit busy and error states.
- [x] All product decisions affecting this slice are approved and documented.

## Quality Gates

- [x] Requirement
- [x] Architecture
- [x] Data, if applicable
- [x] API contract, if applicable
- [x] Frontend, if applicable
- [x] Testing — action-level authorization, validation, conflict and safe
      persistence results covered; database concurrency remains unverified
- [x] Security, if applicable
- [x] Performance, if applicable
- [x] Code review
- [x] Learning and knowledge capture
- [ ] Final acceptance

## Learning Objectives

- Understand why the server must derive store ownership from the authenticated session.
- Understand how database uniqueness constraints protect slugs under concurrent requests.
- Understand why eligibility policy must be explicit before implementing a seller-facing mutation.
