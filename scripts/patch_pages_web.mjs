import fs from 'fs';

// =========================================================================
// 1. CustomerNavbar.tsx
// =========================================================================
const customerNavbarCode = `'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  ShieldCheck,
  LayoutDashboard,
  Send,
  History,
  LogOut,
  ShieldAlert,
} from 'lucide-react';

export function CustomerNavbar() {
  const { user, logout, isAdmin } = useAuth();
  const pathname = usePathname();

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/transfer', label: 'Transfer', icon: Send },
    { href: '/transactions', label: 'History', icon: History },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#08090B]/90 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center group-hover:border-white/[0.3] transition-colors">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-lg tracking-tight text-white">SafePay</span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald px-2 py-0.5 rounded-full bg-emerald/10 border border-emerald/20 font-medium">
                Shield Active
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white/[0.1] text-white border border-white/[0.15]'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium text-amber hover:text-amber-300 hover:bg-amber/10 border border-amber/20 transition-colors ml-2"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Admin Console</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] text-xs font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald" />
            <span className="text-neutral-200 font-medium">{user?.username || 'User'}</span>
            <span className="text-[10px] text-neutral-400 uppercase px-1.5 py-0.5 rounded bg-white/[0.06]">
              {user?.role || 'USER'}
            </span>
          </div>

          <button
            onClick={logout}
            className="p-2 rounded-full border border-white/[0.08] bg-white/[0.03] text-neutral-400 hover:text-white hover:border-white/[0.2] transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
`;
fs.writeFileSync('frontend/src/components/layout/CustomerNavbar.tsx', customerNavbarCode, 'utf8');

// =========================================================================
// 2. Navbar.tsx
// =========================================================================
const navbarCode = `'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Menu, X, ArrowRight, ShieldCheck, LogOut } from 'lucide-react';

export function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#08090B]/90 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center group-hover:border-white/[0.3] transition-colors">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-lg tracking-tight text-white group-hover:text-neutral-200 transition-colors">
              SafePay
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald px-2 py-0.5 rounded-full bg-emerald/10 border border-emerald/20 font-medium hidden sm:inline-block">
              Shield Active
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-neutral-400">
          <a href="#services" className="hover:text-white transition-colors">Services</a>
          <a href="#security" className="hover:text-white transition-colors">Security Architecture</a>
          <a href="#telemetry" className="hover:text-white transition-colors">Telemetry</a>
          <Link href="/transfer" className="hover:text-white transition-colors">Instant Pay</Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href={isAdmin ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs text-neutral-200 hover:text-white hover:bg-white/[0.1] transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald" />
                <span className="font-medium">{user.username}</span>
                <span className="text-[10px] text-neutral-400 uppercase font-mono px-1 rounded bg-white/[0.06]">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={logout}
                className="p-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] text-neutral-400 hover:text-white transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-xs font-medium text-neutral-300 hover:text-white px-3 py-1.5 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="cred-btn-primary px-4 py-2 text-xs font-semibold"
              >
                <span>Open Account</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-neutral-400 hover:text-white"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0F1116] border-b border-white/[0.08] px-4 pt-3 pb-6 space-y-3 text-sm">
          <a href="#services" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-neutral-300">Services</a>
          <a href="#security" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-neutral-300">Security Architecture</a>
          <a href="#telemetry" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-neutral-300">Telemetry</a>
          <Link href="/transfer" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-neutral-300">Instant Pay</Link>
          <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2">
            {user ? (
              <Link
                href={isAdmin ? '/admin' : '/dashboard'}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-emerald font-semibold"
              >
                Go to Dashboard ({user.username})
              </Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="py-2 text-neutral-300">Sign In</Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="cred-btn-primary py-2.5 text-center text-xs">Open Account</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
`;
fs.writeFileSync('frontend/src/components/layout/Navbar.tsx', navbarCode, 'utf8');

// =========================================================================
// 3. Footer.tsx
// =========================================================================
const footerCode = `'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-[#08090B] border-t border-white/[0.08] text-neutral-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/[0.12] flex items-center justify-center">
                <ShieldCheck className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-semibold text-base tracking-tight text-white">SafePay</span>
            </div>
            <p className="text-neutral-400 text-xs leading-relaxed">
              Autonomous pre-authorization fraud defense & zero-liability digital banking.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3 font-mono">Platform</h4>
            <ul className="space-y-2">
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Customer Vault</Link></li>
              <li><Link href="/transfer" className="hover:text-white transition-colors">Instant Settlements</Link></li>
              <li><Link href="/transactions" className="hover:text-white transition-colors">Ledger Journal</Link></li>
              <li><Link href="/admin" className="hover:text-white transition-colors">Surveillance Radar</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3 font-mono">Security</h4>
            <ul className="space-y-2">
              <li className="text-neutral-300">Pre-Auth ML Classifier</li>
              <li className="text-neutral-300">ACID Dual-Account Locks</li>
              <li className="text-neutral-300">256-Bit TLS 1.3 Transport</li>
              <li className="text-neutral-300">Zero Liability Guarantee</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3 font-mono">Operations</h4>
            <ul className="space-y-2 font-mono text-[11px]">
              <li className="text-neutral-300">API Port: 8081</li>
              <li className="text-neutral-300">Model: Random Forest 100T</li>
              <li className="text-neutral-300">Threshold: 0.25 (Recall 99.8%)</li>
              <li className="text-emerald">System Status: OPERATIONAL</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-neutral-500 font-mono text-[11px]">
          <div>© 2026 SafePay Financial Technologies Inc. All rights reserved.</div>
          <div>Pre-Authorization Defense & Surveillance Enclave</div>
        </div>
      </div>
    </footer>
  );
}
`;
fs.writeFileSync('frontend/src/components/layout/Footer.tsx', footerCode, 'utf8');

console.log('CustomerNavbar, Navbar, Footer updated.');
