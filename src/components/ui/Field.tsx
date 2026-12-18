import type { InputHTMLAttributes, ReactNode } from 'react';

export const inputClass =
  'w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: ReactNode;
  requiredMark?: boolean;
}

export function Field({ id, label, hint, requiredMark, className = '', ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800 mb-1">
        {label} {requiredMark && <span className="text-rose-600">*</span>}
      </label>
      <input id={id} className={`${inputClass} ${className}`} {...props} />
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
