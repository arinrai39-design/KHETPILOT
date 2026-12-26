import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

const configIssues = [];

if (!supabaseUrl) {
  configIssues.push('Missing VITE_SUPABASE_URL');
} else if (!supabaseUrl.startsWith('https://') || supabaseUrl.includes('YOUR_PROJECT_REF')) {
  configIssues.push('Invalid VITE_SUPABASE_URL (must be a valid https://*.supabase.co URL)');
}

if (!supabaseKey) {
  configIssues.push('Missing VITE_SUPABASE_PUBLISHABLE_KEY');
} else if (supabaseKey.includes('YOUR_KEY')) {
  configIssues.push('Placeholder VITE_SUPABASE_PUBLISHABLE_KEY detected');
} else if (supabaseKey.includes('service_role') || supabaseKey.startsWith('sb_secret_')) {
  configIssues.push('SECURITY ERROR: Secret/service_role key must NEVER be used in frontend code');
}

export const isSupabaseConfigured = configIssues.length === 0;
export const supabaseConfigIssues = configIssues;

if (!isSupabaseConfigured) {
  console.warn(
    '[KHETPILOT Supabase] Not fully configured; falling back to Demo Sandbox mode.',
    configIssues
  );
} else {
  console.info('[KHETPILOT Supabase] Client initialized for', supabaseUrl);
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

/**
 * Lightweight runtime check verifying Supabase Auth client & public catalog REST access.
 * Never claims success unless the network query succeeds.
 */
export async function checkSupabaseConnection() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      configured: false,
      issues: configIssues,
      message: 'Supabase environment variables are missing or invalid.'
    };
  }

  try {
    const [sessionRes, catalogRes] = await Promise.all([
      supabase.auth.getSession(),
      supabase.from('machine_types').select('id', { count: 'exact', head: true })
    ]);

    if (sessionRes.error) {
      console.error('[KHETPILOT Supabase] Auth check failed:', sessionRes.error.message);
      return { ok: false, configured: true, message: sessionRes.error.message };
    }

    if (catalogRes.error) {
      console.error('[KHETPILOT Supabase] Database check failed:', catalogRes.error.message);
      return { ok: false, configured: true, message: catalogRes.error.message };
    }

    console.info('[KHETPILOT Supabase] Connection verified. machine_types count:', catalogRes.count);
    return {
      ok: true,
      configured: true,
      hasSession: Boolean(sessionRes.data?.session),
      machineTypesCount: catalogRes.count ?? 0
    };
  } catch (err) {
    console.error('[KHETPILOT Supabase] Network error during connection test:', err);
    return {
      ok: false,
      configured: true,
      message: err?.message || 'Unknown network error'
    };
  }
}
