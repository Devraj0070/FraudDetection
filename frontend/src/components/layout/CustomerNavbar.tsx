'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ArrowUpRight, Landmark, LayoutDashboard, LogOut, ReceiptText, Send } from 'lucide-react';

const navLinks = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/transfer', label: 'Transfer', icon: Send },
  { href: '/transactions', label: 'Activity', icon: ReceiptText },
];

export function CustomerNavbar() {
  const { user, logout, isAdmin } = useAuth();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DCC4]/10 bg-[#12291D]/95 text-[#F5F0E6] backdrop-blur-xl">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between px-4 sm:px-7 lg:px-10">
        <div className="flex min-w-0 items-center gap-5">
          <Link href="/dashboard" className="inline-flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4]"><span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] text-[#E8DCC4]"><Landmark size={16} strokeWidth={1.6} /></span><span className="font-display text-base font-semibold tracking-[-0.035em]">SafePay</span></Link>
          <nav aria-label="Account navigation" className="hidden items-center gap-1 sm:flex">{navLinks.map(({ href, label, icon: Icon }) => { const active = pathname === href; return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4] ${active ? 'bg-[#E8DCC4] text-[#12291D]' : 'text-[#D8C8A8] hover:bg-white/5 hover:text-[#F5F0E6]'}`}><Icon size={15} strokeWidth={1.7} /><span>{label}</span></Link>; })}</nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {isAdmin && <Link href="/admin" className="hidden items-center gap-1 text-xs font-medium text-[#D8C8A8] transition hover:text-[#E8DCC4] md:inline-flex">Admin <ArrowUpRight size={14} /></Link>}
          <span className="hidden max-w-36 truncate text-sm text-[#D8C8A8] md:inline-block">{user?.username || 'Account'}</span>
          <button type="button" onClick={logout} className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E8DCC4]/20 px-3 text-xs font-medium text-[#D8C8A8] transition hover:border-[#E8DCC4]/55 hover:text-[#F5F0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DCC4]" aria-label="Sign out of your account"><LogOut size={14} /><span className="hidden sm:inline">Sign out</span></button>
        </div>
      </div>

      <nav aria-label="Mobile account navigation" className="flex gap-1 overflow-x-auto border-t border-[#E8DCC4]/[0.08] px-3 py-2 sm:hidden">{navLinks.map(({ href, label, icon: Icon }) => { const active = pathname === href; return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium ${active ? 'bg-[#E8DCC4] text-[#12291D]' : 'text-[#D8C8A8]'}`}><Icon size={14} /><span>{label}</span></Link>; })}{isAdmin && <Link href="/admin" className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[#D8C8A8]">Admin <ArrowUpRight size={14} /></Link>}</nav>
    </header>
  );
}
