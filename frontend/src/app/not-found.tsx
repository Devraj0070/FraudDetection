'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Landmark, ArrowRight, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0F1F16] text-[#FAF7F2] flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-28 sm:px-6 lg:px-8 relative z-10">
        <div className="w-full max-w-md text-center">
          <div className="rounded-2xl bg-[#162C1F]/90 border border-[#2E583F] p-8 sm:p-10 shadow-2xl space-y-5">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1F3D2B] border border-[#3D7053] text-[#E8DCC4]">
              <Landmark className="w-6 h-6" />
            </div>

            <div className="inline-block px-3 py-1 rounded-full bg-[#0F1F16] border border-[#264B35] font-mono text-[10px] text-[#A78BFA] font-semibold uppercase tracking-wider">
              404 • Resource Unresolved
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAF7F2]">
              Page Not Located
            </h1>

            <p className="text-xs text-[#D8C8A8] leading-relaxed">
              The requested banking portal destination does not exist, has been archived, or requires updated client credentials.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-lg bg-[#E8DCC4] text-[#0F1F16] text-xs font-semibold hover:bg-white transition-all shadow-md"
              >
                Return to Overview
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-lg bg-[#1F3D2B] hover:bg-[#264B35] border border-[#3D7053] text-xs font-medium text-[#FAF7F2] transition-colors"
              >
                Atrium Home
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
