-- Add the missing hire_date column to the users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS hire_date DATE;

-- Add a comment to document the column
COMMENT ON COLUMN users.hire_date IS 'Date when the user was hired';