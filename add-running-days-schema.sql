-- Add running days to train routes
ALTER TABLE public.train_routes 
ADD COLUMN IF NOT EXISTS running_days TEXT[] DEFAULT ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

-- Add status column for train routes (active/cancelled)
ALTER TABLE public.train_routes 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' CHECK (status IN ('active', 'cancelled'));

-- Add created_at and updated_at timestamps
ALTER TABLE public.train_routes 
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_train_routes_updated_at ON public.train_routes;
CREATE TRIGGER update_train_routes_updated_at
    BEFORE UPDATE ON public.train_routes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
