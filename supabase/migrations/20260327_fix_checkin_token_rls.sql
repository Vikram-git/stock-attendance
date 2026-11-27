-- Employees must validate the live bakery QR during check-in.
-- Previously only managers could SELECT checkin_tokens, so verify always failed.
CREATE POLICY checkin_tokens_select_active_authenticated
ON public.checkin_tokens
FOR SELECT
TO authenticated
USING (is_active = true AND expires_at > now());

-- Allow bumping used_count after a successful employee check-in without
-- letting staff deactivate or rewrite token fields arbitrarily.
CREATE OR REPLACE FUNCTION public.bump_checkin_token_use(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.checkin_tokens
  SET used_count = coalesce(used_count, 0) + 1
  WHERE id = p_id
    AND is_active = true
    AND expires_at > now();
END;
$$;

REVOKE ALL ON FUNCTION public.bump_checkin_token_use(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bump_checkin_token_use(uuid) TO authenticated;
