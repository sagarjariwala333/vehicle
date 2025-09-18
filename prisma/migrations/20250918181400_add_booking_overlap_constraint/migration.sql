-- Enable btree_gist extension for EXCLUDE constraint
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Add EXCLUDE constraint to prevent overlapping bookings for the same vehicle
ALTER TABLE "bookings" 
ADD CONSTRAINT "bookings_no_overlap_excl" 
EXCLUDE USING gist (
  vehicle_id WITH =,
  daterange(start_date, end_date, '[]') WITH &&
) 
WHERE (status IN ('PENDING', 'CONFIRMED'));