# Adult invitations

The owner shares a random single-use code privately. No mail provider is required. Only a signed-in user whose confirmed email matches the invitation can redeem it within 48 hours. The server stores hashes of normalized email and token. Owners see a chosen label and status. Use a unique nickname per adult. Cancel and reissue a lost code.

Apply both SQL migrations in filename order to a dedicated Everfolio database. Never run seed.sql in production. Run npm run integration against the disposable PGlite harness. On a staging project, verify the owner creates two student profiles, archives and restores one, invites a viewer, and revokes access. Verify a second account loses access on refresh. Cached content can remain visible until refresh. No outbound email or remote deployment is part of this change.

School and grade are optional profile fields. They do not infer historical school periods.
