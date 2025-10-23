-- Update database schema for realistic railway features
-- Run this in your Supabase SQL Editor

-- Add bogie_type and intermediate_stops columns to train_routes table
ALTER TABLE public.train_routes 
ADD COLUMN IF NOT EXISTS bogie_type TEXT,
ADD COLUMN IF NOT EXISTS intermediate_stops TEXT[];

-- Update existing routes with default values
UPDATE public.train_routes 
SET bogie_type = 'General', 
    intermediate_stops = ARRAY[]::TEXT[]
WHERE bogie_type IS NULL;

-- Add more realistic stations for Kerala
INSERT INTO public.stations (name, code, district) VALUES
-- Additional Thiruvananthapuram stations
('Neyyattinkara', 'NYY', 'Thiruvananthapuram'),
('Balaramapuram', 'BRAM', 'Thiruvananthapuram'),
('Kazhakkuttam', 'KZK', 'Thiruvananthapuram'),

-- Additional Kollam stations  
('Kollam Port', 'KLP', 'Kollam'),
('Sasthamkotta', 'STKT', 'Kollam'),

-- Additional Ernakulam stations
('Kochi Airport', 'COK', 'Ernakulam'),
('Fort Kochi', 'FKT', 'Ernakulam'),
('Mattancherry', 'MTC', 'Ernakulam'),

-- Additional Thrissur stations
('Poonkunnam', 'PKM', 'Thrissur'),
('Kodungallur', 'KOD', 'Thrissur'),

-- Additional Kozhikode stations
('Kozhikode Beach', 'KZB', 'Kozhikode'),
('Feroke Bridge', 'FKB', 'Kozhikode'),

-- Additional Kannur stations
('Kannur Beach', 'KNB', 'Kannur'),
('Payyannur Beach', 'PYB', 'Kannur'),

-- Additional Kasaragod stations
('Bekal Fort', 'BKF', 'Kasaragod'),
('Manjeshwar', 'MJS', 'Kasaragod');

-- Create a function to get intermediate stops between two stations
CREATE OR REPLACE FUNCTION get_intermediate_stops(from_station_id UUID, to_station_id UUID)
RETURNS TABLE(station_id UUID, station_name TEXT, station_code TEXT, district TEXT)
LANGUAGE sql
AS $$
  SELECT s.id, s.name, s.code, s.district
  FROM public.stations s
  WHERE s.id != from_station_id 
    AND s.id != to_station_id
  ORDER BY s.name;
$$;
