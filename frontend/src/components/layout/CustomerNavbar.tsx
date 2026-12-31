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
    <header className="sticky top-0 z-40 border-b border-accent/10 bg-page/95 text-ink backdrop-blur-xl">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between px-4 sm:px-7 lg:px-10">
        <div className="flex min-w-0 items-center gap-5">
          <Link href="/dashboard" className="inline-flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-accent/20 bg-raised text-accent"><Landmark size={16} strokeWidth={1.6} /></span><span className="font-display text-base font-semibold tracking-[-0.035em]">SafePay</span></Link>
          <nav aria-label="Account navigation" className="hidden items-center gap-1 sm:flex">{navLinks.map(({ href, label, icon: Icon }) => { const active = pathname === href; return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${active ? 'bg-accent text-page' : 'text-soft hover:bg-ink/5 hover:text-ink'}`}><Icon size={15} strokeWidth={1.7} /><span>{label}</span></Link>; })}</nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {isAdmin && <Link href="/admin" className="hidden items-center gap-1 text-xs font-medium text-soft transition hover:text-accent md:inline-flex">Admin <ArrowUpRight size={14} /></Link>}
          <span className="hidden max-w-36 truncate text-sm text-soft md:inline-block">{user?.username || 'Account'}</span>
          <button type="button" onClick={logout} className="inline-flex h-9 items-center gap-2 rounded-full border border-accent/20 px-3 text-xs font-medium text-soft transition hover:border-accent/55 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Sign out of your account"><LogOut size={14} /><span className="hidden sm:inline">Sign out</span></button>
        </div>
      </div>

      <nav aria-label="Mobile account navigation" className="flex gap-1 overflow-x-auto border-t border-accent/[0.08] px-3 py-2 sm:hidden">{navLinks.map(({ href, label, icon: Icon }) => { const active = pathname === href; return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium ${active ? 'bg-accent text-page' : 'text-soft'}`}><Icon size={14} /><span>{label}</span></Link>; })}{isAdmin && <Link href="/admin" className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-soft">Admin <ArrowUpRight size={14} /></Link>}</nav>
    </header>
  );
}
