-- Run after database/schema.sql and before booking_rpc_migration.sql.
BEGIN;
CREATE TABLE IF NOT EXISTS public.booking_drafts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    conversation_id text NOT NULL,
    visitor_name text,
    visit_date date,
    visitors integer CHECK (visitors BETWEEN 1 AND 10),
    status text NOT NULL DEFAULT 'awaiting_confirmation'
        CHECK (status IN ('awaiting_confirmation','completed','cancelled')),
    revision integer NOT NULL DEFAULT 1,
    presented_revision integer,
    presented_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
    UNIQUE (user_id, conversation_id)
);
ALTER TABLE public.bookings
    ADD COLUMN IF NOT EXISTS visitor_name text,
    ADD COLUMN IF NOT EXISTS visitors integer CHECK (visitors BETWEEN 1 AND 10),
    ADD COLUMN IF NOT EXISTS booking_reference text UNIQUE,
    ADD COLUMN IF NOT EXISTS idempotency_key text,
    ADD COLUMN IF NOT EXISTS draft_id uuid UNIQUE REFERENCES public.booking_drafts(id),
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
UPDATE public.bookings SET visitors = ticket_count WHERE visitors IS NULL;
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check
    CHECK (status IN ('demo_pending','demo_cancelled','confirmed','cancelled'));
CREATE UNIQUE INDEX IF NOT EXISTS bookings_idempotency_idx ON public.bookings(user_id,idempotency_key);
ALTER TABLE public.booking_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.booking_drafts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.booking_drafts TO service_role;
REVOKE INSERT ON public.bookings FROM anon, authenticated;
COMMIT;
