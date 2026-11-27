-- Allow managers to create/reset employee auth accounts without SUPABASE_SERVICE_ROLE_KEY.
CREATE OR REPLACE FUNCTION public.manager_create_employee(
  p_full_name text,
  p_email text,
  p_password text,
  p_employee_id text DEFAULT NULL,
  p_account_status text DEFAULT 'active'
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
  v_status text := coalesce(nullif(trim(p_account_status), ''), 'active');
  v_profile public.profiles;
BEGIN
  IF NOT public.is_manager() THEN
    RAISE EXCEPTION 'Manager access required';
  END IF;

  IF p_full_name IS NULL OR length(trim(p_full_name)) < 1 THEN
    RAISE EXCEPTION 'full_name is required';
  END IF;

  IF v_email IS NULL OR v_email !~* '^[^@]+@[^@]+\.[^@]+$' THEN
    RAISE EXCEPTION 'A valid email is required';
  END IF;

  IF p_password IS NULL OR length(p_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;

  IF v_status NOT IN ('active', 'inactive') THEN
    RAISE EXCEPTION 'Invalid account status';
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
    RAISE EXCEPTION 'An account with this email already exists';
  END IF;

  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_id,
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_password, gen_salt('bf')),
    now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object(
      'full_name', trim(p_full_name),
      'role', 'employee',
      'employee_id', p_employee_id,
      'account_status', v_status
    ),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_id,
    jsonb_build_object(
      'sub', v_id::text,
      'email', v_email,
      'email_verified', true
    ),
    'email',
    v_id::text,
    now(),
    now(),
    now()
  );

  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    role,
    employee_id,
    account_status
  ) VALUES (
    v_id,
    trim(p_full_name),
    v_email,
    'employee',
    nullif(trim(coalesce(p_employee_id, '')), ''),
    v_status
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = excluded.full_name,
    email = excluded.email,
    role = 'employee',
    employee_id = excluded.employee_id,
    account_status = excluded.account_status
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

CREATE OR REPLACE FUNCTION public.manager_reset_employee_password(
  p_user_id uuid,
  p_password text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
BEGIN
  IF NOT public.is_manager() THEN
    RAISE EXCEPTION 'Manager access required';
  END IF;

  IF p_password IS NULL OR length(p_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_user_id AND role = 'employee'
  ) THEN
    RAISE EXCEPTION 'Employee not found';
  END IF;

  UPDATE auth.users
  SET
    encrypted_password = crypt(p_password, gen_salt('bf')),
    updated_at = now()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Auth user not found';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.manager_create_employee(text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manager_reset_employee_password(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manager_create_employee(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manager_reset_employee_password(uuid, text) TO authenticated;
