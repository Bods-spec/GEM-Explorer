-- GEM Explorer / Egyxos: demo booking RPC migration.
-- Run AFTER schema.sql and the booking_drafts / bookings migration.
-- Reconstructed from aya-ai/backend/server.js and tests/helpers/fake-supabase.js.
-- No existing booking, account, artifact or favorite is deleted.
BEGIN;

CREATE TABLE IF NOT EXISTS public.booking_cancellation_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    conversation_id text NOT NULL,
    booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    booking_reference text NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','used','dismissed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL DEFAULT (now() + interval '5 minutes'),
    UNIQUE (user_id, conversation_id)
);

CREATE TABLE IF NOT EXISTS public.booking_modification_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    conversation_id text NOT NULL,
    booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    booking_reference text NOT NULL,
    proposed_visit_date date NOT NULL,
    proposed_visitors integer NOT NULL CHECK (proposed_visitors BETWEEN 1 AND 10),
    proposed_visitor_name text,
    base_visit_date date NOT NULL,
    base_visitors integer NOT NULL CHECK (base_visitors BETWEEN 1 AND 10),
    base_visitor_name text,
    base_updated_at timestamptz NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','used','dismissed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL DEFAULT (now() + interval '5 minutes'),
    UNIQUE (user_id, conversation_id)
);

ALTER TABLE public.booking_cancellation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_modification_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.booking_cancellation_requests, public.booking_modification_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.booking_cancellation_requests, public.booking_modification_requests TO service_role;

