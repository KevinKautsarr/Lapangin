import { describe, expect, it } from 'vitest';
import { passwordErrorMessage, passwordProblem, signUpErrorMessage } from '@/lib/auth-errors';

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

describe('kata sandi baru', () => {
  it('minimal 8 karakter', () => {
    expect(passwordProblem('1234567')).toBe('Kata sandi minimal 8 karakter.');
    expect(passwordProblem('12345678')).toBeNull();
  });
  it('pesan untuk penolakan Supabase', () => {
    expect(passwordErrorMessage('same_password')).toBe('Kata sandi baru harus berbeda dari yang lama.');
    expect(passwordErrorMessage('weak_password')).toBe('Kata sandi terlalu lemah. Pakai minimal 8 karakter campuran huruf dan angka.');
    expect(passwordErrorMessage('over_request_rate_limit')).toBe('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.');
    expect(passwordErrorMessage(undefined)).toBe('Kata sandi gagal disimpan. Coba lagi.');
  });
});
