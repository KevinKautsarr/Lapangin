import 'server-only';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

/** Penanda singkat bahwa sesi ini datang dari tautan reset, bukan sekadar sedang masuk. */
export const RECOVERY_COOKIE = 'lapangin-pemulihan';

/** Halaman kata sandi baru tidak meminta kata sandi lama, jadi hanya terbuka setelah tautan reset. */
export async function canRecover(): Promise<boolean> {
  const marker = (await cookies()).get(RECOVERY_COOKIE)?.value;
  if (!marker) return false;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id === marker;
}
