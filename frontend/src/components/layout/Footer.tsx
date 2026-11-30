import Link from 'next/link';
import { Landmark } from 'lucide-react';

const links = [
  { label: 'Personal banking', href: '/#personal' },
  { label: 'Payments', href: '/#payments' },
  { label: 'Security', href: '/#security' },
  { label: 'Help', href: '/#help' },
];

export function Footer() {
  return (
    <footer className="border-t border-[#E8DCC4]/10 bg-[#12291D] text-[#D8C8A8]">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto] md:items-end lg:px-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 text-[#F5F0E6]"><span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DCC4]/20 bg-[#1F3D2B] text-[#E8DCC4]"><Landmark size={16} strokeWidth={1.6} /></span><span className="font-display text-base font-semibold tracking-[-0.035em]">SafePay</span></Link>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#A9AA9D]">A digital banking experience for account overview, transfers, and transaction history.</p>
          <p className="mt-6 text-xs text-[#A9AA9D]">© {new Date().getFullYear()} SafePay</p>
        </div>
        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-4 md:pb-7">{links.map((link) => <Link key={link.href} href={link.href} className="transition hover:text-[#F5F0E6]">{link.label}</Link>)}</nav>
      </div>
    </footer>
  );
}
