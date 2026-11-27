-- Dual bakery gate: check-in + check-out QR tokens, and checkout timestamps.
ALTER TABLE public.checkin_tokens
  ADD COLUMN IF NOT EXISTS purpose text NOT NULL DEFAULT 'checkin';

ALTER TABLE public.checkin_tokens
  DROP CONSTRAINT IF EXISTS checkin_tokens_purpose_check;

ALTER TABLE public.checkin_tokens
  ADD CONSTRAINT checkin_tokens_purpose_check
  CHECK (purpose IN ('checkin', 'checkout'));

CREATE INDEX IF NOT EXISTS checkin_tokens_active_purpose_idx
  ON public.checkin_tokens (purpose, is_active, expires_at desc);

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS check_out_time timestamptz,
  ADD COLUMN IF NOT EXISTS checkout_method text,
  ADD COLUMN IF NOT EXISTS checkout_latitude double precision,
  ADD COLUMN IF NOT EXISTS checkout_longitude double precision,
  ADD COLUMN IF NOT EXISTS checkout_accuracy_m double precision,
  ADD COLUMN IF NOT EXISTS checkout_token_id uuid REFERENCES public.checkin_tokens(id);

CREATE OR REPLACE FUNCTION public.employee_record_checkout(
  p_token_id uuid DEFAULT NULL,
  p_method text DEFAULT 'qr',
  p_latitude double precision DEFAULT NULL,
  p_longitude double precision DEFAULT NULL,
  p_accuracy double precision DEFAULT NULL,
  p_client_ip text DEFAULT NULL,
  p_attendance_date date DEFAULT NULL
)
RETURNS public.attendance
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := coalesce(p_attendance_date, (timezone('utc', now()))::date);
  v_row public.attendance;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_row
  FROM public.attendance
  WHERE employee_id = v_uid
    AND attendance_date = v_today
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Check in first before checking out';
  END IF;

  IF v_row.status <> 'present' THEN
    RAISE EXCEPTION 'Checkout is only allowed after a present check-in';
  END IF;

  IF v_row.check_out_time IS NOT NULL THEN
    RETURN v_row;
  END IF;

  UPDATE public.attendance
  SET
    check_out_time = now(),
    checkout_method = coalesce(p_method, 'qr'),
    checkout_latitude = p_latitude,
    checkout_longitude = p_longitude,
    checkout_accuracy_m = p_accuracy,
    checkout_token_id = p_token_id,
    client_ip = coalesce(p_client_ip, client_ip),
    updated_at = now()
  WHERE id = v_row.id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.employee_record_checkout(uuid, text, double precision, double precision, double precision, text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.employee_record_checkout(uuid, text, double precision, double precision, double precision, text, date) TO authenticated;
