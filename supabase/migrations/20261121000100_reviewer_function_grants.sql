-- Java From Zero: is_course_reviewer() is for signed-in users only.
-- Supabase's default privileges grant new public functions to anon, and
-- REVOKE ... FROM PUBLIC doesn't remove that grant. Signed out, the function
-- could only ever answer false, but there's no reason to expose it.
REVOKE EXECUTE ON FUNCTION public.is_course_reviewer() FROM anon;
