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

export type ServiceKind = 'wasit' | 'fotografer';

/** Satu staf aktif dari jadwal publik: tanpa nama, hanya urutan dan jam sibuknya (WIB). */
export interface StaffSlot {
  kind: ServiceKind;
  price_per_hour: number;
  slot: number;
  busy_hours: number[];
}

/** Tambahan pada satu booking, dengan nama staf bila boleh dibaca. */
export interface BookingStaff {
  kind: ServiceKind;
  price_per_hour: number;
  subtotal: number;
  staff: { name: string } | null;
}

export interface TakenSlot {
  start_at: string;
  end_at: string;
}
