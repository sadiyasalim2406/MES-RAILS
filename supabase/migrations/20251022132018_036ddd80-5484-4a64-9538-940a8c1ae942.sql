-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Create trigger for new user profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Add default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create stations table (Kerala's 16 districts with stations)
CREATE TABLE public.stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  district TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.stations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view stations"
  ON public.stations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage stations"
  ON public.stations FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create trains table
CREATE TABLE public.trains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_number TEXT NOT NULL UNIQUE,
  train_name TEXT NOT NULL,
  total_seats INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.trains ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view trains"
  ON public.trains FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage trains"
  ON public.trains FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create train routes table
CREATE TABLE public.train_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  train_id UUID REFERENCES public.trains(id) ON DELETE CASCADE NOT NULL,
  from_station_id UUID REFERENCES public.stations(id) NOT NULL,
  to_station_id UUID REFERENCES public.stations(id) NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  fare DECIMAL(10, 2) NOT NULL,
  available_days TEXT[] NOT NULL DEFAULT ARRAY['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.train_routes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view train routes"
  ON public.train_routes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage train routes"
  ON public.train_routes FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  train_id UUID REFERENCES public.trains(id) NOT NULL,
  route_id UUID REFERENCES public.train_routes(id) NOT NULL,
  booking_date DATE NOT NULL,
  journey_date DATE NOT NULL,
  passenger_name TEXT NOT NULL,
  passenger_age INTEGER NOT NULL,
  passenger_gender TEXT NOT NULL,
  seat_number TEXT,
  total_fare DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own bookings"
  ON public.bookings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own bookings"
  ON public.bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all bookings"
  ON public.bookings FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Insert Kerala stations data
INSERT INTO public.stations (name, code, district) VALUES
-- Thiruvananthapuram
('Thiruvananthapuram Central', 'TVC', 'Thiruvananthapuram'),
('Kochuveli', 'KCVL', 'Thiruvananthapuram'),
('Varkala', 'VAK', 'Thiruvananthapuram'),
('Nemom', 'NEM', 'Thiruvananthapuram'),
-- Kollam
('Kollam Junction', 'QLN', 'Kollam'),
('Paravur', 'PVU', 'Kollam'),
('Karunagappally', 'KPY', 'Kollam'),
-- Pathanamthitta
('Chengannur', 'CNGR', 'Pathanamthitta'),
('Tiruvalla', 'TRVL', 'Pathanamthitta'),
-- Alappuzha
('Alappuzha', 'ALLP', 'Alappuzha'),
('Kayamkulam', 'KYM', 'Alappuzha'),
('Haripad', 'HAD', 'Alappuzha'),
-- Kottayam
('Kottayam', 'KTYM', 'Kottayam'),
('Ettumanoor', 'ETM', 'Kottayam'),
('Changanassery', 'CGY', 'Kottayam'),
-- Idukki
('Kattappana', 'KTP', 'Idukki'),
('Thodupuzha', 'TDP', 'Idukki'),
-- Ernakulam
('Ernakulam Junction', 'ERS', 'Ernakulam'),
('Ernakulam Town', 'ERN', 'Ernakulam'),
('Aluva', 'AWY', 'Ernakulam'),
('Angamaly', 'AFK', 'Ernakulam'),
('Thrippunithura', 'TRPU', 'Ernakulam'),
-- Thrissur
('Thrissur', 'TCR', 'Thrissur'),
('Irinjalakuda', 'IJK', 'Thrissur'),
('Chalakudy', 'CKI', 'Thrissur'),
('Guruvayur', 'GUV', 'Thrissur'),
-- Palakkad
('Palakkad Junction', 'PGT', 'Palakkad'),
('Ottapalam', 'OTP', 'Palakkad'),
('Shoranur Junction', 'SRR', 'Palakkad'),
-- Malappuram
('Tirur', 'TIR', 'Malappuram'),
('Kuttippuram', 'KTU', 'Malappuram'),
('Tanur', 'TA', 'Malappuram'),
-- Kozhikode
('Kozhikode', 'CLT', 'Kozhikode'),
('Feroke', 'FK', 'Kozhikode'),
('Koyilandy', 'QLD', 'Kozhikode'),
-- Wayanad
('Meenangadi', 'MNG', 'Wayanad'),
('Kalpetta', 'KPT', 'Wayanad'),
-- Kannur
('Kannur', 'CAN', 'Kannur'),
('Thalassery', 'TLY', 'Kannur'),
('Payyanur', 'PAY', 'Kannur'),
-- Kasaragod
('Kasaragod', 'KGQ', 'Kasaragod'),
('Kanhangad', 'KZE', 'Kasaragod');

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_trains_updated_at
  BEFORE UPDATE ON public.trains
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();