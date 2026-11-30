import fs from 'fs';

// 1. Fix utils.ts
const utilsCode = `import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return '₹0.00';
  }
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return dateString;
  }
}
`;
fs.writeFileSync('frontend/src/lib/utils.ts', utilsCode, 'utf8');

// 2. Fix globals.css
const globalsCss = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --bg-dark: #08090B;
  --surface-1: #0F1116;
  --surface-2: #161820;
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);
  --emerald: #10B981;
  --crimson: #F43F5E;
  --amber: #F59E0B;
  --gold: #E2B874;
}

* {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background-color: #08090B;
  color: #FFFFFF;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}

/* Custom subtle scrollbar */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: #08090B;
}
::-webkit-scrollbar-thumb {
  background: #1C1F28;
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: #2D3343;
}

.font-display {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  letter-spacing: -0.025em;
}

.font-mono {
  font-family: 'JetBrains Mono', monospace;
  font-feature-settings: 'tnum' on, 'zero' on;
}

/* Luxury Fintech Card */
.cred-card {
  background: #0F1116;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.cred-card:hover {
  border-color: rgba(255, 255, 255, 0.14);
}

.cred-card-flat {
  background: #0C0E12;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

/* Luxury Fintech Buttons */
.cred-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background-color: #FFFFFF;
  color: #090A0D;
  font-weight: 600;
  border-radius: 9999px;
  transition: all 0.18s ease;
  box-shadow: 0 2px 10px rgba(255, 255, 255, 0.12);
}

.cred-btn-primary:hover {
  background-color: #E2E8F0;
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(255, 255, 255, 0.2);
}

.cred-btn-primary:active {
  transform: scale(0.98);
}

.cred-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #F1F5F9;
  font-weight: 500;
  border-radius: 9999px;
  transition: all 0.18s ease;
}

.cred-btn-secondary:hover {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.22);
  color: #FFFFFF;
  transform: translateY(-1px);
}

.cred-btn-secondary:active {
  transform: scale(0.98);
}

/* Inputs */
.cred-input {
  background-color: #0D0F14;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.6rem;
  color: #FFFFFF;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.cred-input:focus {
  outline: none;
  border-color: rgba(255, 255, 255, 0.35);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25);
}
`;
fs.writeFileSync('frontend/src/app/globals.css', globalsCss, 'utf8');

// 3. Fix tailwind.config.ts
const tailwindConfig = `import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        emerald: {
          DEFAULT: '#10B981',
          muted: 'rgba(16, 185, 129, 0.12)',
          dark: '#059669',
        },
        crimson: {
          DEFAULT: '#F43F5E',
          muted: 'rgba(244, 63, 94, 0.12)',
          dark: '#E11D48',
        },
        amber: {
          DEFAULT: '#F59E0B',
          muted: 'rgba(245, 158, 11, 0.12)',
        },
        gold: {
          DEFAULT: '#E2B874',
          muted: 'rgba(226, 184, 116, 0.12)',
        },
        dark: {
          canvas: '#08090B',
          bg: '#0F1116',
          surface: '#161820',
          card: '#111319',
          cardHover: '#181B24',
          border: 'rgba(255, 255, 255, 0.08)',
          borderSubtle: 'rgba(255, 255, 255, 0.04)',
          borderStrong: 'rgba(255, 255, 255, 0.16)',
          muted: '#64748B',
          subtle: '#94A3B8',
        },
      },
      fontFamily: {
        display: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        'fintech-card': '0 12px 32px -8px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        'fintech-card-hover': '0 16px 40px -8px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
      },
    },
  },
  plugins: [],
};

export default config;
`;
fs.writeFileSync('frontend/tailwind.config.ts', tailwindConfig, 'utf8');

// 4. Fix Badge.tsx
const badgeCode = `'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'gold' | 'neutral' | 'outline';
  size?: 'sm' | 'md';
  pulse?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'sm',
  pulse = false,
  className,
}: BadgeProps) {
  const variantStyles = {
    success: 'bg-emerald/10 text-emerald border-emerald/25',
    warning: 'bg-amber/10 text-amber border-amber/25',
    danger: 'bg-crimson/10 text-crimson border-crimson/25',
    gold: 'bg-gold/10 text-gold border-gold/25',
    neutral: 'bg-white/[0.04] text-neutral-300 border-white/[0.08]',
    outline: 'bg-transparent text-neutral-400 border-white/[0.12]',
  };

  const dotColors = {
    success: 'bg-emerald shadow-[0_0_6px_#10B981]',
    warning: 'bg-amber shadow-[0_0_6px_#F59E0B]',
    danger: 'bg-crimson shadow-[0_0_6px_#F43F5E]',
    gold: 'bg-gold shadow-[0_0_6px_#E2B874]',
    neutral: 'bg-neutral-400',
    outline: 'bg-neutral-500',
  };

  const sizeStyles = {
    sm: 'text-[10px] px-2.5 py-0.5 tracking-wider',
    md: 'text-xs px-3 py-1 tracking-wide',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono uppercase font-semibold rounded-full border select-none',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {pulse && (
        <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse', dotColors[variant])} />
      )}
      <span>{children}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = (status || '').toUpperCase();
  if (normalized === 'APPROVED' || normalized === 'COMPLETED' || normalized === 'ACTIVE' || normalized === 'RESOLVED') {
    return <Badge variant="success" pulse>{status}</Badge>;
  }
  if (normalized === 'PENDING_REVIEW' || normalized === 'PENDING' || normalized === 'REVIEW') {
    return <Badge variant="warning" pulse>{status.replace('_', ' ')}</Badge>;
  }
  if (normalized === 'DECLINED' || normalized === 'BLOCKED' || normalized === 'REJECTED' || normalized === 'FLAGGED' || normalized === 'HIGH') {
    return <Badge variant="danger" pulse>{status}</Badge>;
  }
  if (normalized === 'MEDIUM') {
    return <Badge variant="warning">MED RISK</Badge>;
  }
  if (normalized === 'LOW') {
    return <Badge variant="success">LOW RISK</Badge>;
  }
  return <Badge variant="neutral">{status}</Badge>;
}
`;
fs.writeFileSync('frontend/src/components/ui/Badge.tsx', badgeCode, 'utf8');

// 5. Fix Modal.tsx
const modalCode = `'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative w-full max-w-lg rounded-2xl bg-[#0F1116] border border-white/[0.12] p-6 sm:p-7 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] text-white z-10',
          className
        )}
      >
        <div className="flex items-start justify-between mb-5 pb-4 border-b border-white/[0.08]">
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">{title}</h3>
            {description && (
              <p className="text-xs font-mono text-neutral-400 mt-1 tracking-wide">{description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-white/[0.08] bg-white/[0.03] flex items-center justify-center text-neutral-400 hover:text-white hover:border-white/[0.2] hover:bg-white/[0.08] transition-all"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}
`;
fs.writeFileSync('frontend/src/components/ui/Modal.tsx', modalCode, 'utf8');

console.log('UI foundation updated successfully');
