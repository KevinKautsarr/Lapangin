/** Ubah kode error Supabase Auth saat daftar menjadi pesan untuk pengguna. */
export function signUpErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'user_already_exists':
    case 'email_exists':
      return 'Email ini sudah terdaftar. Coba masuk.';
    case 'email_address_invalid':
      return 'Alamat email ini tidak bisa dipakai. Coba email lain.';
    case 'weak_password':
      return 'Kata sandi terlalu lemah. Pakai minimal 8 karakter campuran huruf dan angka.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
    default:
      return 'Pendaftaran gagal. Coba lagi sebentar lagi.';
  }
}
