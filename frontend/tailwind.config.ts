import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        page: 'rgb(var(--page) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        raised: 'rgb(var(--raised) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        soft: 'rgb(var(--soft) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        ok: 'rgb(var(--ok) / <alpha-value>)',
        bad: 'rgb(var(--bad) / <alpha-value>)',
        badbg: 'rgb(var(--badbg) / <alpha-value>)',
        warn: 'rgb(var(--warn) / <alpha-value>)',
        warnbg: 'rgb(var(--warnbg) / <alpha-value>)',

        // Foundation Identity
        forest: {
          DEFAULT: 'rgb(var(--raised))',
          deep: 'rgb(var(--page))',
          dark: 'rgb(var(--surface))',
          surface: 'rgb(var(--raised))',
          elevated: 'rgb(var(--raised))',
          border: 'rgb(var(--accent) / 0.12)',
          muted: 'rgb(var(--line))',
        },
        sand: {
          DEFAULT: 'rgb(var(--accent))',
          light: 'rgb(var(--ink))',
          surface: 'rgb(var(--ink))',
          card: 'rgb(var(--accent))',
          border: 'rgb(var(--soft))',
          muted: '#B8A584',
          dark: '#9E8B67',
        },
        purple: {
          DEFAULT: 'rgb(var(--accent))',
          electric: 'rgb(var(--accent))',
          bright: 'rgb(var(--accent))',
          deep: 'rgb(var(--accent))',
          dark: 'rgb(var(--accent))',
          glow: 'rgba(139, 92, 246, 0.25)',
        },
        // Semantic Banking Tokens
        banking: {
          bg: 'rgb(var(--page))',
          card: 'rgb(var(--surface))',
          cardBorder: 'rgb(var(--accent) / 0.12)',
          text: 'rgb(var(--ink))',
          textMuted: 'rgb(var(--soft))',
          accent: 'rgb(var(--accent))',
        },
      },
      fontFamily: {
        display: ['var(--font-syne)', 'var(--font-manrope)', 'Manrope', 'sans-serif'],
        sans: ['var(--font-manrope)', 'Manrope', 'Segoe UI', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
        editorial: ['var(--font-syne)', 'sans-serif'],
      },
      boxShadow: {
        'banking-subtle': '0 1px 3px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgb(var(--accent) / 0.08)',
        'banking-card': '0 8px 30px -4px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgb(var(--accent) / 0.10)',
        'banking-elevated': '0 16px 48px -8px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgb(var(--accent) / 0.14)',
        'purple-glow': '0 0 24px -2px rgba(139, 92, 246, 0.35)',
        'sand-glow': '0 0 24px -2px rgb(var(--accent) / 0.20)',
      },
      borderRadius: {
        banking: '8px',
        card: '12px',
        pill: '9999px',
      },
    },
  },
  plugins: [],
};

export default config;
