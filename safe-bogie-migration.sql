-- Safe migration script for bogie types and train bogies
-- This script handles existing tables and policies gracefully

-- Create bogie_types table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.bogie_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Insert bogie types only if they don't exist
INSERT INTO public.bogie_types (name, code, description) VALUES
('General', 'UR', 'Unreserved General Class'),
('Sleeper', 'SL', 'Sleeper Class'),
('3rd AC', '3A', '3-tier Air Conditioned'),
('2nd AC', '2A', '2-tier Air Conditioned'),
('1st AC', '1A', '1-tier Air Conditioned'),
('AC Chair Car', 'CC', 'Air Conditioned Chair Car'),
('Executive Chair Car', 'EC', 'Executive Chair Car')
ON CONFLICT (name) DO NOTHING;

-- Create train_bogies table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.train_bogies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_id UUID REFERENCES public.trains(id) ON DELETE CASCADE NOT NULL,
  bogie_type_id UUID REFERENCES public.bogie_types(id) ON DELETE CASCADE NOT NULL,
  bogie_count INTEGER NOT NULL DEFAULT 1,
  seats_per_bogie INTEGER NOT NULL DEFAULT 72,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(train_id, bogie_type_id)
);

-- Create route_bogies table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.route_bogies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID REFERENCES public.train_routes(id) ON DELETE CASCADE NOT NULL,
  bogie_type_id UUID REFERENCES public.bogie_types(id) ON DELETE CASCADE NOT NULL,
  fare DECIMAL(10, 2) NOT NULL,
  available_seats INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(route_id, bogie_type_id)
);

-- Enable RLS if not already enabled
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE c.relname = 'bogie_types' AND n.nspname = 'public'
        AND c.relrowsecurity = true
    ) THEN
        ALTER TABLE public.bogie_types ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE c.relname = 'train_bogies' AND n.nspname = 'public'
        AND c.relrowsecurity = true
    ) THEN
        ALTER TABLE public.train_bogies ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE c.relname = 'route_bogies' AND n.nspname = 'public'
        AND c.relrowsecurity = true
    ) THEN
        ALTER TABLE public.route_bogies ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- Create policies only if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'bogie_types' AND policyname = 'Anyone can view bogie types'
    ) THEN
        CREATE POLICY "Anyone can view bogie types" ON public.bogie_types FOR SELECT USING (true);
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'train_bogies' AND policyname = 'Anyone can view train bogies'
    ) THEN
        CREATE POLICY "Anyone can view train bogies" ON public.train_bogies FOR SELECT USING (true);
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'route_bogies' AND policyname = 'Anyone can view route bogies'
    ) THEN
        CREATE POLICY "Anyone can view route bogies" ON public.route_bogies FOR SELECT USING (true);
    END IF;
END $$;

-- Add admin policies for management
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'bogie_types' AND policyname = 'Admins can manage bogie types'
    ) THEN
        CREATE POLICY "Admins can manage bogie types" ON public.bogie_types FOR ALL USING (public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'train_bogies' AND policyname = 'Admins can manage train bogies'
    ) THEN
        CREATE POLICY "Admins can manage train bogies" ON public.train_bogies FOR ALL USING (public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'route_bogies' AND policyname = 'Admins can manage route bogies'
    ) THEN
        CREATE POLICY "Admins can manage route bogies" ON public.route_bogies FOR ALL USING (public.has_role(auth.uid(), 'admin'));
    END IF;
END $$;
