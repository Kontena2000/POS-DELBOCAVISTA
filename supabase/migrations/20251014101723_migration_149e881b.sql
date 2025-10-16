-- Add the missing columns to the users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS is_station BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS station_type TEXT,
ADD COLUMN IF NOT EXISTS kds_config JSONB;

-- Add comments to document the columns
COMMENT ON COLUMN users.is_station IS 'Whether this user record represents a station (like a KDS display) rather than a person';
COMMENT ON COLUMN users.station_type IS 'Type of station if is_station is true (e.g., kitchen, bar)';
COMMENT ON COLUMN users.kds_config IS 'Configuration for KDS (Kitchen Display System) if this is a station';