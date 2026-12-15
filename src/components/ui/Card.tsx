import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}