-- Only the trusted backend can call the following functions. The backend
-- verifies the JWT and supplies the authenticated user ID, never a client-provided ID.
-- Row locks serialize confirmation/cancellation/modification; all writes are atomic.
CREATE OR REPLACE FUNCTION public.confirm_egyxos_booking(
    p_user_id uuid, p_conversation_id text, p_expected_revision integer
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    d public.booking_drafts%ROWTYPE;
    b public.bookings%ROWTYPE;
    today date := (now() AT TIME ZONE 'Africa/Cairo')::date;
    replayed boolean := false;
BEGIN
    IF p_user_id IS NULL OR p_conversation_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision < 1 THEN
        RAISE EXCEPTION 'INVALID_CONFIRMATION_REQUEST';
    END IF;
    SELECT * INTO d FROM public.booking_drafts
    WHERE user_id = p_user_id AND conversation_id = p_conversation_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'BOOKING_DRAFT_NOT_FOUND'; END IF;
    IF d.revision IS DISTINCT FROM p_expected_revision OR
       d.presented_revision IS DISTINCT FROM p_expected_revision OR d.presented_at IS NULL THEN
        RAISE EXCEPTION 'BOOKING_DRAFT_CHANGED';
    END IF;

    SELECT * INTO b FROM public.bookings WHERE draft_id = d.id AND user_id = p_user_id FOR UPDATE;
    IF FOUND THEN
        IF b.status <> 'confirmed' OR d.status <> 'completed' THEN
            RAISE EXCEPTION 'BOOKING_DRAFT_NOT_ACTIVE';
        END IF;
        replayed := true;
    ELSE
        IF d.status <> 'awaiting_confirmation' OR d.expires_at <= now() THEN
            RAISE EXCEPTION 'BOOKING_DRAFT_NOT_ACTIVE';
        END IF;
        IF d.visitor_name IS NULL OR char_length(btrim(d.visitor_name)) NOT BETWEEN 2 AND 100 THEN
            RAISE EXCEPTION 'VISITOR_NAME_REQUIRED';
        END IF;
        IF d.visitors IS NULL OR d.visitors NOT BETWEEN 1 AND 10 THEN
            RAISE EXCEPTION 'INVALID_VISITOR_COUNT';
        END IF;
        IF d.visit_date IS NULL OR d.visit_date NOT BETWEEN today AND today + 365 THEN
            RAISE EXCEPTION 'INVALID_VISIT_DATE';
        END IF;
        INSERT INTO public.bookings (
            user_id, draft_id, visitor_name, visit_date, visitors, ticket_count,
            status, idempotency_key, booking_reference, updated_at
        ) VALUES (
            p_user_id, d.id, btrim(d.visitor_name), d.visit_date, d.visitors, d.visitors,
            'confirmed', 'egyxos:' || d.id::text,
            'GEM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), clock_timestamp()
        ) RETURNING * INTO b;
        UPDATE public.booking_drafts SET status = 'completed', updated_at = clock_timestamp() WHERE id = d.id;
    END IF;
    RETURN jsonb_build_object('id', b.id, 'booking_reference', b.booking_reference,
        'visitor_name', b.visitor_name, 'visit_date', b.visit_date, 'ticket_count', b.visitors,
        'status', b.status, 'created_at', b.created_at, 'replayed', replayed);
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_egyxos_booking(
    p_user_id uuid, p_conversation_id text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    r public.booking_cancellation_requests%ROWTYPE;
    b public.bookings%ROWTYPE;
    today date := (now() AT TIME ZONE 'Africa/Cairo')::date;
    replayed boolean := false;
BEGIN
    SELECT * INTO r FROM public.booking_cancellation_requests
    WHERE user_id = p_user_id AND conversation_id = p_conversation_id FOR UPDATE;
    IF NOT FOUND OR r.status <> 'pending' THEN RAISE EXCEPTION 'CANCELLATION_NOT_REQUESTED'; END IF;
    IF r.expires_at <= now() THEN RAISE EXCEPTION 'CANCELLATION_EXPIRED'; END IF;
    SELECT * INTO b FROM public.bookings
    WHERE id = r.booking_id AND user_id = p_user_id AND booking_reference = r.booking_reference FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'BOOKING_NOT_FOUND'; END IF;
    IF b.status = 'cancelled' THEN
        replayed := true;
    ELSIF b.status = 'confirmed' AND b.visit_date >= today THEN
        UPDATE public.bookings SET status = 'cancelled', updated_at = clock_timestamp()
        WHERE id = b.id AND user_id = p_user_id RETURNING * INTO b;
    ELSE
        RAISE EXCEPTION 'BOOKING_NOT_CANCELLABLE';
    END IF;
    UPDATE public.booking_cancellation_requests SET status = 'used' WHERE id = r.id;
    RETURN jsonb_build_object('id', b.id, 'booking_reference', b.booking_reference,
        'visitor_name', b.visitor_name, 'visit_date', b.visit_date, 'ticket_count', b.visitors,
        'status', b.status, 'created_at', b.created_at, 'replayed', replayed);
END;
$$;

CREATE OR REPLACE FUNCTION public.modify_egyxos_booking(
    p_user_id uuid, p_conversation_id text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    r public.booking_modification_requests%ROWTYPE;
    b public.bookings%ROWTYPE;
    today date := (now() AT TIME ZONE 'Africa/Cairo')::date;
    new_name text;
BEGIN
    SELECT * INTO r FROM public.booking_modification_requests
    WHERE user_id = p_user_id AND conversation_id = p_conversation_id FOR UPDATE;
    IF NOT FOUND OR r.status <> 'pending' THEN RAISE EXCEPTION 'MODIFICATION_NOT_REQUESTED'; END IF;
    IF r.expires_at <= now() THEN RAISE EXCEPTION 'MODIFICATION_EXPIRED'; END IF;
    SELECT * INTO b FROM public.bookings
    WHERE id = r.booking_id AND user_id = p_user_id AND booking_reference = r.booking_reference FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'BOOKING_NOT_FOUND'; END IF;
    IF b.status <> 'confirmed' OR b.visit_date < today THEN RAISE EXCEPTION 'BOOKING_NOT_MODIFIABLE'; END IF;
    IF b.updated_at IS DISTINCT FROM r.base_updated_at OR b.visit_date IS DISTINCT FROM r.base_visit_date
       OR b.visitors IS DISTINCT FROM r.base_visitors OR b.visitor_name IS DISTINCT FROM r.base_visitor_name THEN
        RAISE EXCEPTION 'BOOKING_CHANGED';
    END IF;
    IF r.proposed_visitors IS NULL OR r.proposed_visitors NOT BETWEEN 1 AND 10 THEN
        RAISE EXCEPTION 'INVALID_VISITOR_COUNT';
    END IF;
    IF r.proposed_visit_date IS NULL OR r.proposed_visit_date NOT BETWEEN today AND today + 365 THEN
        RAISE EXCEPTION 'INVALID_VISIT_DATE';
    END IF;
    new_name := nullif(btrim(r.proposed_visitor_name), '');
    IF new_name IS NOT NULL AND char_length(new_name) NOT BETWEEN 2 AND 100 THEN
        RAISE EXCEPTION 'INVALID_VISITOR_NAME';
    END IF;
    UPDATE public.bookings SET visit_date = r.proposed_visit_date,
        visitors = r.proposed_visitors, ticket_count = r.proposed_visitors,
        visitor_name = new_name, updated_at = clock_timestamp()
    WHERE id = b.id AND user_id = p_user_id RETURNING * INTO b;
    UPDATE public.booking_modification_requests SET status = 'used' WHERE id = r.id;
    RETURN jsonb_build_object('id', b.id, 'booking_reference', b.booking_reference,
        'visitor_name', b.visitor_name, 'visit_date', b.visit_date, 'ticket_count', b.visitors,
        'status', b.status, 'created_at', b.created_at);
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_egyxos_booking(uuid,text,integer),
    public.cancel_egyxos_booking(uuid,text), public.modify_egyxos_booking(uuid,text)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_egyxos_booking(uuid,text,integer),
    public.cancel_egyxos_booking(uuid,text), public.modify_egyxos_booking(uuid,text)
    TO service_role;

COMMIT;

-- Verify that all three RPC functions exist and are server-only.
SELECT p.proname AS rpc_function,
    has_function_privilege('service_role', p.oid, 'EXECUTE') AS backend_allowed,
    has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_allowed,
    has_function_privilege('authenticated', p.oid, 'EXECUTE') AS browser_allowed
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN
    ('confirm_egyxos_booking','cancel_egyxos_booking','modify_egyxos_booking')
ORDER BY p.proname;
