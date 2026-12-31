import type { Metadata } from 'next';
import './globals.css';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AuthProvider } from '@/lib/auth-context';

export const metadata: Metadata = {
  title: 'SafePay — Personal banking, with a clearer view',
  description: 'Manage your account, send transfers, and review activity through one considered banking experience.',
  icons: {
    icon: '/favicon.ico',
  },
};

const themeScript = `var s;try{s=localStorage.getItem('theme')}catch(e){}document.documentElement.classList.toggle('dark',s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches)`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-page font-sans text-ink antialiased selection:bg-accent selection:text-page">
        <AuthProvider>
          {children}
        </AuthProvider>
        <ThemeToggle />
      </body>
    </html>
  );
}
