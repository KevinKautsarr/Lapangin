import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { RECOVERY_COOKIE } from '@/lib/recovery';

/**
 * Tujuan tautan reset di email. Template bawaan Supabase mengirim ?code (harus dibuka di peramban yang sama);
 * template dengan token_hash bisa dibuka di peramban mana pun.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const code = q.get('code');
  const tokenHash = q.get('token_hash');

  const supabase = await createClient();
  const result = tokenHash
    ? await supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash })
    : code
      ? await supabase.auth.exchangeCodeForSession(code)
      : null;
  const user = result && !result.error ? result.data.user : null;
  if (!user) redirect('/lupa-sandi?gagal=1');

  (await cookies()).set(RECOVERY_COOKIE, user.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 15 * 60,
    path: '/',
  });
  redirect('/kata-sandi-baru');
}
