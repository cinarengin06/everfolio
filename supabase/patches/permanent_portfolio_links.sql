-- New private shares remain active until explicitly revoked.
-- Existing finite links keep their original consent window; expired links are not revived.
BEGIN;
ALTER TABLE public.portfolio_links DROP CONSTRAINT IF EXISTS portfolio_links_expires_at_check;
ALTER TABLE public.portfolio_links ALTER COLUMN expires_at SET DEFAULT 'infinity'::timestamptz;
COMMIT;
-- The existing read_presentation RPC and family RLS continue to enforce revocation
-- and active-family access. 'infinity' compares greater than now().
