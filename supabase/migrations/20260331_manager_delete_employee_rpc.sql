-- Allow managers to permanently delete employee accounts without SERVICE_ROLE_KEY.
CREATE OR REPLACE FUNCTION public.manager_delete_employee(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role text;
BEGIN
  IF NOT public.is_manager() THEN
    RAISE EXCEPTION 'Manager access required';
  END IF;

  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Employee id is required';
  END IF;

  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot delete your own account';
  END IF;

  SELECT role INTO v_role
  FROM public.profiles
  WHERE id = p_user_id;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Employee not found';
  END IF;

  IF v_role <> 'employee' THEN
    RAISE EXCEPTION 'Only employee accounts can be deleted';
  END IF;

  -- Clear non-cascading references that could block delete
  UPDATE public.leave_requests
  SET approved_by = NULL
  WHERE approved_by = p_user_id;

  UPDATE public.inventory
  SET created_by = NULL
  WHERE created_by = p_user_id;

  UPDATE public.checkin_tokens
  SET created_by = NULL
  WHERE created_by = p_user_id;

  UPDATE public.attendance_audit_logs
  SET changed_by = NULL
  WHERE changed_by = p_user_id;

  DELETE FROM public.profiles WHERE id = p_user_id;

  DELETE FROM auth.identities WHERE user_id = p_user_id;
  DELETE FROM auth.sessions WHERE user_id = p_user_id;
  DELETE FROM auth.refresh_tokens WHERE user_id = p_user_id::text;
  DELETE FROM auth.users WHERE id = p_user_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.manager_delete_employee(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manager_delete_employee(uuid) TO authenticated;
