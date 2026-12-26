-- ============================================================================
-- TechnoOne website — Supabase schema
-- ============================================================================
-- Project (live): technowings Project  ref: ogvuqegewxzgrzfquloq  (ap-northeast-1)
-- Run this in Supabase Dashboard → SQL Editor on a FRESH project to recreate
-- the backend. On the live project these tables already exist:
--   public.technoone_enquiries
--   public.technoone_newsletter
--
-- Security model:
--   * anon (publishable key) can INSERT enquiries/newsletter signups.
--   * anon CANNOT select — enquiries are private business data.
--   * authenticated users (your team, via Supabase Auth) can read/update.
--   * service_role (server-side only) bypasses RLS as usual.
-- Because of this, the website JS sends `Prefer: return=minimal` — asking
-- PostgREST to RETURN the inserted row would require a SELECT policy and
-- would fail. Do NOT add an anon SELECT policy to "fix" that.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.technoone_enquiries (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type             text NOT NULL CHECK (type IN ('general','quote','demo','service','support')),
  full_name        text NOT NULL,
  company          text,
  email            text NOT NULL,
  phone            text,
  country          text DEFAULT 'India',
  city             text,
  subject          text,
  service_interest text,
  product_interest text,
  quantity         text,
  budget_range     text,
  timeline         text,
  preferred_date   date,
  preferred_time   text,
  demo_mode        text,
  message          text,
  source_page      text,
  status           text NOT NULL DEFAULT 'new'
                     CHECK (status IN ('new','contacted','in_progress','closed','spam')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.technoone_enquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS technoone_enquiries_anon_insert ON public.technoone_enquiries;
CREATE POLICY technoone_enquiries_anon_insert
  ON public.technoone_enquiries FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS technoone_enquiries_authenticated_select ON public.technoone_enquiries;
CREATE POLICY technoone_enquiries_authenticated_select
  ON public.technoone_enquiries FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS technoone_enquiries_authenticated_update ON public.technoone_enquiries;
CREATE POLICY technoone_enquiries_authenticated_update
  ON public.technoone_enquiries FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS technoone_enquiries_type_idx    ON public.technoone_enquiries (type);
CREATE INDEX IF NOT EXISTS technoone_enquiries_created_idx ON public.technoone_enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS technoone_enquiries_status_idx  ON public.technoone_enquiries (status);

-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.technoone_newsletter (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text NOT NULL UNIQUE,
  full_name   text,
  source_page text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.technoone_newsletter ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS technoone_newsletter_anon_insert ON public.technoone_newsletter;
CREATE POLICY technoone_newsletter_anon_insert
  ON public.technoone_newsletter FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS technoone_newsletter_authenticated_select ON public.technoone_newsletter;
CREATE POLICY technoone_newsletter_authenticated_select
  ON public.technoone_newsletter FOR SELECT TO authenticated USING (true);

-- Reload the PostgREST schema cache so the new tables are visible via the API.
NOTIFY pgrst, 'reload schema';

-- Handy admin queries (run in SQL Editor when logged in as team):
--   SELECT * FROM public.technoone_enquiries ORDER BY created_at DESC;
--   SELECT type, count(*) FROM public.technoone_enquiries GROUP BY type;
--   UPDATE public.technoone_enquiries SET status='contacted' WHERE id = '...';
