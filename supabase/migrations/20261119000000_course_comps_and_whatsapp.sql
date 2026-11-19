-- Java From Zero: complimentary access, and a WhatsApp number before buying.
--
-- 1. jc_comps: free full access by email or GitHub username. It applies the
--    moment that person signs in, even if they have no account yet. Managed
--    with scripts/comp-access.mjs (service role only), so personal details
--    never end up in this repo.
-- 2. The buyer's WhatsApp number, required before checkout (Jay is building a
--    community around the course). Stored on the profile with the time consent
--    was given, and copied to whatsapp_leads so every opted-in number is in one
--    list. Only the server writes these columns.
-- 3. jc_community: paid learners and their WhatsApp numbers, for the Supabase
--    dashboard only.

-- ---------------------------------------------------------------------------
-- 1. Comps
-- ---------------------------------------------------------------------------
CREATE TABLE public.jc_comps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text CHECK (email IS NULL OR email = lower(email)),
  github_username text CHECK (github_username IS NULL OR github_username = lower(github_username)),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR github_username IS NOT NULL)
);
CREATE UNIQUE INDEX jc_comps_email_idx ON public.jc_comps (email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX jc_comps_github_idx ON public.jc_comps (github_username) WHERE github_username IS NOT NULL;

ALTER TABLE public.jc_comps ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.jc_comps FROM anon, authenticated;

-- Access = a paid purchase, or a comp matching the account's email or its
-- linked GitHub username. Both are verified by Supabase Auth (an email link or
-- GitHub OAuth), so nobody can claim someone else's comp.
CREATE OR REPLACE FUNCTION public.has_course_access(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT uid IS NOT NULL AND (
    EXISTS (
      SELECT 1 FROM public.jc_purchases p
      WHERE p.user_id = uid AND p.status = 'paid' AND p.product = 'java-course'
    )
    OR EXISTS (
      SELECT 1
      FROM public.jc_comps c
      JOIN auth.users u ON u.id = uid
      WHERE (c.email IS NOT NULL AND c.email = lower(u.email))
         OR (c.github_username IS NOT NULL AND EXISTS (
              SELECT 1 FROM auth.identities i
              WHERE i.user_id = uid
                AND i.provider = 'github'
                AND lower(i.identity_data ->> 'user_name') = c.github_username))
    )
  );
$$;
REVOKE ALL ON FUNCTION public.has_course_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_course_access(uuid) TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. WhatsApp number before buying
-- ---------------------------------------------------------------------------
ALTER TABLE public.jc_profiles
  ADD COLUMN whatsapp_e164 text CHECK (whatsapp_e164 IS NULL OR whatsapp_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  ADD COLUMN whatsapp_consented_at timestamptz;
-- Learners can read their own profile (existing policy) but only display_name
-- is writable from the browser (existing grant), so these stay server-written.

-- Allow the checkout as a source in the shared WhatsApp list. The original
-- CHECK was declared inline, so find it by definition rather than by name.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.whatsapp_leads'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%source%'
  LOOP
    EXECUTE format('ALTER TABLE public.whatsapp_leads DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;
ALTER TABLE public.whatsapp_leads
  ADD CONSTRAINT whatsapp_leads_source_check
  CHECK (source IN ('homepage_popup', 'resources', 'course_checkout'));

-- ---------------------------------------------------------------------------
-- 3. The community list (dashboard only)
-- ---------------------------------------------------------------------------
CREATE VIEW public.jc_community AS
SELECT
  u.email,
  pr.whatsapp_e164 AS whatsapp,
  pr.whatsapp_consented_at,
  (SELECT lower(i.identity_data ->> 'user_name') FROM auth.identities i
    WHERE i.user_id = u.id AND i.provider = 'github' LIMIT 1) AS github_username,
  pu.paid_at,
  pu.amount_cents
FROM public.jc_purchases pu
JOIN auth.users u ON u.id = pu.user_id
LEFT JOIN public.jc_profiles pr ON pr.user_id = pu.user_id
WHERE pu.status = 'paid' AND pu.product = 'java-course'
ORDER BY pu.paid_at DESC;
REVOKE ALL ON public.jc_community FROM anon, authenticated;
