import { describe, expect, it } from 'vitest';
import { signUpErrorMessage } from '@/lib/auth-errors';

describe('signUpErrorMessage', () => {
  it('email sudah terdaftar', () => {
    expect(signUpErrorMessage('user_already_exists')).toBe('Email ini sudah terdaftar. Coba masuk.');
    expect(signUpErrorMessage('email_exists')).toBe('Email ini sudah terdaftar. Coba masuk.');
  });
  it('email ditolak', () => {
    expect(signUpErrorMessage('email_address_invalid')).toBe('Alamat email ini tidak bisa dipakai. Coba email lain.');
  });
  it('kata sandi lemah', () => {
    expect(signUpErrorMessage('weak_password')).toBe('Kata sandi terlalu lemah. Pakai minimal 8 karakter campuran huruf dan angka.');
  });
  it('terlalu banyak percobaan', () => {
    expect(signUpErrorMessage('over_email_send_rate_limit')).toBe('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.');
  });
  it('lainnya', () => {
    expect(signUpErrorMessage(undefined)).toBe('Pendaftaran gagal. Coba lagi sebentar lagi.');
  });
});
