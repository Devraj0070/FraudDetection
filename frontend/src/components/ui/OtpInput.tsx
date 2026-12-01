'use client';

import { useEffect, useRef, useState } from 'react';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
  autoFocus?: boolean;
}

/**
 * Six-digit OTP input component with auto-focus between fields.
 * Supports paste, deletion, and keyboard navigation.
 */
export function OtpInput({ value, onChange, disabled = false, error = false, autoFocus = true }: OtpInputProps) {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>(Array(6).fill(null));

  // Sync internal state with prop value
  useEffect(() => {
    const digits = value.split('').slice(0, 6);
    setOtp([...digits, ...Array(6 - digits.length).fill('')]);
  }, [value]);

  // Auto-focus first input on mount
  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleChange = (index: number, val: string) => {
    // Only allow digits
    const digit = val.replace(/[^0-9]/g, '');
    if (digit.length > 1) return;

    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    // Update parent with complete OTP string
    const otpString = newOtp.join('');
    onChange(otpString);

    // Auto-move to next field
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const newOtp = [...otp];
      if (newOtp[index]) {
        newOtp[index] = '';
      } else if (index > 0) {
        newOtp[index - 1] = '';
        inputRefs.current[index - 1]?.focus();
      }
      setOtp(newOtp);
      onChange(newOtp.join(''));
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    const newOtp = [...pasted.split(''), ...Array(6 - pasted.length).fill('')];
    setOtp(newOtp);
    onChange(pasted);

    // Focus last filled input or the 6th input
    const lastIndex = Math.min(pasted.length, 5);
    setTimeout(() => inputRefs.current[lastIndex]?.focus(), 0);
  };

  return (
    <div className="flex gap-3">
      {otp.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          disabled={disabled}
          aria-label={`OTP digit ${index + 1} of 6`}
          className={`h-14 w-12 rounded-lg border-2 text-center text-lg font-semibold transition ${
            error
              ? 'border-[#FCA5A5]/50 bg-[#451B1D]/30 text-[#FECACA] focus:border-[#FCA5A5] focus:ring-2 focus:ring-[#FCA5A5]/25'
              : 'border-[#E8DCC4]/30 bg-[#0D2117] text-[#F5F0E6] hover:border-[#E8DCC4]/50 focus:border-[#B7A1E8] focus:ring-2 focus:ring-[#8B5CF6]/25'
          } ${disabled ? 'cursor-not-allowed opacity-50' : ''} outline-none`}
        />
      ))}
    </div>
  );
}
