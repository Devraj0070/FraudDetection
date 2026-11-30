import { readFileSync, writeFileSync } from 'fs';

let config = readFileSync('frontend/tailwind.config.ts', 'utf8');

const oldFonts = `      fontFamily: {
        display: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },`;

const newFonts = `      fontFamily: {
        display: ['var(--font-space-grotesk)', 'Space Grotesk', '-apple-system', 'sans-serif'],
        sans: ['var(--font-dm-sans)', 'DM Sans', '-apple-system', 'sans-serif'],
        mono: ['var(--font-ibm-plex-mono)', 'IBM Plex Mono', 'Consolas', 'monospace'],
      },`;

config = config.replace(oldFonts, newFonts);
config = config.replace(/^\uFEFF/, '');
writeFileSync('frontend/tailwind.config.ts', config, 'utf8');
console.log('Updated tailwind.config.ts font families');
