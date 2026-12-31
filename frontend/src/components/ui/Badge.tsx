'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'sand' | 'neutral' | 'outline';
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
    success: 'bg-raised text-ok border-line',
    warning: 'bg-warnbg text-warn border-warnbg',
    danger: 'bg-badbg text-bad border-badbg',
    info: 'bg-raised text-accent border-raised',
    purple: 'bg-accent/15 text-accent border-accent/35',
    sand: 'bg-accent/15 text-ink border-soft/30',
    neutral: 'bg-surface text-soft border-line',
    outline: 'bg-transparent text-soft border-line',
  };

  const dotColors = {
    success: 'bg-ok',
    warning: 'bg-warn',
    danger: 'bg-bad',
    info: 'bg-accent',
    purple: 'bg-accent',
    sand: 'bg-accent',
    neutral: 'bg-muted',
    outline: 'bg-muted',
  };

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 tracking-wider',
    md: 'text-xs px-2.5 py-1 tracking-wide',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono uppercase font-semibold rounded-[4px] border select-none',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full shrink-0',
          dotColors[variant],
          pulse && 'animate-ping'
        )}
      />
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status ? status.toUpperCase() : 'PENDING';

  if (normalized === 'APPROVED' || normalized === 'COMPLETED' || normalized === 'ACTIVE' || normalized === 'VERIFIED') {
    return <Badge variant="success">Approved</Badge>;
  }
  if (normalized === 'ESCROW' || normalized === 'PENDING' || normalized === 'HOLD' || normalized === 'UNDER_REVIEW') {
    return <Badge variant="warning">Security Hold</Badge>;
  }
  if (normalized === 'REJECTED' || normalized === 'BLOCKED' || normalized === 'FAILED') {
    return <Badge variant="danger">Restricted</Badge>;
  }
  if (normalized === 'PROCESSING' || normalized === 'SETTLING') {
    return <Badge variant="purple">Settling</Badge>;
  }
  return <Badge variant="neutral">{status}</Badge>;
}
