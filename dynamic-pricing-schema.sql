-- Dynamic Pricing System for Railway Routes
-- This creates a flexible pricing system based on actual journey distance

-- Create route_segments table to store pricing between consecutive stations
CREATE TABLE IF NOT EXISTS public.route_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID REFERENCES public.train_routes(id) ON DELETE CASCADE NOT NULL,
  from_station_id UUID REFERENCES public.stations(id) NOT NULL,
  to_station_id UUID REFERENCES public.stations(id) NOT NULL,
  segment_order INTEGER NOT NULL, -- Order in the route (1, 2, 3, etc.)
  distance_km DECIMAL(8,2) DEFAULT 0, -- Distance in kilometers
  base_fare DECIMAL(10,2) NOT NULL, -- Base fare for this segment
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(route_id, segment_order)
);

-- Create segment_bogie_fares table for different bogie types per segment
CREATE TABLE IF NOT EXISTS public.segment_bogie_fares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segment_id UUID REFERENCES public.route_segments(id) ON DELETE CASCADE NOT NULL,
  bogie_type_id UUID REFERENCES public.bogie_types(id) NOT NULL,
  fare DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(segment_id, bogie_type_id)
);

-- Function to calculate journey price based on segments
CREATE OR REPLACE FUNCTION calculate_journey_price(
  p_route_id UUID,
  p_from_station_id UUID,
  p_to_station_id UUID,
  p_bogie_type_id UUID
) RETURNS DECIMAL(10,2) AS $$
DECLARE
  total_fare DECIMAL(10,2) := 0;
  segment_record RECORD;
BEGIN
  -- Get all segments between from and to stations
  FOR segment_record IN
    SELECT sb.fare
    FROM route_segments rs
    JOIN segment_bogie_fares sb ON sb.segment_id = rs.id
    WHERE rs.route_id = p_route_id
      AND sb.bogie_type_id = p_bogie_type_id
      AND rs.segment_order >= (
        SELECT segment_order 
        FROM route_segments 
        WHERE route_id = p_route_id 
          AND from_station_id = p_from_station_id
      )
      AND rs.segment_order < (
        SELECT segment_order 
        FROM route_segments 
        WHERE route_id = p_route_id 
          AND to_station_id = p_to_station_id
      )
    ORDER BY rs.segment_order
  LOOP
    total_fare := total_fare + segment_record.fare;
  END LOOP;
  
  RETURN total_fare;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS
ALTER TABLE public.route_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.segment_bogie_fares ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view route segments" ON public.route_segments FOR SELECT USING (true);
CREATE POLICY "Anyone can view segment bogie fares" ON public.segment_bogie_fares FOR SELECT USING (true);
CREATE POLICY "Admins can manage route segments" ON public.route_segments FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage segment bogie fares" ON public.segment_bogie_fares FOR ALL USING (public.has_role(auth.uid(), 'admin'));
