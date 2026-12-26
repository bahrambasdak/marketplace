# Credentials sign-up boundary

- Date: 2026-11-06
- Related: [sign-up specification](../specs/03-authentication-sign-up.md),
  [ADR-0003](../decisions/0003-credentials-authentication.md)

Registration and authentication are separate operations: the Server Action
validates untrusted form data and persists a password hash, then Auth.js
Credentials verifies the submitted password and establishes the JWT session.
The successful path uses a fixed internal redirect; action results never
contain a Prisma user record.

The existing user creation surface also needs the same validation and hashing
policy, and data reads must select only safe fields. Legacy plaintext passwords
cannot be supported as a fallback; reset or migrate them separately. Rate
limiting remains required before public production rollout.

**Practical takeaway:** keep hashing and credential comparison server-only,
share the validation policy across every user-creation path, and return only
the identity fields each caller needs.

## Debugging lesson (2026-11-07)

The sign-up action bypassed `createUser` and wrote the submitted password
directly to Prisma. Credential verification correctly accepts only bcrypt
hashes, so those new accounts could not sign in. Route registration through
the shared user-creation service; never add plaintext fallback verification.

## Hardening lesson (2026-12-20)

Credentials Server Actions must validate the submitted email and password
again on the server and must never accept arbitrary callback or redirect
fields as an account-creation or sign-in contract. Sign-in should use a fixed
dashboard destination, while sign-up should retain its fixed post-registration
destination. Unexpected provider, persistence, and partial sign-in failures
must return safe retry or sign-in guidance and log no submitted credentials.

## Redirect hardening lesson (2026-12-26)

Credentials sign-in should call Auth.js with `redirect: false`, inspect its
response for a credentials failure, and only then perform one explicit fixed
redirect to `/dashboard`. This prevents provider control-flow or redirect
exceptions from being converted into misleading server-action results and
preserves the partial-success boundary when account creation succeeded but
automatic sign-in did not.
