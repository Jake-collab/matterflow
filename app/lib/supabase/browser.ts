import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Return a mock client for build time when env vars aren't set
  if (!supabaseUrl || !supabaseKey) {
    console.warn('Supabase credentials not configured - using placeholder client')
    return createBrowserClient(
      'https://placeholder.supabase.co',
      'placeholder'
    )
  }

  return createBrowserClient(
    supabaseUrl,
    supabaseKey
  )
}