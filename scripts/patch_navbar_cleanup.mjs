import { readFileSync, writeFileSync } from 'fs';

let code = readFileSync('frontend/src/components/layout/Navbar.tsx', 'utf8');

// Replace desktop nav
const oldDesktopNav = `<nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#9AA49A]">
          <a href="#services" className="hover:text-[#F2F4EF] transition-colors">Services</a>
          <a href="#security" className="hover:text-[#F2F4EF] transition-colors">Security Architecture</a>
          <a href="#telemetry" className="hover:text-[#F2F4EF] transition-colors">Telemetry</a>
          <Link href="/transfer" className="hover:text-[#F2F4EF] transition-colors">Instant Pay</Link>
        </nav>`;

const newDesktopNav = `<nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#9AA49A]">
          <a href="#capabilities" className="hover:text-[#F2F4EF] transition-colors">Capabilities</a>
          <a href="#protection" className="hover:text-[#F2F4EF] transition-colors">Protection Guarantee</a>
          <Link href="/transfer" className="hover:text-[#F2F4EF] transition-colors">Instant Transfers</Link>
        </nav>`;

code = code.replace(oldDesktopNav, newDesktopNav);

// Replace mobile nav
const oldMobileNav = `<a href="#services" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Services</a>
          <a href="#security" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Security Architecture</a>
          <a href="#telemetry" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Telemetry</a>
          <Link href="/transfer" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Instant Pay</Link>`;

const newMobileNav = `<a href="#capabilities" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Capabilities</a>
          <a href="#protection" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Protection Guarantee</a>
          <Link href="/transfer" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#9AA49A] hover:text-[#F2F4EF]">Instant Transfers</Link>`;

code = code.replace(oldMobileNav, newMobileNav);

code = code.replace(/^\uFEFF/, '');
writeFileSync('frontend/src/components/layout/Navbar.tsx', code, 'utf8');
console.log('Cleaned up Navbar navigation links');
