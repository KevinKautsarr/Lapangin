import { CircleAlert, CircleCheck } from 'lucide-react';

/** Pesan hasil di dalam form: galat atau berhasil. */
export function FormMessage({ tone, children }: { tone: 'error' | 'ok'; children: React.ReactNode }) {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
        tone === 'error' ? 'bg-danger-bg text-danger' : 'bg-slot-free text-slot-free-ink'
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
