import { readFileSync, writeFileSync } from 'fs';

let css = readFileSync('frontend/src/app/globals.css', 'utf8');

// Replace Google Fonts import
const oldImport = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');`;
const newImport = `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,400..700&family=IBM+Plex+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');`;
css = css.replace(oldImport, newImport);

// Add font variables into :root
const rootMarker = `:root {`;
const fontVars = `:root {
  --font-space-grotesk: 'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-dm-sans: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-ibm-plex-mono: 'IBM Plex Mono', 'JetBrains Mono', Consolas, monospace;`;
css = css.replace(rootMarker, fontVars);

// Update html, body and typography classes
const oldBodyFont = `  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;`;
const newBodyFont = `  font-family: var(--font-dm-sans), 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;`;
css = css.replace(oldBodyFont, newBodyFont);

const oldFontDisplay = `.font-display {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  letter-spacing: -0.02em;
}

.font-mono, .tabular-nums {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1, 'zero' 1;
}`;

const newFontDisplay = `h1, h2, h3, h4, .font-display {
  font-family: var(--font-space-grotesk), 'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
  letter-spacing: -0.025em;
}

.font-mono, .tabular-nums {
  font-family: var(--font-ibm-plex-mono), 'IBM Plex Mono', Consolas, monospace;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1, 'zero' 1;
}

/* Subtle cinematic grid canvas */
.cinematic-grid {
  background-image: 
    linear-gradient(to right, rgba(41, 49, 42, 0.18) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(41, 49, 42, 0.18) 1px, transparent 1px);
  background-size: 48px 48px;
}

/* Atmospheric vignette mask */
.vignette-radial {
  mask-image: radial-gradient(circle at 50% 40%, black 30%, transparent 80%);
  -webkit-mask-image: radial-gradient(circle at 50% 40%, black 30%, transparent 80%);
}

/* Smooth motion transforms */
.hover-fintech-card {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease, box-shadow 0.25s ease;
}
.hover-fintech-card:hover {
  transform: translateY(-2px);
  border-color: #3B473D;
  box-shadow: 0 12px 32px -8px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}`;

css = css.replace(oldFontDisplay, newFontDisplay);

css = css.replace(/^\uFEFF/, '');
writeFileSync('frontend/src/app/globals.css', css, 'utf8');
console.log('Updated globals.css typography and motion styles');
