'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ArrowRight, Landmark, LogOut, Menu, X } from 'lucide-react';

const navigation = [
  { label: 'Personal Banking', href: '/#personal' },
  { label: 'Payments', href: '/#payments' },
  { label: 'Security', href: '/#security' },
  { label: 'Help', href: '/#help' },
];

export function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('personal');

  const closeMenu = () => setMobileMenuOpen(false);

  useEffect(() => {
    if (pathname !== '/') return;
    const sections = navigation
      .map(({ href }) => document.getElementById(href.split('#')[1]))
      .filter((section): section is HTMLElement => section instanceof HTMLElement);
    if (!sections.length) return;

    const observer = new IntersectionObserver((entries) => {
      const current = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) setActiveSection((active) => active === current.target.id ? active : current.target.id);
    }, { rootMargin: '-25% 0px -60% 0px', threshold: [0, 0.15, 0.35, 0.6] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#E8DCC4]/10 bg-[#12291D]/90 text-[#F5F0E6] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link href="/" onClick={closeMenu} className="group inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7A1E8]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] text-[#E8DCC4] transition group-hover:border-[#E8DCC4]/60"><Landmark size={16} strokeWidth={1.6} /></span>
          <span className="font-display text-[17px] font-semibold tracking-[-0.035em]">SafePay</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navigation.map((item) => { const active = pathname === '/' && activeSection === item.href.split('#')[1]; return <Link key={item.href} href={item.href} aria-current={active ? 'location' : undefined} className={`rounded-full px-3.5 py-2 text-[13px] font-medium transition hover:bg-white/5 hover:text-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7A1E8] ${active ? 'bg-white/[0.04] text-[#B7A1E8]' : 'text-[#D8C8A8]'}`}>{item.label}</Link>; })}
        </nav>

        <div className="hidden items-center gap-4 sm:flex">
          {user ? <>
            <Link href={isAdmin ? '/admin' : '/dashboard'} className="max-w-36 truncate text-sm text-[#D8C8A8] transition hover:text-[#F5F0E6]">{user.username}</Link>
            <button type="button" onClick={logout} aria-label="Sign out" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8DCC4]/20 text-[#D8C8A8] transition hover:border-[#E8DCC4]/55 hover:text-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4]"><LogOut size={16} /></button>
          </> : <>
            <Link href="/login" className="px-2 py-2 text-sm font-medium text-[#D8C8A8] transition hover:text-[#F5F0E6]">Sign In</Link>
            <Link href="/register" className="group inline-flex h-10 items-center gap-2 rounded-full bg-[#E8DCC4] px-4 text-sm font-semibold text-[#12291D] transition hover:bg-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12291D]">Open Account <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" /></Link>
          </>}
        </div>

        <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DCC4]/20 text-[#E8DCC4] transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4] sm:hidden">{mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}</button>
      </div>

        {mobileMenuOpen && <div id="mobile-navigation" className="border-t border-[#E8DCC4]/10 bg-[#12291D] px-5 pb-5 pt-3 sm:hidden"><nav aria-label="Mobile navigation" className="flex flex-col">{navigation.map((item) => { const active = pathname === '/' && activeSection === item.href.split('#')[1]; return <Link key={item.href} href={item.href} onClick={closeMenu} aria-current={active ? 'location' : undefined} className={`border-b py-3 text-sm transition hover:text-[#F5F0E6] ${active ? 'border-[#8B5CF6]/60 text-[#B7A1E8]' : 'border-[#E8DCC4]/[0.08] text-[#D8C8A8]'}`}>{item.label}</Link>; })}</nav><div className="flex items-center gap-4 pt-4">{user ? <><Link href={isAdmin ? '/admin' : '/dashboard'} onClick={closeMenu} className="text-sm font-medium text-[#E8DCC4]">Open account</Link><button type="button" onClick={logout} className="ml-auto text-sm text-[#D8C8A8]">Sign out</button></> : <><Link href="/login" onClick={closeMenu} className="text-sm font-medium text-[#D8C8A8]">Sign In</Link><Link href="/register" onClick={closeMenu} className="ml-auto rounded-full bg-[#E8DCC4] px-4 py-2 text-sm font-semibold text-[#12291D]">Open Account</Link></>}</div></div>}
    </header>
  );
}
