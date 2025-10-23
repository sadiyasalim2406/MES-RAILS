-- Disable RLS for admin operations
-- Run this in your Supabase SQL Editor

-- Temporarily disable RLS for trains table
ALTER TABLE public.trains DISABLE ROW LEVEL SECURITY;

-- Temporarily disable RLS for train_routes table  
ALTER TABLE public.train_routes DISABLE ROW LEVEL SECURITY;

-- Temporarily disable RLS for stations table
ALTER TABLE public.stations DISABLE ROW LEVEL SECURITY;

-- Temporarily disable RLS for bookings table
ALTER TABLE public.bookings DISABLE ROW LEVEL SECURITY;

-- Temporarily disable RLS for user_roles table
ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;

-- Temporarily disable RLS for profiles table
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
