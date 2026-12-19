'use client';

import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { field, label as labelClass } from './styles';

interface Props {
  name: string;
  label: string;
  autoComplete: 'current-password' | 'new-password';
  hint?: string;
  /** Tautan kecil di kanan label. */
  aside?: React.ReactNode;
}

/** Field kata sandi dengan tombol lihat, jadi tidak perlu mengetik dua kali. */
export function PasswordField({ name, label, autoComplete, hint, aside }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={labelClass}>{label}</label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`${field} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
          className="absolute inset-y-0 right-0.5 my-auto grid size-11 place-items-center rounded-xl text-ink-mute transition-colors hover:text-ink"
        >
          <Icon className="size-[18px]" aria-hidden />
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-mute">{hint}</p>}
    </div>
  );
}
