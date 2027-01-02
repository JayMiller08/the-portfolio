-- Option A UGC retainer rate alignment (2 Jan 2027).
--
-- Keeps Q1 entry packs unchanged ($250 Single Ad Test = R4,500; $600 3-Video Hook Pack
-- = R10,800 full / R5,400 50% deposit) while updating the two monthly retainers to:
--   - ugc-growth-retainer: R19,800/mo (~$1,100/mo, 4 videos + 8 hooks + 90-day paid usage)
--   - ugc-scale-retainer:  R32,400/mo (~$1,800/mo, 6 videos + 12 hooks + 90-day paid usage + raw 4K)
--
-- Idempotent upsert on unique products.slug; preserves all RLS and delivery_kind invariants.

INSERT INTO public.products (
  slug, title, description, price_cents, currency,
  storage_path, access_url, delivery_kind, active
) VALUES
  (
    'ugc-growth-retainer',
    'UGC Growth Retainer (Monthly, 90d Ad Rights)',
    'Monthly creative pipeline: 4 vertical UGC ads + 8 hook variations/month with 90-day paid-ad usage rights and priority 72-hour turnaround.',
    1980000, 'ZAR', NULL, NULL, 'service', true
  ),
  (
    'ugc-scale-retainer',
    'UGC Scale Retainer (Monthly, All-In Rights)',
    '6 vertical UGC ads + 12 hook variations/month with 90-day paid-ad usage rights and raw 4K footage included.',
    3240000, 'ZAR', NULL, NULL, 'service', true
  )
ON CONFLICT (slug) DO UPDATE
SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  price_cents = EXCLUDED.price_cents,
  currency = EXCLUDED.currency,
  delivery_kind = EXCLUDED.delivery_kind,
  active = EXCLUDED.active;
