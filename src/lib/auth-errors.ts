const WEAK = 'Kata sandi terlalu lemah. Pakai minimal 8 karakter campuran huruf dan angka.';
export const TOO_MANY = 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';

/** Ubah kode error Supabase Auth saat daftar menjadi pesan untuk pengguna. */
export function signUpErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'user_already_exists':
    case 'email_exists':
      return 'Email ini sudah terdaftar. Coba masuk.';
    case 'email_address_invalid':
      return 'Alamat email ini tidak bisa dipakai. Coba email lain.';
    case 'weak_password':
      return WEAK;
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return TOO_MANY;
    default:
      return 'Pendaftaran gagal. Coba lagi sebentar lagi.';
  }
}

/** null bila kata sandi boleh dikirim ke Supabase. */
export function passwordProblem(password: string): string | null {
  return password.length < 8 ? 'Kata sandi minimal 8 karakter.' : null;
}

/** Ubah kode error Supabase Auth saat mengganti kata sandi menjadi pesan untuk pengguna. */
export function passwordErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'same_password':
      return 'Kata sandi baru harus berbeda dari yang lama.';
    case 'weak_password':
      return WEAK;
    case 'over_request_rate_limit':
      return TOO_MANY;
    default:
      return 'Kata sandi gagal disimpan. Coba lagi.';
  }
}
