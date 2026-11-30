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
    success: 'bg-[#1F3D2B] text-[#D4F0DB] border-[#5B715B]',
    warning: 'bg-[#433215] text-[#FDE68A] border-[#785E28]',
    danger: 'bg-[#451B1D] text-[#FCA5A5] border-[#7F2B30]',
    info: 'bg-[#1B2F3D] text-[#BAE6FD] border-[#2A4D66]',
    purple: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/35',
    sand: 'bg-[#E8DCC4]/15 text-[#F5F0E6] border-[#D8C8A8]/30',
    neutral: 'bg-[#172F22] text-[#D8C8A8] border-[#3D5240]',
    outline: 'bg-transparent text-[#D8C8A8] border-[#3D5240]',
  };

  const dotColors = {
    success: 'bg-[#34D399]',
    warning: 'bg-[#F59E0B]',
    danger: 'bg-[#F87171]',
    info: 'bg-[#38BDF8]',
    purple: 'bg-[#A78BFA]',
    sand: 'bg-[#E8DCC4]',
    neutral: 'bg-[#A9AA9D]',
    outline: 'bg-[#A9AA9D]',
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
