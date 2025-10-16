-- Step 1: Add a unique constraint for email within each tenant
-- This prevents duplicate emails within the same organization
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_tenant 
ON users(email, tenant_id) 
WHERE email IS NOT NULL;

-- Step 2: Add a comment to document the email field's purpose
COMMENT ON COLUMN users.email IS 'User email address for admin panel login and communications. Should match Supabase Auth email when auth_user_id is present.';

-- Step 3: Create a function to sync email from Supabase Auth
CREATE OR REPLACE FUNCTION sync_user_email_from_auth()
RETURNS TRIGGER AS $$
BEGIN
  -- If auth_user_id exists and email is not set, fetch it from auth.users
  IF NEW.auth_user_id IS NOT NULL AND NEW.email IS NULL THEN
    SELECT email INTO NEW.email
    FROM auth.users
    WHERE id = NEW.auth_user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Create trigger to automatically sync email when user is created or updated
DROP TRIGGER IF EXISTS sync_user_email_trigger ON users;
CREATE TRIGGER sync_user_email_trigger
  BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION sync_user_email_from_auth();