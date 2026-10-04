import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const COOKIE = 'pickle_admin_session';
type Session = { access_token: string; refresh_token: string };

function clientWithToken(accessToken?: string): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    ...(accessToken ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } } : {}),
  });
}

export async function signInAdmin(email: string, password: string) {
  const client = clientWithToken();
  if (!client) return { error: 'Admin sign-in is unavailable until Supabase is configured.' };
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session || !data.user) return { error: 'Sign-in failed. Check your credentials and try again.' };
  const { data: profile, error: profileError } = await client
    .from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (profileError || profile?.role !== 'admin') {
    await client.auth.signOut({ scope: 'local' });
    return { error: 'This account does not have administrator access.' };
  }
  const jar = await cookies();
  jar.set(COOKIE, JSON.stringify({ access_token: data.session.access_token, refresh_token: data.session.refresh_token }), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/',
    expires: new Date(data.session.expires_at ? data.session.expires_at * 1000 : Date.now() + 3600_000),
  });
  return { error: null };
}

export async function getAdminClient(): Promise<{ client: SupabaseClient; userId: string } | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  let session: Session;
  try { session = JSON.parse(raw) as Session; } catch { return null; }
  if (!session.access_token || !session.refresh_token) return null;
  const client = clientWithToken(session.access_token);
  if (!client) return null;
  const { data: { user }, error } = await client.auth.getUser(session.access_token);
  if (error || !user) return null;
  const { data: profile, error: profileError } = await client.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profileError || profile?.role !== 'admin') return null;
  return { client, userId: user.id };
}

export async function requireAdmin() {
  const auth = await getAdminClient();
  if (!auth) redirect('/admin/login');
  return auth;
}

export async function signOutAdmin() {
  const jar = await cookies();
  jar.delete(COOKIE);
  redirect('/admin/login');
}
