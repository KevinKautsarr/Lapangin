import { Armchair, Car, CupSoda, MoonStar, Shirt, ShowerHead, type LucideIcon } from 'lucide-react';

export interface Facility {
  name: string;
  detail: string;
  icon: LucideIcon;
  /** Foto 4:3 di public/fasilitas. Tanpa foto, fasilitas tampil sebagai baris daftar. */
  photo?: { src: string; alt: string };
}

/** Fasilitas contoh untuk projek demo, bukan data lapangan sungguhan. */
export const FACILITIES: Facility[] = [
  {
    name: 'Parkir motor dan mobil',
    detail: 'Di depan gedung',
    icon: Car,
    photo: { src: '/fasilitas/parkir.jpg', alt: 'Deretan motor di bawah kanopi dan mobil di halaman paving depan gedung futsal' },
  },
  {
    name: 'Tribun',
    detail: 'Di sisi lapangan, untuk penonton dan cadangan',
    icon: Armchair,
    photo: { src: '/fasilitas/tribun.jpg', alt: 'Bangku kayu di undakan beton, dipisahkan jaring hijau dari lapangan vinyl' },
  },
  {
    name: 'Ruang ganti',
    detail: 'Dengan loker dan bangku',
    icon: Shirt,
    photo: { src: '/fasilitas/ruang-ganti.jpg', alt: 'Ruang ganti dengan loker hijau tua, bangku kayu, dan gantungan baju' },
  },
  {
    name: 'Toilet dan kamar mandi',
    detail: 'Bisa mandi setelah main',
    icon: ShowerHead,
    photo: { src: '/fasilitas/toilet.jpg', alt: 'Dua wastafel dengan cermin lebar dan deretan bilik berpintu hijau' },
  },
  {
    name: 'Musala',
    detail: 'Dengan tempat wudu',
    icon: MoonStar,
    photo: { src: '/fasilitas/musala.jpg', alt: 'Ruang salat berkarpet hijau dengan rak perlengkapan dan tempat wudu di sampingnya' },
  },
  {
    name: 'Kantin',
    detail: 'Minuman dingin dan camilan',
    icon: CupSoda,
    photo: { src: '/fasilitas/kantin.jpg', alt: 'Meja kayu dan konter kantin berisi camilan dan minuman dingin di tepi lapangan' },
  },
];
