/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FFD600',
          hover: '#F2CA00',
          light: '#FFF7C2',
          dark: '#E0BA00',
        },
        ink: {
          DEFAULT: '#171717',
          muted: '#525252',
          subtle: '#737373',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          secondary: '#F5F5F5',
          dark: '#111111',
          darkCard: '#1B1B1B',
          darkSubtle: '#262626',
        },
      },
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
      },
      boxShadow: {
        float: '0 16px 40px -12px rgba(23, 23, 23, 0.16), 0 4px 12px -4px rgba(23, 23, 23, 0.08)',
        card: '0 8px 24px -8px rgba(23, 23, 23, 0.10)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-ring': 'pulseRing 1.8s cubic-bezier(0.215, 0.61, 0.355, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.8)', opacity: '0.75' },
          '100%': { transform: 'scale(2.1)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
