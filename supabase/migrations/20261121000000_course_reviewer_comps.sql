-- Java From Zero: reviewer comps.
--
-- A comp (free full access, 20261119000000) can also be marked as a reviewer.
-- Reviewers can read every project's solution walkthrough without a passing
-- submission, so the course owner can check the solutions. Everyone else,
-- comps included, still unlocks a solution by passing that project.
--
-- Set the flag with scripts/comp-access.mjs (grant ... --reviewer), so
-- personal details never end up in this repo.

ALTER TABLE public.jc_comps ADD COLUMN can_review boolean NOT NULL DEFAULT false;

-- Is the signed-in user a reviewer? No parameter, so it can only ever answer
-- for the caller (auth.uid()), never reveal someone else's status.
CREATE OR REPLACE FUNCTION public.is_course_reviewer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.jc_comps c
    JOIN auth.users u ON u.id = auth.uid()
    WHERE c.can_review
      AND ((c.email IS NOT NULL AND c.email = lower(u.email))
        OR (c.github_username IS NOT NULL AND EXISTS (
              SELECT 1 FROM auth.identities i
              WHERE i.user_id = auth.uid()
                AND i.provider = 'github'
                AND lower(i.identity_data ->> 'user_name') = c.github_username)))
  );
$$;
REVOKE ALL ON FUNCTION public.is_course_reviewer() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_course_reviewer() TO authenticated, service_role;

DROP POLICY "Solutions: access and a passing submission" ON public.jc_project_solutions;

CREATE POLICY "Solutions: access, and a passing submission or a reviewer comp" ON public.jc_project_solutions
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
    AND (
      EXISTS (
        SELECT 1 FROM public.jc_submissions s
        WHERE s.user_id = auth.uid() AND s.project_id = jc_project_solutions.project_id AND s.status = 'passing'
      )
      OR public.is_course_reviewer()
    )
  );
