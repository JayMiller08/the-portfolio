-- Java From Zero: course platform schema (JAVA_COURSE_SPEC.md §4).
--
-- Every table is prefixed jc_ and has RLS enabled. The paywall is enforced
-- here, not in the browser: gated content is only readable when the lesson,
-- project or module is a preview, or when has_course_access(auth.uid()) is true.
-- Purchases, submissions and the verify log are written only by Edge Functions
-- using the service role.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.jc_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Catalogue (public outline: titles, minutes and one-liners only)
-- ---------------------------------------------------------------------------
CREATE TABLE public.jc_modules (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$'),
  number int NOT NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  level int NOT NULL,
  summary text,
  is_bonus boolean NOT NULL DEFAULT false,
  is_preview boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT false,
  release_note text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.jc_lessons (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$'),
  module_id text NOT NULL REFERENCES public.jc_modules (id),
  number int NOT NULL,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  minutes int NOT NULL CHECK (minutes > 0),
  is_preview boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT false,
  objectives text[] NOT NULL DEFAULT '{}',
  locked_teaser text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (module_id, slug)
);
CREATE INDEX jc_lessons_module_idx ON public.jc_lessons (module_id);

CREATE TABLE public.jc_projects (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$'),
  module_id text NOT NULL REFERENCES public.jc_modules (id),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  one_liner text,
  minutes int NOT NULL CHECK (minutes > 0),
  template_repo text NOT NULL CHECK (template_repo ~ '^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$'),
  is_preview boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT false,
  editable_test_paths text[] NOT NULL DEFAULT '{}',
  -- Not in the spec's column list: the project page shows "concepts practised"
  -- (§6.9), which comes from project.yml concepts_allowed.
  concepts text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jc_projects_module_idx ON public.jc_projects (module_id);

CREATE TABLE public.jc_glossary (
  term text PRIMARY KEY,
  definition_md text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Gated content
-- ---------------------------------------------------------------------------
CREATE TABLE public.jc_lesson_content (
  lesson_id text PRIMARY KEY REFERENCES public.jc_lessons (id) ON DELETE CASCADE,
  body_md text NOT NULL,
  content_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.jc_project_content (
  project_id text PRIMARY KEY REFERENCES public.jc_projects (id) ON DELETE CASCADE,
  brief_md text NOT NULL,
  hints_md text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.jc_project_solutions (
  project_id text PRIMARY KEY REFERENCES public.jc_projects (id) ON DELETE CASCADE,
  solution_md text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.jc_module_resources (
  module_id text PRIMARY KEY REFERENCES public.jc_modules (id) ON DELETE CASCADE,
  cheatsheet_md text,
  practice_md text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- People, purchases and progress
-- ---------------------------------------------------------------------------
CREATE TABLE public.jc_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text,
  -- Written only by the server (the sign-up trigger and verify-project),
  -- because verify-project trusts it to match a repo's owner.
  github_username text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.jc_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- No cascade: payment records must survive an account deletion request
  -- until they have been handled by hand (see docs/ops.md).
  user_id uuid NOT NULL REFERENCES auth.users (id),
  product text NOT NULL DEFAULT 'java-course',
  amount_cents int NOT NULL CHECK (amount_cents >= 0),
  currency text NOT NULL,
  paystack_reference text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  raw jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jc_purchases_user_idx ON public.jc_purchases (user_id);

CREATE TABLE public.jc_lesson_progress (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES public.jc_lessons (id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE public.jc_block_attempts (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES public.jc_lessons (id) ON DELETE CASCADE,
  block_id text NOT NULL CHECK (length(block_id) BETWEEN 1 AND 100),
  attempts int NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_correct boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id, block_id)
);

CREATE TABLE public.jc_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  project_id text NOT NULL REFERENCES public.jc_projects (id),
  repo_full_name text NOT NULL,
  status text NOT NULL CHECK (status IN ('passing', 'failing', 'error')),
  checked_at timestamptz NOT NULL DEFAULT now(),
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, project_id)
);

CREATE TABLE public.jc_verify_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  project_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jc_verify_log_user_time_idx ON public.jc_verify_log (user_id, created_at DESC);

-- updated_at triggers
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'jc_modules', 'jc_lessons', 'jc_projects', 'jc_glossary', 'jc_lesson_content',
    'jc_project_content', 'jc_project_solutions', 'jc_module_resources', 'jc_profiles',
    'jc_purchases', 'jc_lesson_progress', 'jc_block_attempts', 'jc_submissions'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.jc_touch_updated_at()',
      t || '_touch_updated_at', t
    );
  END LOOP;
END;
$$;

-- ---------------------------------------------------------------------------
-- Access check
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_course_access(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT uid IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.jc_purchases p
    WHERE p.user_id = uid AND p.status = 'paid' AND p.product = 'java-course'
  );
$$;
REVOKE ALL ON FUNCTION public.has_course_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_course_access(uuid) TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
ALTER TABLE public.jc_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_glossary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_lesson_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_project_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_project_solutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_module_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_block_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jc_verify_log ENABLE ROW LEVEL SECURITY;

-- Outline. Modules are also readable while unpublished if they carry a
-- release_note, so the sales page can list them as "Coming soon" (§7.1).
-- Drafts and fixtures have no release_note and stay hidden.
CREATE POLICY "Outline: modules" ON public.jc_modules
  FOR SELECT TO anon, authenticated
  USING (published OR release_note IS NOT NULL);

CREATE POLICY "Outline: lessons" ON public.jc_lessons
  FOR SELECT TO anon, authenticated
  USING (
    published AND EXISTS (
      SELECT 1 FROM public.jc_modules m WHERE m.id = module_id AND m.published
    )
  );

CREATE POLICY "Outline: projects" ON public.jc_projects
  FOR SELECT TO anon, authenticated
  USING (
    published AND EXISTS (
      SELECT 1 FROM public.jc_modules m WHERE m.id = module_id AND m.published
    )
  );

CREATE POLICY "Glossary is public" ON public.jc_glossary
  FOR SELECT TO anon, authenticated
  USING (true);

-- Gated content
CREATE POLICY "Lesson content: preview or paid" ON public.jc_lesson_content
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.jc_lessons l
      JOIN public.jc_modules m ON m.id = l.module_id
      WHERE l.id = lesson_id
        AND l.published AND m.published
        AND (l.is_preview OR public.has_course_access(auth.uid()))
    )
  );

CREATE POLICY "Project content: preview or paid" ON public.jc_project_content
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.jc_projects p
      JOIN public.jc_modules m ON m.id = p.module_id
      WHERE p.id = project_id
        AND p.published AND m.published
        AND (p.is_preview OR public.has_course_access(auth.uid()))
    )
  );

CREATE POLICY "Module resources: preview or paid" ON public.jc_module_resources
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.jc_modules m
      WHERE m.id = module_id
        AND m.published
        AND (m.is_preview OR public.has_course_access(auth.uid()))
    )
  );

