-- ============================================================================
-- UZ GO Ride-Hailing Platform — Supabase / PostgreSQL Initial Schema
-- Includes all 12 core tables, RBAC roles, RLS policies, status transition
-- validation trigger, and atomic ride acceptance RPC to prevent race conditions.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('passenger', 'driver', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ride_category AS ENUM ('economy', 'comfort', 'business', 'xl', 'intercity');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ride_status AS ENUM (
    'searching',
    'driver_assigned',
    'driver_arriving',
    'driver_arrived',
    'trip_in_progress',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('cash', 'demo_card');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE support_status AS ENUM ('open', 'in_review', 'resolved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'passenger',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'uz' CHECK (preferred_language IN ('uz', 'ru', 'en')),
  default_payment payment_method NOT NULL DEFAULT 'cash',
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  arrival_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  promo_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. drivers
CREATE TABLE IF NOT EXISTS public.drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  license_number TEXT NOT NULL,
  city_id TEXT NOT NULL DEFAULT 'urganch',
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  online BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.00 CHECK (rating >= 1 AND rating <= 5),
  total_trips INTEGER NOT NULL DEFAULT 0,
  today_earnings_uzs BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. vehicles
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL UNIQUE REFERENCES public.drivers(id) ON DELETE CASCADE,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year SMALLINT NOT NULL CHECK (year >= 1995 AND year <= 2030),
  color TEXT NOT NULL,
  plate_number TEXT NOT NULL UNIQUE,
  category ride_category NOT NULL DEFAULT 'economy',
  capacity SMALLINT NOT NULL DEFAULT 4 CHECK (capacity BETWEEN 1 AND 12),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. driver_locations (only updated & visible while driver is online)
CREATE TABLE IF NOT EXISTS public.driver_locations (
  driver_id UUID PRIMARY KEY REFERENCES public.drivers(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  heading DOUBLE PRECISION NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. fare_rules
CREATE TABLE IF NOT EXISTS public.fare_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id TEXT NOT NULL,
  category ride_category NOT NULL,
  base_fare_uzs INTEGER NOT NULL CHECK (base_fare_uzs >= 0),
  per_km_uzs INTEGER NOT NULL CHECK (per_km_uzs >= 0),
  per_minute_uzs INTEGER NOT NULL CHECK (per_minute_uzs >= 0),
  min_fare_uzs INTEGER NOT NULL CHECK (min_fare_uzs >= 0),
  capacity SMALLINT NOT NULL DEFAULT 4,
  eta_base_minutes SMALLINT NOT NULL DEFAULT 4,
  surge_multiplier NUMERIC(3,2) NOT NULL DEFAULT 1.00 CHECK (surge_multiplier >= 1.0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (city_id, category)
);

-- 6. rides
CREATE TABLE IF NOT EXISTS public.rides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  passenger_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  driver_id UUID REFERENCES public.drivers(id) ON DELETE SET NULL,
  city_id TEXT NOT NULL DEFAULT 'urganch',
  category ride_category NOT NULL,
  pickup_name TEXT NOT NULL,
  pickup_address TEXT NOT NULL,
  pickup_lat DOUBLE PRECISION NOT NULL,
  pickup_lng DOUBLE PRECISION NOT NULL,
  dest_name TEXT NOT NULL,
  dest_address TEXT NOT NULL,
  dest_lat DOUBLE PRECISION NOT NULL,
  dest_lng DOUBLE PRECISION NOT NULL,
  distance_km NUMERIC(8,2) NOT NULL CHECK (distance_km > 0),
  duration_min INTEGER NOT NULL CHECK (duration_min > 0),
  fare_uzs INTEGER NOT NULL CHECK (fare_uzs >= 0),
  payment_method payment_method NOT NULL DEFAULT 'cash',
  status ride_status NOT NULL DEFAULT 'searching',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rides_status ON public.rides(status);
CREATE INDEX IF NOT EXISTS idx_rides_passenger ON public.rides(passenger_id);
CREATE INDEX IF NOT EXISTS idx_rides_driver ON public.rides(driver_id);

-- 7. ride_status_history
CREATE TABLE IF NOT EXISTS public.ride_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  status ride_status NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role user_role,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. messages (scoped strictly to ride passenger & assigned driver)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) > 0 AND char_length(body) <= 1000),
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_ride ON public.messages(ride_id, created_at);

-- 9. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ride_id UUID REFERENCES public.rides(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. ratings
CREATE TABLE IF NOT EXISTS public.ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id UUID NOT NULL UNIQUE REFERENCES public.rides(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  score SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. favorite_addresses
CREATE TABLE IF NOT EXISTS public.favorite_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'pin' CHECK (icon IN ('home', 'work', 'heart', 'pin')),
  city_id TEXT NOT NULL,
  place_name TEXT NOT NULL,
  place_address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. support_requests
CREATE TABLE IF NOT EXISTS public.support_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status support_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Helper role check functions
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_ride_participant(p_ride_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.rides r
    LEFT JOIN public.drivers d ON d.id = r.driver_id
    WHERE r.id = p_ride_id
      AND (r.passenger_id = auth.uid() OR d.profile_id = auth.uid() OR public.is_admin())
  );
$$;

-- ============================================================================
-- Server-side ride status transition validation trigger
-- ============================================================================
CREATE OR REPLACE FUNCTION public.validate_ride_status_transition()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  IF (
    (OLD.status = 'searching' AND NEW.status IN ('driver_assigned', 'cancelled')) OR
    (OLD.status = 'driver_assigned' AND NEW.status IN ('driver_arriving', 'cancelled')) OR
    (OLD.status = 'driver_arriving' AND NEW.status IN ('driver_arrived', 'cancelled')) OR
    (OLD.status = 'driver_arrived' AND NEW.status IN ('trip_in_progress', 'cancelled')) OR
    (OLD.status = 'trip_in_progress' AND NEW.status IN ('completed', 'cancelled'))
  ) THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Invalid ride status transition from % to %', OLD.status, NEW.status;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_ride_status ON public.rides;
CREATE TRIGGER trg_validate_ride_status
  BEFORE UPDATE OF status ON public.rides
  FOR EACH ROW EXECUTE FUNCTION public.validate_ride_status_transition();

-- ============================================================================
-- Atomic ride acceptance RPC (prevents two drivers accepting the same ride)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.accept_ride(p_ride_id UUID, p_driver_id UUID)
RETURNS public.rides LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_driver public.drivers;
  v_ride public.rides;
BEGIN
  SELECT * INTO v_driver FROM public.drivers
  WHERE id = p_driver_id AND profile_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Driver not authorized';
  END IF;

  IF NOT v_driver.approved OR NOT v_driver.online THEN
    RAISE EXCEPTION 'Driver must be approved and online to accept rides';
  END IF;

  -- Lock row exclusively so concurrent requests cannot claim the same order
  SELECT * INTO v_ride FROM public.rides
  WHERE id = p_ride_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ride not found';
  END IF;

  IF v_ride.driver_id IS NOT NULL OR v_ride.status <> 'searching' THEN
    RAISE EXCEPTION 'Ride already assigned or unavailable';
  END IF;

  UPDATE public.rides
  SET driver_id = p_driver_id,
      status = 'driver_assigned',
      updated_at = NOW()
  WHERE id = p_ride_id
  RETURNING * INTO v_ride;

  INSERT INTO public.ride_status_history (ride_id, status, actor_id, actor_role)
  VALUES (p_ride_id, 'driver_assigned', auth.uid(), 'driver');

  RETURN v_ride;
END;
$$;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fare_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Drivers & Vehicles
CREATE POLICY "drivers_select_public_approved_or_owner" ON public.drivers
  FOR SELECT USING (approved = TRUE OR profile_id = auth.uid() OR public.is_admin());
CREATE POLICY "drivers_update_own_availability" ON public.drivers
  FOR UPDATE USING (profile_id = auth.uid() OR public.is_admin());
CREATE POLICY "vehicles_select_all_auth" ON public.vehicles
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "vehicles_manage_owner" ON public.vehicles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_id AND (d.profile_id = auth.uid() OR public.is_admin()))
  );

-- Driver Locations: ONLY visible while driver is explicitly online & approved
CREATE POLICY "driver_locations_visible_only_when_online" ON public.driver_locations
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_id AND d.online = TRUE AND d.approved = TRUE)
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_id AND d.profile_id = auth.uid())
  );
