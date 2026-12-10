'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

type Props = {
  url: string;
  method: string;
  payload?: Record<string, unknown>;
  fields?: string[];
  children: ReactNode;
  className?: string;
  redirectTo?: string;
  confirmMessage?: string;
};

export default function MutationForm({ url, method, payload, fields, children, className, redirectTo, confirmMessage }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState('');

  async function submit(form: FormData) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setMessage('');
    try {
      const body = { ...payload };
      for (const field of fields ?? []) {
        const value = String(form.get(field) ?? '');
        body[field] = field === 'rating' ? (value ? Number(value) : null) : value;
      }
      const response = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? 'Could not save changes');
      }
      setMessage('Saved');
      if (redirectTo) router.replace(redirectTo);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save changes');
    }
  }

  return (
    <form action={submit} className={className}>
      {children}
      <span className="muted text-sm" role="status">{message}</span>
    </form>
  );
}
