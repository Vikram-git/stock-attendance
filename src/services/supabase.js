import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Set them in Vercel Project Settings → Environment Variables, then redeploy.'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
)

// Always brand as La Patisserie Madras (ignore legacy Sweet Crumb env overrides)
export const BAKERY_NAME = 'La Patisserie Madras'
export const API_URL = import.meta.env.VITE_API_URL || ''
export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey)
