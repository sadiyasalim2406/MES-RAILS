-- Disable RLS for bogie-related tables to allow admin operations
ALTER TABLE public.bogie_types DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.train_bogies DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_bogies DISABLE ROW LEVEL SECURITY;
