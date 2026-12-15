import { createClient } from '@supabase/supabase-js'

// Configuración pública; nunca utilizar una clave service_role.
const url = String(import.meta.env.VITE_SUPABASE_URL ?? '')
const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '')
export const supabase = url.startsWith('https://') && key.startsWith('sb_publishable_')
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null