CREATE POLICY "Solutions: access and a passing submission" ON public.jc_project_solutions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.jc_projects p
      JOIN public.jc_modules m ON m.id = p.module_id
      WHERE p.id = project_id
        AND p.published AND m.published
        AND (p.is_preview OR public.has_course_access(auth.uid()))
    )
    AND EXISTS (
      SELECT 1 FROM public.jc_submissions s
      WHERE s.user_id = auth.uid() AND s.project_id = jc_project_solutions.project_id AND s.status = 'passing'
    )
  );

-- Own rows only
CREATE POLICY "Profiles: read own" ON public.jc_profiles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Profiles: update own" ON public.jc_profiles
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Purchases: read own" ON public.jc_purchases
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Progress: read own" ON public.jc_lesson_progress
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Progress: insert own" ON public.jc_lesson_progress
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Progress: update own" ON public.jc_lesson_progress
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Attempts: read own" ON public.jc_block_attempts
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Attempts: insert own" ON public.jc_block_attempts
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Attempts: update own" ON public.jc_block_attempts
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Submissions: read own" ON public.jc_submissions
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Verify log: read own" ON public.jc_verify_log
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Belt and braces on top of RLS: the browser roles cannot write anything they
-- have no policy for, and may change only display_name on their own profile.
REVOKE INSERT, UPDATE, DELETE ON
  public.jc_modules, public.jc_lessons, public.jc_projects, public.jc_glossary,
  public.jc_lesson_content, public.jc_project_content, public.jc_project_solutions,
  public.jc_module_resources, public.jc_purchases, public.jc_submissions, public.jc_verify_log
  FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.jc_profiles FROM anon, authenticated;
