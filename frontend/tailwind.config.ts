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
        // Foundation Identity
        forest: {
          DEFAULT: '#1F3D2B',
          deep: '#12291D',
          dark: '#172F22',
          surface: '#1F3D2B',
          elevated: '#294A35',
          border: 'rgba(232, 220, 196, 0.12)',
          muted: '#587157',
        },
        sand: {
          DEFAULT: '#E8DCC4',
          light: '#F5F0E6',
          surface: '#F5F0E6',
          card: '#E8DCC4',
          border: '#D8C8A8',
          muted: '#B8A584',
          dark: '#9E8B67',
        },
        purple: {
          DEFAULT: '#8B5CF6',
          electric: '#8B5CF6',
          bright: '#A78BFA',
          deep: '#7C3AED',
          dark: '#6D28D9',
          glow: 'rgba(139, 92, 246, 0.25)',
        },
        // Semantic Banking Tokens
        banking: {
          bg: '#12291D',
          card: '#172F22',
          cardBorder: 'rgba(232, 220, 196, 0.12)',
          text: '#F5F0E6',
          textMuted: '#D8C8A8',
          accent: '#8B5CF6',
        },
      },
      fontFamily: {
        display: ['var(--font-syne)', 'Syne', 'var(--font-manrope)', 'Manrope', 'sans-serif'],
        sans: ['var(--font-manrope)', 'Manrope', 'Segoe UI', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
        editorial: ['var(--font-syne)', 'Syne', 'sans-serif'],
      },
      boxShadow: {
        'banking-subtle': '0 1px 3px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(232, 220, 196, 0.08)',
        'banking-card': '0 8px 30px -4px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(232, 220, 196, 0.10)',
        'banking-elevated': '0 16px 48px -8px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(232, 220, 196, 0.14)',
        'purple-glow': '0 0 24px -2px rgba(139, 92, 246, 0.35)',
        'sand-glow': '0 0 24px -2px rgba(232, 220, 196, 0.20)',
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
