/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        kp: {
          bg: 'rgb(var(--kp-bg-rgb) / <alpha-value>)',
          surface: 'rgb(var(--kp-surface-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--kp-elevated-rgb) / <alpha-value>)',
          primary: 'rgb(var(--kp-primary-rgb) / <alpha-value>)',
          brand: 'rgb(var(--kp-brand-rgb) / <alpha-value>)',
          brandHover: 'rgb(var(--kp-brand-hover-rgb) / <alpha-value>)',
          accent: 'rgb(var(--kp-accent-rgb) / <alpha-value>)',
          text: 'rgb(var(--kp-text-rgb) / <alpha-value>)',
          muted: 'rgb(var(--kp-muted-rgb) / <alpha-value>)',
          border: 'rgb(var(--kp-border-rgb) / <alpha-value>)',
          soft: 'rgb(var(--kp-soft-rgb) / <alpha-value>)'
        }
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        hi: ['"Noto Sans Devanagari"', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 2px 12px rgba(23, 63, 42, 0.06)',
        card: '0 8px 28px rgba(23, 63, 42, 0.07)'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        fadeIn: 'fadeIn 0.25s ease-out both'
      }
    }
  },
  plugins: []
};
