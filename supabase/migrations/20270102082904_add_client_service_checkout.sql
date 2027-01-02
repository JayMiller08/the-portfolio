-- Client service checkout support (/pay) on top of the existing Paystack store.
--
-- Extends products + orders + store_offers() so UGC packages and WhatsApp AI
-- assistant deposits/retainers can be paid securely through Paystack (ZAR)
-- while keeping all existing digital download & web-app access products intact.
--
-- Security invariants preserved:
--   1. The browser never supplies a price or currency; products.price_cents via
--      store_offers() remains the single server-side source of truth.
--   2. orders keeps RLS enabled with zero public policies; all reads/writes go
--      exclusively through Edge Functions using the project secret key.

-- ---------------------------------------------------------------------------
-- Products: add delivery_kind ('download' | 'access' | 'service')
-- ---------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS delivery_kind text;

UPDATE public.products
SET delivery_kind = CASE
  WHEN access_url IS NOT NULL THEN 'access'
  WHEN storage_path IS NOT NULL THEN 'download'
  ELSE 'service'
END
WHERE delivery_kind IS NULL;

ALTER TABLE public.products
  ALTER COLUMN delivery_kind SET DEFAULT 'download',
  ALTER COLUMN delivery_kind SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'products_delivery_kind_valid'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_delivery_kind_valid
      CHECK (delivery_kind IN ('download', 'access', 'service'));
  END IF;
END $$;

-- Replace the two-way delivery check with an exact three-way check.
ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_one_delivery_method;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'products_one_delivery_method'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_one_delivery_method
      CHECK (
        (delivery_kind = 'download' AND storage_path IS NOT NULL AND access_url IS NULL)
        OR (delivery_kind = 'access' AND access_url IS NOT NULL AND storage_path IS NULL)
        OR (delivery_kind = 'service' AND storage_path IS NULL AND access_url IS NULL)
      );
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Orders: optional sanitized client booking metadata for service payments
-- ---------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS company_name text,
  ADD COLUMN IF NOT EXISTS project_notes text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_customer_name_length'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_customer_name_length
      CHECK (customer_name IS NULL OR char_length(customer_name) <= 120);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_company_name_length'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_company_name_length
      CHECK (company_name IS NULL OR char_length(company_name) <= 120);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_project_notes_length'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_project_notes_length
      CHECK (project_notes IS NULL OR char_length(project_notes) <= 500);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- store_offers(): return delivery_kind ('download' | 'access' | 'service')
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.store_offers()
RETURNS TABLE (
  product_id uuid,
  slug text,
  title text,
  currency text,
  delivery text,
  price_cents integer,
  price_tier text,
  regular_price_cents integer,
  launch_price_cents integer,
  launch_quantity integer,
  launch_remaining integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH launch_sold AS (
    SELECT o.product_id AS pid, count(*)::integer AS sold
    FROM orders o
    WHERE o.status = 'paid' AND o.price_tier = 'launch'
    GROUP BY o.product_id
  ),
  priced AS (
    SELECT
      p.id AS pid,
      p.slug AS p_slug,
      p.title AS p_title,
      p.currency AS p_currency,
      p.delivery_kind AS p_delivery_kind,
      p.price_cents AS p_price,
      p.launch_price_cents AS p_launch_price,
      p.launch_quantity AS p_launch_qty,
      p.launch_price_cents IS NOT NULL
        AND coalesce(ls.sold, 0) < p.launch_quantity AS in_launch,
      CASE
        WHEN p.launch_price_cents IS NULL THEN NULL
        ELSE greatest(p.launch_quantity - coalesce(ls.sold, 0), 0)
      END AS remaining
    FROM products p
    LEFT JOIN launch_sold ls ON ls.pid = p.id
    WHERE p.active
  )
  SELECT
    pr.pid,
    pr.p_slug,
    pr.p_title,
    pr.p_currency,
    pr.p_delivery_kind,
    CASE WHEN pr.in_launch THEN pr.p_launch_price ELSE pr.p_price END,
    CASE WHEN pr.in_launch THEN 'launch' ELSE 'regular' END,
    pr.p_price,
    pr.p_launch_price,
    pr.p_launch_qty,
    pr.remaining
  FROM priced pr;
$$;

REVOKE ALL ON FUNCTION public.store_offers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.store_offers() TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Seed active ZAR client service packages for /pay
-- ---------------------------------------------------------------------------
INSERT INTO public.products (
  slug, title, description, price_cents, currency,
  storage_path, access_url, delivery_kind, active
) VALUES
  (
    'ugc-single-test',
    'UGC Single Ad Test (Full Payment)',
    '1x 30–45s vertical AI/SaaS product ad with 2 hook variations, real screen capture, captions, and 72-hour delivery.',
    450000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'ugc-pack-3-deposit',
    'UGC 3-Video Hook Pack — 50% Deposit',
    'Booking deposit (50% of R10,800) for 3 vertical ad concepts and 6 hook variations delivered in 5 business days.',
    540000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'ugc-pack-3-full',
    'UGC 3-Video Hook Pack — Full Payment',
    'Full payment for 3 vertical AI/SaaS ad concepts, 6 hook variations, live UI/IDE demos, and 2 revision rounds.',
    1080000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'ugc-growth-retainer',
    'UGC Growth Retainer (Monthly)',
    'Monthly creative pipeline: 4 vertical UGC ads + 8 hook variations per month with priority 72-hour turnaround.',
    1440000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'ugc-scale-retainer',
    'UGC Scale Retainer (Monthly, All-In Rights)',
    '8 vertical UGC ads + 12 hook variations/month with 90-day paid-ad usage rights and raw 4K footage included.',
    2520000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'wa-ai-pilot-deposit',
    'WhatsApp AI Pilot — 50% Setup Deposit',
    'Founding Pilot booking deposit (50% of R9,000 setup) for an official Meta WhatsApp Cloud API lead & booking assistant.',
    450000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'wa-ai-pilot-full',
    'WhatsApp AI Pilot — Full Setup',
    'Complete Founding Pilot once-off setup (7-business-day deployment, Cal.com/Calendar booking, and POPIA STOP compliance).',
    900000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'wa-ai-standard-deposit',
    'WhatsApp AI Standard — 50% Setup Deposit',
    'Standard commercial booking deposit (50% of R15,000 setup) for multi-service WhatsApp AI qualification & booking.',
    750000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'wa-ai-retainer',
    'WhatsApp AI Care & Hosting Retainer (Monthly)',
    'Monthly hosting, Gemini AI usage management, monitoring, and prompt tuning for your live WhatsApp AI assistant.',
    200000, 'ZAR', NULL, NULL, 'service', true
  )
ON CONFLICT (slug) DO NOTHING;
