# Family activity notifications
The SQL patch upgrades the existing activity trigger without changing family member
permissions or the portfolio-like webhook. It requires pg_net, which queues Expo
push requests only after commit. It is safe to apply independently of the mobile
release. It does not send a test notification or backfill historical activity.

For a linked Everfolio production project, first check the migration history (the
project historically has dashboard-managed SQL). Generate the migration using
the Supabase CLI rather than running all historical migrations blindly:

```sh
supabase migration new family_activity_notifications
# Copy the SQL patch into the newly created migration file.
# Validate against a development DB first; use the targeted project for deployment.
```

Then commit the generated migration to record the applied schema change, and run
the migration through the team's normal verified deployment process. Existing
mobile clients continue to use the old activity labels; new clients use the
relationship and category. An actual device push requires permission, an active
Expo token and functioning APNs/FCM credentials. The inbox is retained when the
HTTP transport fails. The asynchronous enqueue does not guarantee delivery or
automatically retry rejected Expo tickets.
