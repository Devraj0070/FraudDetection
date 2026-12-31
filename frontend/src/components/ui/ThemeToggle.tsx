'use client';

import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  };
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark mode"
      className="fixed bottom-4 right-4 z-50 rounded-full border border-line bg-surface p-3 text-ink shadow-lg">
      <Sun size={18} className="hidden dark:block" />
      <Moon size={18} className="dark:hidden" />
    </button>
  );
}
