import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const appMode = (import.meta.env.VITE_APP_MODE as string | undefined) ?? 'demo';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const IS_DEMO_MODE = appMode !== 'supabase' || !isSupabaseConfigured;

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return clientInstance;
}

/**
 * Helper showing how production atomic ride acceptance invokes the PostgreSQL RPC
 * `accept_ride(p_ride_id uuid, p_driver_id uuid)` which locks the row `FOR UPDATE`
 * to prevent two drivers from accepting the same ride.
 */
export async function acceptRideInSupabase(rideId: string, driverId: string) {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: new Error('Supabase is not configured (running in DEMO mode)') };
  }
  return client.rpc('accept_ride', { p_ride_id: rideId, p_driver_id: driverId });
}
