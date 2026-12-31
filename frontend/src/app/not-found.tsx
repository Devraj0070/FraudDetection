'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Landmark, ArrowRight, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-page text-ink flex flex-col justify-between selection:bg-accent selection:text-page">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-28 sm:px-6 lg:px-8 relative z-10">
        <div className="w-full max-w-md text-center">
          <div className="rounded-2xl bg-surface/90 border border-raised p-8 sm:p-10 shadow-2xl space-y-5">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-raised border border-ok text-accent">
              <Landmark className="w-6 h-6" />
            </div>

            <div className="inline-block px-3 py-1 rounded-full bg-page border border-raised font-mono text-[10px] text-accent font-semibold uppercase tracking-wider">
              404 • Resource Unresolved
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
              Page Not Located
            </h1>

            <p className="text-xs text-soft leading-relaxed">
              The requested banking portal destination does not exist, has been archived, or requires updated client credentials.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-lg bg-accent text-page text-xs font-semibold hover:bg-white transition-all shadow-md"
              >
                Return to Overview
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-lg bg-raised hover:bg-raised border border-ok text-xs font-medium text-ink transition-colors"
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
