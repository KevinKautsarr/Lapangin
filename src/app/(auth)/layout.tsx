import Image from 'next/image';

/** Masuk dan daftar: kartu form di atas foto lapangan rumput sintetis. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 items-start justify-center overflow-hidden bg-primary-dark px-4 py-8 sm:items-center sm:py-14">
      <Image
        src="/courts/b.jpg"
        alt=""
        fill
        preload
        sizes="100vw"
        className="-z-20 object-cover object-[50%_70%]"
      />
      {/* Hijau tua dari atas dan bawah supaya foto tetap terasa, tapi kartu putih yang memimpin. */}
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(6_78_59/0.88),rgb(6_78_59/0.45)_45%,rgb(6_78_59/0.9))]"
        aria-hidden
      />
      {children}
      <p className="absolute bottom-4 left-5 hidden text-xs font-medium text-white/70 lg:block">
        Lapangan B – Rumput Sintetis
      </p>
    </div>
  );
}