GRANT UPDATE (display_name) ON public.jc_profiles TO authenticated;
REVOKE ALL ON public.jc_lesson_progress, public.jc_block_attempts FROM anon;
REVOKE DELETE ON public.jc_lesson_progress, public.jc_block_attempts FROM authenticated;

-- ---------------------------------------------------------------------------
-- Profiles: created on sign-up
-- ---------------------------------------------------------------------------
-- A failing trigger on auth.users would block every sign-up on the site, so
-- this one never raises: on any error it lets the sign-up through, and
-- verify-project fills github_username from the auth identities later anyway.
CREATE OR REPLACE FUNCTION public.jc_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.jc_profiles (user_id, display_name, github_username)
  VALUES (
    NEW.id,
    coalesce(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name',
      NEW.raw_user_meta_data ->> 'user_name'
    ),
    CASE
      WHEN NEW.raw_app_meta_data ->> 'provider' = 'github'
        THEN coalesce(NEW.raw_user_meta_data ->> 'user_name', NEW.raw_user_meta_data ->> 'preferred_username')
    END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;

CREATE TRIGGER jc_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.jc_handle_new_user();

-- ---------------------------------------------------------------------------
-- Ops views (dashboard only)
-- ---------------------------------------------------------------------------
-- These run with the owner's rights and so see every row. They are revoked
-- from the browser roles below, which keeps revenue and learner counts out of
-- the public API.
CREATE VIEW public.jc_stats_overview AS
SELECT
  (SELECT count(*) FROM public.jc_purchases WHERE status = 'paid') AS paid_purchases,
  (SELECT coalesce(sum(amount_cents), 0) FROM public.jc_purchases WHERE status = 'paid') AS revenue_cents,
  (SELECT count(*) FROM public.jc_profiles) AS sign_ups,
  (SELECT count(DISTINCT a.user_id) FROM (
     SELECT user_id, updated_at FROM public.jc_block_attempts
     UNION ALL SELECT user_id, updated_at FROM public.jc_lesson_progress
   ) a WHERE a.updated_at > now() - interval '7 days') AS active_7d,
  (SELECT count(DISTINCT a.user_id) FROM (
     SELECT user_id, updated_at FROM public.jc_block_attempts
     UNION ALL SELECT user_id, updated_at FROM public.jc_lesson_progress
   ) a WHERE a.updated_at > now() - interval '30 days') AS active_30d;

CREATE VIEW public.jc_stats_modules AS
SELECT
  m.id AS module_id,
  m.title,
  (SELECT count(DISTINCT x.user_id) FROM (
     SELECT ba.user_id FROM public.jc_block_attempts ba JOIN public.jc_lessons l ON l.id = ba.lesson_id WHERE l.module_id = m.id
     UNION SELECT lp.user_id FROM public.jc_lesson_progress lp JOIN public.jc_lessons l ON l.id = lp.lesson_id WHERE l.module_id = m.id
   ) x) AS learners_started,
  (SELECT count(*) FROM public.jc_lesson_progress lp JOIN public.jc_lessons l ON l.id = lp.lesson_id WHERE l.module_id = m.id) AS lessons_completed,
  (SELECT count(DISTINCT s.user_id) FROM public.jc_submissions s JOIN public.jc_projects p ON p.id = s.project_id
     WHERE p.module_id = m.id AND s.status = 'passing') AS learners_passed_project
FROM public.jc_modules m
ORDER BY m.sort_order;

CREATE VIEW public.jc_stats_projects AS
SELECT
  p.id AS project_id,
  p.title,
  (SELECT count(*) FROM public.jc_verify_log v WHERE v.project_id = p.id) AS verify_attempts,
  (SELECT count(DISTINCT v.user_id) FROM public.jc_verify_log v WHERE v.project_id = p.id) AS learners_attempted,
  (SELECT count(*) FROM public.jc_submissions s WHERE s.project_id = p.id AND s.status = 'passing') AS learners_passing
FROM public.jc_projects p
ORDER BY p.id;

REVOKE ALL ON public.jc_stats_overview, public.jc_stats_modules, public.jc_stats_projects FROM anon, authenticated;
