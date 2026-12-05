import { createClient } from '@supabase/supabase-js'

// Sem as variáveis o cliente do Supabase derruba o site inteiro, inclusive a landing do anúncio.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.invalid'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'public-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
