'use client';

import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface ResendCountdownProps {
  initialSeconds: number;
  onResendClick: () => void;
  isLoading?: boolean;
  error?: string | null;
}

/**
 * Resend countdown component with visual timer.
 * Disables resend button while cooldown is active.
 */
export function ResendCountdown({ initialSeconds, onResendClick, isLoading = false, error = null }: ResendCountdownProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(initialSeconds);
  const [isActive, setIsActive] = useState(initialSeconds > 0);

  useEffect(() => {
    if (!isActive || secondsRemaining <= 0) return;

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, secondsRemaining]);

  const handleResend = () => {
    setSecondsRemaining(60);
    setIsActive(true);
    onResendClick();
  };

  return (
    <div className="space-y-3">
      {isActive ? (
        <div className="text-center">
          <p className="text-sm text-[#A9AA9D]">
            Request a new code in{' '}
            <span className="font-mono font-semibold text-[#D8C8A8]">
              {String(Math.max(0, secondsRemaining)).padStart(2, '0')}s
            </span>
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleResend}
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/5 px-4 py-2.5 text-sm font-medium text-[#B7A1E8] transition hover:border-[#8B5CF6]/50 hover:bg-[#8B5CF6]/10 hover:text-[#E8DCC4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 disabled:cursor-wait disabled:opacity-60"
        >
          <RotateCcw size={16} />
          {isLoading ? 'Sending…' : "Didn't receive a code? Send again"}
        </button>
      )}
      {error && <p className="text-center text-xs text-[#FECACA]">{error}</p>}
    </div>
  );
}
