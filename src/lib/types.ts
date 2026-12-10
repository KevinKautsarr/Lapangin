export type BookingStatus = 'menunggu_bayar' | 'lunas' | 'batal' | 'kedaluwarsa';
export type Role = 'penyewa' | 'pengelola';

export interface Court {
  id: string;
  name: string;
  description: string | null;
  price_day: number;
  price_night: number;
  is_active: boolean;
}

export interface Booking {
  id: string;
  court_id: string;
  user_id: string;
  start_at: string;
  end_at: string;
  status: BookingStatus;
  total_price: number;
  expires_at: string;
  paid_at: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  role: Role;
}

export interface TakenSlot {
  start_at: string;
  end_at: string;
}