CREATE POLICY "driver_locations_upsert_own" ON public.driver_locations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_id AND d.profile_id = auth.uid())
  );

-- Fare Rules: readable by everyone authenticated, writable only by admin
CREATE POLICY "fare_rules_read" ON public.fare_rules FOR SELECT USING (TRUE);
CREATE POLICY "fare_rules_admin_write" ON public.fare_rules
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Rides
CREATE POLICY "rides_select_participant_or_open" ON public.rides
  FOR SELECT TO authenticated USING (
    passenger_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_id AND d.profile_id = auth.uid())
    OR (
      status = 'searching'
      AND driver_id IS NULL
      AND EXISTS (SELECT 1 FROM public.drivers d WHERE d.profile_id = auth.uid() AND d.online = TRUE AND d.approved = TRUE)
    )
  );
CREATE POLICY "rides_insert_passenger" ON public.rides
  FOR INSERT TO authenticated WITH CHECK (passenger_id = auth.uid() AND status = 'searching' AND driver_id IS NULL);
CREATE POLICY "rides_update_participant" ON public.rides
  FOR UPDATE TO authenticated USING (public.is_ride_participant(id));

-- Ride status history
CREATE POLICY "ride_history_participant" ON public.ride_status_history
  FOR SELECT TO authenticated USING (public.is_ride_participant(ride_id));

-- Messages: strictly private to passenger and assigned driver of the ride
CREATE POLICY "messages_select_participants" ON public.messages
  FOR SELECT TO authenticated USING (public.is_ride_participant(ride_id));
CREATE POLICY "messages_insert_participants" ON public.messages
  FOR INSERT TO authenticated WITH CHECK (
    sender_id = auth.uid() AND public.is_ride_participant(ride_id)
  );

-- Notifications
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (user_id = auth.uid() OR public.is_admin());

-- Ratings
CREATE POLICY "ratings_select_auth" ON public.ratings FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "ratings_insert_passenger" ON public.ratings
  FOR INSERT TO authenticated WITH CHECK (passenger_id = auth.uid());

-- Favorites
CREATE POLICY "favorites_own" ON public.favorite_addresses
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Support Requests
CREATE POLICY "support_own_or_admin" ON public.support_requests
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "support_insert_own" ON public.support_requests
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "support_admin_update" ON public.support_requests
  FOR UPDATE USING (public.is_admin());
